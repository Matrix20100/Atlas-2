import React, { useState, useEffect } from "react";
import { 
  Database, RefreshCw, Download, Trash2, CheckCircle, AlertCircle, PlayCircle, HardDrive 
} from "lucide-react";
import { Settings } from "../types";

export const OllamaSettings: React.FC<{ dbSettings: Settings, onUpdate: (settings: Settings) => void }> = ({ dbSettings, onUpdate }) => {
  const [ollamaState, setOllamaState] = useState<{installed: boolean, running: boolean, version: string, tags: any[]}>({
    installed: false, running: false, version: "", tags: []
  });
  const [loading, setLoading] = useState(true);
  const [pulling, setPulling] = useState("");
  const [pullProgress, setPullProgress] = useState("");
  
  const [newModelName, setNewModelName] = useState("");

  const fetchOllamaState = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ollama/check");
      const data = await res.json();
      setOllamaState({
        installed: data.installed || false,
        running: data.running || false,
        version: data.version || "",
        tags: data.tags || []
      });
      
      // Auto onboarding: if running and no models, suggest pulling one
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOllamaState();
  }, []);

  const handlePullModel = async (modelName: string) => {
    if (!modelName.trim()) return;
    setPulling(modelName);
    setPullProgress("Starting pull...");
    try {
      const res = await fetch("/api/ollama/pull", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: modelName })
      });
      
      if (!res.ok && !res.body) throw new Error(`HTTP ${res.status}`);
      if (!res.body) throw new Error("No response body");
      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");

      // Ollama streams NDJSON. A line can be split across chunks, so keep the
      // unfinished tail in a buffer. An {"error": ...} line means the pull failed.
      let buffer = "";
      let pullError = "";
      let sawSuccess = false;
      const handleLine = (line: string) => {
        if (!line.trim()) return;
        try {
          const data = JSON.parse(line);
          if (data.error) { pullError = data.error; return; }
          if (data.status === "success") sawSuccess = true;
          if (data.status) {
            const pct = data.total ? ` ${Math.round(((data.completed || 0) / data.total) * 100)}%` : "";
            setPullProgress(`${data.status}${pct}`);
          }
        } catch (e) {}
      };
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        lines.forEach(handleLine);
      }
      handleLine(buffer + decoder.decode());
      if (pullError) throw new Error(pullError);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      if (!sawSuccess) throw new Error("Pull ended before Ollama reported success.");
      setPullProgress("Completed!");
      setNewModelName("");
      setTimeout(() => {
         setPulling("");
         fetchOllamaState();
      }, 1000);
    } catch (e: any) {
      setPullProgress("Error: " + e.message);
      setTimeout(() => setPulling(""), 3000);
    }
  };

  const handleDeleteModel = async (modelName: string) => {
    if (!window.confirm(`Delete ${modelName}?`)) return;
    try {
      await fetch("/api/ollama/delete", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: modelName })
      });
      fetchOllamaState();
    } catch (e) {
      console.error(e);
    }
  };
  
  const updateModelAssignment = (task: string, model: string) => {
    onUpdate({
      ...dbSettings,
      ollama: {
        ...(dbSettings.ollama || { enabled: true, baseUrl: "http://127.0.0.1:11434" }),
        [task]: model
      }
    });
  };

  if (loading) return <div className="p-6 text-zinc-400 text-xs flex items-center gap-2"><RefreshCw className="animate-spin w-4 h-4"/> Detecting local Ollama installation...</div>;

  return (
    <div className="bento-box rounded-2xl p-6 mt-6 space-y-6">
      <div className="flex items-center justify-between border-b border-white/5 pb-3">
        <div className="flex items-center gap-2">
          <Database className="w-5 h-5 text-violet-400" />
          <h2 className="text-sm font-display font-semibold text-zinc-200 uppercase tracking-wider">Local AI Models (Ollama)</h2>
        </div>
        <button type="button" onClick={fetchOllamaState} className="text-zinc-500 hover:text-zinc-300">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {!ollamaState.installed ? (
        <div className="bg-red-950/30 border border-red-900/50 p-4 rounded-xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-red-400 font-semibold text-sm">Ollama is not installed</h3>
            <p className="text-zinc-400 text-xs mt-1">We could not detect Ollama on your system. Please install Ollama from ollama.com to use local AI features, then restart this application.</p>
          </div>
        </div>
      ) : !ollamaState.running ? (
        <div className="bg-amber-950/30 border border-amber-900/50 p-4 rounded-xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-amber-400 font-semibold text-sm">Ollama is installed but not running</h3>
            <p className="text-zinc-400 text-xs mt-1">Version {ollamaState.version} detected. Please start the Ollama application or run <code className="bg-black px-1 py-0.5 rounded">ollama serve</code> in your terminal.</p>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-emerald-950/20 border border-emerald-900/30 px-3 py-2 rounded-lg flex items-center gap-2 text-xs">
            <CheckCircle className="w-4 h-4 text-emerald-500" />
            <span className="text-emerald-400 font-medium">Ollama is active</span>
            <span className="text-zinc-500">({ollamaState.version})</span>
          </div>

          {/* Model Assignments */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-zinc-400 block font-mono text-[10px] tracking-wide uppercase">Default Model</label>
              <select 
                value={(dbSettings.ollama as any)?.model || ""} 
                onChange={e => updateModelAssignment("model", e.target.value)}
                className="w-full bg-[#080808] border border-white/5 rounded-lg p-2.5 text-zinc-300 focus:outline-none focus:border-violet-500 text-xs"
              >
                <option value="">-- Select Default --</option>
                {ollamaState.tags.map((t: any) => <option key={t.name} value={t.name}>{t.name}</option>)}
              </select>
            </div>
            
            <div className="space-y-1.5">
              <label className="text-zinc-400 block font-mono text-[10px] tracking-wide uppercase">Style DNA Model (Optional)</label>
              <select 
                value={(dbSettings.ollama as any)?.styleDnaModel || ""} 
                onChange={e => updateModelAssignment("styleDnaModel", e.target.value)}
                className="w-full bg-[#080808] border border-white/5 rounded-lg p-2.5 text-zinc-300 focus:outline-none focus:border-violet-500 text-xs"
              >
                <option value="">-- Use Default --</option>
                {ollamaState.tags.map((t: any) => <option key={t.name} value={t.name}>{t.name}</option>)}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-zinc-400 block font-mono text-[10px] tracking-wide uppercase">Asset Search Model (Optional)</label>
              <select 
                value={(dbSettings.ollama as any)?.searchModel || ""} 
                onChange={e => updateModelAssignment("searchModel", e.target.value)}
                className="w-full bg-[#080808] border border-white/5 rounded-lg p-2.5 text-zinc-300 focus:outline-none focus:border-violet-500 text-xs"
              >
                <option value="">-- Use Default --</option>
                {ollamaState.tags.map((t: any) => <option key={t.name} value={t.name}>{t.name}</option>)}
              </select>
            </div>
            
            <div className="space-y-1.5">
              <label className="text-zinc-400 block font-mono text-[10px] tracking-wide uppercase">OCR & Analysis Model (Optional)</label>
              <select 
                value={(dbSettings.ollama as any)?.ocrModel || ""} 
                onChange={e => updateModelAssignment("ocrModel", e.target.value)}
                className="w-full bg-[#080808] border border-white/5 rounded-lg p-2.5 text-zinc-300 focus:outline-none focus:border-violet-500 text-xs"
              >
                <option value="">-- Use Default --</option>
                {ollamaState.tags.map((t: any) => <option key={t.name} value={t.name}>{t.name}</option>)}
              </select>
            </div>
          </div>

          {/* Download New Models */}
          <div className="pt-4 border-t border-white/5">
            <h3 className="text-xs font-semibold text-zinc-300 mb-3">Install Models</h3>
            
            {ollamaState.tags.length === 0 && (
              <div className="mb-4 bg-violet-950/20 border border-violet-900/30 p-3 rounded-lg">
                <p className="text-violet-300 text-xs mb-2">You don't have any models installed yet. We recommend starting with a small, fast model:</p>
                <div className="flex gap-2">
                  <button type="button" onClick={() => handlePullModel("qwen2.5:0.5b")} className="bg-violet-600 hover:bg-violet-500 text-white px-3 py-1.5 rounded-md text-[10px] font-semibold">Install Qwen2.5 (Fast)</button>
                  <button type="button" onClick={() => handlePullModel("llama3.2")} className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-3 py-1.5 rounded-md text-[10px] font-semibold">Install Llama3.2 (Powerful)</button>
                </div>
              </div>
            )}
            
            <div className="flex items-center gap-2">
              <input 
                type="text" 
                value={newModelName}
                onChange={e => setNewModelName(e.target.value)}
                placeholder="e.g. gemma2, llama3, mistral"
                className="bg-[#080808] border border-white/5 rounded-lg px-3 py-2 text-xs text-zinc-300 focus:outline-none focus:border-violet-500 font-mono w-64"
              />
              <button 
                type="button"
                onClick={() => handlePullModel(newModelName)}
                disabled={!!pulling || !newModelName.trim()}
                className="bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed text-zinc-300 px-4 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> Pull
              </button>
            </div>
            
            {pulling && (
              <div className="mt-3 bg-zinc-900 border border-zinc-800 p-3 rounded-lg">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-zinc-300 font-mono">Pulling {pulling}...</span>
                  <span className="text-violet-400">{pullProgress}</span>
                </div>
              </div>
            )}
          </div>

          {/* Installed Models List */}
          <div className="pt-4 border-t border-white/5">
            <h3 className="text-xs font-semibold text-zinc-300 mb-3">Installed Models ({ollamaState.tags.length})</h3>
            
            <div className="space-y-2 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
              {ollamaState.tags.map((tag: any) => (
                <div key={tag.name} className="flex items-center justify-between bg-[#0a0a0a] border border-white/5 p-3 rounded-lg">
                  <div className="flex items-center gap-3">
                    <HardDrive className="w-4 h-4 text-zinc-500" />
                    <div>
                      <div className="text-xs font-semibold text-zinc-200">{tag.name}</div>
                      <div className="text-[10px] text-zinc-500 flex gap-2 mt-0.5">
                        <span>Size: {(tag.size / 1024 / 1024 / 1024).toFixed(2)} GB</span>
                        <span>Family: {tag.details?.family || "unknown"}</span>
                        {tag.details?.parameter_size && <span>Params: {tag.details.parameter_size}</span>}
                        {tag.details?.quantization_level && <span>Quant: {tag.details.quantization_level}</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      type="button" 
                      onClick={() => alert('Testing ' + tag.name + '... (Mock)')}
                      className="text-zinc-400 hover:text-violet-400 bg-zinc-900 hover:bg-zinc-800 p-1.5 rounded-md transition-colors"
                      title="Test Model"
                    >
                      <PlayCircle className="w-3.5 h-3.5" />
                    </button>
                    <button 
                      type="button" 
                      onClick={() => handleDeleteModel(tag.name)}
                      className="text-zinc-400 hover:text-red-400 bg-zinc-900 hover:bg-zinc-800 p-1.5 rounded-md transition-colors"
                      title="Delete Model"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
          
        </div>
      )}
    </div>
  );
};
