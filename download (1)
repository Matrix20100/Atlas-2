import os
import re

with open('src/components/SettingsTab.tsx', 'r') as f:
    code = f.read()

# Make sure SettingsTab imports registry
if 'import { registry }' not in code:
    code = code.replace('import { DbState, Settings, ProviderConfig } from "../types";', 'import { DbState, Settings, ProviderConfig } from "../types";\nimport { registry } from "../lib/providers";')

# Replace the state init for providers
init_replacement = """  // Merge registered providers with user settings
  const [providers, setProviders] = useState<ProviderConfig[]>(() => {
    const registered = registry.getAllProviders();
    const stored = db.settings.providers || [];
    return registered.map(p => {
      const existing = stored.find((s: any) => s.id === p.id);
      return existing || { id: p.id, name: p.name, enabled: true, quality: "high", targetFolder: p.type as string };
    });
  });"""

code = code.replace('  const [providers, setProviders] = useState<ProviderConfig[]>(db.settings.providers || []);', init_replacement)

with open('src/components/SettingsTab.tsx', 'w') as f:
    f.write(code)
