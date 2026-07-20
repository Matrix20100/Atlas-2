import re

with open('server.ts', 'r') as f:
    content = f.read()

# Replace the ai = new GoogleGenAI(...) part
content = re.sub(r'let ai: GoogleGenAI \| null = null;.*?try \{.*?ai = new GoogleGenAI\(\{ apiKey: process\.env\.GEMINI_API_KEY \}\);.*?\} catch \([^\)]*\) \{.*?\}', '', content, flags=re.DOTALL)

# Add the robust callAI function
callAI_func = """
// Helper for AI calls
async function callAI(prompt: string, imagesBase64: string[] = [], dbSettings: any) {
  if (dbSettings.ollama && dbSettings.ollama.enabled) {
    try {
      const ollamaImages = imagesBase64.map(img => img.includes(',') ? img.split(',')[1] : img);
      
      const response = await fetch(`${dbSettings.ollama.baseUrl || 'http://localhost:11434'}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          model: dbSettings.ollama.model || 'llama3', 
          prompt, 
          images: ollamaImages.length > 0 ? ollamaImages : undefined,
          stream: false 
        })
      });
      if (!response.ok) {
         throw new Error('Ollama HTTP error ' + response.status);
      }
      const data = await response.json();
      
      let resultText = data.response;
      if (resultText.includes('```json')) {
         resultText = resultText.replace(/```json/g, '').replace(/```/g, '').trim();
      } else if (resultText.includes('```')) {
         resultText = resultText.replace(/```/g, '').trim();
      }
      
      return { success: true, responseText: resultText };
    } catch (err: any) {
      console.error("Ollama failed:", err);
      return { success: false, error: "Ollama is unavailable. Please ensure Ollama is installed and running, or switch to a cloud provider in Settings. Error: " + err.message };
    }
  }

  // Fallback to Gemini
  if (!dbSettings.geminiModel) {
    return { success: false, error: "No AI provider configured." };
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
    const modelInstance = ai.getGenerativeModel({ model: dbSettings.geminiModel });
    
    const parts: any[] = [];
    for (const img of imagesBase64) {
      parts.push({
        inlineData: {
           data: img.includes(',') ? img.split(',')[1] : img,
           mimeType: img.startsWith('data:image/png') ? 'image/png' : 'image/jpeg'
        }
      });
    }
    parts.push({ text: prompt });
    
    const result = await modelInstance.generateContent({ contents: { parts } });
    
    let resultText = result.response.text();
    if (resultText.includes('```json')) {
         resultText = resultText.replace(/```json/g, '').replace(/```/g, '').trim();
    } else if (resultText.includes('```')) {
         resultText = resultText.replace(/```/g, '').trim();
    }
    
    return { success: true, responseText: resultText };
  } catch (err: any) {
    console.error("Gemini failed:", err);
    return { success: false, error: err.message };
  }
}
"""

content = re.sub(r'// Helper for AI calls.*?return \{ success: true, response: result\.response\.text\(\) \};\n\}', callAI_func, content, flags=re.DOTALL)


# Replace each route's logic. We will find every block that starts with `const response = await ai.models.generateContent({` and ends with `const result = JSON.parse(responseText);` or similar JSON parse.
# Actually, the best way is to replace `const response = await ai.models.generateContent({ ... });`
# with our custom snippet. We can match `const response = await ai\.models\.generateContent\(\{[\s\S]*?\}\);`
# But wait, there are nested `{}` in the config.

def replace_generate_content(match):
    return """const dbSettings = readDb().settings;
      const images = typeof base64Image !== 'undefined' && base64Image ? [base64Image] : [];
      const promptToUse = typeof textPrompt !== 'undefined' ? textPrompt : (typeof promptPart !== 'undefined' ? promptPart.text : (typeof textPart !== 'undefined' ? textPart.text : "Analyze this."));
      const aiRes = await callAI(promptToUse, images, dbSettings);
      if (!aiRes.success) throw new Error(aiRes.error);
      let responseText = aiRes.responseText || "{}";"""

# We'll use a recursive regex or simple brace counting in Python.
def replace_all_generateContent(s):
    res = []
    idx = 0
    while True:
        pos = s.find("const response = await ai.models.generateContent({", idx)
        if pos == -1:
            res.append(s[idx:])
            break
        res.append(s[idx:pos])
        
        # find the matching closing brace and parenthesis `});`
        open_braces = 0
        i = pos + len("const response = await ai.models.generateContent(")
        while i < len(s):
            if s[i] == '{':
                open_braces += 1
            elif s[i] == '}':
                open_braces -= 1
                
            if open_braces == 0 and s[i:i+2] == ');':
                # Reached the end
                replacement = """const dbSettings = req.body.dbSettings || readDb().settings;
      const images = typeof base64Image !== 'undefined' && base64Image ? [base64Image] : [];
      const promptToUse = typeof textPrompt !== 'undefined' ? textPrompt : (typeof promptPart !== 'undefined' ? promptPart.text : (typeof textPart !== 'undefined' ? textPart.text : "Analyze this."));
      const aiRes = await callAI(promptToUse, images, dbSettings);
      if (!aiRes.success) throw new Error(aiRes.error);
      let responseText = aiRes.responseText || "{}";"""
                res.append(replacement)
                idx = i + 2
                break
            i += 1
            
        # Also, after this, the original code typically has something like `let responseText = ...` 
        # We need to remove the existing `let responseText = ...` logic so we don't duplicate.
        # Let's find if the next lines contain responseText logic
        next_code_end = s.find("const result = JSON.parse(", idx)
        if next_code_end != -1 and "responseText =" in s[idx:next_code_end]:
            idx = next_code_end
            
    return "".join(res)

content = replace_all_generateContent(content)

with open('server_fixed.ts', 'w') as f:
    f.write(content)

