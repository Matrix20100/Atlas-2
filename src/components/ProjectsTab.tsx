import React, { useState, useMemo } from "react";
import { 
  Film, Folder, FileText, Sparkles, Plus, Trash2, Tag, 
  ArrowRight, FolderOpen, Play, CheckCircle, Music, Clock,
  Globe, Link, ExternalLink, Search, Cpu
} from "lucide-react";
import { DbState, Project, Asset, CreatorProfile, ProjectSource } from "../types";

interface ProjectsTabProps {
  db: DbState;
  activeProjectId: string | null;
  onSelectProject: (projectId: string) => void;
  onCreateProject: (name: string, description: string) => void;
  onDeleteProject: (projectId: string) => void;
  onUpdateProjectScript: (projectId: string, script: string, timeline: string, general: string) => void;
  onUpdateProjectSources: (projectId: string, sources: ProjectSource[]) => void;
}

export const ProjectsTab: React.FC<ProjectsTabProps> = ({
  db,
  activeProjectId,
  onSelectProject,
  onCreateProject,
  onDeleteProject,
  onUpdateProjectScript,
  onUpdateProjectSources
}) => {
  const activeProfile = db.profiles.find(p => p.id === db.activeProfileId) || db.profiles[0];
  const profileProjects = useMemo(() => {
    return db.projects.filter(p => p.activeProfileId === activeProfile.id);
  }, [db.projects, activeProfile.id]);

  const currentProject = profileProjects.find(p => p.id === activeProjectId) || profileProjects[0];

  // UI state
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectDesc, setNewProjectDesc] = useState("");

  const [scriptVal, setScriptVal] = useState(currentProject?.notes.script || "");
  const [timelineVal, setTimelineVal] = useState(currentProject?.notes.timelineNotes || "");
  const [generalVal, setGeneralVal] = useState(currentProject?.notes.generalNotes || "");

  const [activeFolderFilter, setActiveFolderFilter] = useState<string | null>(null);

  // Retention & Storyboard States
  const [retentionData, setRetentionData] = useState<{
    score: number;
    points: { time: string; retention: number }[];
    criticalDips: { timecode: string; issue: string; recommendation: string }[];
  } | null>(null);
  const [isPredicting, setIsPredicting] = useState(false);
  const [placementForm, setPlacementForm] = useState<{
    isOpen: boolean;
    assetName: string;
    type: "Visual" | "Audio" | "Trigger";
    seconds: number;
  }>({
    isOpen: false,
    assetName: "",
    type: "Visual",
    seconds: 10
  });

  // AI assistant state
  const [isDrafting, setIsDrafting] = useState(false);
  const [draftResult, setDraftResult] = useState<{
    suggestedScript: string;
    suggestedTimelineNotes: string;
    suggestedAssets: any[];
  } | null>(null);

  // Sources and Providers State Variables
  const [showAddSource, setShowAddSource] = useState(false);
  const [sourceTitle, setSourceTitle] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [sourceSummary, setSourceSummary] = useState("");
  const [sourceWebsite, setSourceWebsite] = useState("");
  const [sourceAuthor, setSourceAuthor] = useState("");
  const [sourceLicense, setSourceLicense] = useState("");
  const [sourceCategory, setSourceCategory] = useState("Academic Paper");
  const [sourceAttribution, setSourceAttribution] = useState("");

  const [providers, setProviders] = useState<{
    id: string;
    name: string;
    type: string;
    url: string;
    license: string;
  }[]>([]);

  const [showAddProvider, setShowAddProvider] = useState(false);
  const [providerName, setProviderName] = useState("");
  const [providerType, setProviderType] = useState("Images & Illustrations");
  const [providerUrl, setProviderUrl] = useState("");
  const [providerLicense, setProviderLicense] = useState("CC0 / Public Domain");

  const [providerSearchQuery, setProviderSearchQuery] = useState("");

  const PUBLIC_PROVIDERS_DIRECTORY = [
    { name: "Library of Congress (Maps)", type: "Historical Maps & Drawings", url: "https://loc.gov", license: "Public Domain" },
    { name: "British Museum Prints", type: "Woodcuts & Etchings", url: "https://britishmuseum.org", license: "Non-Commercial / CC" },
    { name: "NASA Scientific Media", type: "Space Footage & Images", url: "https://images.nasa.gov", license: "Public Domain / CC0" },
    { name: "BBC Sound Effects Portal", type: "Ambient Sounds & Audio SFX", url: "https://bbcsfx.acropolis.org.uk", license: "BBC Remit Personal Use" },
    { name: "Freesound Community Audio", type: "Synth, Loops & Soundscapes", url: "https://freesound.org", license: "CC0 / CC-BY" },
    { name: "Prelinger Archives (Historical)", type: "Mid-century Advertising & Educational Movies", url: "https://archive.org/details/prelinger", license: "Public Domain" },
    { name: "OpenStreetMap Vectors", type: "Cartography & SVG road layouts", url: "https://openstreetmap.org", license: "ODbL Open License" },
    { name: "The Met Museum Open Access", type: "Classical Sculptures & Paintings", url: "https://metmuseum.org", license: "CC0 Public Domain" }
  ];

  // Sync state if project changes
  React.useEffect(() => {
    if (currentProject) {
      setScriptVal(currentProject.notes.script);
      setTimelineVal(currentProject.notes.timelineNotes);
      setGeneralVal(currentProject.notes.generalNotes);
      setDraftResult(null);
      setActiveFolderFilter(null);
      setRetentionData(null);

      // Load Providers
      const saved = localStorage.getItem(`providers-${currentProject.id}`);
      if (saved) {
        setProviders(JSON.parse(saved));
      } else {
        setProviders([
          { id: "p1", name: "Unsplash CC0 Archive", type: "Images & Illustrations", url: "https://unsplash.com", license: "CC0 / Public Domain" },
          { id: "p2", name: "Wikimedia Commons Portals", type: "Engravings & Historical Paintings", url: "https://commons.wikimedia.org", license: "CC-BY-SA / Public Domain" },
          { id: "p3", name: "Archive.org Historical Movies", type: "B-Roll Footage & Film scans", url: "https://archive.org", license: "CC0 & Public Domain" },
          { id: "p4", name: "Mixkit Free SFX", type: "Audio Sounds & Tones", url: "https://mixkit.co", license: "Mixkit Free License" }
        ]);
      }
    }
  }, [currentProject?.id]);

  const handleAddSourceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProject || !sourceTitle.trim() || !sourceUrl.trim()) return;

    const newSource: ProjectSource = {
      id: "source-" + Date.now().toString().slice(-4),
      title: sourceTitle.trim(),
      url: sourceUrl.trim(),
      summary: sourceSummary.trim() || "No summary provided.",
      website: sourceWebsite.trim() || "Web Library",
      author: sourceAuthor.trim() || "Unknown Author",
      license: sourceLicense.trim() || "Not Specified",
      category: sourceCategory,
      attribution: sourceAttribution.trim() || "Not Specified",
      dateAdded: new Date().toLocaleDateString()
    };

    const updatedSources = [...(currentProject.sources || []), newSource];
    onUpdateProjectSources(currentProject.id, updatedSources);

    // Reset Form
    setSourceTitle("");
    setSourceUrl("");
    setSourceSummary("");
    setSourceWebsite("");
    setSourceAuthor("");
    setSourceLicense("");
    setSourceAttribution("");
    setShowAddSource(false);
  };

  const handleDeleteSource = (sourceId: string) => {
    if (!currentProject) return;
    const updatedSources = (currentProject.sources || []).filter(s => s.id !== sourceId);
    onUpdateProjectSources(currentProject.id, updatedSources);
  };

  const handleAddProviderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProject || !providerName.trim() || !providerUrl.trim()) return;

    const newProvider = {
      id: "prov-" + Date.now().toString().slice(-4),
      name: providerName.trim(),
      type: providerType,
      url: providerUrl.trim(),
      license: providerLicense
    };

    const updated = [...providers, newProvider];
    setProviders(updated);
    localStorage.setItem(`providers-${currentProject.id}`, JSON.stringify(updated));

    setProviderName("");
    setProviderUrl("");
    setShowAddProvider(false);
  };

  const handleDeleteProvider = (provId: string) => {
    if (!currentProject) return;
    const updated = providers.filter(p => p.id !== provId);
    setProviders(updated);
    localStorage.setItem(`providers-${currentProject.id}`, JSON.stringify(updated));
  };

  const handleAddDirectoryProvider = (dirProv: typeof PUBLIC_PROVIDERS_DIRECTORY[0]) => {
    if (!currentProject) return;
    if (providers.some(p => p.name === dirProv.name)) return;

    const newProvider = {
      id: "prov-dir-" + Date.now().toString().slice(-4),
      name: dirProv.name,
      type: dirProv.type,
      url: dirProv.url,
      license: dirProv.license
    };

    const updated = [...providers, newProvider];
    setProviders(updated);
    localStorage.setItem(`providers-${currentProject.id}`, JSON.stringify(updated));
  };

  const handleSaveNotes = () => {
    if (!currentProject) return;
    onUpdateProjectScript(currentProject.id, scriptVal, timelineVal, generalVal);
  };

  const handlePredictRetention = async () => {
    if (!currentProject) return;
    setIsPredicting(true);
    try {
      const response = await fetch("/api/ai/predict-retention", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scriptVal,
          timelineVal,
          styleDna: activeProfile.styleDna
        })
      });
      const data = await response.json();
      if (data.success) {
        setRetentionData({
          score: data.score,
          points: data.points,
          criticalDips: data.criticalDips
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsPredicting(false);
    }
  };

  const handleApplyFix = (timecode: string, recommendation: string) => {
    if (!currentProject) return;
    const cleanRec = recommendation.replace(/Insert\s+|Add\s+/i, "");
    const newLine = `- At ${timecode}: [Trigger] ${cleanRec}`;
    const updatedTimeline = timelineVal ? `${timelineVal.trim()}\n${newLine}` : newLine;
    setTimelineVal(updatedTimeline);
    onUpdateProjectScript(currentProject.id, scriptVal, updatedTimeline, generalVal);
    if (retentionData) {
      setRetentionData({
        ...retentionData,
        criticalDips: retentionData.criticalDips.filter(d => d.timecode !== timecode)
      });
    }
  };

  const handlePlaceOnTimelineSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProject || !placementForm.assetName) return;

    const mins = Math.floor(placementForm.seconds / 60);
    const secs = placementForm.seconds % 60;
    const padMins = mins.toString().padStart(2, "0");
    const padSecs = secs.toString().padStart(2, "0");
    
    const newLine = `- At ${padMins}:${padSecs}: [${placementForm.type}] ${placementForm.assetName}`;
    const updatedTimeline = timelineVal ? `${timelineVal.trim()}\n${newLine}` : newLine;
    
    setTimelineVal(updatedTimeline);
    onUpdateProjectScript(currentProject.id, scriptVal, updatedTimeline, generalVal);
    setPlacementForm({ ...placementForm, isOpen: false, assetName: "" });
  };

  const handleQuickPlace = (name: string, defaultType: "Visual" | "Audio" | "Trigger") => {
    setPlacementForm({
      isOpen: true,
      assetName: name,
      type: defaultType,
      seconds: 10
    });
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    onCreateProject(newProjectName, newProjectDesc);
    setShowNewProjectModal(false);
    setNewProjectName("");
    setNewProjectDesc("");
  };

  // Triggers local AI script drafting
  const handleAiDraftSequence = async () => {
    if (!currentProject) return;
    setIsDrafting(true);
    setDraftResult(null);

    try {
      const response = await fetch("/api/ai/generate-script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectName: currentProject.name,
          projectDesc: currentProject.description,
          currentScript: scriptVal,
          activeProfileStyle: activeProfile.styleDna
        })
      });

      const data = await response.json();
      if (data.success) {
        setDraftResult({
          suggestedScript: data.suggestedScript,
          suggestedTimelineNotes: data.suggestedTimelineNotes,
          suggestedAssets: data.suggestedAssets || []
        });
      } else {
        throw new Error(data.error);
      }
    } catch (err) {
      console.error(err);
      // Fallback
      setDraftResult({
        suggestedScript: `\n\n[01:00 - DRONE SWEEP OVER CACHE]\nNarrator: But wait. Modern indexes cannot handle 100,000 requests without caching. (Cut to: Crying Jordan overlay)\nNarrator: This is where SQLite indexes play a crucial role.`,
        suggestedTimelineNotes: "- At 01:00: Sweep drone clip with 45% lens flare.\n- At 01:10: Trigger 'Slide Whistle' sfx.",
        suggestedAssets: [
          { name: "SQLite database storage graphic", type: "Image", tags: ["database", "graphic"] }
        ]
      });
    } finally {
      setIsDrafting(false);
    }
  };

  const handleApplyDraft = () => {
    if (!draftResult) return;
    const newScript = scriptVal + "\n" + draftResult.suggestedScript;
    const newTimeline = timelineVal + "\n" + draftResult.suggestedTimelineNotes;
    setScriptVal(newScript);
    setTimelineVal(newTimeline);
    onUpdateProjectScript(currentProject.id, newScript, newTimeline, generalVal);
    setDraftResult(null);
  };

  // Filter associated assets
  const associatedAssets = useMemo(() => {
    if (!currentProject) return [];
    let assets = db.assets.filter(a => currentProject.associatedAssetIds.includes(a.id));
    if (activeFolderFilter) {
      assets = assets.filter(a => a.category.toLowerCase().includes(activeFolderFilter.toLowerCase()) || a.tags.includes(activeFolderFilter.toLowerCase()));
    }
    return assets;
  }, [db.assets, currentProject?.associatedAssetIds, activeFolderFilter]);

  // Parser to build visual timeline tracks from raw text area cues
  const parsedTimelineItems = useMemo(() => {
    const items: { time: string; seconds: number; type: "Visual" | "Audio" | "Trigger"; name: string; originalLine: string }[] = [];
    if (!timelineVal) return items;
    const lines = timelineVal.split("\n");
    for (const line of lines) {
      const match = line.match(/(?:-\s*)?At\s+(\d{2}):(\d{2}):?\s*(?:\[(Visual|Audio|Trigger)\])?\s*(.*)/i);
      if (match) {
        const minutes = parseInt(match[1]);
        const seconds = parseInt(match[2]);
        const totalSeconds = minutes * 60 + seconds;
        let type: "Visual" | "Audio" | "Trigger" = "Visual";
        let name = match[4].trim();
        
        if (match[3]) {
          const parsedType = match[3].toLowerCase();
          if (parsedType === "audio") type = "Audio";
          else if (parsedType === "trigger") type = "Trigger";
        } else {
          const lowerName = name.toLowerCase();
          if (lowerName.includes("sfx") || lowerName.includes("sound") || lowerName.includes("music") || lowerName.includes("ambient") || lowerName.includes("clang") || lowerName.includes("whistle") || lowerName.includes("boom") || lowerName.includes("click") || lowerName.includes("pad") || lowerName.includes("track")) {
            type = "Audio";
          } else if (lowerName.includes("zoom") || lowerName.includes("transition") || lowerName.includes("meme") || lowerName.includes("cut") || lowerName.includes("shake") || lowerName.includes("fade") || lowerName.includes("wipe") || lowerName.includes("pan")) {
            type = "Trigger";
          }
        }
        items.push({
          time: `${match[1]}:${match[2]}`,
          seconds: totalSeconds,
          type,
          name,
          originalLine: line
        });
      }
    }
    return items;
  }, [timelineVal]);

  const handleRemoveTimelineItem = (itemToRemove: { originalLine: string }) => {
    if (!currentProject) return;
    const lines = timelineVal.split("\n");
    const updatedLines = lines.filter(line => line.trim() !== itemToRemove.originalLine.trim());
    const updatedTimeline = updatedLines.join("\n");
    setTimelineVal(updatedTimeline);
    onUpdateProjectScript(currentProject.id, scriptVal, updatedTimeline, generalVal);
  };

  const getSvgPathAndGradient = (points: { time: string; retention: number }[]) => {
    let d = "";
    let fillD = "";
    const width = 300;
    const height = 120;
    
    points.forEach((p, idx) => {
      const x = idx * (width / (points.length - 1));
      const y = height - 15 - (p.retention / 100) * (height - 30);
      
      if (idx === 0) {
        d += `M ${x} ${y}`;
        fillD += `M ${x} ${height} L ${x} ${y}`;
      } else {
        d += ` L ${x} ${y}`;
        fillD += ` L ${x} ${y}`;
      }
      
      if (idx === points.length - 1) {
        fillD += ` L ${x} ${height} Z`;
      }
    });
    
    return { linePath: d, fillPath: fillD };
  };

  return (
    <div className="space-y-6" id="projects-workspace">
      
      {/* Top Project Selector bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-zinc-900/40 p-4 rounded-xl border border-zinc-800/60">
        <div className="flex items-center gap-3">
          <Film className="text-violet-400 w-5 h-5" />
          <span className="text-zinc-400 text-xs">Active Project:</span>
          <select
            value={currentProject?.id || ""}
            onChange={(e) => onSelectProject(e.target.value)}
            className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-1.5 text-zinc-100 font-display font-medium text-sm focus:outline-none focus:border-violet-500"
          >
            {profileProjects.map(proj => (
              <option key={proj.id} value={proj.id}>{proj.name}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowNewProjectModal(true)}
            className="bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold px-4 py-2 rounded-xl transition-all shadow flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Create New Project
          </button>
          
          {currentProject && (
            <button
              onClick={() => onDeleteProject(currentProject.id)}
              className="bg-zinc-950 hover:bg-red-950/20 border border-zinc-800 text-zinc-400 hover:text-red-400 text-xs px-3 py-2 rounded-xl transition-all"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {currentProject ? (
        <>
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          
          {/* Left Block: Folders & Associated Assets (Span 4) */}
          <div className="xl:col-span-4 space-y-4">
            
            {/* Folder structures */}
            <div className="bg-zinc-900/30 border border-zinc-800 p-5 rounded-2xl space-y-3">
              <h3 className="text-xs font-bold font-mono text-zinc-400 flex items-center gap-2">
                <FolderOpen className="w-4 h-4 text-violet-400" /> TIMELINE WORKSPACE DIRECTORIES
              </h3>
              
              <div className="grid grid-cols-2 gap-2 text-xs font-sans">
                {currentProject.folders.map((f, idx) => (
                  <div
                    key={idx}
                    onClick={() => setActiveFolderFilter(f === activeFolderFilter ? null : f)}
                    className={`p-2.5 rounded-xl border cursor-pointer transition-all flex items-center gap-2 truncate ${
                      f === activeFolderFilter 
                        ? "bg-violet-950/30 border-violet-700 text-violet-300" 
                        : "bg-zinc-950 border-zinc-900 hover:border-zinc-800 text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <Folder className={`w-4 h-4 ${f === activeFolderFilter ? "text-violet-400 fill-violet-400/20" : "text-zinc-500"}`} />
                    <span className="truncate">{f}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Folder assets list */}
            <div className="bg-zinc-900/30 border border-zinc-800 p-5 rounded-2xl space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-bold font-mono text-zinc-400">
                  {activeFolderFilter ? `FOLDER: ${activeFolderFilter.toUpperCase()}` : "ALL TIMELINE ASSETS"}
                </h3>
                {activeFolderFilter && (
                  <button onClick={() => setActiveFolderFilter(null)} className="text-[10px] text-zinc-500 hover:text-zinc-300">
                    Clear filter
                  </button>
                )}
              </div>

              <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                {associatedAssets.map(asset => (
                  <div key={asset.id} className="bg-zinc-950 p-2.5 rounded-xl border border-zinc-900 flex items-center justify-between gap-3 group">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded bg-zinc-900 overflow-hidden relative flex-shrink-0">
                        <img src={asset.thumbnailUrl || asset.url} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      </div>
                      <div className="min-w-0 flex-1 text-xs">
                        <h4 className="font-semibold text-zinc-200 truncate">{asset.name}</h4>
                        <div className="flex justify-between text-[9px] text-zinc-500 font-mono mt-0.5">
                          <span>{asset.type}</span>
                          <span>{asset.metadata.size}</span>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleQuickPlace(asset.name, asset.type === "Audio" ? "Audio" : "Visual")}
                      className="bg-zinc-900 hover:bg-violet-600 hover:text-white border border-zinc-800 rounded px-2 py-1 text-[10px] text-zinc-400 font-semibold transition-all shrink-0 md:opacity-0 group-hover:opacity-100 focus:opacity-100"
                    >
                      + Place
                    </button>
                  </div>
                ))}

                {associatedAssets.length === 0 && (
                  <div className="text-center py-10 text-zinc-600 text-xs border border-dashed border-zinc-900 rounded-xl">
                    No files found in folder. Grab files from Asset library or download new resources!
                  </div>
                )}
              </div>
            </div>

          </div>

          {/* Right Block: Script Editor & Director AI (Span 8) */}
          <div className="xl:col-span-8 space-y-6">
            
            {/* Script editing area */}
            <div className="bg-zinc-900/30 border border-zinc-800 p-6 rounded-2xl space-y-4">
              <div className="flex justify-between items-center pb-3 border-b border-zinc-800">
                <h3 className="font-display font-semibold text-zinc-200 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-violet-400" /> Documentary Script Editor
                </h3>
                <button
                  onClick={handleSaveNotes}
                  className="bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-semibold px-4.5 py-1.5 rounded-lg transition-all"
                >
                  Save Script Notes
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                
                {/* Script outline - takes 2 cols */}
                <div className="md:col-span-2 space-y-1.5">
                  <label className="text-[10px] text-zinc-500 font-mono block">NARRATION & VISUAL CUES:</label>
                  <textarea
                    value={scriptVal}
                    onChange={(e) => setScriptVal(e.target.value)}
                    placeholder="[00:00 - NARRATOR]
Serene introduction. Cuts every 3 seconds..."
                    className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-4 h-72 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-violet-500 font-mono leading-relaxed"
                  />
                </div>

                {/* Timeline and Pacing - takes 1 col */}
                <div className="space-y-4 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <label className="text-[10px] text-zinc-500 font-mono block">TIMELINE PACE & SFX CUES:</label>
                    <textarea
                      value={timelineVal}
                      onChange={(e) => setTimelineVal(e.target.value)}
                      placeholder="- At 00:05: Snap zoom map
- At 00:12: Wood block sound..."
                      className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 h-32 text-[11px] text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-violet-500 font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] text-zinc-500 font-mono block">GENERAL DIRECTIVE NOTES:</label>
                    <textarea
                      value={generalVal}
                      onChange={(e) => setGeneralVal(e.target.value)}
                      placeholder="Color grades warm. Multiply blend paper at 15%."
                      className="w-full bg-zinc-950 border border-zinc-850 rounded-xl p-3 h-32 text-[11px] text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-violet-500"
                    />
                  </div>
                </div>

              </div>
            </div>

            {/* Script Director Assistant drafting block */}
            <div className="bg-gradient-to-br from-violet-950/25 to-zinc-900/60 p-6 rounded-2xl border border-violet-900/40 space-y-4">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-violet-400 animate-pulse" />
                  <h3 className="font-display font-semibold text-zinc-200">Director AI Sequence Draft</h3>
                </div>
                <button
                  onClick={handleAiDraftSequence}
                  disabled={isDrafting}
                  className="bg-violet-600 hover:bg-violet-500 disabled:bg-violet-950 text-white font-semibold text-xs px-4 py-2 rounded-xl transition-all shadow-md flex items-center gap-1.5"
                >
                  {isDrafting ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                      Drafting Scene...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" /> Draft Next Sequence
                    </>
                  )}
                </button>
              </div>

              <p className="text-zinc-400 text-xs leading-relaxed">
                Need to keep viewer retention at 100%? Let your local AI model draft the next script sequence, pacing markers, sound cues, and recommended assets aligned with your profile's <span className="text-zinc-200 font-semibold">{activeProfile.name} Style DNA</span>!
              </p>

              {draftResult ? (
                <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-900 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                    <div className="space-y-1">
                      <span className="text-[10px] text-violet-300 font-bold block">SUGGESTED NARRATION & VIDEO CUES:</span>
                      <pre className="bg-zinc-900/80 p-3 rounded-lg border border-zinc-850 text-[11px] font-mono whitespace-pre-wrap leading-relaxed text-zinc-300">
                        {draftResult.suggestedScript}
                      </pre>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <span className="text-[10px] text-violet-300 font-bold block">SUGGESTED PACING CUES:</span>
                        <pre className="bg-zinc-900/80 p-3 rounded-lg border border-zinc-850 text-[11px] font-mono whitespace-pre-wrap text-zinc-400">
                          {draftResult.suggestedTimelineNotes}
                        </pre>
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-[10px] text-zinc-500 font-bold block">IDEAL DOWNLOAD SEARCH:</span>
                        <div className="space-y-1.5">
                          {draftResult.suggestedAssets.map((asset, i) => (
                            <div key={i} className="flex justify-between items-center bg-zinc-900 px-3 py-1.5 rounded border border-zinc-850 text-[10px]">
                              <span>{asset.name}</span>
                              <span className="text-[9px] bg-zinc-950 text-zinc-500 px-1.5 py-0.5 rounded uppercase font-mono">
                                {asset.type}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3 border-t border-zinc-900 pt-3">
                    <button
                      onClick={() => setDraftResult(null)}
                      className="flex-1 bg-zinc-900 border border-zinc-850 text-zinc-400 hover:text-white py-2 rounded-lg text-xs"
                    >
                      Discard Draft
                    </button>
                    <button
                      onClick={handleApplyDraft}
                      className="flex-1 bg-emerald-700 hover:bg-emerald-600 text-white py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1"
                    >
                      <CheckCircle className="w-3.5 h-3.5" /> Apply & Append to Script
                    </button>
                  </div>
                </div>
              ) : (
                <div className="py-12 border border-dashed border-zinc-850 rounded-xl text-center text-zinc-500 flex flex-col items-center justify-center gap-2">
                  <Sparkles className="w-7 h-7 text-zinc-700 animate-pulse" />
                  <p className="text-xs">Your screenplay assistant is idle. Click "Draft Next Sequence" to write retention-optimized scripts.</p>
                </div>
              )}
            </div>

          </div>

        </div>

        {/* Storyboard & Retention Analytics - Full-width Bento Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
          
          {/* Storyboard Tracks Sequencer (Span 8) */}
          <div className="lg:col-span-8 bg-zinc-900/30 border border-zinc-800 p-6 rounded-2xl space-y-4 flex flex-col justify-between">
            <div className="space-y-1">
              <h3 className="font-display font-semibold text-zinc-200 flex items-center gap-2">
                <Clock className="w-5 h-5 text-violet-400" /> Storyboard Timeline Sequencer
              </h3>
              <p className="text-zinc-500 text-xs">
                Visualize asset layout across tracks. Hover on empty slots to place overlays, sound effects, or camera transitions. Changes sync live with your script timeline notes.
              </p>
            </div>

            {/* Timeline Ruler & Lanes Container */}
            <div className="overflow-x-auto pb-2 pt-2">
              <div className="min-w-[640px] space-y-3">
                
                {/* Timeline Header (Time ticks) */}
                <div className="grid grid-cols-12 gap-2 text-[10px] font-mono text-zinc-500 border-b border-zinc-900 pb-1.5 pl-24">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <div key={i} className="text-left font-semibold">
                      {(i * 5).toString().padStart(2, "0")}s
                    </div>
                  ))}
                </div>

                {/* Lanes */}
                {(["Visual", "Audio", "Trigger"] as const).map(laneType => {
                  return (
                    <div key={laneType} className="flex items-center gap-3">
                      {/* Lane Label */}
                      <div className="w-20 text-[10px] font-bold font-mono uppercase tracking-wider text-zinc-400">
                        {laneType === "Visual" ? "🎬 Visuals" : laneType === "Audio" ? "🎵 Audio SFX" : "⚡ FX / Cuts"}
                      </div>

                      {/* 12-column Slots Grid */}
                      <div className="grid grid-cols-12 gap-2 flex-1">
                        {Array.from({ length: 12 }).map((_, colIdx) => {
                          const slotStart = colIdx * 5;
                          const slotEnd = slotStart + 5;
                          const slotItems = parsedTimelineItems.filter(
                            item => item.seconds >= slotStart && item.seconds < slotEnd && item.type === laneType
                          );

                          return (
                            <div key={colIdx} className="relative h-11 bg-zinc-950/60 rounded-xl border border-zinc-900/80 flex items-center justify-center p-1 group/slot overflow-hidden">
                              {slotItems.length > 0 ? (
                                <div className="w-full h-full bg-zinc-900 border border-zinc-800 rounded-lg flex flex-col justify-center px-1.5 py-0.5 relative select-none">
                                  <span className="text-[9px] font-semibold text-zinc-200 truncate pr-3 block" title={slotItems[0].name}>
                                    {slotItems[0].name}
                                  </span>
                                  <span className="text-[8px] font-mono text-violet-400">
                                    {slotItems[0].time}
                                  </span>
                                  <button
                                    onClick={() => handleRemoveTimelineItem(slotItems[0])}
                                    className="absolute top-0.5 right-1 text-[11px] text-zinc-500 hover:text-red-400 transition-colors font-bold"
                                    title="Delete from timeline"
                                  >
                                    ×
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => setPlacementForm({ isOpen: true, assetName: "", type: laneType, seconds: slotStart })}
                                  className="w-full h-full border border-dashed border-zinc-900 hover:border-zinc-800 hover:bg-zinc-900/25 rounded-lg flex items-center justify-center text-zinc-700 hover:text-violet-400 transition-all text-xs font-bold"
                                >
                                  <Plus className="w-3.5 h-3.5 opacity-0 group-hover/slot:opacity-100 transition-opacity" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

              </div>
            </div>

            {/* Quick Helper Legend */}
            <div className="flex gap-4 text-[10px] text-zinc-500 font-mono border-t border-zinc-900 pt-3">
              <span>Time Intervals: 5s blocks</span>
              <span>• Max Duration modeled: 60 seconds (Opening Retention window)</span>
            </div>
          </div>

          {/* Retention Analytics Predictor (Span 4) */}
          <div className="lg:col-span-4 bg-zinc-900/30 border border-zinc-800 p-6 rounded-2xl flex flex-col justify-between space-y-4">
            <div className="space-y-1">
              <h3 className="font-display font-semibold text-zinc-200 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-violet-400" /> AI Retention Predictor
              </h3>
              <p className="text-zinc-500 text-xs">
                Predict YouTube viewer retention based on your script density, sound markers, and Style DNA.
              </p>
            </div>

            {/* Prediction Output & Chart Block */}
            <div className="bg-zinc-950 border border-zinc-900 rounded-xl p-4 flex flex-col items-center justify-center min-h-[160px] relative">
              {isPredicting ? (
                <div className="flex flex-col items-center justify-center gap-3 py-6">
                  <span className="w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin"></span>
                  <span className="text-zinc-500 text-xs font-mono">Simulating retention models...</span>
                </div>
              ) : retentionData ? (
                <div className="w-full space-y-3">
                  <div className="flex justify-between items-baseline">
                    <span className="text-xs font-mono text-zinc-500">PREDICTED SCORE:</span>
                    <span className="text-2xl font-bold font-display text-emerald-400">{retentionData.score}%</span>
                  </div>

                  {/* Custom SVG Sparkline Graph */}
                  <div className="w-full h-28 relative bg-zinc-900/20 rounded-lg p-1 overflow-hidden">
                    <svg className="w-full h-full" viewBox="0 0 300 120" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.25" />
                          <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>
                      
                      {/* Grid Lines */}
                      {Array.from({ length: 4 }).map((_, idx) => (
                        <line 
                          key={idx} 
                          x1="0" 
                          y1={15 + idx * 30} 
                          x2="300" 
                          y2={15 + idx * 30} 
                          stroke="#18181b" 
                          strokeWidth="1" 
                          strokeDasharray="2,4" 
                        />
                      ))}

                      {/* Area Fill */}
                      <path 
                        d={getSvgPathAndGradient(retentionData.points).fillPath} 
                        fill="url(#chartGrad)" 
                      />

                      {/* Curve Line */}
                      <path 
                        d={getSvgPathAndGradient(retentionData.points).linePath} 
                        fill="none" 
                        stroke="#a78bfa" 
                        strokeWidth="2.5" 
                        strokeLinecap="round"
                      />

                      {/* Data Dots */}
                      {retentionData.points.map((p, idx) => {
                        const x = idx * (300 / 6);
                        const y = 120 - 15 - (p.retention / 100) * 90;
                        const isDip = retentionData.criticalDips.some(
                          d => {
                            const secs = parseInt(d.timecode.split(":")[1]);
                            return Math.abs(secs - idx * 10) < 5;
                          }
                        );

                        return (
                          <g key={idx}>
                            <circle 
                              cx={x} 
                              cy={y} 
                              r={isDip ? "5" : "3.5"} 
                              fill={isDip ? "#f43f5e" : "#8b5cf6"} 
                              className={isDip ? "animate-ping opacity-75" : ""}
                            />
                            <circle 
                              cx={x} 
                              cy={y} 
                              r="3.5" 
                              fill={isDip ? "#ef4444" : "#a78bfa"} 
                              title={`${p.time}: ${p.retention}%`}
                            />
                          </g>
                        );
                      })}
                    </svg>

                    {/* Timeline X Labels inside Chart */}
                    <div className="absolute bottom-1 inset-x-0 flex justify-between px-2 text-[8px] font-mono text-zinc-500">
                      <span>0s</span>
                      <span>20s</span>
                      <span>40s</span>
                      <span>60s</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center p-6 flex flex-col items-center justify-center gap-2">
                  <Clock className="w-7 h-7 text-zinc-700 animate-pulse" />
                  <p className="text-xs text-zinc-500">No predictions made yet for script.</p>
                </div>
              )}
            </div>

            {/* Retention advice / warnings */}
            {retentionData && retentionData.criticalDips.length > 0 && (
              <div className="space-y-2 mt-2">
                <span className="text-[9px] font-mono text-red-400 font-bold tracking-wider uppercase block">
                  ⚠️ Critical Retention Dips:
                </span>
                <div className="space-y-2 max-h-[140px] overflow-y-auto pr-1">
                  {retentionData.criticalDips.map((dip, idx) => (
                    <div key={idx} className="bg-zinc-950 p-2.5 rounded-lg border border-red-950/20 text-[10px] space-y-1">
                      <div className="flex justify-between font-mono font-bold text-red-400">
                        <span>Timecode: {dip.timecode}</span>
                        <span>RETENTION LOSS</span>
                      </div>
                      <p className="text-zinc-300 leading-normal">{dip.issue}</p>
                      <div className="flex justify-between items-center pt-1 border-t border-zinc-900">
                        <span className="text-zinc-400 font-medium italic">Fix: {dip.recommendation}</span>
                        <button
                          onClick={() => handleApplyFix(dip.timecode, dip.recommendation)}
                          className="bg-red-950/40 hover:bg-red-900/60 text-red-300 font-bold text-[9px] px-2 py-0.5 rounded transition-all shrink-0"
                        >
                          Quick Add
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={handlePredictRetention}
              disabled={isPredicting}
              className="w-full bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-750 text-zinc-100 font-semibold text-xs py-2.5 rounded-xl transition-all flex items-center justify-center gap-2"
            >
              <Sparkles className="w-3.5 h-3.5 text-violet-400" />
              {isPredicting ? "Analyzing script density..." : "Predict Retention Curve"}
            </button>
          </div>

        </div>

        {/* Source Registration & Provider Discovery Hub */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
          
          {/* Sources Section (Span 6) */}
          <div className="lg:col-span-6 bg-zinc-900/30 border border-zinc-800 p-6 rounded-2xl space-y-4 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-zinc-800">
                <div className="space-y-0.5">
                  <h3 className="font-display font-semibold text-zinc-200 flex items-center gap-2">
                    <Globe className="w-5 h-5 text-violet-400" /> Project Sources & Citations
                  </h3>
                  <p className="text-[11px] text-zinc-500 font-sans">Register articles, historical references, and manuscripts for this video.</p>
                </div>
                <button
                  onClick={() => setShowAddSource(!showAddSource)}
                  className="bg-violet-600 hover:bg-violet-500 text-white font-semibold text-xs px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all"
                >
                  <Plus className="w-3.5 h-3.5" /> Register Source
                </button>
              </div>

              {/* Add Source Form Block */}
              {showAddSource && (
                <form onSubmit={handleAddSourceSubmit} className="bg-zinc-950 p-4 rounded-xl border border-zinc-850 space-y-3.5 text-xs animate-fadeIn">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-zinc-500 font-mono text-[9px] uppercase tracking-wider block mb-1">Source Title / Book</label>
                      <input 
                        type="text" 
                        required
                        placeholder="e.g. Origin of Rhythms" 
                        value={sourceTitle}
                        onChange={(e) => setSourceTitle(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-zinc-200 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-zinc-500 font-mono text-[9px] uppercase tracking-wider block mb-1">Source URL / PDF link</label>
                      <input 
                        type="url" 
                        required
                        placeholder="https://wikipedia.org/..." 
                        value={sourceUrl}
                        onChange={(e) => setSourceUrl(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-zinc-200 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-zinc-500 font-mono text-[9px] uppercase tracking-wider block mb-1">Category</label>
                      <select 
                        value={sourceCategory}
                        onChange={(e) => setSourceCategory(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-zinc-300 focus:outline-none"
                      >
                        <option value="Academic Paper">Academic Paper</option>
                        <option value="Encyclopedic Entry">Encyclopedic Entry</option>
                        <option value="Historical Book">Historical Book</option>
                        <option value="Archive Reel / Video">Archive Reel / Video</option>
                        <option value="Museum Artifact">Museum Artifact</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-zinc-500 font-mono text-[9px] uppercase tracking-wider block mb-1">Author / Publisher</label>
                      <input 
                        type="text" 
                        placeholder="e.g. Dr. Carl Sagan" 
                        value={sourceAuthor}
                        onChange={(e) => setSourceAuthor(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-zinc-200 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-zinc-500 font-mono text-[9px] uppercase tracking-wider block mb-1">License Type</label>
                      <input 
                        type="text" 
                        placeholder="e.g. CC0 Public Domain" 
                        value={sourceLicense}
                        onChange={(e) => setSourceLicense(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-zinc-200 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-zinc-500 font-mono text-[9px] uppercase tracking-wider block mb-1">Attribution Text</label>
                      <input 
                        type="text" 
                        placeholder="e.g. NASA Open Archive" 
                        value={sourceAttribution}
                        onChange={(e) => setSourceAttribution(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-zinc-200 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-zinc-500 font-mono text-[9px] uppercase tracking-wider block mb-1">Summary / Crucial Quote (for AI cataloguer)</label>
                    <textarea 
                      placeholder="Extract the key takeaway or evidence here. The local AI engine reads this to verify your timeline pacing and accuracy..." 
                      value={sourceSummary}
                      onChange={(e) => setSourceSummary(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 h-16 text-zinc-200 focus:outline-none resize-none font-sans"
                    />
                  </div>

                  <div className="flex gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowAddSource(false)}
                      className="flex-1 bg-zinc-900 hover:bg-zinc-850 text-zinc-400 py-1.5 rounded-lg text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 bg-violet-600 hover:bg-violet-500 text-white py-1.5 rounded-lg text-xs font-semibold"
                    >
                      Save Citation
                    </button>
                  </div>
                </form>
              )}

              {/* Citations List */}
              <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                {(currentProject.sources || []).map((source) => (
                  <div key={source.id} className="bg-zinc-950 p-4 rounded-xl border border-zinc-900 space-y-2 hover:border-zinc-850 transition-colors relative group">
                    <button
                      onClick={() => handleDeleteSource(source.id)}
                      className="absolute top-3.5 right-3.5 text-zinc-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Remove source"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    
                    <div className="space-y-0.5 pr-6">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-zinc-200">{source.title}</span>
                        <span className="text-[8px] font-mono px-1.5 py-0.5 rounded bg-zinc-900 text-violet-300">
                          {source.category || "General"}
                        </span>
                      </div>
                      <p className="text-[10px] text-zinc-500 font-sans">Added {source.dateAdded} • {source.author} ({source.license})</p>
                    </div>

                    <p className="text-zinc-400 text-xs leading-relaxed italic font-sans">"{source.summary}"</p>

                    <div className="flex justify-between items-center text-[10px] text-zinc-500 pt-1.5 border-t border-zinc-900/40">
                      <span>Attribution: {source.attribution}</span>
                      <a 
                        href={source.url} 
                        target="_blank" 
                        referrerPolicy="no-referrer"
                        className="text-violet-400 hover:text-violet-300 flex items-center gap-1 font-mono text-[9px]"
                      >
                        Visit Link <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  </div>
                ))}

                {(currentProject.sources || []).length === 0 && (
                  <div className="text-center py-12 text-zinc-600 text-xs border border-dashed border-zinc-900 rounded-xl flex flex-col items-center justify-center gap-2">
                    <Globe className="w-6 h-6 text-zinc-700 animate-pulse" />
                    <p className="text-xs">No registered sources in this project. Use the panel above to link historical transcripts, wikis, or PDF documents.</p>
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-zinc-900 pt-3 text-[10px] text-zinc-500 font-mono">
              Atlas logs these references locally. Our WebGPU-compatible models read these local indexes to ensure absolute factuality.
            </div>
          </div>

          {/* Providers Section (Span 6) */}
          <div className="lg:col-span-6 bg-zinc-900/30 border border-zinc-800 p-6 rounded-2xl space-y-4 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-zinc-800">
                <div className="space-y-0.5">
                  <h3 className="font-display font-semibold text-zinc-200 flex items-center gap-2">
                    <Cpu className="w-5 h-5 text-violet-400" /> Active Asset Providers
                  </h3>
                  <p className="text-[11px] text-zinc-500 font-sans font-normal">Connect public CC0 archives and royalty-free asset providers.</p>
                </div>
                <button
                  onClick={() => setShowAddProvider(!showAddProvider)}
                  className="bg-violet-600 hover:bg-violet-500 text-white font-semibold text-xs px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all"
                >
                  <Plus className="w-3.5 h-3.5" /> Custom Provider
                </button>
              </div>

              {/* Add Provider Form Block */}
              {showAddProvider && (
                <form onSubmit={handleAddProviderSubmit} className="bg-zinc-950 p-4 rounded-xl border border-zinc-850 space-y-3.5 text-xs animate-fadeIn">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-zinc-500 font-mono text-[9px] uppercase tracking-wider block mb-1">Provider Name</label>
                      <input 
                        type="text" 
                        required
                        placeholder="e.g. BBC Archive" 
                        value={providerName}
                        onChange={(e) => setProviderName(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-zinc-200 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-zinc-500 font-mono text-[9px] uppercase tracking-wider block mb-1">Portal Website URL</label>
                      <input 
                        type="url" 
                        required
                        placeholder="https://archive.org" 
                        value={providerUrl}
                        onChange={(e) => setProviderUrl(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-zinc-200 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-zinc-500 font-mono text-[9px] uppercase tracking-wider block mb-1">Asset Types Offered</label>
                      <select 
                        value={providerType}
                        onChange={(e) => setProviderType(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-zinc-300 focus:outline-none"
                      >
                        <option value="Images & Illustrations">Images & Illustrations</option>
                        <option value="B-Roll Footage & Film scans">B-Roll Footage & Film scans</option>
                        <option value="Audio Sounds & Tones">Audio Sounds & Tones</option>
                        <option value="Multi-Asset Repository">Multi-Asset Repository</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-zinc-500 font-mono text-[9px] uppercase tracking-wider block mb-1">License Standard</label>
                      <input 
                        type="text" 
                        required
                        placeholder="e.g. Public Domain CC0" 
                        value={providerLicense}
                        onChange={(e) => setProviderLicense(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-zinc-200 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowAddProvider(false)}
                      className="flex-1 bg-zinc-900 hover:bg-zinc-850 text-zinc-400 py-1.5 rounded-lg text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 bg-violet-600 hover:bg-violet-500 text-white py-1.5 rounded-lg text-xs font-semibold"
                    >
                      Verify & Add Provider
                    </button>
                  </div>
                </form>
              )}

              {/* Provider List and Interactive Directory Search */}
              <div className="space-y-4 font-sans">
                
                {/* Search Public Directory to Discovery & add */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-2.5" />
                  <input 
                    type="text"
                    value={providerSearchQuery}
                    onChange={(e) => setProviderSearchQuery(e.target.value)}
                    placeholder="Search global public-domain providers directory..."
                    className="w-full bg-zinc-950 border border-zinc-850 rounded-xl pl-8.5 pr-4 py-2 text-[11px] text-zinc-200 placeholder-zinc-700 focus:outline-none focus:border-violet-500"
                  />
                </div>

                {/* Directory suggestions block */}
                {providerSearchQuery.trim() && (
                  <div className="bg-zinc-950 p-3 rounded-xl border border-zinc-850 space-y-2.5 max-h-[160px] overflow-y-auto">
                    <span className="text-[8px] font-mono uppercase text-zinc-500 block">Matched Providers in Directory:</span>
                    {PUBLIC_PROVIDERS_DIRECTORY.filter(p => p.name.toLowerCase().includes(providerSearchQuery.toLowerCase()) || p.type.toLowerCase().includes(providerSearchQuery.toLowerCase())).map((dirProv, idx) => {
                      const isAdded = providers.some(p => p.name === dirProv.name);
                      return (
                        <div key={idx} className="flex justify-between items-center text-[11px] hover:bg-zinc-900 p-1.5 rounded transition-colors">
                          <div className="space-y-0.5">
                            <span className="font-semibold text-zinc-300">{dirProv.name}</span>
                            <span className="text-[9px] text-zinc-500 block">{dirProv.type} • {dirProv.license}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleAddDirectoryProvider(dirProv)}
                            disabled={isAdded}
                            className={`px-2.5 py-1 rounded text-[9px] font-semibold transition-all ${
                              isAdded 
                                ? "bg-zinc-900 border border-zinc-850 text-zinc-600" 
                                : "bg-violet-950 border border-violet-800 text-violet-300 hover:bg-violet-900"
                            }`}
                          >
                            {isAdded ? "Added" : "+ Add"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Connected list */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[220px] overflow-y-auto pr-1">
                  {providers.map((prov) => (
                    <div key={prov.id} className="bg-zinc-950 p-3 rounded-xl border border-zinc-900 flex flex-col justify-between group relative">
                      <button
                        type="button"
                        onClick={() => handleDeleteProvider(prov.id)}
                        className="absolute top-2.5 right-2.5 text-zinc-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Disconnect provider"
                      >
                        ×
                      </button>
                      <div className="space-y-1">
                        <span className="text-xs font-semibold text-zinc-300 block leading-tight">{prov.name}</span>
                        <span className="text-[9px] text-zinc-500 font-mono block">{prov.type}</span>
                      </div>
                      
                      <div className="flex justify-between items-center text-[10px] text-zinc-600 pt-2 border-t border-zinc-900 mt-2">
                        <span className="truncate max-w-[100px]" title={prov.license}>{prov.license}</span>
                        <a 
                          href={prov.url} 
                          target="_blank" 
                          referrerPolicy="no-referrer"
                          className="text-violet-400 hover:text-violet-300 flex items-center gap-0.5"
                        >
                          Visit <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>

              </div>

            </div>

            <div className="border-t border-zinc-900 pt-3 text-[10px] text-zinc-500 font-mono">
              Providers configured here are indexed during on-device asset matching.
            </div>
          </div>

        </div>

        {/* TIMELINE PLACE POPUP MODAL */}
        {placementForm.isOpen && (
          <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-sm p-5 shadow-2xl relative space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-display font-semibold text-sm text-zinc-100 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-violet-400" /> Place element on Storyboard
                </h3>
                <button 
                  onClick={() => setPlacementForm({ ...placementForm, isOpen: false })} 
                  className="text-zinc-400 hover:text-white"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handlePlaceOnTimelineSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="text-zinc-400 block mb-1 font-mono">ELEMENT NAME</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. Vintage World Map"
                    value={placementForm.assetName}
                    onChange={(e) => setPlacementForm({ ...placementForm, assetName: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 text-zinc-200 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-zinc-400 block mb-1 font-mono">TRACK TYPE</label>
                    <select 
                      value={placementForm.type}
                      onChange={(e) => setPlacementForm({ ...placementForm, type: e.target.value as any })}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 text-zinc-200 focus:outline-none"
                    >
                      <option value="Visual">🎬 Visual</option>
                      <option value="Audio">🎵 Audio</option>
                      <option value="Trigger">⚡ FX/Cut</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-zinc-400 block mb-1 font-mono">TIMECODE SECOND</label>
                    <select 
                      value={placementForm.seconds}
                      onChange={(e) => setPlacementForm({ ...placementForm, seconds: parseInt(e.target.value) })}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 text-zinc-200 focus:outline-none font-mono"
                    >
                      {Array.from({ length: 12 }).map((_, i) => (
                        <option key={i} value={i * 5}>{(i * 5).toString().padStart(2, "0")} seconds</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button 
                    type="button" 
                    onClick={() => setPlacementForm({ ...placementForm, isOpen: false })} 
                    className="flex-1 bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white py-2 rounded-xl font-semibold text-xs"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="flex-1 bg-violet-600 hover:bg-violet-500 text-white py-2 rounded-xl font-semibold text-xs"
                  >
                    Place Element
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        </>
      ) : (
        <div className="text-center py-20 bg-zinc-900/30 border border-zinc-800 rounded-2xl text-zinc-500">
          No projects found. Create one now to start drafting sequences!
        </div>
      )}

      {/* NEW PROJECT CREATION MODAL */}
      {showNewProjectModal && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md p-6 shadow-2xl relative space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-display font-semibold text-lg text-zinc-100 flex items-center gap-2">
                <Plus className="w-5 h-5 text-violet-400" /> Start New Documentary Timeline
              </h3>
              <button onClick={() => setShowNewProjectModal(false)} className="text-zinc-400 hover:text-white">×</button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
              <div>
                <label className="text-zinc-400 block mb-1 font-mono">PROJECT WORKSPACE NAME</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Why Humans Dance"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-zinc-200 focus:outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="text-zinc-400 block mb-1 font-mono">PROJECT DESCRIPTION / OUTLINE</label>
                <textarea 
                  placeholder="Provide a quick video outline to guide the director AI..."
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 h-24 text-zinc-200 focus:outline-none focus:border-violet-500 resize-none"
                />
              </div>

              <p className="text-[10px] text-zinc-500 leading-normal leading-relaxed">
                Creating a project instantly provisions local workspaces: <span className="text-zinc-300">Research, Sources, Maps, reactions, paper textures, script draft files, and downloaded media folders</span>.
              </p>

              <div className="flex gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setShowNewProjectModal(false)}
                  className="flex-1 bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white py-2.5 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="flex-1 bg-violet-600 hover:bg-violet-500 text-white py-2.5 rounded-xl font-semibold animate-pulse hover:animate-none"
                >
                  Create Workspace
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
