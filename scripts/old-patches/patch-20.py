import re

with open('server.ts', 'r') as f:
    code = f.read()

new_route = """
// 4. AI Keyword Expansion & Ranking for Universal Search
app.post("/api/gemini/expand-search", async (req, res) => {
  const { query, dna, dbSettings, task } = req.body;
  try {
    const prompt = `You are a search assistant for a universal creator asset search engine. 
    The user is searching for: "${query}"
    
    The creator's DNA (style/preferences) is:
    ${dna ? JSON.stringify(dna) : 'None specified.'}
    
    1. Analyze the intent of this search.
    2. Expand the search query into 3 highly effective alternative search keywords or short phrases.
    3. Return ONLY a JSON object with this structure:
    {
      "intent": "Short explanation of what the user is really looking for",
      "keywords": ["keyword 1", "keyword 2", "keyword 3"]
    }
    `;

    const aiResult = await callAI(prompt, [], dbSettings, task || 'searchModel');
    if (!aiResult.success) {
       return res.status(500).json({ success: false, error: aiResult.error });
    }
    
    let text = aiResult.responseText || "{}";
    if (text.includes("```json")) {
        text = text.split("```json")[1].split("```")[0].trim();
    } else if (text.includes("```")) {
        text = text.replace(/```/g, "").trim();
    }
    
    const parsed = JSON.parse(text);
    res.json({ success: true, ...parsed });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 5. AI Relevance Scoring
app.post("/api/gemini/score-assets", async (req, res) => {
  const { query, dna, assets, dbSettings, task } = req.body;
  try {
    // To save tokens, we only send basic info
    const assetList = assets.map((a: any) => ({ id: a.id, name: a.name, category: a.category })).slice(0, 30);
    
    const prompt = `Rank these assets based on relevance to the query: "${query}" 
    and the creator's DNA: ${dna ? JSON.stringify(dna) : 'None'}
    
    Assets: ${JSON.stringify(assetList)}
    
    Return ONLY a JSON object mapping asset IDs to a score from 0 to 100.
    Example: { "asset_id_1": 95, "asset_id_2": 40 }
    `;

    const aiResult = await callAI(prompt, [], dbSettings, task || 'searchModel');
    if (!aiResult.success) {
       return res.json({ success: false, scores: {} });
    }
    
    let text = aiResult.responseText || "{}";
    if (text.includes("```json")) {
        text = text.split("```json")[1].split("```")[0].trim();
    } else if (text.includes("```")) {
        text = text.replace(/```/g, "").trim();
    }
    
    const scores = JSON.parse(text);
    res.json({ success: true, scores });
  } catch (err: any) {
    res.json({ success: false, scores: {} });
  }
});
"""

start_idx = code.find('// --- API ROUTES ---')
if start_idx != -1:
    code = code[:start_idx] + new_route + "\n" + code[start_idx:]
    with open('server.ts', 'w') as f:
        f.write(code)
    print("Added expand-search route")
else:
    print("Failed to find API ROUTES")

