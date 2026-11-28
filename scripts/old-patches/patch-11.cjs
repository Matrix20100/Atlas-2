const fs = require('fs');

function processFile() {
  let code = fs.readFileSync('server.ts', 'utf-8');
  
  // 1. Remove the global AI initialization. We can just replace the variable and init code manually.
  code = code.replace(/let ai: GoogleGenAI \| null = null;\n/, '');
  code = code.replace(/try {\n\s+if \(apiKey\) {\n\s+ai = new GoogleGenAI\({ apiKey }\);\n\s+}\n\s+} catch \(err\) {\n\s+console.error\("Failed to initialize GoogleGenAI:", err\);\n\s+}\n/, '');

  // 2. Insert callAI
  const callAIFunc = `
// Helper for AI calls
async function callAI(prompt: string, imagesBase64: string[] = [], dbSettings: any) {
  if (dbSettings.ollama && dbSettings.ollama.enabled) {
    try {
      const ollamaImages = imagesBase64.map(img => img.includes(',') ? img.split(',')[1] : img);
      
      const response = await fetch(\`\${dbSettings.ollama.baseUrl || 'http://localhost:11434'}/api/generate\`, {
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
      if (resultText.includes('\`\`\`json')) {
         resultText = resultText.replace(/\`\`\`json/g, '').replace(/\`\`\`/g, '').trim();
      } else if (resultText.includes('\`\`\`')) {
         resultText = resultText.replace(/\`\`\`/g, '').trim();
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
    const { GoogleGenAI } = require("@google/genai");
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
    if (resultText.includes('\`\`\`json')) {
         resultText = resultText.replace(/\`\`\`json/g, '').replace(/\`\`\`/g, '').trim();
    } else if (resultText.includes('\`\`\`')) {
         resultText = resultText.replace(/\`\`\`/g, '').trim();
    }
    
    return { success: true, responseText: resultText };
  } catch (err: any) {
    console.error("Gemini failed:", err);
    return { success: false, error: err.message };
  }
}
`;

  // We find the old callAI and replace it.
  code = code.replace(/\/\/ Helper for AI calls[\s\S]*?return \{ success: true, response: result\.response\.text\(\) \};\n\}/m, callAIFunc);


  // 3. Instead of regex, I will do a string search and slice loop for "ai.models.generateContent".
  while (true) {
    const idx = code.indexOf("const response = await ai.models.generateContent({");
    if (idx === -1) break;
    
    let endIdx = idx;
    let braces = 0;
    let started = false;
    while (endIdx < code.length) {
      if (code[endIdx] === '{') {
        braces++;
        started = true;
      } else if (code[endIdx] === '}') {
        braces--;
      }
      
      if (started && braces === 0 && code.slice(endIdx, endIdx + 3) === '});') {
        endIdx += 3;
        break;
      }
      endIdx++;
    }

    let searchForResponseText = endIdx;
    while(searchForResponseText < code.length && code[searchForResponseText] !== '}') {
       searchForResponseText++;
    }
    
    const blockAfter = code.substring(endIdx, searchForResponseText);
    const hasResponseTextExtraction = blockAfter.includes("responseText =");

    // Replace the generateContent call
    const replacement = `const dbSettings = req.body.dbSettings || readDb().settings;
      const images = typeof base64Image !== 'undefined' && base64Image ? [base64Image] : [];
      const promptToUse = typeof textPrompt !== 'undefined' ? textPrompt : (typeof promptPart !== 'undefined' ? promptPart.text : (typeof textPart !== 'undefined' ? textPart.text : "Analyze this."));
      const aiRes = await callAI(promptToUse, images, dbSettings);
      if (!aiRes.success) throw new Error(aiRes.error);
      let responseText = aiRes.responseText || "{}";`;
      
    if (hasResponseTextExtraction) {
        // We will slice out the generateContent call and also the lines extracting responseText.
        // E.g. `let responseText = response.text || "{}";` or something similar inside the block
        // Actually, safer is to just replace the whole block until `const result = JSON.parse(responseText);`
        let parseIdx = code.indexOf("const result = JSON.parse(responseText);", endIdx);
        if (parseIdx !== -1 && parseIdx - endIdx < 300) {
           code = code.substring(0, idx) + replacement + "\n" + code.substring(parseIdx);
        } else {
           code = code.substring(0, idx) + replacement + code.substring(endIdx);
           // We might need to manually remove the old `responseText = response.text` etc.
        }
    } else {
       code = code.substring(0, idx) + replacement + code.substring(endIdx);
    }
    
    // Specifically remove old responseText assignment if it remained
    code = code.replace(/let responseText = response\.text \|\| "\{\}";\n/g, "");
    code = code.replace(/responseText = response\.text \|\| "\{\}";\n/g, "");
    code = code.replace(/if \(!response\.text\).*?responseText = "\{\}";.*?\}/gs, "");
  }

  // 4. Also remove `if (!ai)` simulation blocks as they depend on `ai`
  // Actually, we can just replace `if (!ai)` with `if (false)` or just remove it.
  code = code.replace(/if \(\!ai\) \{/g, 'if (false) {');
  
  fs.writeFileSync('server_final.ts', code);
}

processFile();
