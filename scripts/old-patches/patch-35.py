import os

with open('server.ts', 'r') as f:
    code = f.read()

endpoints = """
app.get("/api/ollama/status", async (req, res) => {
  const db = readDb();
  const settings = db.settings;
  const baseUrl = settings.ollama?.baseUrl || "http://127.0.0.1:11434";
  try {
    const response = await fetch(`${baseUrl}/api/tags`);
    if (!response.ok) {
       return res.json({ connected: false, error: "HTTP " + response.status });
    }
    const data = await response.json();
    res.json({ connected: true, models: data.models || [] });
  } catch (err: any) {
    res.json({ connected: false, error: err.message });
  }
});
"""

if "/api/ollama/status" not in code:
    code = code.replace('// --- AI / Gemini Endpoints ---', '// --- AI / Gemini Endpoints ---\n' + endpoints)

with open('server.ts', 'w') as f:
    f.write(code)
