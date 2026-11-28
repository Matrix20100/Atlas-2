import os

with open('src/lib/providers.ts', 'r') as f:
    code = f.read()

old_schema = """export interface CreatorProvider {
  id: string;
  name: string;
  type: "Stock Media" | "Memes & GIFs" | "Historical Archives" | "Icons & SVGs" | "Audio & SFX" | "LUTs, Fonts & Templates";
  description: string;
  supportedTypes: ("Image" | "Video" | "Audio")[];
  icon: string;
  isCustom?: boolean;
  search: (query: string) => Promise<ProviderAsset[]>;
  download?: (assetId: string) => Promise<Blob>;
}"""

new_schema = """export interface CreatorProvider {
  id: string;
  name: string;
  type: "Stock Media" | "Memes & GIFs" | "Historical Archives" | "Icons & SVGs" | "Audio & SFX" | "LUTs, Fonts & Templates" | string;
  description: string;
  supportedTypes: ("Image" | "Video" | "Audio" | string)[];
  icon: string;
  isCustom?: boolean;
  websiteUrl?: string;
  apiEndpoint?: string;
  searchEndpoint?: string;
  downloadEndpoint?: string;
  authHeader?: string;
  priority?: number;
  categories?: string[];
  search: (query: string) => Promise<ProviderAsset[]>;
  download?: (assetId: string) => Promise<Blob>;
}"""

code = code.replace(old_schema, new_schema)

with open('src/lib/providers.ts', 'w') as f:
    f.write(code)
