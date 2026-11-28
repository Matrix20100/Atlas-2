import React, { useState, useMemo } from "react";
import { 
  Search, Sliders, Grid, List, Star, Trash2, Tag, Play, 
  Music, Image, FileText, Check, AlertTriangle, RefreshCw, Maximize2, Plus, FolderOpen,
  Layers, Copy, ExternalLink, X, Loader2, Sparkles, CheckSquare, Square
} from "lucide-react";
import { DbState, Asset, CreatorProfile } from "../types";

interface LibraryTabProps {
  db: DbState;
  onSelectAsset: (asset: Asset) => void;
  onToggleFavorite: (assetId: string) => void;
  onDeleteAsset: (assetId: string) => void;
  onAddAsset: (asset: Partial<Asset>) => void;
  activeAsset: Asset | null;
}

export const LibraryTab: React.FC<LibraryTabProps> = ({
  db,
  onSelectAsset,
  onToggleFavorite,
  onDeleteAsset,
  onAddAsset,
  activeAsset
}) => {
  const activeProfile = db.profiles.find(p => p.id === db.activeProfileId) || db.profiles[0];

  // Background Cutter Studio State
  const [isBgRemoverModalOpen, setIsBgRemoverModalOpen] = useState(false);
  const [selectedBgAsset, setSelectedBgAsset] = useState<any>(null);
  const [bgSimulateProgress, setBgSimulateProgress] = useState(0);
  const [bgSimulateStatus, setBgSimulateStatus] = useState("");
  const [isBgSimulated, setIsBgSimulated] = useState(false);
  const [copiedState, setCopiedState] = useState(false);

  const handleTriggerBackgroundRemover = (asset: any) => {
    setSelectedBgAsset(asset);
    setIsBgRemoverModalOpen(true);
    setBgSimulateProgress(0);
    setBgSimulateStatus("");
    setIsBgSimulated(false);
    setCopiedState(false);
  };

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
      
      const stage = stages.find(s => prog <= s.max) || stages[stages.length - 1];
      setBgSimulateStatus(stage.text);

      if (prog >= 100) {
        prog = 100;
        clearInterval(interval);
        setBgSimulateProgress(100);
        setBgSimulateStatus("Bake complete! Cutout imported successfully.");

        const baseName = (selectedBgAsset.name || "discovered_asset").split(".")[0];
        onAddAsset({
          name: `[Cutout] ${baseName}.png`,
          type: "Image",
          category: selectedBgAsset.category || "Transparent PNG",
          url: selectedBgAsset.url,
          thumbnailUrl: selectedBgAsset.thumbnailUrl || selectedBgAsset.url,
          hash: "hash_cutout_" + Date.now(),
          tags: ["cutout", "transparent", ...(selectedBgAsset.tags || [])],
          rating: 5,
          isFavorite: false,
          pacingScore: 90
        });
      } else {
        setBgSimulateProgress(prog);
      }
    }, 200);
  };

  const handleCopyAssetUrl = () => {
    if (!selectedBgAsset) return;
    const targetUrl = selectedBgAsset.thumbnailUrl || selectedBgAsset.url;
    navigator.clipboard.writeText(targetUrl);
    setCopiedState(true);
    setTimeout(() => setCopiedState(false), 2000);
  };
  const profileAssets = useMemo(() => {
    return db.assets.filter(a => a.profileIds.includes(activeProfile.id));
  }, [db.assets, activeProfile.id]);

  // Filters & State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("All");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [thumbnailSize, setThumbnailSize] = useState<number>(140); // px
  const [sortBy, setSortBy] = useState<string>("name");
  const [activeTagFilter, setActiveTagFilter] = useState<string | null>(null);

  // Modal for New Custom Asset Import Simulation
  const [showImportModal, setShowImportModal] = useState(false);
  const [newAssetForm, setNewAssetForm] = useState({
    name: "",
    type: "Image" as "Image" | "Video" | "Audio",
    url: "",
    category: "Historical Artwork",
    tags: "",
    size: "2.1 MB",
    resolution: "1920x1080",
    duration: ""
  });

  // Extract all categories in current profile library for filters
  const categories = useMemo(() => {
    const cats = new Set<string>();
    profileAssets.forEach(a => {
      if (a.category) cats.add(a.category);
    });
    return Array.from(cats);
  }, [profileAssets]);

  // Extract all unique tags in library
  const allTags = useMemo(() => {
    const tags = new Set<string>();
    profileAssets.forEach(a => {
      a.tags.forEach(t => tags.add(t));
    });
    return Array.from(tags).slice(0, 15);
  }, [profileAssets]);

  // Duplicate Check / Health Scanning Simulation
  const duplicateHashes = useMemo(() => {
    const hashCounts: { [key: string]: number } = {};
    profileAssets.forEach(a => {
      hashCounts[a.hash] = (hashCounts[a.hash] || 0) + 1;
    });
    return Object.keys(hashCounts).filter(h => hashCounts[h] > 1);
  }, [profileAssets]);

  // Filtered & Sorted assets
  const filteredAssets = useMemo(() => {
    let result = [...profileAssets];

    // Search query match
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(a => 
        a.name.toLowerCase().includes(q) || 
        a.tags.some(t => t.toLowerCase().includes(q)) || 
        (a.ocrText && a.ocrText.toLowerCase().includes(q)) ||
        (a.aiCaption && a.aiCaption.toLowerCase().includes(q))
      );
    }

    // Media type filter
    if (selectedType !== "All") {
      result = result.filter(a => a.type === selectedType);
    }

    // Category filter
    if (selectedCategory !== "All") {
      result = result.filter(a => a.category === selectedCategory);
    }

    // Tag filter
    if (activeTagFilter) {
      result = result.filter(a => a.tags.includes(activeTagFilter));
    }

    // Sorting
    result.sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "rating") return b.rating - a.rating;
      if (sortBy === "type") return a.type.localeCompare(b.type);
      return 0;
    });

    return result;
  }, [profileAssets, searchQuery, selectedType, selectedCategory, activeTagFilter, sortBy]);

  const handleImportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAssetForm.name || !newAssetForm.url) return;

    onAddAsset({
      name: newAssetForm.name,
      type: newAssetForm.type,
      url: newAssetForm.url,
      category: newAssetForm.category,
      tags: newAssetForm.tags.split(",").map(t => t.trim()).filter(Boolean),
      rating: 5,
      hash: "h_manual_" + Date.now().toString().slice(-4),
      metadata: {
        size: newAssetForm.size,
        resolution: newAssetForm.type !== "Audio" ? newAssetForm.resolution : undefined,
        duration: newAssetForm.type !== "Image" ? newAssetForm.duration || "10s" : undefined,
        format: newAssetForm.url.split(".").pop()?.toUpperCase() || "JPG"
      }
    });

    setShowImportModal(false);
    setNewAssetForm({
      name: "",
      type: "Image",
      url: "",
      category: "Historical Artwork",
      tags: "",
      size: "2.1 MB",
      resolution: "1920x1080",
      duration: ""
    });
  };

  return (
    <div className="space-y-4" id="library-workspace">
      
      {/* Header and Controls Row */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-zinc-900/40 p-4 rounded-xl border border-zinc-800/60">
        <div className="relative flex-1 max-w-lg w-full">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-400" />
          <input 
            type="text" 
            placeholder="Search assets by name, tag, OCR text, or AI caption..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-9 pr-4 py-2 text-sm text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-violet-500 transition-colors"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap w-full md:w-auto">
          {/* Tag Filter Indicator */}
          {activeTagFilter && (
            <span className="bg-violet-950 border border-violet-800 text-violet-300 text-xs px-3 py-1.5 rounded-xl flex items-center gap-1.5">
              Tag: #{activeTagFilter}
              <button onClick={() => setActiveTagFilter(null)} className="font-bold hover:text-white">×</button>
            </span>
          )}

          <button 
            onClick={() => setShowImportModal(true)}
            className="bg-violet-600 hover:bg-violet-500 text-white font-semibold text-xs px-4 py-2.5 rounded-xl transition-all shadow flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Import Asset
          </button>

          <div className="flex bg-zinc-950 border border-zinc-800 rounded-xl p-1">
            <button 
              onClick={() => setViewMode("grid")}
              className={`p-1.5 rounded-lg transition-colors ${viewMode === "grid" ? "bg-zinc-800 text-violet-400" : "text-zinc-400 hover:text-zinc-200"}`}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setViewMode("list")}
              className={`p-1.5 rounded-lg transition-colors ${viewMode === "list" ? "bg-zinc-800 text-violet-400" : "text-zinc-400 hover:text-zinc-200"}`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Grid Filter Bar */}
      <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between text-xs font-sans text-zinc-400">
        
        {/* Category & Media Type Selectors */}
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <span>Media:</span>
            <div className="flex bg-zinc-900 border border-zinc-800 rounded-lg p-0.5">
              {["All", "Image", "Video", "Audio"].map(t => (
                <button
                  key={t}
                  onClick={() => setSelectedType(t)}
                  className={`px-3 py-1 rounded-md transition-all font-semibold ${selectedType === t ? "bg-zinc-950 text-zinc-200" : "hover:text-zinc-200"}`}
                >
                  {t}s
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span>Category:</span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1 text-zinc-300 focus:outline-none"
            >
              <option value="All">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Thumbnail Resize and Sorter */}
        <div className="flex items-center gap-4 flex-wrap w-full lg:w-auto justify-between lg:justify-end">
          {viewMode === "grid" && (
            <div className="flex items-center gap-2">
              <span>Thumbnail:</span>
              <input 
                type="range" 
                min="100" 
                max="220" 
                value={thumbnailSize}
                onChange={(e) => setThumbnailSize(Number(e.target.value))}
                className="w-24 accent-violet-500 bg-zinc-800 h-1 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          )}

          <div className="flex items-center gap-2">
            <span>Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1 text-zinc-300 focus:outline-none"
            >
              <option value="name">Asset Name</option>
              <option value="rating">Rating</option>
              <option value="type">File Type</option>
            </select>
          </div>
        </div>

      </div>

      {/* Tags Filter Pillcloud */}
      <div className="flex items-center gap-2 flex-wrap text-xs bg-zinc-950/20 p-2.5 rounded-xl border border-zinc-900/60">
        <span className="text-zinc-500 font-mono text-[10px]">FAST FILTER BY TAGS:</span>
        {allTags.map(tag => (
          <button
            key={tag}
            onClick={() => setActiveTagFilter(tag === activeTagFilter ? null : tag)}
            className={`px-2.5 py-1 rounded-full font-mono text-[10px] transition-all border ${
              tag === activeTagFilter 
                ? "bg-violet-950 border-violet-700 text-violet-200" 
                : "bg-zinc-900/60 border-zinc-800 hover:border-zinc-700 text-zinc-400"
            }`}
          >
            #{tag}
          </button>
        ))}
      </div>

      {/* Main Container Layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        
        {/* Assets Viewer Grid/List */}
        <div className={`${activeAsset ? "md:col-span-8" : "md:col-span-12"} space-y-4`}>
          
          {/* Duplicates Warnings */}
          {duplicateHashes.length > 0 && (
            <div className="bg-amber-950/30 border border-amber-800/40 text-amber-300 p-3 rounded-xl flex items-center justify-between text-xs gap-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span>Atlas duplicate checker detected <span className="font-bold underline">{duplicateHashes.length} file collisions</span> in the library. Perfect for cleaning workspace bloat.</span>
              </div>
              <button 
                onClick={() => setSearchQuery(duplicateHashes[0])}
                className="bg-amber-800/40 hover:bg-amber-800/60 text-amber-200 font-semibold px-2.5 py-1 rounded"
              >
                Isolate Duplicates
              </button>
            </div>
          )}

          {viewMode === "grid" ? (
            <div 
              className="grid gap-4"
              style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${thumbnailSize}px, 1fr))` }}
            >
              {filteredAssets.map(asset => {
                const isActive = activeAsset?.id === asset.id;
                const isDup = duplicateHashes.includes(asset.hash);

                return (
                  <div
                    key={asset.id}
                    onClick={() => onSelectAsset(asset)}
                    className={`bg-zinc-900/30 border rounded-xl overflow-hidden cursor-pointer group hover:bg-zinc-900/60 hover:shadow-xl transition-all relative ${
                      isActive ? "border-violet-500 shadow-md ring-1 ring-violet-500/20" : isDup ? "border-amber-900/60" : "border-zinc-800/60"
                    }`}
                  >
                    {/* Image / Video / Audio visual container */}
                    <div className="relative aspect-video bg-zinc-950 overflow-hidden flex items-center justify-center">
                      <img
                        src={asset.thumbnailUrl || asset.url}
                        alt={asset.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        referrerPolicy="no-referrer"
                      />

                      {/* Icon overlay depending on type */}
                      <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        {asset.type === "Video" && <Play className="w-8 h-8 text-white fill-white/80" />}
                        {asset.type === "Audio" && <Music className="w-8 h-8 text-white" />}
                        {asset.type === "Image" && <Maximize2 className="w-6 h-6 text-white" />}
                      </div>

                      {/* Top right floating markers */}
                      <div className="absolute top-2 right-2 flex gap-1">
                        {asset.isFavorite && (
                          <span className="bg-amber-500 text-zinc-950 p-1 rounded-full text-[9px] shadow-lg">
                            <Star className="w-2.5 h-2.5 fill-current" />
                          </span>
                        )}
                        {isDup && (
                          <span className="bg-amber-950 border border-amber-800 text-amber-400 px-1 py-0.5 rounded text-[8px] font-mono shadow-md">
                            DUP
                          </span>
                        )}
                      </div>

                      {/* Type Pill bottom left */}
                      <span className="absolute bottom-2 left-2 text-[8px] font-mono px-1.5 py-0.5 rounded bg-zinc-950/80 text-zinc-300 border border-zinc-800/50">
                        {asset.type.toUpperCase()}
                      </span>
                    </div>

                    {/* Metadata text label */}
                    <div className="p-3 space-y-1">
                      <h4 className="text-xs font-semibold text-zinc-200 truncate group-hover:text-violet-400 transition-colors">
                        {asset.name}
                      </h4>
                      <div className="flex justify-between items-center text-[9px] text-zinc-500 font-mono">
                        <span>{asset.category}</span>
                        <span>{asset.metadata.size}</span>
                      </div>
                    </div>
                  </div>
                );
              })}

              {filteredAssets.length === 0 && (
                <div className="col-span-full py-16 text-center text-zinc-500 text-sm border border-dashed border-zinc-800 rounded-xl">
                  No assets found matching the selected filters.
                </div>
              )}
            </div>
          ) : (
            // List View table rendering
            <div className="bg-zinc-900/20 border border-zinc-800/60 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 bg-zinc-900/60 text-zinc-400 font-mono text-[10px]">
                    <th className="p-3">Asset</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">File Size</th>
                    <th className="p-3">Resolution/Rate</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-900">
                  {filteredAssets.map(asset => {
                    const isActive = activeAsset?.id === asset.id;
                    return (
                      <tr 
                        key={asset.id}
                        onClick={() => onSelectAsset(asset)}
                        className={`hover:bg-zinc-900/40 cursor-pointer transition-colors ${isActive ? "bg-violet-950/20 text-violet-300" : "text-zinc-300"}`}
                      >
                        <td className="p-3 font-semibold flex items-center gap-3">
                          <div className="w-8 h-8 rounded bg-zinc-950 overflow-hidden relative">
                            <img src={asset.thumbnailUrl || asset.url} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          </div>
                          <span className="truncate max-w-xs">{asset.name}</span>
                        </td>
                        <td className="p-3 font-mono text-[10px] text-zinc-400">{asset.type}</td>
                        <td className="p-3 text-zinc-400">{asset.category}</td>
                        <td className="p-3 text-zinc-500 font-mono">{asset.metadata.size}</td>
                        <td className="p-3 text-zinc-500 font-mono">
                          {asset.metadata.resolution || asset.metadata.sampleRate || "N/A"}
                        </td>
                        <td className="p-3 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1">
                            <button 
                              onClick={() => onToggleFavorite(asset.id)}
                              className={`p-1 hover:bg-zinc-800 rounded transition-colors ${asset.isFavorite ? "text-amber-400" : "text-zinc-500"}`}
                            >
                              <Star className="w-3.5 h-3.5 fill-current" />
                            </button>
                            <button 
                              onClick={() => onDeleteAsset(asset.id)}
                              className="p-1 hover:bg-red-950 hover:text-red-400 rounded text-zinc-500 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

        </div>

        {/* Floating Side Inspector (Conditional) */}
        {activeAsset && (
          <div className="md:col-span-4 bg-zinc-900/40 border border-zinc-800 p-5 rounded-2xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-zinc-800">
              <h3 className="font-display font-semibold text-sm text-zinc-200">Asset Inspector</h3>
              <button 
                onClick={() => onSelectAsset(null as any)}
                className="text-zinc-500 hover:text-zinc-300 text-xs"
              >
                Close ×
              </button>
            </div>

            {/* Visual Frame */}
            <div className="bg-zinc-950 aspect-video rounded-xl overflow-hidden relative group">
              <img 
                src={activeAsset.url} 
                alt={activeAsset.name} 
                className="w-full h-full object-contain" 
                referrerPolicy="no-referrer"
              />
              <a 
                href={activeAsset.url} 
                target="_blank" 
                rel="noreferrer" 
                className="absolute top-2 right-2 bg-black/60 p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Maximize2 className="w-3.5 h-3.5 text-zinc-200" />
              </a>
            </div>

            <div className="space-y-1">
              <h4 className="text-sm font-bold text-zinc-100 leading-snug">{activeAsset.name}</h4>
              <p className="text-[10px] text-zinc-500 font-mono">HASHID: {activeAsset.hash}</p>
            </div>

            {/* Asset Details Grid */}
            <div className="grid grid-cols-2 gap-3 text-xs border-t border-b border-zinc-850 py-3 font-sans">
              <div>
                <span className="text-zinc-500 block">Category:</span>
                <span className="text-zinc-300 font-semibold">{activeAsset.category}</span>
              </div>
              <div>
                <span className="text-zinc-500 block">Size:</span>
                <span className="text-zinc-300 font-mono">{activeAsset.metadata.size}</span>
              </div>
              {activeAsset.metadata.resolution && (
                <div>
                  <span className="text-zinc-500 block">Resolution:</span>
                  <span className="text-zinc-300 font-mono">{activeAsset.metadata.resolution}</span>
                </div>
              )}
              {activeAsset.metadata.duration && (
                <div>
                  <span className="text-zinc-500 block">Duration:</span>
                  <span className="text-zinc-300 font-mono">{activeAsset.metadata.duration}</span>
                </div>
              )}
              {activeAsset.metadata.license && (
                <div className="col-span-2">
                  <span className="text-zinc-500 block">License rights:</span>
                  <span className="text-zinc-400 font-mono text-[10px] bg-zinc-950 px-2 py-0.5 rounded border border-zinc-800 mt-1 block">
                    {activeAsset.metadata.license}
                  </span>
                </div>
              )}
            </div>

            {/* Tag pills */}
            <div className="space-y-1.5">
              <span className="text-[10px] text-zinc-500 font-mono">ORGANIZING TAGS:</span>
              <div className="flex flex-wrap gap-1">
                {activeAsset.tags.map(t => (
                  <span key={t} className="text-[10px] bg-zinc-950 border border-zinc-800 text-zinc-300 px-2.5 py-0.5 rounded-full font-mono">
                    #{t}
                  </span>
                ))}
              </div>
            </div>

            {/* Audio Waveforms representation (Conditional) */}
            {activeAsset.type === "Audio" && (
              <div className="space-y-2 bg-zinc-950 p-3 rounded-xl border border-zinc-850">
                <span className="text-[10px] text-zinc-500 font-mono flex items-center gap-1.5">
                  <Music className="w-3 h-3 text-violet-400" /> AUDIO SPECTRUM ANALYSIS
                </span>
                <div className="flex items-end justify-between h-8 px-2 gap-0.5">
                  <div className="w-1 bg-violet-400 h-1/2 rounded animate-wave-1"></div>
                  <div className="w-1 bg-violet-500 h-3/4 rounded animate-wave-2"></div>
                  <div className="w-1 bg-violet-400 h-1/3 rounded animate-wave-3"></div>
                  <div className="w-1 bg-violet-600 h-full rounded animate-wave-4"></div>
                  <div className="w-1 bg-violet-400 h-1/2 rounded animate-wave-5"></div>
                  <div className="w-1 bg-violet-500 h-2/3 rounded animate-wave-2"></div>
                  <div className="w-1 bg-violet-600 h-1/4 rounded animate-wave-1"></div>
                  <div className="w-1 bg-violet-400 h-5/6 rounded animate-wave-3"></div>
                </div>
              </div>
            )}

            {/* Local AI OCR & smart caption outputs */}
            {(activeAsset.ocrText || activeAsset.aiCaption) && (
              <div className="bg-violet-950/20 p-4 rounded-xl border border-violet-900/30 space-y-3 text-xs">
                <span className="text-[10px] font-bold text-violet-300 flex items-center gap-1.5 font-mono">
                  <RefreshCw className="w-3 h-3 text-violet-400 animate-spin" /> ATLAS AI METADATA CO-PROCESSOR
                </span>
                
                {activeAsset.ocrText && (
                  <div>
                    <span className="text-zinc-500 block text-[10px] font-mono">OCR DISCOVERED TEXT:</span>
                    <p className="text-zinc-300 italic bg-zinc-950 p-2 rounded mt-1 font-mono font-semibold text-[10px] border border-zinc-900">
                      "{activeAsset.ocrText}"
                    </p>
                  </div>
                )}

                {activeAsset.aiCaption && (
                  <div>
                    <span className="text-zinc-500 block text-[10px] font-mono">AI VISUAL SUMMARY:</span>
                    <p className="text-zinc-300 mt-1 leading-relaxed leading-normal">{activeAsset.aiCaption}</p>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-2">
              <button 
                onClick={() => onToggleFavorite(activeAsset.id)}
                className={`w-full font-semibold text-xs py-2 rounded-xl border flex items-center justify-center gap-1.5 transition-all ${
                  activeAsset.isFavorite 
                    ? "bg-amber-950/40 border-amber-800 text-amber-400" 
                    : "bg-zinc-950 border-zinc-800 text-zinc-300 hover:bg-zinc-900"
                }`}
              >
                <Star className="w-3.5 h-3.5 fill-current" />
                {activeAsset.isFavorite ? "Remove from Favorites" : "Add to Favorites"}
              </button>

              {(activeAsset.type === "Image" || activeAsset.type === "Video") && (
                <button 
                  onClick={() => handleTriggerBackgroundRemover(activeAsset)}
                  className="w-full font-semibold text-xs py-2 rounded-xl border border-violet-900/40 bg-violet-950/20 hover:bg-violet-950/50 text-violet-300 flex items-center justify-center gap-1.5 transition-all"
                >
                  <Layers className="w-3.5 h-3.5 text-violet-400" />
                  ✨ Remove Background
                </button>
              )}
            </div>
          </div>
        )}

      </div>

      {/* NEW ASSET IMPORT MODAL (SIMULATION / LOCAL STORAGE IMPORT) */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md p-6 shadow-2xl relative space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-display font-semibold text-lg text-zinc-100 flex items-center gap-2">
                <FolderOpen className="w-5 h-5 text-violet-400" /> Import Asset to Profile
              </h3>
              <button onClick={() => setShowImportModal(false)} className="text-zinc-400 hover:text-white">×</button>
            </div>

            <form onSubmit={handleImportSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="text-zinc-400 block mb-1">Asset Name</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Vintage Map of Paris"
                  value={newAssetForm.name}
                  onChange={(e) => setNewAssetForm({...newAssetForm, name: e.target.value})}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 text-zinc-200 focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-400 block mb-1">Asset Type</label>
                  <select 
                    value={newAssetForm.type}
                    onChange={(e) => setNewAssetForm({...newAssetForm, type: e.target.value as any})}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 text-zinc-200 focus:outline-none"
                  >
                    <option value="Image">Image</option>
                    <option value="Video">Video</option>
                    <option value="Audio">Audio</option>
                  </select>
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Category Category</label>
                  <select 
                    value={newAssetForm.category}
                    onChange={(e) => setNewAssetForm({...newAssetForm, category: e.target.value})}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 text-zinc-200 focus:outline-none"
                  >
                    <option value="Historical Artwork">Historical Artwork</option>
                    <option value="Reaction Memes">Reaction Memes</option>
                    <option value="Paper Textures">Paper Textures</option>
                    <option value="Documentary Footage">Documentary Footage</option>
                    <option value="SFX">SFX</option>
                    <option value="Music">Music</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Asset URL / Path</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. https://images.unsplash.com/photo-..."
                  value={newAssetForm.url}
                  onChange={(e) => setNewAssetForm({...newAssetForm, url: e.target.value})}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 text-zinc-200 focus:outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Tags (Comma Separated)</label>
                <input 
                  type="text" 
                  placeholder="e.g. vintage, paper, historical, background"
                  value={newAssetForm.tags}
                  onChange={(e) => setNewAssetForm({...newAssetForm, tags: e.target.value})}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 text-zinc-200 focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-zinc-400 block mb-1">File Size</label>
                  <input 
                    type="text" 
                    value={newAssetForm.size}
                    onChange={(e) => setNewAssetForm({...newAssetForm, size: e.target.value})}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 text-zinc-200 focus:outline-none"
                  />
                </div>
                {newAssetForm.type !== "Audio" ? (
                  <div>
                    <label className="text-zinc-400 block mb-1">Resolution</label>
                    <input 
                      type="text" 
                      value={newAssetForm.resolution}
                      onChange={(e) => setNewAssetForm({...newAssetForm, resolution: e.target.value})}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 text-zinc-200 focus:outline-none"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="text-zinc-400 block mb-1">Duration</label>
                    <input 
                      type="text" 
                      placeholder="e.g. 1m 45s"
                      value={newAssetForm.duration}
                      onChange={(e) => setNewAssetForm({...newAssetForm, duration: e.target.value})}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 text-zinc-200 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-3">
                <button 
                  type="button" 
                  onClick={() => setShowImportModal(false)}
                  className="flex-1 bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white py-2.5 rounded-xl font-semibold text-xs"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="flex-1 bg-violet-600 hover:bg-violet-500 text-white py-2.5 rounded-xl font-semibold text-xs"
                >
                  Confirm Import
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Alpha Transparent Cutout Studio Modal */}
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
                  {selectedBgAsset.thumbnailUrl || selectedBgAsset.url ? (
                    <img src={selectedBgAsset.thumbnailUrl || selectedBgAsset.url} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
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
                  <p className="text-[10px] text-zinc-500 font-mono">Category: {selectedBgAsset.category || "Uncategorized"}</p>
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
                        <Check className="w-4 h-4 text-emerald-400 shrink-0" />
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
