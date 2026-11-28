import re

with open('src/lib/providers.ts', 'r') as f:
    code = f.read()

# Replace everything in providers.ts with a clean implementation using real APIs
new_code = """import { Asset } from "../types";

export interface ProviderAsset {
  id: string;
  name: string;
  type: "Image" | "Video" | "Audio";
  url: string;
  thumbnailUrl?: string;
  category: string;
  tags: string[];
  providerId: string;
  license: string;
  size: string;
  metadata: {
    resolution?: string;
    duration?: string;
    format?: string;
    license?: string;
    sampleRate?: string;
  };
}

export interface CreatorProvider {
  id: string;
  name: string;
  type: string;
  description: string;
  supportedTypes: ("Image" | "Video" | "Audio")[];
  icon: string;
  search(query: string, category?: string): Promise<ProviderAsset[]>;
  isCustom?: boolean;
}

class ProviderRegistry {
  private providers: Map<string, CreatorProvider> = new Map();
  register(provider: CreatorProvider) {
    this.providers.set(provider.id, provider);
  }
  unregister(id: string) {
    this.providers.delete(id);
  }
  getProvider(id: string): CreatorProvider | undefined {
    return this.providers.get(id);
  }
  getAllProviders(): CreatorProvider[] {
    return Array.from(this.providers.values());
  }
}

export const registry = new ProviderRegistry();

// ---------------------------------------------------------
// Register Real API Providers
// ---------------------------------------------------------

// 1. Wikimedia Commons (Public Domain Media)
registry.register({
  id: "wikimedia",
  name: "Wikimedia Commons",
  type: "Historical Archives",
  description: "Public domain images, historical maps, and public media files.",
  supportedTypes: ["Image", "Video", "Audio"],
  icon: "BookOpen",
  async search(query: string): Promise<ProviderAsset[]> {
    if (!query) return [];
    try {
      const res = await fetch(`https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrnamespace=6&gsrlimit=15&prop=imageinfo&iiprop=url|extmeta|mime|size&format=json&origin=*`);
      const data = await res.json();
      if (!data.query || !data.query.pages) return [];
      
      return Object.values(data.query.pages).map((p: any) => {
        const info = p.imageinfo?.[0] || {};
        const mime = info.mime || "";
        let type: "Image" | "Video" | "Audio" = "Image";
        if (mime.startsWith("video/") || mime.includes("ogg")) type = "Video";
        if (mime.startsWith("audio/")) type = "Audio";
        
        return {
          id: `wikimedia-${p.pageid}`,
          name: p.title.replace('File:', ''),
          type,
          url: info.url || "",
          thumbnailUrl: info.url || "",
          category: "Wikimedia Archive",
          tags: [query, "wikimedia", type.toLowerCase()],
          providerId: "wikimedia",
          license: info.extmeta?.LicenseShortName?.value || "Public Domain",
          size: info.size ? (info.size / 1024 / 1024).toFixed(2) + " MB" : "Unknown",
          metadata: { format: mime }
        };
      }).filter(asset => asset.url);
    } catch (e) {
      console.error("Wikimedia search failed", e);
      return [];
    }
  }
});

// 2. Internet Archive (Public Domain / CC Media)
registry.register({
  id: "internet-archive",
  name: "Internet Archive",
  type: "Audio & SFX",
  description: "Millions of free books, movies, software, music, websites, and more.",
  supportedTypes: ["Image", "Video", "Audio"],
  icon: "Database",
  async search(query: string): Promise<ProviderAsset[]> {
    if (!query) return [];
    try {
      const res = await fetch(`https://archive.org/advancedsearch.php?q=${encodeURIComponent(query)}&fl[]=identifier,title,mediatype,format,size,licenseurl&output=json&rows=15&origin=*`);
      const data = await res.json();
      if (!data.response || !data.response.docs) return [];
      
      return data.response.docs.map((doc: any) => {
        let type: "Image" | "Video" | "Audio" = "Image";
        if (doc.mediatype === "movies") type = "Video";
        if (doc.mediatype === "audio" || doc.mediatype === "etree") type = "Audio";
        
        const formats = doc.format || [];
        let formatExt = "mp4";
        if (type === "Audio") formatExt = "mp3";
        if (type === "Image") formatExt = "jpg";
        
        return {
          id: `ia-${doc.identifier}`,
          name: doc.title || doc.identifier,
          type,
          url: `https://archive.org/download/${doc.identifier}/${doc.identifier}.${formatExt}`,
          thumbnailUrl: `https://archive.org/services/img/${doc.identifier}`,
          category: "Internet Archive",
          tags: [query, doc.mediatype || "media"],
          providerId: "internet-archive",
          license: "Archive / CC",
          size: "Varies",
          metadata: { format: formatExt }
        };
      });
    } catch (e) {
      console.error("Internet Archive search failed", e);
      return [];
    }
  }
});

// 3. OpenSearch Dummy (For external APIs that require user keys, we can just return empty until configured via Custom Providers)
// Removed all mock/pollinations providers to ensure 100% compliance with "No AI Generated Assets"
"""

with open('src/lib/providers.ts', 'w') as f:
    f.write(new_code)
