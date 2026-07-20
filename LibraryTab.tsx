import React, { useState } from "react";
import { 
  TrendingUp, Activity, DownloadCloud, Sparkles, FolderOpen, 
  ArrowRight, HardDrive, Cpu, Plus, Star, Tag, Film,
  Search, ExternalLink, Globe, RefreshCw
} from "lucide-react";
import { DbState, CreatorProfile, Asset, Project } from "../types";
import { executeLocalAiDiscovery, InferredProjectContext, EstimatedStyleCharacteristics, RecommendedAsset, RecommendedSource } from "../lib/api";

interface HomeTabProps {
  db: DbState;
  onNavigate: (tab: string) => void;
  onSelectProject: (projectId: string) => void;
  onSelectAsset: (asset: Asset) => void;
  onTriggerAiSuggestions: () => void;
  aiSuggestions: any[];
  isLoadingAi: boolean;
}

export const HomeTab: React.FC<HomeTabProps> = ({
  db,
  onNavigate,
  onSelectProject,
  onSelectAsset,
  onTriggerAiSuggestions,
  aiSuggestions,
  isLoadingAi
}) => {
  const activeProfile = db.profiles.find(p => p.id === db.activeProfileId) || db.profiles[0];
  const profileAssets = db.assets.filter(a => a.profileIds.includes(activeProfile.id));
  const profileProjects = db.projects.filter(p => p.activeProfileId === activeProfile.id);

  // Local AI Discovery States
  const [localAiEnabled, setLocalAiEnabled] = useState(true);
  const [searchLocalFirst, setSearchLocalFirst] = useState(true);
  const [discoveryQuery, setDiscoveryQuery] = useState("");
  const [activeProjectState, setActiveProjectState] = useState<Project | null>(() => {
    return profileProjects[0] || db.projects[0] || null;
  });

  const currentProject: Project = activeProjectState || {
    id: "default-p",
    name: "Why Do Humans Dance?",
    description: "An anthropological documentary series examining rhythm coordination and the adaptive social benefits of physical movement across prehistory.",
    activeProfileId: activeProfile.id,
    folders: [],
    status: "In Progress",
    createdDate: "2026-07-20",
    notes: {
      script: "In the depth of prehistory, long before written language, early humans moved their limbs to a syncopated beat. Why? Did it serve a survival mechanism?",
      timelineNotes: ""
    },
    sources: []
  };

  const discoveryResults = executeLocalAiDiscovery(
    currentProject,
    activeProfile.styleDna,
    db.assets,
    discoveryQuery
  );

  const stats = {
    totalAssets: profileAssets.length,
    activeProjects: profileProjects.filter(p => p.status !== "Completed").length,
    completedProjects: profileProjects.filter(p => p.status === "Completed").length,
    downloadQueue: db.downloaderQueue.length,
  };

  const favoriteAssets = profileAssets.filter(a => a.isFavorite).slice(0, 4);
  const recentDownloads = db.downloaderQueue.slice(0, 3);

  // Simple animated greeting based on local time
  const getGreeting = () => {
    const hrs = new Date().getHours();
    if (hrs < 12) return "Good morning";
    if (hrs < 18) return "Good afternoon";
    return "Good evening";
  };

  return (
    <div className="space-y-6" id="home-dashboard">
      {/* Header Greeting & System Status */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-zinc-900/60 p-6 rounded-2xl border border-zinc-800/80 backdrop-blur-md gap-4">
        <div>
          <h1 className="text-3xl font-display font-semibold tracking-tight text-zinc-100 flex items-center gap-2">
            {getGreeting()}, <span className="text-violet-400 font-bold">{activeProfile.name}</span>
          </h1>
          <p className="text-zinc-400 mt-1 text-sm max-w-xl font-sans">
            Your Creator Operating System is ready. You are currently editing under the <span className="text-zinc-200 underline decoration-violet-500 font-semibold">{activeProfile.name}</span> style DNA.
          </p>
        </div>
        
        {/* Real-time CPU/Storage widgets */}
        <div className="flex items-center gap-4 bg-zinc-950/80 p-3 rounded-xl border border-zinc-800/80 w-full md:w-auto">
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-emerald-400 animate-pulse" />
            <div className="text-xs">
              <div className="text-zinc-400 font-mono">INDEXER:</div>
              <div className="text-zinc-200 font-bold font-mono">100,000+ CACHED</div>
            </div>
          </div>
          <div className="h-8 w-px bg-zinc-800"></div>
          <div className="flex items-center gap-2">
            <HardDrive className="w-5 h-5 text-violet-400" />
            <div className="text-xs">
              <div className="text-zinc-400 font-mono">STORAGE:</div>
              <div className="text-zinc-200 font-bold font-mono">342.1 GB FREE</div>
            </div>
          </div>
        </div>
      </div>

      {/* Loading state for Discovery Agent */}
      {isLoadingAi && (
        <div className="flex items-center justify-center gap-2 p-6 bg-violet-950/10 border border-violet-900/30 rounded-2xl">
          <RefreshCw className="w-5 h-5 text-violet-400 animate-spin" />
          <span className="text-violet-300 font-medium text-sm">Discovery Agent is synthesizing assets and sources...</span>
        </div>
      )}

      {/* Display AI Suggestions if available */}
      {aiSuggestions.length > 0 && !isLoadingAi && (
        <div className="bg-emerald-950/10 border border-emerald-900/30 p-6 rounded-2xl space-y-4">
          <h3 className="text-sm font-semibold text-emerald-300 flex items-center gap-2">
            <Sparkles className="w-4 h-4" /> AI Suggestions ({aiSuggestions.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {aiSuggestions.map((sug, i) => (
              <div key={sug.id || `suggestion-${i}`} className="bg-zinc-950 p-3 rounded-lg border border-zinc-800 text-xs text-zinc-300">
                {sug.name || sug.title}
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div 
          onClick={() => onNavigate("library")}
          className="bg-zinc-900/40 hover:bg-zinc-900/70 p-5 rounded-2xl border border-zinc-800/50 hover:border-violet-500/30 transition-all cursor-pointer group"
        >
          <div className="flex justify-between items-start">
            <span className="text-zinc-400 text-sm font-sans">Library Assets</span>
            <FolderOpen className="w-5 h-5 text-violet-400 group-hover:scale-110 transition-transform" />
          </div>
          <div className="mt-4">
            <span className="text-3xl font-display font-bold text-zinc-50">{stats.totalAssets}</span>
            <span className="text-zinc-500 text-xs ml-2">files indexed</span>
          </div>
        </div>

        <div 
          onClick={() => onNavigate("projects")}
          className="bg-zinc-900/40 hover:bg-zinc-900/70 p-5 rounded-2xl border border-zinc-800/50 hover:border-violet-500/30 transition-all cursor-pointer group"
        >
          <div className="flex justify-between items-start">
            <span className="text-zinc-400 text-sm font-sans">Active Projects</span>
            <Film className="w-5 h-5 text-sky-400 group-hover:scale-110 transition-transform" />
          </div>
          <div className="mt-4">
            <span className="text-3xl font-display font-bold text-zinc-50">{stats.activeProjects}</span>
            <span className="text-zinc-500 text-xs ml-2">in production</span>
          </div>
        </div>

        <div 
          onClick={() => onNavigate("downloader")}
          className="bg-zinc-900/40 hover:bg-zinc-900/70 p-5 rounded-2xl border border-zinc-800/50 hover:border-violet-500/30 transition-all cursor-pointer group"
        >
          <div className="flex justify-between items-start">
            <span className="text-zinc-400 text-sm font-sans">Download Queue</span>
            <DownloadCloud className="w-5 h-5 text-emerald-400 group-hover:scale-110 transition-transform" />
          </div>
          <div className="mt-4">
            <span className="text-3xl font-display font-bold text-zinc-50">{stats.downloadQueue}</span>
            <span className="text-zinc-500 text-xs ml-2">active queues</span>
          </div>
        </div>

        <div 
          onClick={() => onNavigate("style-dna")}
          className="bg-zinc-900/40 hover:bg-zinc-900/70 p-5 rounded-2xl border border-zinc-800/50 hover:border-violet-500/30 transition-all cursor-pointer group"
        >
          <div className="flex justify-between items-start">
            <span className="text-zinc-400 text-sm font-sans">Meme/Cuts Density</span>
            <TrendingUp className="w-5 h-5 text-amber-400 group-hover:scale-110 transition-transform" />
          </div>
          <div className="mt-4">
            <span className="text-3xl font-display font-bold text-zinc-50">{activeProfile.styleDna.memeDensity.includes("High") ? "High" : "Low"}</span>
            <span className="text-zinc-500 text-xs ml-2">Style DNA match</span>
          </div>
        </div>
      </div>

      {/* Bento Grid Main Area */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Left 2 Columns: Recent Projects & AI Style Recommendations */}
        <div className="xl:col-span-2 space-y-6">
          
          {/* Recent Projects */}
          <div className="bg-zinc-900/40 p-6 rounded-2xl border border-zinc-800/50 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-display font-semibold text-zinc-200">Active Documentary Timelines</h2>
              <button 
                onClick={() => onNavigate("projects")}
                className="text-xs text-violet-400 hover:text-violet-300 font-semibold flex items-center gap-1 group"
              >
                Go to Projects <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {profileProjects.map((proj) => (
                <div 
                  key={proj.id}
                  onClick={() => onSelectProject(proj.id)}
                  className="bg-zinc-950 p-5 rounded-xl border border-zinc-800/80 hover:border-zinc-700 hover:shadow-lg transition-all cursor-pointer flex flex-col justify-between space-y-3"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-violet-950/80 text-violet-300 border border-violet-800/50">
                        {proj.status}
                      </span>
                      <span className="text-zinc-500 text-xs font-mono">{proj.createdDate}</span>
                    </div>
                    <h3 className="text-lg font-display font-medium text-zinc-200 mt-2">{proj.name}</h3>
                    <p className="text-zinc-400 text-xs mt-1 line-clamp-2 leading-relaxed">{proj.description}</p>
                  </div>
                  
                  <div className="flex items-center justify-between text-xs pt-2 border-t border-zinc-900">
                    <span className="text-zinc-500">{proj.folders.length} workspace folders</span>
                    <span className="text-violet-400 font-semibold hover:underline">Open Timeline →</span>
                  </div>
                </div>
              ))}
              
              {profileProjects.length === 0 && (
                <div className="col-span-2 py-10 text-center bg-zinc-950/40 rounded-xl border border-dashed border-zinc-800 text-zinc-500">
                  No active projects found for this profile. Click "Projects Lab" in the menu to create one!
                </div>
              )}
            </div>
          </div>

          {/* Gemini & Local-First Discovery Agent */}
          <div className="bg-gradient-to-br from-violet-950/20 to-zinc-900/60 p-6 rounded-2xl border border-violet-900/30 space-y-6">
            
            {/* Header with Local-First Toggles */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-zinc-800/60">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Cpu className="w-5 h-5 text-violet-400" />
                  <h2 className="text-xl font-display font-semibold text-zinc-200">Director AI Discovery Studio</h2>
                </div>
                <p className="text-xs text-zinc-500">Autonomous asset & source matching powered by local-first context engines.</p>
              </div>

              {/* Toggles */}
              <div className="flex flex-wrap items-center gap-3">
                {/* Engine Mode Toggle */}
                <button
                  type="button"
                  onClick={() => {
                    setLocalAiEnabled(!localAiEnabled);
                    onTriggerAiSuggestions();
                  }}
                  className={`px-3 py-1.5 rounded-xl border text-[10px] font-mono font-bold flex items-center gap-1.5 transition-all ${
                    localAiEnabled 
                      ? "bg-emerald-950/40 border-emerald-800 text-emerald-400" 
                      : "bg-violet-950/40 border-violet-800 text-violet-300"
                  }`}
                >
                  <Cpu className="w-3.5 h-3.5" />
                  {localAiEnabled ? "On-Device Llama-3 (FP16)" : "Cloud Gemini-1.5-Pro"}
                </button>

                {/* Local Knowledge Base Toggle */}
                <button
                  type="button"
                  onClick={() => setSearchLocalFirst(!searchLocalFirst)}
                  className={`px-3 py-1.5 rounded-xl border text-[10px] font-mono font-bold flex items-center gap-1.5 transition-all ${
                    searchLocalFirst 
                      ? "bg-amber-950/40 border-amber-800 text-amber-400" 
                      : "bg-zinc-950 border-zinc-800 text-zinc-500"
                  }`}
                >
                  <HardDrive className="w-3.5 h-3.5" />
                  {searchLocalFirst ? "Local Index First" : "Global Search"}
                </button>
              </div>
            </div>

            {/* Project Selector and Discovery Agent Query bar */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-4">
                <label className="text-zinc-500 font-mono text-[9px] uppercase tracking-wider block mb-1">Target Project Context</label>
                <select
                  value={activeProjectState?.id || ""}
                  onChange={(e) => {
                    const found = db.projects.find(p => p.id === e.target.value);
                    if (found) setActiveProjectState(found);
                  }}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl px-3 py-2 text-xs text-zinc-300 focus:outline-none focus:border-violet-500 font-sans"
                >
                  {profileProjects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                  {profileProjects.length === 0 && (
                    <option value="">Why Do Humans Dance? (Default Context)</option>
                  )}
                </select>
              </div>

              <div className="md:col-span-8">
                <label className="text-zinc-500 font-mono text-[9px] uppercase tracking-wider block mb-1">Guide Discovery Agent (Natural Prompt / Keywords)</label>
                <div className="relative">
                  <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-2.5" />
                  <input
                    type="text"
                    value={discoveryQuery}
                    onChange={(e) => setDiscoveryQuery(e.target.value)}
                    placeholder="e.g. ancient roman roads, primitive tribal rhythm coordination, typewriter..."
                    className="w-full bg-zinc-950 border border-zinc-850 rounded-xl pl-9 pr-4 py-2 text-xs text-zinc-200 focus:outline-none focus:border-violet-500 placeholder-zinc-700"
                  />
                  {discoveryQuery && (
                    <button 
                      onClick={() => setDiscoveryQuery("")}
                      className="absolute right-3.5 top-2 text-zinc-600 hover:text-zinc-400 text-xs font-bold"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Inferred Context and Creative Style Analysis Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Inferred Project Context */}
              <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-900 space-y-2.5">
                <div className="flex justify-between items-center pb-1.5 border-b border-zinc-900">
                  <span className="text-[10px] text-zinc-500 font-mono uppercase tracking-wider font-bold">1. Inferred Project Context:</span>
                  <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-zinc-900 text-violet-300">Semantic Extraction</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] font-sans">
                  <div className="text-zinc-400"><strong className="text-zinc-500 font-normal">Topic:</strong> {discoveryResults.projectContext.topic}</div>
                  <div className="text-zinc-400"><strong className="text-zinc-500 font-normal">Mood:</strong> {discoveryResults.projectContext.mood}</div>
                  <div className="text-zinc-400"><strong className="text-zinc-500 font-normal">Editing Style:</strong> {discoveryResults.projectContext.style}</div>
                  <div className="text-zinc-400"><strong className="text-zinc-500 font-normal">Time Period:</strong> {discoveryResults.projectContext.timePeriod}</div>
                  <div className="text-zinc-400"><strong className="text-zinc-500 font-normal">Humor Level:</strong> {discoveryResults.projectContext.humorLevel}</div>
                  <div className="text-zinc-400"><strong className="text-zinc-500 font-normal">Audience Target:</strong> {discoveryResults.projectContext.audience}</div>
                </div>
              </div>

              {/* Estimated Creator Style Characteristics */}
              <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-900 space-y-2.5">
                <div className="flex justify-between items-center pb-1.5 border-b border-zinc-900">
                  <span className="text-[10px] text-zinc-500 font-mono uppercase tracking-wider font-bold">2. Creator Style Profile (DNA Match):</span>
                  <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-zinc-900 text-emerald-400">Rhythm Analytics</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] font-sans">
                  <div className="text-zinc-400"><strong className="text-zinc-500 font-normal">Editing Pace:</strong> {discoveryResults.creatorStyle.editingPace}</div>
                  <div className="text-zinc-400"><strong className="text-zinc-500 font-normal">SFX Density:</strong> {discoveryResults.creatorStyle.soundEffectUsage}</div>
                  <div className="text-zinc-400"><strong className="text-zinc-500 font-normal">Meme Frequency:</strong> {discoveryResults.creatorStyle.memeFrequency}</div>
                  <div className="text-zinc-400"><strong className="text-zinc-500 font-normal">Zooming Rhythms:</strong> {discoveryResults.creatorStyle.zoomFrequency}</div>
                  <div className="text-zinc-400"><strong className="text-zinc-500 font-normal">Camera sweeps:</strong> {discoveryResults.creatorStyle.cameraMovement}</div>
                  <div className="text-zinc-400"><strong className="text-zinc-500 font-normal">Asset matches:</strong> {discoveryResults.creatorStyle.preferredAssetCategories.join(", ")}</div>
                </div>
              </div>
            </div>

            {/* Smart Discover Outputs Block */}
            <div className="space-y-4">
              
              {/* Output Subheader */}
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-mono font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-violet-400 animate-pulse" />
                  Matched Library & Suggested Public Assets ({discoveryResults.recommendedAssets.length})
                </h3>
                <span className="text-[10px] text-zinc-500">Matches your style DNA pacing requirements</span>
              </div>

              {/* Suggestions Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {discoveryResults.recommendedAssets.map((sug) => (
                  <div key={sug.id} className="bg-zinc-950 p-4 rounded-xl border border-zinc-900 hover:border-zinc-800 transition-all space-y-3 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-start">
                        <span className="text-xs font-mono font-bold text-zinc-300 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-violet-400 animate-pulse"></span>
                          {sug.name}
                        </span>
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-zinc-900 text-zinc-500">
                          {sug.category}
                        </span>
                      </div>
                      
                      {/* Image Thumbnail Preview */}
                      {sug.type === "Image" && sug.url && (
                        <div className="aspect-video w-full rounded-lg overflow-hidden border border-zinc-900 bg-zinc-900 relative group">
                          <img 
                            src={sug.url} 
                            alt={sug.name} 
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      )}

                      <p className="text-zinc-400 text-xs leading-relaxed">{sug.whyRecommended}</p>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-zinc-900/50">
                      <div className="flex flex-wrap gap-1">
                        {sug.tags.map((t, i) => (
                          <span key={i} className="text-[9px] bg-zinc-900 px-2 py-0.5 rounded text-zinc-500 font-mono">
                            #{t}
                          </span>
                        ))}
                      </div>

                      <div className="flex justify-between items-center text-[10px] text-zinc-500 font-mono">
                        <span className="truncate max-w-[150px]">© {sug.attribution}</span>
                        <a 
                          href={sug.url} 
                          target="_blank" 
                          referrerPolicy="no-referrer"
                          className="text-violet-400 hover:text-violet-300 flex items-center gap-1"
                        >
                          Open Original <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Intelligent Source Discovery Section */}
              <div className="space-y-3 pt-4 border-t border-zinc-850/60">
                <div className="flex justify-between items-center">
                  <h3 className="text-xs font-mono font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-violet-400" />
                    Intelligent Source Discovery (Ranked Reference Citations)
                  </h3>
                  <span className="text-[9px] text-zinc-500">Autonomous scientific and archival sweeps</span>
                </div>

                <div className="space-y-3">
                  {discoveryResults.recommendedSources.map((source) => (
                    <div key={source.id} className="bg-zinc-950 p-4 rounded-xl border border-zinc-900 space-y-2.5 hover:border-zinc-850 transition-colors">
                      <div className="flex justify-between items-start">
                        <div className="space-y-0.5">
                          <h4 className="text-xs font-semibold text-zinc-200 flex items-center gap-2">
                            {source.title}
                            <span className="text-[9px] bg-emerald-950/40 border border-emerald-900/50 text-emerald-400 px-1.5 rounded font-mono">
                              Relevance: {source.relevanceScore}%
                            </span>
                          </h4>
                          <p className="text-[10px] text-zinc-500">{source.author} • {source.website} ({source.license})</p>
                        </div>
                        <a 
                          href={source.url} 
                          target="_blank" 
                          referrerPolicy="no-referrer"
                          className="bg-zinc-900 hover:bg-zinc-800 text-zinc-300 px-2.5 py-1 rounded-lg border border-zinc-800 text-[10px] font-mono flex items-center gap-1"
                        >
                          Open Original Source <ExternalLink className="w-3 h-3 text-zinc-400" />
                        </a>
                      </div>

                      <p className="text-zinc-400 text-xs leading-relaxed">{source.summary}</p>
                      
                      <div className="p-2 bg-zinc-900/60 rounded border border-zinc-850 text-[10px] text-zinc-500 italic">
                        <span className="text-zinc-400 font-mono not-italic uppercase font-bold text-[8px] tracking-wide block mb-0.5">Why discovery engine parsed:</span>
                        "{source.whyRecommended}"
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

          </div>

        </div>

        {/* Right 1 Column: Favorite Assets & Download Center Overview */}
        <div className="space-y-6">
          
          {/* Favorite Assets Preview */}
          <div className="bg-zinc-900/40 p-6 rounded-2xl border border-zinc-800/50 space-y-4">
            <h2 className="text-xl font-display font-semibold text-zinc-200">Favorite Assets</h2>
            
            <div className="space-y-3">
              {favoriteAssets.map((asset) => (
                <div 
                  key={asset.id}
                  onClick={() => onSelectAsset(asset)}
                  className="bg-zinc-950 p-3 rounded-xl border border-zinc-800/80 hover:border-zinc-700 transition-all flex items-center gap-3 cursor-pointer group"
                >
                  <div className="w-12 h-12 rounded bg-zinc-900 overflow-hidden relative flex-shrink-0">
                    <img 
                      src={asset.thumbnailUrl || asset.url} 
                      alt={asset.name} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform" 
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between items-center">
                      <h4 className="text-xs font-semibold text-zinc-200 truncate pr-2">{asset.name}</h4>
                      <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 flex-shrink-0" />
                    </div>
                    <div className="flex justify-between items-center mt-1 text-[10px] text-zinc-500 font-mono">
                      <span>{asset.type}</span>
                      <span>{asset.metadata.size}</span>
                    </div>
                  </div>
                </div>
              ))}

              {favoriteAssets.length === 0 && (
                <div className="text-center py-10 text-zinc-500 text-xs border border-dashed border-zinc-800 rounded-xl">
                  No assets starred. Mark stars in the "Asset Browser" to bookmark favorites!
                </div>
              )}
            </div>
          </div>

          {/* Recent Downloads & Background Processes */}
          <div className="bg-zinc-900/40 p-6 rounded-2xl border border-zinc-800/50 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-display font-semibold text-zinc-200">Recent Downloads</h2>
              <button 
                onClick={() => onNavigate("downloader")}
                className="text-xs text-violet-400 hover:text-violet-300 font-semibold flex items-center gap-1 group"
              >
                Downloader <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>

            <div className="space-y-3">
              {recentDownloads.map((dl) => (
                <div key={dl.id} className="bg-zinc-950 p-3 rounded-xl border border-zinc-800/80 space-y-2">
                  <div className="flex justify-between items-start text-xs">
                    <span className="font-semibold text-zinc-200 truncate pr-2 font-mono">{dl.name}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                      dl.status === "Completed" ? "bg-emerald-950 text-emerald-400" :
                      dl.status === "Downloading" ? "bg-violet-950 text-violet-400 animate-pulse" :
                      "bg-zinc-800 text-zinc-400"
                    }`}>
                      {dl.status}
                    </span>
                  </div>
                  
                  {/* Progress Bar */}
                  <div className="space-y-1">
                    <div className="w-full bg-zinc-900 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-300 ${
                          dl.status === "Completed" ? "bg-emerald-500" : "bg-violet-500"
                        }`}
                        style={{ width: `${dl.progress}%` }}
                      ></div>
                    </div>
                    <div className="flex justify-between items-center text-[10px] text-zinc-500 font-mono">
                      <span>Source: {dl.source}</span>
                      <span>{dl.progress}%</span>
                    </div>
                  </div>
                </div>
              ))}

              {recentDownloads.length === 0 && (
                <div className="text-center py-8 text-zinc-500 text-xs border border-dashed border-zinc-800 rounded-xl">
                  Queue empty. Grab assets in the Downloader!
                </div>
              )}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
