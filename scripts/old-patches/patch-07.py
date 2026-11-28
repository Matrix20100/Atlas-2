import re

with open('src/components/DownloaderTab.tsx', 'r') as f:
    code = f.read()

def replacer(match):
    prefix = match.group(1)
    return prefix + """async search(query: string) {
            let prov = newProv || cp;
            if (!prov || !prov.searchEndpoint) return [];
            try {
              let url = prov.searchEndpoint.replace("{query}", encodeURIComponent(query));
              const res = await fetch(url, { headers: prov.authHeader ? { "Authorization": prov.authHeader } : {} });
              const data = await res.json();
              const items = Array.isArray(data) ? data : (data.data || data.results || data.items || []);
              return items.map((item: any, idx: number) => ({
                id: `${prov.id}-${idx}`,
                name: item.title || item.name || `Asset ${idx}`,
                type: prov.supportedTypes[0] || "Image",
                url: item.url || item.download_url || item.file_url || "",
                thumbnailUrl: item.thumbnail || item.preview_url || "",
                category: prov.type,
                tags: [query, "custom"],
                providerId: prov.id,
                license: "Custom",
                size: "Unknown",
                metadata: {}
              }));
            } catch (e) {
              console.error("Custom provider search failed", e);
              return [];
            }
          }
    });"""

code = re.sub(
    r'(isCustom: true,\s*)async search\(query: string\) \{.*?\} catch \(e\) \{.*?return \[\];.*?\}\s*\}\s*\}\s*\}\);',
    replacer,
    code,
    flags=re.DOTALL
)

with open('src/components/DownloaderTab.tsx', 'w') as f:
    f.write(code)

