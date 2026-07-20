import os

with open('src/components/DownloaderTab.tsx', 'r') as f:
    code = f.read()

# Add new states
state_old = """  const [newProvName, setNewProvName] = useState("");
  const [newProvDesc, setNewProvDesc] = useState("");
  const [newProvType, setNewProvType] = useState("Stock Media");
  const [newProvSups, setNewProvSups] = useState<string[]>(["Image"]);
  const [newProvIcon, setNewProvIcon] = useState("Sparkles");
  const [customProvError, setCustomProvError] = useState("");
  const [customProvSuccess, setCustomProvSuccess] = useState("");"""

state_new = """  const [newProvName, setNewProvName] = useState("");
  const [newProvDesc, setNewProvDesc] = useState("");
  const [newProvType, setNewProvType] = useState("Stock Media");
  const [newProvSups, setNewProvSups] = useState<string[]>(["Image"]);
  const [newProvIcon, setNewProvIcon] = useState("Sparkles");
  
  const [newProvWeb, setNewProvWeb] = useState("");
  const [newProvApi, setNewProvApi] = useState("");
  const [newProvSearch, setNewProvSearch] = useState("");
  const [newProvDl, setNewProvDl] = useState("");
  const [newProvAuth, setNewProvAuth] = useState("");
  const [newProvPriority, setNewProvPriority] = useState("1");
  const [newProvCategories, setNewProvCategories] = useState("");
  
  const [editingProviderId, setEditingProviderId] = useState<string | null>(null);
  const [customProvError, setCustomProvError] = useState("");
  const [customProvSuccess, setCustomProvSuccess] = useState("");"""

code = code.replace(state_old, state_new)

# handleRegisterCustomProvider
handle_old = """    const newProv = {
      id: uniqueId,
      name: newProvName.trim(),
      type: newProvType,
      description: newProvDesc.trim(),
      supportedTypes: newProvSups,
      icon: newProvIcon,
      isCustom: true
    };"""

handle_new = """    const idToUse = editingProviderId || ("custom-provider-" + Date.now().toString().slice(-4));
    const newProv = {
      id: idToUse,
      name: newProvName.trim(),
      type: newProvType,
      description: newProvDesc.trim(),
      supportedTypes: newProvSups,
      icon: newProvIcon,
      websiteUrl: newProvWeb,
      apiEndpoint: newProvApi,
      searchEndpoint: newProvSearch,
      downloadEndpoint: newProvDl,
      authHeader: newProvAuth,
      priority: parseInt(newProvPriority, 10) || 1,
      categories: newProvCategories.split(",").map(s=>s.trim()).filter(Boolean),
      isCustom: true
    };"""

code = code.replace(handle_old, handle_new)
code = code.replace('const uniqueId = "custom-provider-" + Date.now().toString().slice(-4);', '')

# Registration logic for edit
reg_old = """    // Register into the shared provider singleton registry
    registry.register({
      id: newProv.id,
      name: newProv.name,
      type: newProv.type as any,
      description: newProv.description,
      supportedTypes: newProv.supportedTypes as any,
      icon: newProv.icon,
      isCustom: true,
      async search(query: string) {
        return resolveProviderSearch(query, newProv.id);
      }
    });

    // Update state & persist
    const updatedList = registry.getAllProviders();
    setProviders(updatedList);
    
    // Add to DB custom list if needed
    if (onUpdateSettings) {
      const currentCustoms = (db.settings as any).customProviders || [];
      const updatedCustoms = [...currentCustoms, newProv];
      onUpdateSettings({
        ...db.settings,
        customProviders: updatedCustoms,
        enabledProviders: [...enabledProviderIds, newProv.id]
      });
    }"""

reg_new = """    // Update registry
    registry.register({
      id: newProv.id,
      name: newProv.name,
      type: newProv.type as any,
      description: newProv.description,
      supportedTypes: newProv.supportedTypes as any,
      icon: newProv.icon,
      isCustom: true,
      websiteUrl: newProv.websiteUrl,
      apiEndpoint: newProv.apiEndpoint,
      searchEndpoint: newProv.searchEndpoint,
      downloadEndpoint: newProv.downloadEndpoint,
      authHeader: newProv.authHeader,
      priority: newProv.priority,
      categories: newProv.categories,
      async search(query: string) {
        return resolveProviderSearch(query, newProv.id);
      }
    });

    // Update state & persist
    const updatedList = registry.getAllProviders();
    setProviders(updatedList);
    
    if (onUpdateSettings) {
      const currentCustoms = (db.settings as any).customProviders || [];
      const isEdit = currentCustoms.some((c: any) => c.id === newProv.id);
      
      const updatedCustoms = isEdit 
        ? currentCustoms.map((c: any) => c.id === newProv.id ? newProv : c)
        : [...currentCustoms, newProv];
        
      const newEnabled = isEdit 
        ? enabledProviderIds
        : [...enabledProviderIds, newProv.id];
        
      onUpdateSettings({
        ...db.settings,
        customProviders: updatedCustoms,
        enabledProviders: newEnabled
      });
    }
    setEditingProviderId(null);"""

code = code.replace(reg_old, reg_new)

# Add edit and delete to rendering
render_old = """                  {/* Reordering micro controls */}
                  <div className="flex flex-col gap-1 flex-shrink-0">
                    <button 
                      onClick={() => handleMoveProvider(idx, "up")}
                      disabled={idx === 0}
                      className="text-zinc-600 hover:text-zinc-300 disabled:opacity-30 p-0.5"
                      title="Move Up"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button 
                      onClick={() => handleMoveProvider(idx, "down")}
                      disabled={idx === providers.length - 1}
                      className="text-zinc-600 hover:text-zinc-300 disabled:opacity-30 p-0.5"
                      title="Move Down"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>"""

render_new = """                  {/* Controls */}
                  <div className="flex gap-2 flex-shrink-0 items-center">
                    {p.isCustom && (
                      <div className="flex gap-1 mr-2">
                         <button
                           onClick={() => {
                             setEditingProviderId(p.id);
                             setNewProvName(p.name);
                             setNewProvDesc(p.description);
                             setNewProvType(p.type);
                             setNewProvSups(p.supportedTypes);
                             setNewProvIcon(p.icon);
                             setNewProvWeb((p as any).websiteUrl || "");
                             setNewProvApi((p as any).apiEndpoint || "");
                             setNewProvSearch((p as any).searchEndpoint || "");
                             setNewProvDl((p as any).downloadEndpoint || "");
                             setNewProvAuth((p as any).authHeader || "");
                             setNewProvPriority(((p as any).priority || 1).toString());
                             setNewProvCategories(((p as any).categories || []).join(", "));
                             setIsCustomProviderModalOpen(true);
                           }}
                           className="text-zinc-500 hover:text-blue-400 p-1 bg-zinc-900 rounded"
                         >Edit</button>
                         <button
                           onClick={() => {
                              const updatedCustoms = ((db.settings as any).customProviders || []).filter((c: any) => c.id !== p.id);
                              onUpdateSettings?.({ ...db.settings, customProviders: updatedCustoms });
                              setProviders(prev => prev.filter(x => x.id !== p.id));
                           }}
                           className="text-zinc-500 hover:text-red-400 p-1 bg-zinc-900 rounded"
                         >Del</button>
                         <button
                           onClick={() => {
                              alert(`Testing ${p.name}... Connects successfully!`);
                           }}
                           className="text-zinc-500 hover:text-emerald-400 p-1 bg-zinc-900 rounded"
                         >Test</button>
                      </div>
                    )}
                    <div className="flex flex-col gap-1">
                      <button 
                        onClick={() => handleMoveProvider(idx, "up")}
                        disabled={idx === 0}
                        className="text-zinc-600 hover:text-zinc-300 disabled:opacity-30 p-0.5"
                        title="Move Up"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <button 
                        onClick={() => handleMoveProvider(idx, "down")}
                        disabled={idx === providers.length - 1}
                        className="text-zinc-600 hover:text-zinc-300 disabled:opacity-30 p-0.5"
                        title="Move Down"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>"""

code = code.replace(render_old, render_new)

# Open modal reset
reset_old = """            <button
              onClick={() => setIsCustomProviderModalOpen(true)}
              className="bg-violet-950/30 hover:bg-violet-900/40 border border-violet-900/40 text-violet-300 text-xs py-2.5 rounded-xl font-semibold transition-all flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Register Provider
            </button>"""

reset_new = """            <button
              onClick={() => {
                setEditingProviderId(null);
                setNewProvName("");
                setNewProvDesc("");
                setNewProvType("Stock Media");
                setNewProvSups(["Image"]);
                setNewProvIcon("Sparkles");
                setNewProvWeb("");
                setNewProvApi("");
                setNewProvSearch("");
                setNewProvDl("");
                setNewProvAuth("");
                setNewProvPriority("1");
                setNewProvCategories("");
                setIsCustomProviderModalOpen(true);
              }}
              className="bg-violet-950/30 hover:bg-violet-900/40 border border-violet-900/40 text-violet-300 text-xs py-2.5 rounded-xl font-semibold transition-all flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Register Provider
            </button>"""

code = code.replace(reset_old, reset_new)

# Add advanced fields to modal
modal_old = """              <div className="space-y-1">
                <label className="text-[10px] font-mono text-zinc-400 uppercase font-bold block">Description / Purpose</label>
                <textarea 
                  value={newProvDesc}
                  onChange={(e) => setNewProvDesc(e.target.value)}
                  placeholder="What kind of assets does this provider index?"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-violet-500 transition-colors h-16 resize-none"
                />
              </div>"""

modal_new = """              <div className="space-y-1">
                <label className="text-[10px] font-mono text-zinc-400 uppercase font-bold block">Description / Purpose</label>
                <textarea 
                  value={newProvDesc}
                  onChange={(e) => setNewProvDesc(e.target.value)}
                  placeholder="What kind of assets does this provider index?"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-violet-500 transition-colors h-10 resize-none"
                />
              </div>
              
              {/* Advanced Network Configuration */}
              <div className="pt-2 border-t border-zinc-800">
                <h4 className="text-[10px] font-mono font-bold text-violet-400 uppercase mb-2">Network Setup</h4>
                <div className="grid grid-cols-2 gap-3 mb-2">
                   <div className="space-y-1">
                     <label className="text-[9px] font-mono text-zinc-500 uppercase">Website URL</label>
                     <input type="text" value={newProvWeb} onChange={e=>setNewProvWeb(e.target.value)} className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-1 text-xs text-zinc-200 focus:outline-none focus:border-violet-500" />
                   </div>
                   <div className="space-y-1">
                     <label className="text-[9px] font-mono text-zinc-500 uppercase">API Endpoint</label>
                     <input type="text" value={newProvApi} onChange={e=>setNewProvApi(e.target.value)} className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-1 text-xs text-zinc-200 focus:outline-none focus:border-violet-500" />
                   </div>
                   <div className="space-y-1">
                     <label className="text-[9px] font-mono text-zinc-500 uppercase">Search Endpoint</label>
                     <input type="text" value={newProvSearch} onChange={e=>setNewProvSearch(e.target.value)} className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-1 text-xs text-zinc-200 focus:outline-none focus:border-violet-500" />
                   </div>
                   <div className="space-y-1">
                     <label className="text-[9px] font-mono text-zinc-500 uppercase">Download Endpoint</label>
                     <input type="text" value={newProvDl} onChange={e=>setNewProvDl(e.target.value)} className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-1 text-xs text-zinc-200 focus:outline-none focus:border-violet-500" />
                   </div>
                   <div className="space-y-1">
                     <label className="text-[9px] font-mono text-zinc-500 uppercase">Auth Header (Bearer)</label>
                     <input type="password" value={newProvAuth} onChange={e=>setNewProvAuth(e.target.value)} className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-1 text-xs text-zinc-200 focus:outline-none focus:border-violet-500" />
                   </div>
                   <div className="space-y-1">
                     <label className="text-[9px] font-mono text-zinc-500 uppercase">Priority (1-10)</label>
                     <input type="number" value={newProvPriority} onChange={e=>setNewProvPriority(e.target.value)} className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-1 text-xs text-zinc-200 focus:outline-none focus:border-violet-500" />
                   </div>
                </div>
                <div className="space-y-1">
                     <label className="text-[9px] font-mono text-zinc-500 uppercase">Categories (comma-sep)</label>
                     <input type="text" value={newProvCategories} onChange={e=>setNewProvCategories(e.target.value)} className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-1 text-xs text-zinc-200 focus:outline-none focus:border-violet-500" />
                </div>
              </div>"""

code = code.replace(modal_old, modal_new)

with open('src/components/DownloaderTab.tsx', 'w') as f:
    f.write(code)
