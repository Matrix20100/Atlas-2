import React, { useState } from "react";
import { 
  Settings as SettingsIcon, ShieldAlert, Cpu, HardDrive, RefreshCw, 
  CheckCircle, Globe, ToggleLeft, ToggleRight, Folder, Sliders, ShieldCheck
} from "lucide-react";
import { DbState, Settings, ProviderConfig } from "../types";
import { registry } from "../lib/providers";
import { OllamaSettings } from "./OllamaSettings";


interface SettingsTabProps {
  db: DbState;
  onUpdateSettings: (newSettings: Settings) => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  db,
  onUpdateSettings
}) => {
  const [libraryPath, setLibraryPath] = useState(db.settings.libraryPath);
  const [downloadPath, setDownloadPath] = useState(db.settings.downloadPath);
  const [theme, setTheme] = useState(db.settings.theme);
  const [autoTag, setAutoTag] = useState(db.settings.autoTagOnImport);
  const [hashing, setHashing] = useState(db.settings.hashingEnabled);
  const [cacheSize, setCacheSize] = useState(db.settings.thumbnailCacheSize);
  const [concurrency, setConcurrency] = useState(db.settings.concurrencyLimit);
  
  // Pluggable providers local state
  // Merge registered providers with user settings
  const [providers, setProviders] = useState<ProviderConfig[]>(() => {
    const registered = registry.getAllProviders();
    const stored = db.settings.providers || [];
    return registered.map(p => {
      const existing = stored.find((s: any) => s.id === p.id);
      return existing || { id: p.id, name: p.name, enabled: true, quality: "high", targetFolder: p.type as string };
    });
  });
  const [isSaved, setIsSaved] = useState(false);

  // Toggle single provider
  const handleToggleProvider = (id: string) => {
    setProviders(prev => prev.map(p => {
      if (p.id === id) {
        return { ...p, enabled: !p.enabled };
      }
      return p;
    }));
  };

  // Change quality level
  const handleQualityChange = (id: string, quality: "standard" | "high" | "raw") => {
    setProviders(prev => prev.map(p => {
      if (p.id === id) {
        return { ...p, quality };
      }
      return p;
    }));
  };

  // Change target folder path
  const handleTargetFolderChange = (id: string, targetFolder: string) => {
    setProviders(prev => prev.map(p => {
      if (p.id === id) {
        return { ...p, targetFolder };
      }
      return p;
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      ...db.settings,
      libraryPath,
      downloadPath,
      theme,
      autoTagOnImport: autoTag,
      hashingEnabled: hashing,
      thumbnailCacheSize: cacheSize,
      concurrencyLimit: concurrency,
      providers, // Save fully modified provider mappings
      enabledProviders: providers.filter(p => p.enabled).map(p => p.id),
      providerOrder: db.settings.providerOrder,
      // Ollama config is owned and saved by <OllamaSettings> directly —
      // this form must not overwrite it with a stale snapshot.
      ollama: db.settings.ollama,
    });
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  return (
    <div className="space-y-6 animate-fadeIn" id="settings-workspace">
      
      {/* Settings Header Block */}
      <div className="bento-box rounded-2xl p-6">
        <div className="flex items-center gap-3">
          <SettingsIcon className="w-6 h-6 text-violet-400" />
          <div>
            <h1 className="text-xl font-display font-semibold text-zinc-100 uppercase tracking-wide">System & Pipeline Settings</h1>
            <p className="text-zinc-500 text-xs mt-1">Configure global indexing paths, model parameters, and target folder mapping overrides for our active providers.</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        
        {/* Left Bento: System Engine Settings (Span 5) */}
        <div className="xl:col-span-5 bento-box p-6 rounded-2xl space-y-6">
          <div className="flex items-center gap-2 pb-3 border-b border-white/5">
            <Cpu className="w-4.5 h-4.5 text-violet-400" />
            <h2 className="text-sm font-display font-semibold text-zinc-200 uppercase tracking-wider">Engine Configuration</h2>
          </div>

          <div className="space-y-4 text-xs font-sans">
            {/* Library Folders */}
            <div className="space-y-1.5">
              <label className="text-zinc-400 block font-mono text-[10px] tracking-wide uppercase">Workspace Library Root Directory</label>
              <input 
                type="text" 
                value={libraryPath}
                onChange={(e) => setLibraryPath(e.target.value)}
                className="w-full bg-[#080808] border border-white/5 rounded-lg p-2.5 text-zinc-300 focus:outline-none focus:border-violet-500 font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-zinc-400 block font-mono text-[10px] tracking-wide uppercase">Parallel Downloads Target Directory</label>
              <input 
                type="text" 
                value={downloadPath}
                onChange={(e) => setDownloadPath(e.target.value)}
                className="w-full bg-[#080808] border border-white/5 rounded-lg p-2.5 text-zinc-300 focus:outline-none focus:border-violet-500 font-mono"
              />
            </div>

            {/* Aesthetics & Models */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-zinc-400 block font-mono text-[10px] tracking-wide uppercase">Workspace Theme</label>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                  className="w-full bg-[#080808] border border-white/5 rounded-lg p-2.5 text-zinc-300 focus:outline-none cursor-pointer"
                >
                  <option value="Dark Slate">Bento Dark (Default)</option>
                  <option value="Cosmic Violet">Cosmic Violet</option>
                  <option value="Obsidian Pro">Obsidian Pro</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-zinc-400 block font-mono text-[10px] tracking-wide uppercase">AI Engine</label>
                <div className="w-full bg-[#080808] border border-white/5 rounded-lg p-2.5 text-zinc-400 text-xs">
                  Local Ollama model — configure below
                </div>
              </div>
            </div>

            {/* Cache Limits & Concurrencies */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-zinc-400 block font-mono text-[10px] tracking-wide uppercase">Thumbnail Cache</label>
                <select
                  value={cacheSize}
                  onChange={(e) => setCacheSize(e.target.value)}
                  className="w-full bg-[#080808] border border-white/5 rounded-lg p-2.5 text-zinc-300 focus:outline-none cursor-pointer"
                >
                  <option value="1 GB">1 GB</option>
                  <option value="5 GB">5 GB</option>
                  <option value="10 GB">10 GB</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-zinc-400 block font-mono text-[10px] tracking-wide uppercase">Concurrency Threads</label>
                <input 
                  type="number" 
                  min="1" 
                  max="8"
                  value={concurrency}
                  onChange={(e) => setConcurrency(Number(e.target.value))}
                  className="w-full bg-[#080808] border border-white/5 rounded-lg p-2.5 text-zinc-300 focus:outline-none font-mono"
                />
              </div>
            </div>

            {/* Boolean Switches */}
            <div className="space-y-3.5 pt-4 border-t border-white/5">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5 pr-4">
                  <span className="text-zinc-200 font-semibold block">Automatic AI Tagging</span>
                  <span className="text-zinc-500 text-[10px] block leading-normal">Query your local Ollama model during file importation to create and map automatic semantic category labels.</span>
                </div>
                <input 
                  type="checkbox"
                  checked={autoTag}
                  onChange={(e) => setAutoTag(e.target.checked)}
                  className="accent-violet-500 w-4 h-4 rounded cursor-pointer flex-shrink-0"
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5 pr-4">
                  <span className="text-zinc-200 font-semibold block">Unique Hash Checks</span>
                  <span className="text-zinc-500 text-[10px] block leading-normal">Generate SHA-256 fingerprint checks on import to prevent asset duplication across timelines.</span>
                </div>
                <input 
                  type="checkbox"
                  checked={hashing}
                  onChange={(e) => setHashing(e.target.checked)}
                  className="accent-violet-500 w-4 h-4 rounded cursor-pointer flex-shrink-0"
                />
              </div>
            </div>
          </div>

          <div className="bg-[#080808] p-3 rounded-xl border border-white/5 text-[10px] text-zinc-500 flex items-start gap-2 leading-relaxed">
            <ShieldAlert className="w-4 h-4 text-zinc-600 flex-shrink-0" />
            <span>Files are catalogued and cached in secure offline index directories inside Atlas sandbox. No private credentials or personal metadata is leaked.</span>
          </div>
        </div>

        {/* Right Bento: Pluggable Media Providers Registry (Span 7) */}
        <div className="xl:col-span-7 bento-box p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <div className="flex items-center gap-2">
              <Globe className="w-4.5 h-4.5 text-violet-400" />
              <h2 className="text-sm font-display font-semibold text-zinc-200 uppercase tracking-wider">Asset Provider Node Mappings</h2>
            </div>
            <span className="text-[10px] text-zinc-500 font-mono">10 MODULAR PROVIDERS PLUGGED</span>
          </div>

          <p className="text-zinc-400 text-xs font-sans leading-normal">
            Customize target folders and resolution defaults for each indexer node. When assets are downloaded from a specific source, Atlas automatically places them in the configured subdirectory.
          </p>

          <div className="space-y-3.5 max-h-[460px] overflow-y-auto pr-1">
            {providers.map((p) => (
              <div 
                key={p.id}
                className={`p-3.5 rounded-xl border transition-all ${
                  p.enabled 
                    ? "bg-[#0b0b0b] border-white/5 hover:border-violet-500/25" 
                    : "bg-[#0b0b0b]/30 border-white/5 opacity-50"
                }`}
              >
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  {/* Title & Enabled switch */}
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleToggleProvider(p.id)}
                      className="text-violet-400 hover:text-violet-300 flex-shrink-0 cursor-pointer"
                    >
                      {p.enabled ? (
                        <ToggleRight className="w-6 h-6 text-emerald-400" />
                      ) : (
                        <ToggleLeft className="w-6 h-6 text-zinc-600" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-zinc-200 truncate">{p.name}</h4>
                      <span className="text-[10px] text-zinc-500 font-mono">NODE ID: {p.id}</span>
                    </div>
                  </div>

                  {/* Quality Selector & Custom Folder Fields */}
                  <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                    <div className="flex items-center gap-1.5 bg-[#080808] border border-white/5 rounded-lg px-2.5 py-1 text-[11px]">
                      <Sliders className="w-3.5 h-3.5 text-zinc-500" />
                      <select
                        value={p.quality}
                        onChange={(e) => handleQualityChange(p.id, e.target.value as any)}
                        disabled={!p.enabled}
                        className="bg-transparent text-zinc-300 focus:outline-none cursor-pointer"
                      >
                        <option value="standard">Standard</option>
                        <option value="high">High Definition</option>
                        <option value="raw">Raw / Master</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-1.5 bg-[#080808] border border-white/5 rounded-lg px-2.5 py-1 text-[11px] flex-1 sm:flex-initial">
                      <Folder className="w-3.5 h-3.5 text-zinc-500" />
                      <span className="text-zinc-600 font-mono">/</span>
                      <input
                        type="text"
                        value={p.targetFolder}
                        onChange={(e) => handleTargetFolderChange(p.id, e.target.value)}
                        disabled={!p.enabled}
                        placeholder="target folder"
                        className="bg-transparent text-zinc-300 focus:outline-none font-mono placeholder-zinc-700 w-24"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Action Trigger Block */}
          <div className="pt-4 border-t border-white/5 flex flex-col sm:flex-row justify-between items-center gap-4">
            <span className="text-[10px] text-zinc-500 font-mono flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-500" /> Live provider cluster online.
            </span>
            <button
              type="submit"
              className="bg-violet-600 hover:bg-violet-500 text-white font-semibold text-xs px-6 py-2.5 rounded-xl transition-all shadow-md cursor-pointer flex items-center justify-center gap-1.5"
            >
              {isSaved ? (
                <>
                  <CheckCircle className="w-4 h-4 text-emerald-300" /> Configuration Saved!
                </>
              ) : (
                "Save Configuration"
              )}
            </button>
          </div>
        </div>

      </form>

      <OllamaSettings dbSettings={db.settings} onUpdate={onUpdateSettings} />
    </div>
  );
};
