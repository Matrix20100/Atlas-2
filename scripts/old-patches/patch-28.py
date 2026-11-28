import os

with open('server.ts', 'r') as f:
    code = f.read()

endpoints = """
// --- Creator URL Scraper ---
app.post("/api/scrape-creator", async (req, res) => {
  const { url } = req.body;
  if (!url) return res.json({ success: false, error: "No URL provided" });
  
  try {
    let name = "New Creator";
    let avatar = `https://api.dicebear.com/7.x/initials/svg?seed=NewCreator`;
    let platform = "General";
    
    if (url.includes("youtube.com") || url.includes("youtu.be")) platform = "YouTube";
    else if (url.includes("twitter.com") || url.includes("x.com")) platform = "X (Twitter)";
    else if (url.includes("instagram.com")) platform = "Instagram";
    else if (url.includes("tiktok.com")) platform = "TikTok";
    
    try {
      const response = await fetch(url, {
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" }
      });
      const html = await response.text();
      
      const titleMatch = html.match(/<meta property="og:title" content="([^"]+)"/i);
      const imgMatch = html.match(/<meta property="og:image" content="([^"]+)"/i);
      
      if (titleMatch && titleMatch[1]) name = titleMatch[1].replace(/\\| YouTube|\\| TikTok|\\| Instagram/ig, "").trim();
      if (imgMatch && imgMatch[1]) avatar = imgMatch[1];
    } catch (e) {
      console.warn("Could not fetch metadata for", url, e);
    }
    
    // Clean up typical titles
    if (name.includes("(@")) name = name.split("(@")[0].trim();
    if (name.length > 50) name = name.substring(0, 50);
    
    res.json({ success: true, name, avatar, platform, url });
  } catch (err: any) {
    res.json({ success: false, error: err.message });
  }
});
"""

if "/api/scrape-creator" not in code:
    code = code.replace('// --- AI / Gemini Endpoints ---', endpoints + '\n// --- AI / Gemini Endpoints ---')

with open('server.ts', 'w') as f:
    f.write(code)
