import re

with open('server.ts', 'r') as f:
    code = f.read()

new_routes = """
// Ollama API Integration Routes
app.get("/api/ollama/check", async (req, res) => {
  try {
    const { exec } = require('child_process');
    // Check if installed
    exec('ollama --version', async (error: any, stdout: any, stderr: any) => {
      let installed = !error;
      let version = installed ? stdout.trim() : null;
      let running = false;
      let tags = [];
      
      // Check if running
      try {
        const fetch = require('node-fetch'); // we can just use global fetch in Node 18+
        const response = await fetch('http://127.0.0.1:11434/api/tags', { timeout: 3000 });
        if (response.ok) {
          running = true;
          const data = await response.json();
          tags = data.models || [];
        }
      } catch (err) {
        running = false;
      }
      
      res.json({ installed, running, version, tags });
    });
  } catch (err) {
    res.json({ installed: false, running: false, error: "Detection failed" });
  }
});

app.get("/api/ollama/tags", async (req, res) => {
  try {
    const response = await fetch('http://127.0.0.1:11434/api/tags');
    if (!response.ok) throw new Error("Failed to fetch tags");
    const data = await response.json();
    res.json({ success: true, models: data.models || [] });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post("/api/ollama/pull", async (req, res) => {
  const { model } = req.body;
  if (!model) return res.status(400).json({ success: false, error: "Model name required" });
  
  // NOTE: In a real app we'd proxy the streaming response for progress.
  // For this mock, we just start the pull and wait or proxy the stream.
  res.setHeader('Content-Type', 'application/x-ndjson');
  res.setHeader('Transfer-Encoding', 'chunked');
  
  try {
    const response = await fetch('http://127.0.0.1:11434/api/pull', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: model })
    });
    
    if (!response.ok) {
      return res.status(response.status).json({ success: false, error: "Failed to pull" });
    }
    
    if (response.body) {
      // Node 18 fetch body is a ReadableStream
      for await (const chunk of response.body as any) {
        res.write(chunk);
      }
    }
    res.end();
  } catch (err: any) {
    res.write(JSON.stringify({ error: err.message }));
    res.end();
  }
});

app.delete("/api/ollama/delete", async (req, res) => {
  const { model } = req.body;
  try {
    const response = await fetch('http://127.0.0.1:11434/api/delete', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: model })
    });
    if (!response.ok) throw new Error("Failed to delete model");
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});
"""

start_idx = code.find('app.get("/api/ollama/check"')
end_idx = code.find('// 1. Get database state')

if start_idx != -1 and end_idx != -1:
    code = code[:start_idx] + new_routes + "\n" + code[end_idx:]
    with open('server.ts', 'w') as f:
        f.write(code)
    print("Replaced Ollama routes")
else:
    print("Could not find start or end")

