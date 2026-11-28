import os

with open('server.ts', 'r') as f:
    code = f.read()

migration = """
    // 5. Reset provider IDs if they have old format
    if (parsed.settings.enabledProviders && parsed.settings.enabledProviders.includes("pixabay")) {
      updated = true;
      parsed.settings.enabledProviders = [
        "unsplash-images", "pexels-videos", "giphy-memes", "transparent-pngs",
        "lucide-svgs", "wikimedia-history", "freesound-sfx", "openmusic-beats",
        "atlas-luts", "open-fonts"
      ];
      parsed.settings.providers = parsed.settings.enabledProviders.map(id => ({
        id, name: id, enabled: true, quality: "high", targetFolder: "Downloads"
      }));
    }
"""

if "Reset provider IDs" not in code:
    code = code.replace('    if (updated) {', migration + '\n    if (updated) {')

with open('server.ts', 'w') as f:
    f.write(code)
