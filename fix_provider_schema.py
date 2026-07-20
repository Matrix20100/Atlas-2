import os

with open('server_copy.ts', 'r') as f:
    s = f.read()

# Remove only the exact lines of Gemini API client initialization
to_remove = """// Initialize Gemini API client
const apiKey = process.env.GEMINI_API_KEY;
if (apiKey) {
  try {
    ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    console.log("Gemini API initialized successfully.");
  } catch (err) {
    console.error("Failed to initialize GoogleGenAI:", err);
  }
}"""
s = s.replace(to_remove, '')
s = s.replace('let ai: GoogleGenAI | null = null;\n', '')
s = s.replace('import { GoogleGenAI, Type } from "@google/genai";\n', '')

call_ai = """
// Helper for AI calls
async function callAI(prompt: string, imagesBase64: string[] = [], dbSettings: any): Promise<{success: boolean, responseText?: string, error?: string}> {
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
      
      let resultText = data.response || "";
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
    const { GoogleGenAI } = await import("@google/genai");
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
    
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
    
    const response = await ai.models.generateContent({ 
        model: dbSettings.geminiModel,
        contents: { parts } 
    });
    
    let resultText = response.text || "";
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

def replace_call_ai(text):
    start = text.find('// Helper for AI calls')
    if start == -1: return text
    
    # accurately find the end of callAI block
    idx = text.find('async function callAI', start)
    braces = 0
    started = False
    end = -1
    for i in range(idx, len(text)):
        if text[i] == '{':
            braces += 1
            started = True
        elif text[i] == '}':
            braces -= 1
            if started and braces == 0:
                end = i + 1
                break
    
    if end != -1:
        return text[:start] + call_ai + text[end:]
    return text

s = replace_call_ai(s)

def replace_endpoint(path, new_code):
    global s
    start_str = f'app.post("{path}"'
    idx = s.find(start_str)
    if idx == -1: return
    
    braces = 0
    start_brace = s.find('{', idx)
    end = -1
    for i in range(start_brace, len(s)):
        if s[i] == '{':
            braces += 1
        elif s[i] == '}':
            braces -= 1
            if braces == 0:
                end = i + 1
                if s[end:end+2] == ');':
                    end += 2
                break
    if end != -1:
        s = s[:idx] + new_code + s[end:]

endpoints = {
    "/api/gemini/analyze-asset": """app.post("/api/gemini/analyze-asset", async (req, res) => {
  const { assetName, assetType, assetUrl, base64Image, dbSettings } = req.body;
  try {
    const images = base64Image ? [base64Image] : [];
    let prompt = "";
    if (base64Image) {
      prompt = `Analyze this image asset for documentary video production:
        1. Extract any visible text (OCR).
        2. Write a detailed professional descriptive caption.
        3. Suggest 6-8 relevant tags for asset organization.
        Format the response in JSON with the structure:
        { "ocrText": "...", "aiCaption": "...", "tags": ["tag1", "tag2", ...] }`;
    } else {
      prompt = `Analyze this ${assetType} metadata details:
      Name: "${assetName}"
      URL/Path: "${assetUrl}"
      
      Generate a professional creative documentary caption, 6-8 relevant tags, and estimate any overlay OCR texts if relevant.
      Format the response in JSON:
      { "ocrText": "...", "aiCaption": "...", "tags": ["tag1", "tag2", ...] }`;
    }
    const settings = dbSettings || readDb().settings;
    const aiRes = await callAI(prompt, images, settings);
    if (!aiRes.success) throw new Error(aiRes.error);
    const result = JSON.parse(aiRes.responseText || "{}");
    res.json({
      success: true,
      simulated: false,
      tags: result.tags || [],
      ocrText: result.ocrText || "",
      aiCaption: result.aiCaption || "",
    });
  } catch (err: any) {
    console.error("Gemini Asset Analysis Error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});""",

    "/api/gemini/analyze-style-dna": """app.post("/api/gemini/analyze-style-dna", async (req, res) => {
  const { sampleText, youtubeUrl, timelineXml, base64Image, folderPath, currentDna, dbSettings } = req.body;
  try {
    const images = base64Image ? [base64Image] : [];
    const systemPrompt = `You are the chief Editor Director AI at Atlas. Analyze the provided multimodal references (text, screenshots, timelines, folders, and URLs) to synthesize a creator's "Editing Style DNA".
    Synthesize their editing style into a concrete, actionable editing recipe. Provide:
    - editingSpeed: Average speed (e.g. cuts every X seconds)
    - memeDensity: How and when memes should be inserted as comedic punches
    - colorPalette: Array of 4 hex color strings matching their visual brand
    - typography: Primary display and body fonts
    - pacing: Vibe description (e.g. dramatic, snappy, conversational)
    - cameraMovement: Zooms, pans, tracking shots style
    - transitions: Wipes, dissolves, hard cuts style
    - preferredAssetTypes: List of 4 ideal assets they love (e.g. reaction memes, transparent PNGs, cinematic B-roll, topographic maps, film grain)
    - sounds: 3 signature sound effects they must use
    Format the response as a valid JSON object matching the keys listed above.`;
    
    let prompt = "";
    if (base64Image) {
      prompt = `${systemPrompt}
      Analyze this screenshot reference:
      Context details: "${sampleText || ""}"
      Current Style DNA State: ${JSON.stringify(currentDna || {})}`;
    } else {
      prompt = `${systemPrompt}
      Analyze these references:
      User Description / Notes: "${sampleText || ""}"
      YouTube reference link: "${youtubeUrl || "(None)"}"
      XML timeline structure: "${timelineXml || "(None)"}"
      Folder path scanned: "${folderPath || "(None)"}"
      Current Style DNA State: ${JSON.stringify(currentDna || {})}`;
    }
    const settings = dbSettings || readDb().settings;
    const aiRes = await callAI(prompt, images, settings);
    if (!aiRes.success) throw new Error(aiRes.error);
    const result = JSON.parse(aiRes.responseText || "{}");
    res.json({
      success: true,
      simulated: false,
      analyzedStyleDna: result,
    });
  } catch (err: any) {
    console.error("Gemini Style DNA Error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});""",

    "/api/gemini/generate-script": """app.post("/api/gemini/generate-script", async (req, res) => {
  const { notes, scriptIdea, styleDna, dbSettings } = req.body;
  try {
    const textPrompt = `You are an expert documentary script writer AI assisting a creator.
    User Idea/Notes: "${notes || scriptIdea || "I need a short documentary intro about a historical event."}"
    Creator Style DNA preferences: ${JSON.stringify(styleDna || {})}
    
    Write an engaging 30-second documentary intro script segment (3-4 sentences). 
    Provide:
    1. A list of timeline pacing notes.
    2. A list of 2 assets that should be searched or downloaded for this segment.
    
    Format the response as a JSON object with this exact schema:
    {
      "suggestedScript": "...",
      "suggestedTimelineNotes": "...",
      "suggestedAssets": [ { "name": "...", "type": "Image|Video|Audio", "tags": ["tag1", "tag2"] } ]
    }`;
    const settings = dbSettings || readDb().settings;
    const aiRes = await callAI(textPrompt, [], settings);
    if (!aiRes.success) throw new Error(aiRes.error);
    const result = JSON.parse(aiRes.responseText || "{}");
    res.json({
      success: true,
      simulated: false,
      suggestedScript: result.suggestedScript || "",
      suggestedTimelineNotes: result.suggestedTimelineNotes || "",
      suggestedAssets: result.suggestedAssets || [],
    });
  } catch (err: any) {
    console.error("Gemini Script Error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});""",

    "/api/gemini/summarize-research": """app.post("/api/gemini/summarize-research", async (req, res) => {
  const { url, title, notes, dbSettings } = req.body;
  try {
    const textPrompt = `Summarize this documentary research source for a video creator:
    Title: "${title || "(Untitled)"}"
    URL: "${url}"
    User Notes: "${notes || "(No notes)"}"
    
    Write a highly-dense 3-sentence summary highlighting the golden nuggets of information, and suggest 3-4 perfect cataloguing tags.
    Format response as JSON:
    { "summary": "...", "tags": ["tag1", "tag2", ...] }`;
    const settings = dbSettings || readDb().settings;
    const aiRes = await callAI(textPrompt, [], settings);
    if (!aiRes.success) throw new Error(aiRes.error);
    const result = JSON.parse(aiRes.responseText || "{}");
    res.json({
      success: true,
      simulated: false,
      summary: result.summary || "",
      tags: result.tags || [],
    });
  } catch (err: any) {
    console.error("Gemini Research Error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});""",

    "/api/gemini/suggest-assets": """app.post("/api/gemini/suggest-assets", async (req, res) => {
  const { currentScriptContext, timelineNotes, styleDna, dbSettings } = req.body;
  try {
    const textPrompt = `Suggest assets for the following documentary video context:
    Script Context: "${currentScriptContext}"
    Timeline Notes: "${timelineNotes}"
    Style DNA: ${JSON.stringify(styleDna || {})}
    
    Output 3 perfect visual or audio suggestions.
    Format response in JSON:
    {
      "suggestions": [
        { "name": "...", "type": "Image|Video|Audio", "tags": ["...", "..."], "description": "Why this matches editing style and narration." }
      ]
    }`;
    const settings = dbSettings || readDb().settings;
    const aiRes = await callAI(textPrompt, [], settings);
    if (!aiRes.success) throw new Error(aiRes.error);
    const result = JSON.parse(aiRes.responseText || "{}");
    res.json({
      success: true,
      simulated: false,
      suggestions: result.suggestions || [],
    });
  } catch (err: any) {
    console.error("Gemini Asset Suggest Error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});""",

    "/api/gemini/predict-retention": """app.post("/api/gemini/predict-retention", async (req, res) => {
  const { timelineData, scriptText, dbSettings } = req.body;
  try {
    const textPrompt = `Act as a YouTube Viewer Retention algorithm predictor. Analyze this rough cut data:
    Script: "${scriptText}"
    Timeline: "${JSON.stringify(timelineData)}"
    
    Predict the overall video retention score (0-100) and identify critical engagement dips.
    Format response in JSON:
    {
      "score": 85,
      "points": [
        { "time": "10s", "retention": 95 },
        { "time": "20s", "retention": 90 },
        { "time": "30s", "retention": 85 },
        { "time": "40s", "retention": 76 },
        { "time": "50s", "retention": 79 },
        { "time": "60s", "retention": 72 }
      ],
      "criticalDips": [
        { "timecode": "00:20", "issue": "...", "recommendation": "..." }
      ]
    }`;
    const settings = dbSettings || readDb().settings;
    const aiRes = await callAI(textPrompt, [], settings);
    if (!aiRes.success) throw new Error(aiRes.error);
    const result = JSON.parse(aiRes.responseText || "{}");
    res.json({
      success: true,
      simulated: false,
      score: result.score || 85,
      points: result.points || [],
      criticalDips: result.criticalDips || [],
    });
  } catch (err: any) {
    console.error("Gemini Retention Error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});""",

    "/api/gemini/analyze-reference-image": """app.post("/api/gemini/analyze-reference-image", async (req, res) => {
  const { base64Image, dbSettings } = req.body;
  try {
    const textPrompt = `Analyze this reference image (dragged into the media grabber). 
    Your goal is to extract visual attributes that will help a user search for similar stock footage or assets.
    
    Provide:
    1. A detailed 2-sentence visual description.
    2. An array of 4 suggested search queries to use on stock media sites.
    3. An array of 4 dominant hex colors.
    4. An array of 5 relevant keyword tags (tags).

    Format the response strictly as a valid JSON object matching this structure:
    {
      "description": "...",
      "searchQueries": ["query1", "query2", "query3", "query4"],
      "colors": ["#hex1", "#hex2", "#hex3", "#hex4"],
      "tags": ["tag1", "tag2", "tag3", "tag4", "tag5"]
    }`;
    const images = base64Image ? [base64Image] : [];
    const settings = dbSettings || readDb().settings;
    const aiRes = await callAI(textPrompt, images, settings);
    if (!aiRes.success) throw new Error(aiRes.error);
    const result = JSON.parse(aiRes.responseText || "{}");
    res.json({
      success: true,
      simulated: false,
      description: result.description || "",
      searchQueries: result.searchQueries || [],
      colors: result.colors || [],
      tags: result.tags || [],
    });
  } catch (err: any) {
    console.error("Gemini Reference Image Analyzer Error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});""",

    "/api/gemini/suggest-providers": """app.post("/api/gemini/suggest-providers", async (req, res) => {
  const { providerUrl, userNotes, dbSettings } = req.body;
  try {
    const textPrompt = `You are an expert AI Media Librarian for Atlas. The user wants to add a new media provider/source to their search list.
    URL given: "${providerUrl || "(None)"}"
    User notes: "${userNotes || "(None)"}"
    
    Analyze the URL (if provided) and notes to suggest 3 specialized provider configurations. 
    Format response strictly as a JSON object:
    {
      "suggestions": [
        {
          "id": "...",
          "name": "...",
          "type": "Stock Media | Memes & GIFs | Icons & SVGs | Historical Archives | Audio & SFX | LUTs, Fonts & Templates",
          "description": "...",
          "supportedTypes": ["Image", "Video", "Audio"],
          "icon": "..."
        }
      ]
    }`;
    const settings = dbSettings || readDb().settings;
    const aiRes = await callAI(textPrompt, [], settings);
    if (!aiRes.success) throw new Error(aiRes.error);
    const result = JSON.parse(aiRes.responseText || "{}");
    res.json({
      success: true,
      simulated: false,
      suggestions: result.suggestions || [],
    });
  } catch (err: any) {
    console.error("Gemini Provider Suggestion Error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});"""
}

for path, code in endpoints.items():
    replace_endpoint(path, code)

with open('server.ts', 'w') as f:
    f.write(s)
