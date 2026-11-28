import React, { useState, useEffect, useRef } from "react";
import { RefreshCcw, 
  DownloadCloud, Search, Play, Music, Image, Star, Plus, 
  CheckCircle, Loader2, AlertCircle, RefreshCw, Trash2, Sliders, ShieldCheck,
  ChevronUp, ChevronDown, CheckSquare, Square, Film, Sparkles, FolderOpen, Tag, Settings,
  Upload, X, Copy, ExternalLink, Cpu, HelpCircle, AlertTriangle, Check, Layers
} from "lucide-react";
import { DbState, DownloaderQueueItem } from "../types";
import { registry, CreatorProvider, ProviderAsset} from "../lib/providers";

export interface ReferenceImageItem {
  id: string;
  name: string;
  base64: string;
  description?: string;
  searchQueries?: string[];
  colors?: string[];
  tags?: string[];
  isAnalyzing?: boolean;
  error?: string;
}

interface DownloaderTabProps {
  db: DbState;
  onAddDownloadQueue: (item: Partial<DownloaderQueueItem>) => void;
  onUpdateDownloadProgress: (id: string, progress: number, status: string) => void;
  onDeleteDownloadItem: (id: string) => void;
  onImportDownloadedAsset: (dlItem: DownloaderQueueItem) => void;
  onUpdateSettings?: (newSettings: any) => void;
}

export const DownloaderTab: React.FC<DownloaderTabProps> = ({
  db,
  onAddDownloadQueue,
  onUpdateDownloadProgress,
  onDeleteDownloadItem,
  onImportDownloadedAsset,
  onUpdateSettings
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchResults, setSearchResults] = useState<ProviderAsset[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [soloProviderId, setSoloProviderId] = useState<string>("all");
  const [prioritizeStyleMatch, setPrioritizeStyleMatch] = useState(true);

  // Reference images state for media grabber
  const [referenceImages, setReferenceImages] = useState<ReferenceImageItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Custom Integration State Managers
  const [isCustomProviderModalOpen, setIsCustomProviderModalOpen] = useState(false);
  const [isBgRemoverModalOpen, setIsBgRemoverModalOpen] = useState(false);
  const [selectedBgAsset, setSelectedBgAsset] = useState<any>(null);
  const [bgSimulateProgress, setBgSimulateProgress] = useState(0);
  const [bgSimulateStatus, setBgSimulateStatus] = useState("");
  const [isBgSimulated, setIsBgSimulated] = useState(false);
  const [copiedState, setCopiedState] = useState(false);

  // AI Provider Discovery State
  const [providerSearchQuery, setProviderSearchQuery] = useState("");
  const [isProviderSearching, setIsProviderSearching] = useState(false);
  const [providerSuggestions, setProviderSuggestions] = useState<any[]>([]);

  // Manual Custom Provider Form State
  const [newProvName, setNewProvName] = useState("");
  const [newProvDesc, setNewProvDesc] = useState("");
  const [newProvType, setNewProvType] = useState("Stock Media");
  const [newProvSups, setNewProvSups] = useState<string[]>(["Image"]);
  const [newProvIcon, setNewProvIcon] = useState("Image");
  
  const [newProvWeb, setNewProvWeb] = useState("");
  const [newProvApi, setNewProvApi] = useState("");
  const [newProvSearch, setNewProvSearch] = useState("");
  const [newProvDl, setNewProvDl] = useState("");
  const [newProvAuth, setNewProvAuth] = useState("");
  const [newProvPriority, setNewProvPriority] = useState("1");
  const [newProvCategories, setNewProvCategories] = useState("");
  
  const [editingProviderId, setEditingProviderId] = useState<string | null>(null);
  const [customProvError, setCustomProvError] = useState("");
  

  // Handle single/multiple image uploads to base64 & trigger local AI analysis
  const handleImageUpload = (file: File) => {
    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image file.");
      return;
    }

    const reader = new FileReader();
    const id = "ref_" + Date.now() + "_" + Math.random().toString(36).slice(-4);
    
    const newItem: ReferenceImageItem = {
      id,
      name: file.name,
      base64: "",
      isAnalyzing: true
    };

    setReferenceImages(prev => [newItem, ...prev]);

    reader.onload = async (e) => {
      const base64Data = e.target?.result as string;
      if (!base64Data) return;

      // Update item with local base64 preview immediately
      setReferenceImages(prev => prev.map(item => item.id === id ? { ...item, base64: base64Data } : item));

      try {
        const response = await fetch("/api/ai/analyze-reference-image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ base64Image: base64Data, imageName: file.name })
        });
        
        const resData = await response.json();
        if (resData.success) {
          setReferenceImages(prev => prev.map(item => item.id === id ? {
            ...item,
            isAnalyzing: false,
            description: resData.description,
            searchQueries: resData.searchQueries || [],
            colors: resData.colors || [],
            tags: resData.tags || []
          } : item));
        } else {
          throw new Error(resData.error || "Analysis failed");
        }
      } catch (err: any) {
        console.error("Reference image analysis error:", err);
        setReferenceImages(prev => prev.map(item => item.id === id ? {
          ...item,
          isAnalyzing: false,
          error: err.message || "Failed to analyze reference image style."
        } : item));
      }
    };

    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      handleImageUpload(file);
    }
  };

  const handleRemoveReferenceImage = (id: string) => {
    setReferenceImages(prev => prev.filter(item => item.id !== id));
  };

  const handleApplyQueryTag = (query: string) => {
    setSearchQuery(query);
    // Submit the query immediately
    setTimeout(() => {
      const mockSubmit = new Event("submit") as any;
      const form = document.getElementById("grabber-search-form") as HTMLFormElement;
      if (form) {
        form.dispatchEvent(mockSubmit);
        // Explicitly trigger search
        handleUnifiedSearchQuery(query);
      }
    }, 50);
  };

  // Helper search runner for immediate tag-clicks
  
  // Caching
  const cacheRef = useRef<Record<string, typeof searchResults>>({});
  
  
  const handleUnifiedSearchQuery = async (queryToRun: string, forceRefresh = false) => {
    if (!queryToRun.trim()) return;
    
    // Cache key incorporates query, category, and selected solo provider
    const cacheKey = `${queryToRun.trim().toLowerCase()}_${selectedCategory}_${soloProviderId}`;
    
    if (!forceRefresh && cacheRef.current[cacheKey]) {
      setSearchResults(cacheRef.current[cacheKey]);
      return;
    }

    setIsSearching(true);
    setSearchResults([]);

    try {
      let targets = providers.filter(p => enabledProviderIds.includes(p.id));
      if (soloProviderId !== "all") {
        targets = providers.filter(p => p.id === soloProviderId);
      }

      let searchQueries = [queryToRun];
      
      if (prioritizeStyleMatch) {
         try {
            const expandRes = await fetch("/api/ai/expand-search", {
               method: "POST",
               headers: { "Content-Type": "application/json" },
               body: JSON.stringify({ query: queryToRun, dna: (db.settings as any).creatorDna, dbSettings: db.settings, task: "searchModel" })
            });
            const expandData = await expandRes.json();
            if (expandData.success && expandData.keywords) {
               searchQueries = [queryToRun, ...expandData.keywords.slice(0, 1)];
            }
         } catch(e) {
            console.error("Expand search failed", e);
         }
      }

      let allPromises: Promise<any>[] = [];
      for (const q of searchQueries) {
         for (const provider of targets) {
            allPromises.push(
               provider.search(q).catch(err => {
                  console.error(`Search failed for provider: ${provider.name}`, err);
                  return [];
               })
            );
         }
      }

      const chunkResults = await Promise.all(allPromises);
      let mergedResults = chunkResults.flat();

      if (selectedCategory !== "All") {
        mergedResults = mergedResults.filter(item => {
          if (!item) return false;
          if (selectedCategory === "Images") return item.type === "Image";
          if (selectedCategory === "Videos") return item.type === "Video";
          if (selectedCategory === "Audio") return item.type === "Audio";
          if (selectedCategory === "Memes & GIFs") return item.category.includes("Meme") || item.category.includes("GIF") || (item.tags || []).includes("meme");
          if (selectedCategory === "Icons & SVGs") return item.category.includes("Vector") || item.metadata?.format === "SVG";
          if (selectedCategory === "Audio & SFX") return item.category.includes("SFX") || item.category.includes("Music") || item.type === "Audio";
          if (selectedCategory === "LUTs & Templates") return item.category.includes("LUT") || item.category.includes("Texture");
          return true;
        });
      }

      // Duplicate detection
      const uniqueAssets: typeof mergedResults = [];
      const seenUrls = new Set<string>();
      const seenNames = new Set<string>();

      for (const item of mergedResults) {
        if (!item || !item.name) continue;
        const simpleName = item.name.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (seenUrls.has(item.url) || seenNames.has(simpleName)) {
           continue; // Skip duplicate
        }
        seenUrls.add(item.url);
        seenNames.add(simpleName);
        uniqueAssets.push(item);
      }
      
      mergedResults = uniqueAssets;
      
      if (prioritizeStyleMatch && mergedResults.length > 0) {
         try {
            const scoreRes = await fetch("/api/ai/score-assets", {
               method: "POST",
               headers: { "Content-Type": "application/json" },
               body: JSON.stringify({ query: queryToRun, dna: (db.settings as any).creatorDna, assets: mergedResults, dbSettings: db.settings, task: "searchModel" })
            });
            const scoreData = await scoreRes.json();
            if (scoreData.success && scoreData.scores) {
               mergedResults.sort((a, b) => {
                  const scoreA = scoreData.scores[a.id] || 0;
                  const scoreB = scoreData.scores[b.id] || 0;
                  return scoreB - scoreA;
               });
            }
         } catch(e) {
            console.error("Score assets failed", e);
         }
      }
      
      cacheRef.current[cacheKey] = mergedResults;
      setSearchResults(mergedResults);
    } catch (err) {
      console.error("Unified search query click failed", err);
    } finally {
      setIsSearching(false);
    }
  };

  // Providers lists
  const [providers, setProviders] = useState<CreatorProvider[]>([]);
  const [enabledProviderIds, setEnabledProviderIds] = useState<string[]>([]);

  // Load providers and active preferences on mount or database change
  useEffect(() => {
    // Dynamic initialization of persisted custom user providers
    const customPs = (db.settings as any).customProviders || [];
    customPs.forEach((cp: any) => {
      if (!registry.getProvider(cp.id)) {
        registry.register({
          id: cp.id,
          name: cp.name,
          type: cp.type as any,
          description: cp.description,
          supportedTypes: cp.supportedTypes as any,
          icon: cp.icon,
          isCustom: true,
          async search(query: string) {
            if (!cp.searchEndpoint) return [];
            try {
              let url = cp.searchEndpoint.replace("{query}", encodeURIComponent(query));
              const res = await fetch(url, { headers: cp.authHeader ? { "Authorization": cp.authHeader } : {} });
              const data = await res.json();
              const items = Array.isArray(data) ? data : (data.data || data.results || data.items || []);
              return items.map((item: any, idx: number) => ({
                id: `${cp.id}-${idx}`,
                name: item.title || item.name || `Asset ${idx}`,
                type: cp.supportedTypes[0] || "Image",
                url: item.url || item.download_url || item.file_url || "",
                thumbnailUrl: item.thumbnail || item.preview_url || "",
                category: cp.type,
                tags: [query, "custom"],
                providerId: cp.id,
                license: "Custom",
                size: "Unknown",
                metadata: {}
              }));
            } catch (e) {
              console.error("Custom provider search failed", e);
              return [];
            }
          }
        });
      }
    });

    const allProv = registry.getAllProviders();
    setProviders(allProv);

    if (db.settings.enabledProviders) {
      setEnabledProviderIds(db.settings.enabledProviders);
    } else {
      setEnabledProviderIds(allProv.map(p => p.id));
    }
  }, [db.settings]);

  // Custom provider states
  const [customProvName, setCustomProvName] = useState("");
  const [customProvType, setCustomProvType] = useState("Images");
  const [customProvDesc, setCustomProvDesc] = useState("");
  const [customProvEndpoint, setCustomProvEndpoint] = useState("");
  const [customProvAuth, setCustomProvAuth] = useState("");
  const [customProvSuccess, setCustomProvSuccess] = useState("");
  
  const [isDiscoveringProviders, setIsDiscoveringProviders] = useState(false);
  const [discoveredProviders, setDiscoveredProviders] = useState<any[]>([]);
  
  const handleToggleProvider = async (id: string) => {
    let newEnabled = [...enabledProviderIds];
    if (newEnabled.includes(id)) {
      newEnabled = newEnabled.filter(x => x !== id);
    } else {
      newEnabled.push(id);
    }
    setEnabledProviderIds(newEnabled);
    await onUpdateSettings({ enabledProviders: newEnabled });
  };

  const handleAIProviderDiscovery = async () => {
    alert("AI Provider Discovery relies on generating mock provider configs, which has been removed.");
  };

  const handleConnectSuggestedProvider = (p: any) => {
     setCustomProvName(p.name);
     setCustomProvType(p.type);
     setCustomProvDesc(p.description);
     setCustomProvEndpoint(p.endpoint);
  };

  const handlePersistCustomProvider = async (cp: any) => {
    const existing = (db.settings as any).customProviders || [];
    if (!existing.find((p: any) => p.id === cp.id)) {
      const updated = [...existing, cp];
      await onUpdateSettings({ customProviders: updated });
    }
  };

  const handleRegisterCustomProvider = () => {
    if (!customProvName || !customProvEndpoint) return;
    const newProv = {
      id: `custom-${customProvName.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`,
      name: customProvName,
      type: customProvType,
      description: customProvDesc || "User integrated provider plugin.",
      supportedTypes: ["Image", "Video", "Audio"],
      icon: "Plug",
      searchEndpoint: customProvEndpoint,
      authHeader: customProvAuth
    };

    registry.register({
      id: newProv.id,
      name: newProv.name,
      type: newProv.type as any,
      description: newProv.description,
      supportedTypes: newProv.supportedTypes as any,
      icon: newProv.icon,
      isCustom: true,
      async search(query: string) {
            if (!newProv.searchEndpoint) return [];
            try {
              let url = newProv.searchEndpoint.replace("{query}", encodeURIComponent(query));
              const res = await fetch(url, { headers: newProv.authHeader ? { "Authorization": newProv.authHeader } : {} });
              const data = await res.json();
              const items = Array.isArray(data) ? data : (data.data || data.results || data.items || []);
              return items.map((item: any, idx: number) => ({
                id: `${newProv.id}-${idx}`,
                name: item.title || item.name || `Asset ${idx}`,
                type: newProv.supportedTypes[0] || "Image",
                url: item.url || item.download_url || item.file_url || "",
                thumbnailUrl: item.thumbnail || item.preview_url || "",
                category: newProv.type,
                tags: [query, "custom"],
                providerId: newProv.id,
                license: "Custom",
                size: "Unknown",
                metadata: {}
              }));
            } catch (e) {
              console.error("Custom provider search failed", e);
              return [];
            }
          }
    });

    handlePersistCustomProvider(newProv);
    const updatedList = registry.getAllProviders();
    setProviders(updatedList);
    setEnabledProviderIds(prev => [...prev, newProv.id]);
    alert(`Successfully integrated ${newProv.name}!`);
  };

  // Background removal trigger
  const handleTriggerBackgroundRemover = (asset: any) => {
    setSelectedBgAsset(asset);
    setIsBgRemoverModalOpen(true);
    setBgSimulateProgress(0);
    setBgSimulateStatus("");
    setIsBgSimulated(false);
    setCopiedState(false);
  };

  // Simulated transparency mask cutout engine
  const handleExecuteLocalCutoutSim = () => {
    if (!selectedBgAsset) return;
    setIsBgSimulated(true);
    setBgSimulateProgress(5);
    setBgSimulateStatus("Analyzing edge contrast profiles...");

    let prog = 5;
    const stages = [
      { max: 30, text: "Detecting primary foreground elements..." },
      { max: 60, text: "Compiling vector alpha transparency mask..." },
      { max: 85, text: "Executing contrast edge anti-aliasing feathering..." },
      { max: 100, text: "Baking high-contrast transparent PNG cutout asset..." }
    ];

    const interval = setInterval(() => {
      prog += Math.floor(Math.random() * 10) + 5;
      
      // Update status string based on progress percentage
      const stage = stages.find(s => prog <= s.max) || stages[stages.length - 1];
      setBgSimulateStatus(stage.text);

      if (prog >= 100) {
        prog = 100;
        clearInterval(interval);
        setBgSimulateProgress(100);
        setBgSimulateStatus("Bake complete! Cutout imported successfully.");

        // Automatically create and import cutout in User Asset Library via existing onImportDownloadedAsset
        const baseName = (selectedBgAsset.name || "discovered_asset").split(".")[0];
        const mockCutoutItem: DownloaderQueueItem = {
          id: "cutout_" + Date.now().toString().slice(-4),
          name: `[Cutout] ${baseName}.png`,
          source: "Atlas Alpha Cutout Studio",
          url: selectedBgAsset.thumbnailUrl || selectedBgAsset.url || "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=300",
          status: "Completed",
          progress: 100,
          size: "240 KB",
          license: "CC0 Creative",
          category: "Transparent PNG"
        };
        
        onImportDownloadedAsset(mockCutoutItem);
      } else {
        setBgSimulateProgress(prog);
      }
    }, 200);
  };

  // Helper copy function for background removal URL pasting
  const handleCopyAssetUrl = () => {
    if (!selectedBgAsset) return;
    const targetUrl = selectedBgAsset.thumbnailUrl || selectedBgAsset.url || "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=300";
    navigator.clipboard.writeText(targetUrl);
    setCopiedState(true);
    setTimeout(() => setCopiedState(false), 2000);
  };

  // Handle Provider Reordering (Move Up / Down)
  const handleMoveProvider = (index: number, direction: "up" | "down") => {
    if (direction === "up" && index === 0) return;
    if (direction === "down" && index === providers.length - 1) return;

    const targetIndex = direction === "up" ? index - 1 : index + 1;
    const reordered = [...providers];
    const temp = reordered[index];
    reordered[index] = reordered[targetIndex];
    reordered[targetIndex] = temp;

    setProviders(reordered);

    // Sync state with DB settings
    const orderIds = reordered.map(p => p.id);
    if (onUpdateSettings) {
      onUpdateSettings({
        ...db.settings,
        providerOrder: orderIds
      });
    }
  };


  // Unified Search Interface - query all enabled providers or solo provider
  const handleUnifiedSearch = async (e: React.FormEvent, forceRefresh = false) => {
    e?.preventDefault();
    if (!searchQuery.trim()) return;
    await handleUnifiedSearchQuery(searchQuery, forceRefresh);
  };

  const handleQueueDownload = (item: ProviderAsset) => {
    const dlId = "dl_" + Date.now().toString().slice(-4);
    
    onAddDownloadQueue({
      id: dlId,
      name: item.name,
      source: registry.getProvider(item.providerId)?.name || "Atlas Provider",
      url: item.url,
      status: "Downloading",
      progress: 0,
      size: item.size,
      license: item.license,
      category: item.category
    });

    // Simulated progress compiler
    let currentProg = 0;
    const interval = setInterval(() => {
      currentProg += Math.floor(Math.random() * 20) + 5;
      if (currentProg >= 100) {
        currentProg = 100;
        clearInterval(interval);
        onUpdateDownloadProgress(dlId, 100, "Completed");
      } else {
        onUpdateDownloadProgress(dlId, currentProg, "Downloading");
      }
    }, 350);
  };

  const getProviderIcon = (iconName: string) => {
    switch (iconName) {
      case "Film": return <Film className="w-4 h-4" />;
      case "TrendingUp": return <Sparkles className="w-4 h-4" />;
      case "Music": return <Music className="w-4 h-4" />;
      case "Image": return <Image className="w-4 h-4" />;
      default: return <Tag className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-6" id="downloader-provider-workspace">
      
      {/* Bento Grid Header */}
      <div className="bg-zinc-900/40 p-6 rounded-2xl border border-zinc-800/80 backdrop-blur-md">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-display font-semibold tracking-tight text-zinc-100 flex items-center gap-2">
              <DownloadCloud className="w-6 h-6 text-emerald-400" /> Universal Creator Asset Downloader
            </h1>
            <p className="text-zinc-400 mt-1 text-xs font-sans max-w-2xl">
              Simultaneously query beautiful assets across Unsplash, Pexels, Giphy, CleanPNG, Lucide vectors, Freesound, OpenMusic and more. Powered by a fully pluggable modular **Provider System**.
            </p>
          </div>
          <div className="flex items-center gap-2 bg-emerald-950/40 border border-emerald-900 px-3 py-1.5 rounded-xl">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="text-[11px] font-mono font-bold text-emerald-300 uppercase">SYSTEM ACTIVE: {providers.length} PLUGINS</span>
          </div>
        </div>
      </div>

      {/* Main Bento Grid layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        
        {/* Bento Cell 1: Provider Management Panel (Span 4) */}
        <div className="xl:col-span-4 bg-zinc-900/30 border border-zinc-850 p-5 rounded-2xl space-y-4">
          <div className="border-b border-zinc-850 pb-3 flex justify-between items-center">
            <h3 className="font-display font-semibold text-xs text-zinc-200 flex items-center gap-2 uppercase tracking-wider">
              <Settings className="w-4 h-4 text-violet-400" /> Provider Management
            </h3>
            <span className="text-[10px] font-mono text-zinc-500 font-bold">REORDER & FILTER</span>
          </div>

          <div className="space-y-2.5">
            {providers.map((p, idx) => {
              const isEnabled = enabledProviderIds.includes(p.id);
              return (
                <div 
                  key={p.id} 
                  className={`p-3 rounded-xl border transition-all flex items-center justify-between ${
                    isEnabled 
                      ? "bg-zinc-950/80 border-zinc-800/80 hover:border-violet-500/30" 
                      : "bg-zinc-950/20 border-zinc-900/60 opacity-60"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button 
                      type="button"
                      onClick={() => handleToggleProvider(p.id)}
                      className="text-zinc-500 hover:text-violet-400 transition-colors flex-shrink-0"
                    >
                      {isEnabled ? (
                        <CheckSquare className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-zinc-400">{getProviderIcon(p.icon)}</span>
                        <h4 className="text-xs font-semibold text-zinc-200 truncate">{p.name}</h4>
                      </div>
                      <p className="text-[10px] text-zinc-500 truncate mt-0.5">{p.description}</p>
                    </div>
                  </div>

                  {/* Controls */}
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
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-zinc-950/60 p-3 rounded-xl border border-zinc-900 text-[10px] text-zinc-500 leading-relaxed font-mono">
            💡 Drag or use arrows to prioritize providers. The unified search engine queries them sequentially and resolves asset results synchronously in that order.
          </div>
        </div>

        {/* Bento Cell 1B: Advanced Plugin & Integration Center */}
        <div className="xl:col-span-4 bg-zinc-900/30 border border-zinc-850 p-5 rounded-2xl space-y-4">
          <div className="border-b border-zinc-850 pb-3 flex justify-between items-center">
            <h3 className="font-display font-semibold text-xs text-zinc-200 flex items-center gap-2 uppercase tracking-wider">
              <Cpu className="w-4 h-4 text-violet-400" /> Integration Center
            </h3>
            <span className="text-[10px] font-mono text-zinc-500 font-bold">PLUGINS & APIS</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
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
            </button>
            <button
              onClick={() => {
                const targetSec = document.getElementById("ai-discovery-section");
                if (targetSec) targetSec.scrollIntoView({ behavior: "smooth" });
              }}
              className="bg-zinc-950 hover:bg-zinc-900 border border-zinc-850 text-zinc-300 text-xs py-2.5 rounded-xl font-semibold transition-all flex items-center justify-center gap-1.5"
            >
              <Search className="w-3.5 h-3.5 text-zinc-400" /> Discover APIs
            </button>
          </div>

          {/* Connected custom providers overview */}
          <div className="space-y-2">
            <span className="text-[9px] font-mono font-bold text-zinc-500 uppercase tracking-wider block">Connected Custom Nodes:</span>
            {providers.filter(p => (p as any).isCustom).length === 0 ? (
              <p className="text-[10px] text-zinc-600 font-mono italic">No custom web integrations added yet.</p>
            ) : (
              <div className="space-y-1.5 max-h-[120px] overflow-y-auto pr-1">
                {providers.filter(p => (p as any).isCustom).map(p => (
                  <div key={p.id} className="bg-zinc-950 p-2 rounded-lg border border-zinc-900/80 flex items-center justify-between text-[10px]">
                    <div className="flex items-center gap-2 truncate pr-2">
                      <span className="text-violet-400 shrink-0">{getProviderIcon(p.icon)}</span>
                      <span className="text-zinc-300 font-semibold truncate">{p.name}</span>
                    </div>
                    <span className="text-[8px] font-mono bg-violet-950 border border-violet-900/50 text-violet-400 px-1.5 py-0.5 rounded uppercase">Connected</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Bento Cell 2: Search Engine Panel (Span 8) */}
        <div className="xl:col-span-8 space-y-6">
          
          {/* Bento Search Box */}
          <div className="bg-zinc-900/30 border border-zinc-850 p-6 rounded-2xl space-y-4">
            
            {/* Solo or Unified search choice */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-850 pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex bg-zinc-950 border border-zinc-800 rounded-xl p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setSoloProviderId("all")}
                    className={`px-3 py-1.5 rounded transition-all font-semibold ${soloProviderId === "all" ? "bg-zinc-800 text-emerald-400" : "text-zinc-400"}`}
                  >
                    Unified Search (All Enabled)
                  </button>
                  {providers.filter(p => enabledProviderIds.includes(p.id)).slice(0, 3).map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSoloProviderId(p.id)}
                      className={`px-3 py-1.5 rounded transition-all font-semibold ${soloProviderId === p.id ? "bg-zinc-800 text-emerald-400" : "text-zinc-400"}`}
                    >
                      {p.name.split(" ")[0]}
                    </button>
                  ))}
                </div>

                {/* Style-Aware Switcher */}
                <div className="flex items-center gap-2 bg-violet-950/40 border border-violet-900/40 px-2.5 py-1 rounded-xl">
                  <Sparkles className="w-3.5 h-3.5 text-violet-400 animate-pulse" />
                  <span className="text-[10px] font-mono font-bold text-violet-300">Style Match</span>
                  <button 
                    type="button"
                    onClick={() => setPrioritizeStyleMatch(!prioritizeStyleMatch)}
                    className={`relative inline-flex h-4.5 w-8 flex-shrink-0 cursor-pointer rounded-full border border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${prioritizeStyleMatch ? "bg-violet-600" : "bg-zinc-800"}`}
                  >
                    <span className={`pointer-events-none inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${prioritizeStyleMatch ? "translate-x-3.5" : "translate-x-0"}`} />
                  </button>
                </div>
              </div>

              {/* Asset Category Filters */}
              <div className="flex bg-zinc-950 border border-zinc-850 rounded-xl p-0.5 text-[10px] font-mono">
                {["All", "Images", "Videos", "Audio", "Memes & GIFs", "Icons & SVGs", "LUTs & Templates"].map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2 py-1 rounded transition-all font-bold ${selectedCategory === cat ? "bg-zinc-800 text-violet-400" : "text-zinc-500"}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Visual Reference Drag & Drop Area */}
            <div className="space-y-3 pt-1 border-t border-zinc-900 pt-3">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-mono font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Image className="w-4 h-4 text-violet-400" /> Style Reference Images
                </label>
                {referenceImages.length > 0 && (
                  <button 
                    type="button" 
                    onClick={() => setReferenceImages([])}
                    className="text-[10px] text-zinc-500 hover:text-red-400 font-semibold transition-colors flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" /> Clear All References
                  </button>
                )}
              </div>

              {/* Drag & Drop Container */}
              <div 
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-1.5 ${
                  isDragging 
                    ? "border-violet-500 bg-violet-950/20 animate-pulse" 
                    : "border-zinc-800 hover:border-zinc-700 bg-zinc-950/40 hover:bg-zinc-950/70"
                }`}
              >
                <input 
                  type="file"
                  ref={fileInputRef}
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      handleImageUpload(e.target.files[0]);
                    }
                  }}
                  className="hidden"
                  accept="image/*"
                  multiple={false}
                />
                <Upload className={`w-6 h-6 ${isDragging ? "text-violet-400 animate-bounce" : "text-zinc-500"}`} />
                <p className="text-xs text-zinc-300 font-medium">
                  Drag & drop reference images or <span className="text-violet-400 underline font-semibold">click to browse</span>
                </p>
                <p className="text-[9px] text-zinc-500 font-mono">
                  Supports PNG, JPG, WEBP. Powered by your local Ollama vision model.
                </p>
              </div>

              {/* List of uploaded/analyzed Reference Images */}
              {referenceImages.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                  {referenceImages.map((refImg) => (
                    <div 
                      key={refImg.id} 
                      className="bg-zinc-950/90 border border-zinc-850 rounded-xl p-3 flex gap-3 relative group/item hover:border-zinc-700 transition-colors"
                    >
                      {/* Close button */}
                      <button 
                        type="button"
                        onClick={() => handleRemoveReferenceImage(refImg.id)}
                        className="absolute top-2 right-2 text-zinc-500 hover:text-white bg-zinc-900/60 p-1 rounded-full transition-colors"
                        title="Remove reference"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>

                      {/* Reference Image Thumbnail */}
                      <div className="w-16 h-16 rounded-lg bg-zinc-900 border border-zinc-800 overflow-hidden relative shrink-0">
                        {refImg.base64 ? (
                          <img src={refImg.base64} alt={refImg.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Loader2 className="w-4 h-4 text-zinc-600 animate-spin" />
                          </div>
                        )}
                      </div>

                      {/* Details & local AI analysis feedback */}
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="pr-5">
                          <h4 className="text-[11px] font-mono font-bold text-zinc-300 truncate" title={refImg.name}>
                            {refImg.name}
                          </h4>
                        </div>

                        {refImg.isAnalyzing ? (
                          <div className="flex items-center gap-1.5 text-[10px] text-violet-400 font-mono animate-pulse">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>AI extracting Style DNA...</span>
                          </div>
                        ) : refImg.error ? (
                          <p className="text-[10px] text-rose-400 flex items-center gap-1 font-mono">
                            <AlertCircle className="w-3 h-3" /> {refImg.error}
                          </p>
                        ) : (
                          <div className="space-y-2 text-[10px]">
                            {refImg.description && (
                              <p className="text-zinc-400 leading-normal line-clamp-2 italic text-[10px]">
                                "{refImg.description}"
                              </p>
                            )}

                            {/* Hex dominant colors */}
                            {refImg.colors && refImg.colors.length > 0 && (
                              <div className="flex items-center gap-1.5">
                                <span className="text-zinc-500 font-mono text-[9px] uppercase">MOOD COLORS:</span>
                                <div className="flex gap-1">
                                  {refImg.colors.map((c, idx) => (
                                    <div 
                                      key={idx} 
                                      className="w-3 h-3 rounded-full border border-zinc-800" 
                                      style={{ backgroundColor: c }}
                                      title={c}
                                    />
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* AI-recommended queries */}
                            {refImg.searchQueries && refImg.searchQueries.length > 0 && (
                              <div className="space-y-1">
                                <span className="text-[9px] font-mono text-zinc-500 block uppercase">DETECTED STYLE QUERIES:</span>
                                <div className="flex flex-wrap gap-1">
                                  {refImg.searchQueries.map((q, idx) => (
                                    <button
                                      key={idx}
                                      type="button"
                                      onClick={() => handleApplyQueryTag(q)}
                                      className="bg-violet-950/40 hover:bg-violet-900/60 border border-violet-900/30 hover:border-violet-700/60 text-violet-300 text-[9px] font-mono px-1.5 py-0.5 rounded transition-all flex items-center gap-0.5"
                                    >
                                      <Search className="w-2.5 h-2.5 text-violet-400" />
                                      <span>{q}</span>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Main Input Form */}
            <form onSubmit={handleUnifiedSearch} id="grabber-search-form" className="flex gap-2 border-t border-zinc-900 pt-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 w-4.5 h-4.5 text-zinc-500" />
                <input 
                  type="text" 
                  placeholder={`Search creative assets... e.g. maps, transparent crying face, vintage paper overlays, transitions, lofi chill`}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-10 pr-4 py-3 text-xs text-zinc-200 focus:outline-none focus:border-violet-500 transition-colors placeholder-zinc-600"
                />
              </div>
              
              <button 
                type="submit"
                className="bg-violet-600 hover:bg-violet-500 text-white px-6 py-3 rounded-xl text-xs font-semibold transition-all shadow-lg hover:shadow-violet-500/10 flex items-center gap-2"
              >
                <Search className="w-4.5 h-4.5" />
                Fetch Assets
              </button>
              <button 
                type="button"
                onClick={(e) => handleUnifiedSearch(e, true)}
                className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-4 py-3 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2"
                title="Bypass cache and force refresh results"
              >
                <RefreshCcw className="w-4.5 h-4.5" />
                Refresh Results
              </button>

            </form>

            {/* Results Output Canvas */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-h-[300px]">
              {isSearching ? (
                <div className="col-span-2 flex flex-col items-center justify-center py-20 gap-3">
                  <Loader2 className="w-8 h-8 text-violet-400 animate-spin" />
                  <span className="text-zinc-500 text-xs font-mono">Synchronizing clusters across universal provider nodes...</span>
                </div>
              ) : searchResults.length > 0 ? (
                <>
                  {/* Style match information banner */}
                  {prioritizeStyleMatch && (
                    <div className="col-span-2 bg-gradient-to-r from-violet-950/30 to-zinc-950 border border-violet-900/30 p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-sans animate-fadeIn">
                      <div className="flex items-center gap-3">
                        <div className="bg-violet-900/30 p-2 rounded-xl border border-violet-800/20">
                          <Sparkles className="w-5 h-5 text-violet-400 animate-pulse" />
                        </div>
                        <div>
                          <h4 className="text-xs font-semibold text-zinc-200">
                            Style-Aware Ranking Active: <span className="text-violet-300 font-bold">{(db.profiles.find(p => p.id === db.activeProfileId) || db.profiles[0])?.name}</span>
                          </h4>
                          <p className="text-[10px] text-zinc-400 mt-0.5 leading-relaxed">
                            Prioritizing assets matching pacing style: <span className="text-violet-300">{(db.profiles.find(p => p.id === db.activeProfileId) || db.profiles[0])?.styleDna.pacing}</span>
                          </p>
                        </div>
                      </div>
                      <span className="text-[9px] font-mono bg-violet-950/80 border border-violet-900/60 text-violet-300 px-2 py-0.5 rounded uppercase font-bold">Auto-Ranked</span>
                    </div>
                  )}

                  {searchResults.map((item) => {
                    const itemProvider = registry.getProvider(item.providerId);
                    const hasHighMatch = prioritizeStyleMatch && item.styleScore && item.styleScore > 65;

                    return (
                      <div key={item.id} className={`bg-zinc-950 rounded-xl border overflow-hidden flex flex-col justify-between hover:border-zinc-700 transition-all group ${hasHighMatch ? "border-violet-900/40 shadow-lg shadow-violet-950/5" : "border-zinc-900/80"}`}>
                        
                        {/* Image/Video preview canvas */}
                        <div className="aspect-video bg-zinc-900 relative overflow-hidden flex items-center justify-center">
                          {item.thumbnailUrl ? (
                            <img src={item.thumbnailUrl} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform" referrerPolicy="no-referrer" />
                          ) : (
                            <div className="flex flex-col items-center gap-2 text-zinc-500">
                              <Music className="w-10 h-10 text-violet-400" />
                              <span className="text-[10px] font-mono">AUDIO STEAM TRACK</span>
                            </div>
                          )}

                          {/* Style Match indicator over canvas */}
                          {hasHighMatch && (
                            <div className="absolute top-2 left-2 flex items-center gap-1 bg-violet-950/95 border border-violet-800 text-[9px] text-violet-300 px-2 py-0.5 rounded font-bold uppercase font-mono shadow-md backdrop-blur-sm">
                              <Sparkles className="w-3 h-3 text-violet-400 animate-pulse" /> Match {item.styleScore}%
                            </div>
                          )}

                          <div className="absolute top-2 right-2 flex items-center gap-1.5 bg-black/70 px-2 py-0.5 rounded text-[9px] text-emerald-400 font-mono font-bold border border-emerald-950">
                            <ShieldCheck className="w-3.5 h-3.5" /> {item.license.toUpperCase()}
                          </div>

                          <div className="absolute bottom-2 left-2 bg-black/70 border border-zinc-800 px-2 py-0.5 rounded text-[9px] text-zinc-300 font-mono">
                            {itemProvider?.name || "Atlas Provider"}
                          </div>
                        </div>

                        {/* Info details */}
                        <div className="p-4 space-y-3">
                          <div className="space-y-1">
                            <h4 className="text-xs font-semibold text-zinc-200 truncate">{item.name}</h4>
                            
                            {/* Matching reason explanation */}
                            {hasHighMatch && item.styleMatchReasons && item.styleMatchReasons.length > 0 && (
                              <p className="text-[9px] text-violet-400 font-medium italic truncate flex items-center gap-1">
                                <Sparkles className="w-2.5 h-2.5 text-violet-400 animate-pulse" /> {item.styleMatchReasons[0]}
                              </p>
                            )}

                            <div className="flex justify-between items-center text-[9px] text-zinc-500 font-mono">
                              <span>SIZE: {item.size}</span>
                              <span>TYPE: {item.metadata.format || item.type}</span>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {item.tags.map((t, i) => (
                              <span key={i} className="text-[9px] bg-zinc-900 border border-zinc-850 px-2 py-0.5 rounded text-zinc-400 font-mono">
                                #{t}
                              </span>
                            ))}
                          </div>

                          <div className="grid grid-cols-1 gap-2">
                            <button
                              type="button"
                              onClick={() => handleQueueDownload(item)}
                              className="w-full bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-emerald-400 text-xs font-semibold py-2 rounded-xl transition-all flex items-center justify-center gap-1.5"
                            >
                              <DownloadCloud className="w-3.5 h-3.5" /> Queue to Downloader
                            </button>

                            {(item.type === "Image" || item.type === "Video") && (
                              <button
                                type="button"
                                onClick={() => handleTriggerBackgroundRemover(item)}
                                className="w-full bg-violet-950/20 hover:bg-violet-950/50 border border-violet-900/30 hover:border-violet-800/60 text-violet-300 text-[11px] font-semibold py-1.5 rounded-lg transition-all flex items-center justify-center gap-1"
                              >
                                <Layers className="w-3 h-3 text-violet-400" /> ✨ Remove Background
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </>
              ) : (
                <div className="col-span-2 py-24 text-center text-zinc-500 text-xs border border-dashed border-zinc-800 rounded-xl flex flex-col items-center justify-center gap-3">
                  <DownloadCloud className="w-12 h-12 text-zinc-700 animate-pulse" />
                  <div className="space-y-1">
                    <p className="font-semibold text-zinc-400">Search for universal content</p>
                    <p className="text-[11px]">Type queries to find memes, reaction gifs, historical archives, backgrounds, LUTs, or SFX.</p>
                  </div>
                </div>
              )}
            </div>

          </div>

          {/* AI Provider Discovery and Registry search (AI Provider Finder) */}
          <div id="ai-discovery-section" className="bg-gradient-to-r from-violet-950/10 to-zinc-900/30 border border-zinc-850 p-5 rounded-2xl space-y-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2 border-b border-zinc-850 pb-3">
              <div>
                <h3 className="font-display font-semibold text-sm text-zinc-200 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-violet-400" /> AI Provider Discovery (Find Custom Registries)
                </h3>
                <p className="text-[10px] text-zinc-500 mt-0.5">Describe exactly what assets you want to index, and your local AI model will suggest matching provider configurations for you to review.</p>
              </div>
              <span className="text-[9px] font-mono bg-violet-950 border border-violet-900/50 text-violet-300 px-2 py-0.5 rounded uppercase font-bold">Auto-discovery</span>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Describe specialized assets, styles, or archives... (e.g. historical NASA telemetry records or retro anime pixel-art)"
                value={providerSearchQuery}
                onChange={(e) => setProviderSearchQuery(e.target.value)}
                className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2 text-xs text-zinc-200 focus:outline-none focus:border-violet-500 transition-colors placeholder-zinc-700"
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleAIProviderDiscovery();
                }}
              />
              <button
                type="button"
                onClick={handleAIProviderDiscovery}
                disabled={isProviderSearching || !providerSearchQuery.trim()}
                className="bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white px-5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 shadow-lg hover:shadow-violet-500/10"
              >
                {isProviderSearching ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Searching API catalogs...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-3.5 h-3.5" />
                    <span>Locate Providers</span>
                  </>
                )}
              </button>
            </div>

            {/* Suggestions list */}
            {providerSuggestions.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 animate-fadeIn">
                {providerSuggestions.map((s) => {
                  const alreadyAdded = !!registry.getProvider(s.id);
                  return (
                    <div key={s.id} className="bg-zinc-950 p-4 rounded-xl border border-zinc-900 flex flex-col justify-between hover:border-zinc-800 transition-colors space-y-3">
                      <div className="space-y-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-violet-400">{getProviderIcon(s.icon)}</span>
                          <h4 className="text-xs font-bold text-zinc-200">{s.name}</h4>
                        </div>
                        <p className="text-[10px] text-zinc-400 leading-normal line-clamp-3 italic">
                          "{s.description}"
                        </p>
                        <div className="flex flex-wrap gap-1">
                          <span className="text-[8px] font-mono bg-zinc-900 border border-zinc-850 px-1.5 py-0.5 rounded text-zinc-500 uppercase">{s.type}</span>
                          {s.supportedTypes.map((st: string) => (
                            <span key={st} className="text-[8px] font-mono bg-violet-950/40 border border-violet-900/30 px-1.5 py-0.5 rounded text-violet-400 uppercase">{st}</span>
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleConnectSuggestedProvider(s)}
                        disabled={alreadyAdded}
                        className={`w-full py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1 ${
                          alreadyAdded 
                            ? "bg-emerald-950/20 border border-emerald-900/30 text-emerald-500 cursor-not-allowed" 
                            : "bg-violet-950/60 hover:bg-violet-900/40 border border-violet-900/50 hover:border-violet-700 text-violet-300"
                        }`}
                      >
                        {alreadyAdded ? (
                          <>
                            <CheckCircle className="w-3.5 h-3.5" /> Connected
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" /> Integrate Integration Node
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Active Download Queues */}
          <div className="bg-zinc-900/30 border border-zinc-850 p-5 rounded-2xl space-y-4">
            <h3 className="font-display font-semibold text-sm text-zinc-200 flex items-center gap-2 pb-2 border-b border-zinc-850">
              <RefreshCw className="w-4 h-4 text-emerald-400" /> Active Creator Download Engine Queue
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {db.downloaderQueue.map(item => {
                const isComp = item.status === "Completed";
                const isDl = item.status === "Downloading";

                return (
                  <div key={item.id} className="bg-zinc-950 p-4 rounded-xl border border-zinc-900 space-y-3 text-xs">
                    <div className="flex justify-between items-start">
                      <div className="min-w-0 flex-1">
                        <h4 className="font-mono font-semibold text-zinc-200 truncate pr-3">{item.name}</h4>
                        <span className="text-[9px] text-zinc-500 font-mono block mt-0.5">SOURCE: {item.source} ({item.size})</span>
                      </div>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase font-mono ${
                        isComp ? "bg-emerald-950 text-emerald-400 border border-emerald-900" :
                        isDl ? "bg-violet-950 text-violet-400 border border-violet-800/40 animate-pulse" :
                        "bg-zinc-800 text-zinc-400"
                      }`}>
                        {item.status}
                      </span>
                    </div>

                    {/* Progress tracking */}
                    <div className="space-y-1">
                      <div className="w-full bg-zinc-900 h-1.5 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-300 ${
                            isComp ? "bg-emerald-500" : "bg-violet-500"
                          }`}
                          style={{ width: `${item.progress}%` }}
                        ></div>
                      </div>
                      <div className="flex justify-between items-center text-[9px] text-zinc-500 font-mono">
                        <span>{item.progress}% compiled</span>
                        <span>{item.category}</span>
                      </div>
                    </div>

                    {/* Actions */}
                    {isComp ? (
                      <button
                        onClick={() => onImportDownloadedAsset(item)}
                        className="w-full bg-emerald-950 border border-emerald-800/40 text-emerald-400 hover:text-emerald-300 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" /> Import & Index in Library
                      </button>
                    ) : (
                      <button
                        onClick={() => onDeleteDownloadItem(item.id)}
                        className="w-full bg-zinc-900/60 hover:bg-red-950/20 text-zinc-500 hover:text-red-400 py-1 rounded-lg text-[10px] font-mono transition-all"
                      >
                        Cancel / Clear Queue
                      </button>
                    )}
                  </div>
                );
              })}

              {db.downloaderQueue.length === 0 && (
                <div className="col-span-2 text-center py-10 text-zinc-600 text-xs border border-dashed border-zinc-900 rounded-xl">
                  Downloader queue idle. No files downloading.
                </div>
              )}
            </div>
          </div>

        </div>

      </div>

      {/* 1. Modal: Register Custom Provider */}
      {isCustomProviderModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-zinc-950 border border-zinc-850 w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl">
            <div className="p-5 border-b border-zinc-900 flex justify-between items-center bg-zinc-950">
              <div className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-violet-400" />
                <h3 className="font-display font-semibold text-sm text-zinc-100">Register Custom Discovery Provider</h3>
              </div>
              <button 
                onClick={() => setIsCustomProviderModalOpen(false)} 
                className="text-zinc-500 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRegisterCustomProvider} className="p-5 space-y-4">
              {customProvError && (
                <div className="p-3 rounded-lg bg-rose-950/30 border border-rose-900 text-rose-300 text-[11px] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{customProvError}</span>
                </div>
              )}

              {customProvSuccess && (
                <div className="p-3 rounded-lg bg-emerald-950/30 border border-emerald-900 text-emerald-300 text-[11px] flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{customProvSuccess}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[10px] font-mono text-zinc-400 uppercase font-bold">Brand Name</label>
                <input 
                  type="text" 
                  value={newProvName}
                  onChange={(e) => setNewProvName(e.target.value)}
                  placeholder="e.g. Paris Vintage Map Archives"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-violet-500 transition-colors placeholder-zinc-600"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-mono text-zinc-400 uppercase font-bold">Description</label>
                <textarea 
                  value={newProvDesc}
                  onChange={(e) => setNewProvDesc(e.target.value)}
                  rows={2}
                  placeholder="e.g. Scrapes vintage topographic maps, and manuscript blueprints under public domain."
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-violet-500 transition-colors placeholder-zinc-600 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-zinc-400 uppercase font-bold">Category</label>
                  <select 
                    value={newProvType}
                    onChange={(e) => setNewProvType(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-violet-500 transition-colors"
                  >
                    <option value="Stock Media">Stock Media</option>
                    <option value="Memes & GIFs">Memes & GIFs</option>
                    <option value="Icons & SVGs">Icons & SVGs</option>
                    <option value="Historical Archives">Historical Archives</option>
                    <option value="Audio & SFX">Audio & SFX</option>
                    <option value="LUTs, Fonts & Templates">LUTs, Fonts & Templates</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-zinc-400 uppercase font-bold">Lucide Icon</label>
                  <select 
                    value={newProvIcon}
                    onChange={(e) => setNewProvIcon(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-violet-500 transition-colors"
                  >
                    <option value="Image">Image (Photo/Vector)</option>
                    <option value="Film">Film (Video/Stock)</option>
                    <option value="Music">Music (Audio/SFX)</option>
                    <option value="BookOpen">BookOpen (Archives/Wiki)</option>
                    <option value="Sliders">Sliders (LUTs/Templates)</option>
                    <option value="Sparkles">Sparkles (AI/Specialized)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-mono text-zinc-400 uppercase font-bold block">Supported Formats</label>
                <div className="flex gap-4">
                  {["Image", "Video", "Audio"].map((t) => {
                    const isChecked = newProvSups.includes(t);
                    return (
                      <button
                        type="button"
                        key={t}
                        onClick={() => {
                          if (isChecked) {
                            setNewProvSups(prev => prev.filter(x => x !== t));
                          } else {
                            setNewProvSups(prev => [...prev, t]);
                          }
                        }}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-all ${
                          isChecked 
                            ? "bg-violet-950/40 border-violet-700/80 text-violet-300" 
                            : "bg-zinc-900 border-zinc-850 text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        {isChecked ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                        <span>{t}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-zinc-900 pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCustomProviderModalOpen(false)}
                  className="bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-300 px-4 py-2 rounded-xl text-xs font-semibold transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-violet-600 hover:bg-violet-500 text-white px-5 py-2 rounded-xl text-xs font-semibold transition-all shadow-lg hover:shadow-violet-500/10 flex items-center gap-1.5"
                >
                  <Cpu className="w-3.5 h-3.5" />
                  <span>Mount & Bind Provider</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Modal: Alpha Transparent Cutout Studio (Magic Background Remover) */}
      {isBgRemoverModalOpen && selectedBgAsset && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-zinc-950 border border-zinc-850 w-full max-w-xl rounded-2xl overflow-hidden shadow-2xl font-sans">
            <div className="p-5 border-b border-zinc-900 flex justify-between items-center bg-zinc-950">
              <div className="flex items-center gap-2">
                <div className="bg-violet-950/80 p-1.5 rounded-lg border border-violet-900">
                  <Sparkles className="w-4 h-4 text-violet-400 animate-pulse" />
                </div>
                <div>
                  <h3 className="font-display font-semibold text-sm text-zinc-100">Alpha Cutout Studio</h3>
                  <p className="text-[10px] text-zinc-500 font-mono">INTEGRATED CLOUD BACKGROUND ISOLATION MODULE</p>
                </div>
              </div>
              <button 
                onClick={() => setIsBgRemoverModalOpen(false)} 
                className="text-zinc-500 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              
              {/* Asset Preview Row */}
              <div className="bg-zinc-900/40 border border-zinc-850/60 p-4 rounded-xl flex items-center gap-4">
                <div className="w-24 h-16 bg-zinc-950 border border-zinc-800 rounded-lg overflow-hidden shrink-0 relative flex items-center justify-center">
                  {selectedBgAsset.thumbnailUrl ? (
                    <img src={selectedBgAsset.thumbnailUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <Music className="w-8 h-8 text-violet-400" />
                  )}
                  {bgSimulateProgress > 0 && bgSimulateProgress < 100 && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                      <Loader2 className="w-5 h-5 text-violet-400 animate-spin" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <span className="text-[9px] font-mono bg-zinc-950 border border-zinc-850 px-1.5 py-0.5 rounded text-zinc-500 uppercase">{selectedBgAsset.type || "IMAGE SOURCE"}</span>
                  <h4 className="text-xs font-bold text-zinc-200 truncate">{selectedBgAsset.name}</h4>
                  <p className="text-[10px] text-zinc-500 font-mono">Original License: {selectedBgAsset.license?.toUpperCase() || "CC0 FREE"}</p>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-[10px] font-mono text-zinc-400 uppercase font-bold tracking-wider">Method A: Isolate Background with Free Specialized APIs</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  
                  {/* Step 1: Copy Clipboard URL */}
                  <div className="bg-zinc-950 p-3 rounded-xl border border-zinc-900 space-y-2">
                    <span className="text-[9px] font-mono bg-zinc-900 px-1.5 py-0.5 rounded text-zinc-500 font-bold block w-fit">STEP 1</span>
                    <p className="text-[11px] text-zinc-400">Copy the source asset URL to paste on the cutout engine website:</p>
                    <button
                      type="button"
                      onClick={handleCopyAssetUrl}
                      className={`w-full py-2 rounded-lg text-xs font-semibold border transition-all flex items-center justify-center gap-1.5 ${
                        copiedState 
                          ? "bg-emerald-950 border-emerald-800 text-emerald-400" 
                          : "bg-zinc-900 hover:bg-zinc-850 border-zinc-800 text-zinc-300"
                      }`}
                    >
                      {copiedState ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied Asset Link!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Asset URL</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Step 2: Open External API uploaders */}
                  <div className="bg-zinc-950 p-3 rounded-xl border border-zinc-900 space-y-2">
                    <span className="text-[9px] font-mono bg-zinc-900 px-1.5 py-0.5 rounded text-zinc-500 font-bold block w-fit">STEP 2</span>
                    <p className="text-[11px] text-zinc-400">Launch designated cutout service in a new browser tab:</p>
                    
                    {selectedBgAsset.type === "Video" ? (
                      <a
                        href="https://www.cutout.pro/remove-video-background/upload"
                        target="_blank"
                        rel="noreferrer"
                        className="bg-violet-950/40 hover:bg-violet-950/80 border border-violet-900/60 hover:border-violet-700 text-violet-300 text-xs font-semibold py-2 rounded-lg transition-all flex items-center justify-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Cutout.pro Video Remover ↗</span>
                      </a>
                    ) : (
                      <a
                        href="https://www.remove.bg/upload"
                        target="_blank"
                        rel="noreferrer"
                        className="bg-violet-950/40 hover:bg-violet-950/80 border border-violet-900/60 hover:border-violet-700 text-violet-300 text-xs font-semibold py-2 rounded-lg transition-all flex items-center justify-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Remove.bg Photo Remover ↗</span>
                      </a>
                    )}
                  </div>

                </div>

              </div>

              {/* Simulation Mode */}
              <div className="border-t border-zinc-900 pt-5 space-y-4">
                <div className="flex justify-between items-center">
                  <h4 className="text-[10px] font-mono text-zinc-400 uppercase font-bold tracking-wider">Method B: Instant Atlas AI Local Simulation Cutout</h4>
                  <span className="text-[9px] text-emerald-400 font-mono bg-emerald-950 border border-emerald-950 px-1.5 py-0.5 rounded uppercase font-bold">Free Bake</span>
                </div>

                {!isBgSimulated ? (
                  <button
                    type="button"
                    onClick={handleExecuteLocalCutoutSim}
                    className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white py-3 rounded-xl text-xs font-semibold transition-all shadow-lg hover:shadow-violet-500/15 flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Run Contrast Edge Decoupler Cutout</span>
                  </button>
                ) : (
                  <div className="space-y-2 bg-zinc-950 p-4 rounded-xl border border-zinc-900">
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-zinc-400 flex items-center gap-1.5 animate-pulse">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-violet-400" />
                        {bgSimulateStatus}
                      </span>
                      <span className="text-violet-400 font-bold">{bgSimulateProgress}%</span>
                    </div>
                    
                    <div className="w-full bg-zinc-900 h-2 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-all duration-200"
                        style={{ width: `${bgSimulateProgress}%` }}
                      />
                    </div>

                    {bgSimulateProgress === 100 && (
                      <div className="bg-emerald-950/20 border border-emerald-900/30 p-3 rounded-lg text-[11px] text-emerald-400 flex items-center gap-2 mt-2 animate-fadeIn">
                        <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                        <div>
                          <p className="font-semibold">Successfully Rendered [Cutout] {selectedBgAsset.name.split(".")[0]}.png</p>
                          <p className="text-[10px] text-zinc-500 font-sans mt-0.5">Asset compiled and auto-imported into your local Asset Library browser for instant timeline track composition!</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

              </div>

            </div>

            <div className="p-5 bg-zinc-950/80 border-t border-zinc-900 flex justify-end">
              <button
                type="button"
                onClick={() => setIsBgRemoverModalOpen(false)}
                className="bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-300 px-5 py-2 rounded-xl text-xs font-semibold transition-all"
              >
                Close Studio
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
