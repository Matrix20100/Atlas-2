import React, { useState, useEffect } from "react";
import { 
  LayoutDashboard, FolderOpen, Dna, BookOpen, Film, DownloadCloud, 
  Settings as SettingsIcon, Search, User, LogOut, ChevronDown, Sparkles, 
  Bell, ShieldCheck, Cpu, HardDrive, RefreshCw, Trash2
} from "lucide-react";

// Types
import { DbState, Asset, CreatorProfile, Project, Bookmark, DownloaderQueueItem, Settings, ProjectSource, LinkedAccount } from "./types";

// Modular Views
import { HomeTab } from "./components/HomeTab";
import { LibraryTab } from "./components/LibraryTab";
import { StyleDnaTab } from "./components/StyleDnaTab";
import { ResearchTab } from "./components/ResearchTab";
import { ProjectsTab } from "./components/ProjectsTab";
import { DownloaderTab } from "./components/DownloaderTab";
import { SettingsTab } from "./components/SettingsTab";

export default function App() {
  const [db, setDb] = useState<DbState | null>(null);
  const [activeTab, setActiveTab] = useState<string>("home");
  const [activeAsset, setActiveAsset] = useState<Asset | null>(null);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  
  // Top header search query
  const [headerSearchQuery, setHeaderSearchQuery] = useState("");
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  
  // AI Suggestions
  const [aiSuggestions, setAiSuggestions] = useState<any[]>([]);
  const [isLoadingAi, setIsLoadingAi] = useState(false);

  // Simple Notification Toast
  const [toast, setToast] = useState<{ message: string; type: "success" | "info" | "warning" } | null>(null);

  const triggerToast = (message: string, type: "success" | "info" | "warning" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // 1. Fetch DB on mount
  useEffect(() => {
    async function loadDb() {
      try {
        const response = await fetch("/api/db");
        if (response.ok) {
          const data = await response.json();
          setDb(data);
          
          // Set initial active project
          const activeProj = data.projects.find((p: Project) => p.activeProfileId === data.activeProfileId);
          if (activeProj) {
            setActiveProjectId(activeProj.id);
          }
        } else {
          console.error("Failed to fetch database");
        }
      } catch (err) {
        console.error("Error fetching db state", err);
      }
    }
    loadDb();
  }, []);

  // Helper to persist db updates to server
  const saveStateToServer = async (updatedDb: DbState) => {
    try {
      const response = await fetch("/api/db/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedDb)
      });
      if (!response.ok) {
        console.error("Failed to save state to server");
      }
    } catch (err) {
      console.error("Error saving state to server:", err);
    }
  };

  if (!db) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center gap-4">
        <div className="flex items-center gap-3">
          <Dna className="w-8 h-8 text-violet-400 animate-spin" />
          <h1 className="text-2xl font-display font-semibold tracking-tight">Atlas Creator OS</h1>
        </div>
        <p className="text-zinc-500 font-mono text-xs animate-pulse">Initializing SQLite core schemas & AI clusters...</p>
      </div>
    );
  }

  const activeProfile = db.profiles.find(p => p.id === db.activeProfileId) || db.profiles[0];

  // 2. Profile CRUD
  const handleCreateProfile = (name: string) => {
    const newProfile: CreatorProfile = {
      id: "p-" + Date.now().toString().slice(-4),
      name,
      avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${name}`,
      styleDna: {
        editingSpeed: "Moderate",
        memeDensity: "None",
        colorPalette: ["#18181b", "#ffffff"],
        typography: "Inter",
        pacing: "Moderate",
        cameraMovement: "None",
        transitions: "Cut",
        preferredAssetTypes: [],
        sounds: []
      },
      description: "",
      platform: "General",
      stats: {
        totalAssets: 0,
        totalProjects: 0,
        totalDownloads: 0
      },
      notes: "",
      linkedAccounts: []
    };
    const updated = { ...db, profiles: [...db.profiles, newProfile] };
    setDb(updated);
    saveStateToServer(updated);
    triggerToast(`Profile "${name}" created.`, "success");
  };

  const handleRenameProfile = (id: string, name: string) => {
    const updatedProfiles = db.profiles.map(p => p.id === id ? { ...p, name } : p);
    const updated = { ...db, profiles: updatedProfiles };
    setDb(updated);
    saveStateToServer(updated);
    triggerToast(`Profile renamed to "${name}".`, "success");
  };

  const handleDeleteProfile = (id: string) => {
    if (db.profiles.length <= 1) {
      triggerToast("Cannot delete last profile.", "warning");
      return;
    }
    const updatedProfiles = db.profiles.filter(p => p.id !== id);
    const updated = {
      ...db,
      profiles: updatedProfiles,
      activeProfileId: db.activeProfileId === id ? updatedProfiles[0].id : db.activeProfileId
    };
    setDb(updated);
    saveStateToServer(updated);
    triggerToast("Profile deleted.", "warning");
  };

  const handleDuplicateProfile = (id: string) => {
    const profileToDup = db.profiles.find(p => p.id === id);
    if (!profileToDup) return;
    const newProfile: CreatorProfile = {
      ...profileToDup,
      id: "p-" + Date.now().toString().slice(-4),
      name: `${profileToDup.name} (Copy)`
    };
    const updated = { ...db, profiles: [...db.profiles, newProfile] };
    setDb(updated);
    saveStateToServer(updated);
    triggerToast(`Profile "${newProfile.name}" created.`, "success");
  };

  const handleExportProfile = (id: string) => {
    const profile = db.profiles.find(p => p.id === id);
    if (!profile) return;
    const data = JSON.stringify(profile);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `profile-${profile.name}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportProfile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const profile = JSON.parse(e.target?.result as string);
        const newProfile = { ...profile, id: "p-" + Date.now().toString().slice(-4), name: `${profile.name} (Imported)` };
        const updated = { ...db, profiles: [...db.profiles, newProfile] };
        setDb(updated);
        saveStateToServer(updated);
        triggerToast(`Profile "${newProfile.name}" imported.`, "success");
      } catch (err) {
        triggerToast("Failed to import profile.", "warning");
      }
    };
    reader.readAsText(file);
  };

  // Profile Switcher (Already exists, but I'll make sure it works)
  const handleSwitchProfile = (profileId: string) => {
    const updated = {
      ...db,
      activeProfileId: profileId
    };
    setDb(updated);
    saveStateToServer(updated);
    setProfileDropdownOpen(false);
    
    // Switch active project matching new profile
    const matchProj = updated.projects.find((p: Project) => p.activeProfileId === profileId);
    if (matchProj) {
      setActiveProjectId(matchProj.id);
    } else {
      setActiveProjectId(null);
    }

    setActiveAsset(null);
    triggerToast(`Switched active workspace to ${db.profiles.find(p => p.id === profileId)?.name}`, "info");
  };

  // 3. Favorite Toggle
  const handleToggleFavorite = (assetId: string) => {
    const updatedAssets = db.assets.map(a => {
      if (a.id === assetId) {
        return { ...a, isFavorite: !a.isFavorite };
      }
      return a;
    });

    const updated = {
      ...db,
      assets: updatedAssets
    };
    setDb(updated);
    saveStateToServer(updated);
    
    // Keep inspector synced
    if (activeAsset && activeAsset.id === assetId) {
      setActiveAsset({ ...activeAsset, isFavorite: !activeAsset.isFavorite });
    }

    const item = db.assets.find(a => a.id === assetId);
    if (item) {
      triggerToast(item.isFavorite ? `Removed star from ${item.name}` : `Starred ${item.name}`, "success");
    }
  };

  // 4. Delete Asset
  const handleDeleteAsset = (assetId: string) => {
    const updatedAssets = db.assets.filter(a => a.id !== assetId);
    const updated = {
      ...db,
      assets: updatedAssets
    };
    setDb(updated);
    saveStateToServer(updated);
    
    if (activeAsset && activeAsset.id === assetId) {
      setActiveAsset(null);
    }
    triggerToast("Asset deleted from library database.", "warning");
  };

  // 5. Add custom Asset
  const handleAddAsset = async (partialAsset: Partial<Asset>) => {
    // Must be unique even after deletes (length+1 can repeat an existing id).
    let newId = `asset-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    while (db.assets.some((a) => a.id === newId)) newId += "x";
    
    // Call AI analysis on import in background if enabled
    let aiTags = partialAsset.tags || [];
    let aiCaption = "";
    let ocrText = "";

    if (db.settings.autoTagOnImport) {
      try {
        const response = await fetch("/api/ai/analyze-asset", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            assetName: partialAsset.name,
            assetType: partialAsset.type,
            assetUrl: partialAsset.url
          })
        });
        const aiData = await response.json();
        if (aiData.success) {
          aiTags = [...new Set([...aiTags, ...(aiData.tags || [])])];
          aiCaption = aiData.aiCaption;
          ocrText = aiData.ocrText;
        }
      } catch (err) {
        console.error("AI import analyzer error:", err);
      }
    }

    const fullAsset: Asset = {
      id: newId,
      name: partialAsset.name || "Untitled Asset",
      type: partialAsset.type || "Image",
      url: partialAsset.url || "",
      thumbnailUrl: partialAsset.thumbnailUrl,
      tags: aiTags,
      category: partialAsset.category || "Historical Artwork",
      rating: partialAsset.rating || 5,
      hash: partialAsset.hash || "h_" + Date.now().toString().slice(-4),
      metadata: partialAsset.metadata || {},
      ocrText: ocrText || undefined,
      aiCaption: aiCaption || undefined,
      isFavorite: false,
      profileIds: [activeProfile.id]
    };

    const updated = {
      ...db,
      assets: [fullAsset, ...db.assets]
    };
    setDb(updated);
    saveStateToServer(updated);
    triggerToast(`Imported "${fullAsset.name}" successfully!`, "success");
  };

  // 6. Style DNA Recipe Updates
  const handleUpdateStyleDna = (newDna: any, linkedAccountsUpdate?: any[]) => {
    const updatedProfiles = db.profiles.map(prof => {
      if (prof.id === activeProfile.id) {
        return { 
          ...prof, 
          styleDna: newDna,
          ...(linkedAccountsUpdate ? { linkedAccounts: linkedAccountsUpdate } : {})
        };
      }
      return prof;
    });

    const updated = {
      ...db,
      profiles: updatedProfiles
    };
    setDb(updated);
    saveStateToServer(updated);
    triggerToast("Editing Style DNA successfully recalibrated by Director AI!", "success");
  };

  // 7. Projects Logic
  const handleCreateProject = (name: string, description: string) => {
    const projId = "project-" + Date.now().toString().slice(-4);
    const newProj: Project = {
      id: projId,
      name,
      description,
      activeProfileId: activeProfile.id,
      createdDate: new Date().toISOString().split("T")[0],
      status: "Planning",
      folders: ["Research", "Sources", "Maps", "Historical Images", "PNG", "Reactions", "Paper Textures", "SFX", "Music"],
      notes: {
        script: `[00:00 - NARRATOR]\nDraft your documentary script outline here...`,
        timelineNotes: ``,
        generalNotes: ``
      },
      sources: [],
      associatedAssetIds: []
    };

    const updated = {
      ...db,
      projects: [...db.projects, newProj]
    };
    setDb(updated);
    saveStateToServer(updated);
    setActiveProjectId(projId);
    triggerToast(`Documentary project "${name}" created.`, "success");
  };

  const handleDeleteProject = (projectId: string) => {
    const updatedProj = db.projects.filter(p => p.id !== projectId);
    const updated = {
      ...db,
      projects: updatedProj
    };
    setDb(updated);
    saveStateToServer(updated);
    
    // Reset active project
    const remaining = updatedProj.filter(p => p.activeProfileId === activeProfile.id);
    if (remaining.length > 0) {
      setActiveProjectId(remaining[0].id);
    } else {
      setActiveProjectId(null);
    }
    triggerToast("Project deleted.", "warning");
  };

  const handleUpdateProjectScript = (projectId: string, script: string, timeline: string, general: string) => {
    const updatedProj = db.projects.map(p => {
      if (p.id === projectId) {
        return {
          ...p,
          notes: {
            script,
            timelineNotes: timeline,
            generalNotes: general
          }
        };
      }
      return p;
    });

    const updated = {
      ...db,
      projects: updatedProj
    };
    setDb(updated);
    saveStateToServer(updated);
    triggerToast("Script saved.", "success");
  };

  const handleUpdateProjectSources = (projectId: string, sources: ProjectSource[]) => {
    const updatedProj = db.projects.map(p => {
      if (p.id === projectId) {
        return {
          ...p,
          sources
        };
      }
      return p;
    });

    const updated = {
      ...db,
      projects: updatedProj
    };
    setDb(updated);
    saveStateToServer(updated);
    triggerToast("Project sources synced.", "success");
  };

  // 8. Research Bookmarks & searches
  const handleAddBookmark = (partialB: Partial<Bookmark>) => {
    const bId = "b-" + Date.now().toString().slice(-4);
    const newB: Bookmark = {
      id: bId,
      title: partialB.title || "Bookmark Source",
      url: partialB.url || "",
      note: partialB.note || ""
    };

    const updated = {
      ...db,
      research: {
        ...db.research,
        bookmarks: [newB, ...db.research.bookmarks]
      }
    };
    setDb(updated);
    saveStateToServer(updated);
    triggerToast("Research source bookmarked.", "success");
  };

  const handleDeleteBookmark = (id: string) => {
    const updated = {
      ...db,
      research: {
        ...db.research,
        bookmarks: db.research.bookmarks.filter(b => b.id !== id)
      }
    };
    setDb(updated);
    saveStateToServer(updated);
    triggerToast("Bookmark removed.", "warning");
  };

  const handleAddLinkedAccount = (platform: string, username: string, url: string, pic?: string) => {
    const newAccount: LinkedAccount = {
      platform,
      username,
      url,
      profilePicUrl: pic || `https://api.dicebear.com/7.x/initials/svg?seed=${username}`,
      extractedVibe: {
        pace: "Pacing not yet analyzed",
        humor: "Humor not yet analyzed",
        preferredTopics: [],
        dominantVisuals: [],
        sounds: []
      }
    };
    
    const updatedProfiles = db.profiles.map(p => {
        if (p.id === activeProfile.id) {
            return {
                ...p,
                linkedAccounts: [...(p.linkedAccounts || []), newAccount]
            };
        }
        return p;
    });

    const updated = {
        ...db,
        profiles: updatedProfiles
    };
    setDb(updated);
    saveStateToServer(updated);
    triggerToast("Account linked.", "success");
  };

  const handleRemoveLinkedAccount = (username: string) => {
    const updatedProfiles = db.profiles.map(p => {
        if (p.id === activeProfile.id) {
            return {
                ...p,
                linkedAccounts: (p.linkedAccounts || []).filter(acc => acc.username !== username)
            };
        }
        return p;
    });

    const updated = {
        ...db,
        profiles: updatedProfiles
    };
    setDb(updated);
    saveStateToServer(updated);
    triggerToast("Account unlinked.", "info");
  };

  const handleAddSearchHistory = (query: string) => {
    const newHist = {
      id: "h-" + Date.now().toString().slice(-4),
      query,
      timestamp: new Date().toISOString()
    };

    const updated = {
      ...db,
      research: {
        ...db.research,
        history: [newHist, ...db.research.history].slice(0, 15) // limit list
      }
    };
    setDb(updated);
    saveStateToServer(updated);
  };

  const handleDeleteSearchHistory = (id: string) => {
    const updated = {
      ...db,
      research: {
        ...db.research,
        history: db.research.history.filter(h => h.id !== id)
      }
    };
    setDb(updated);
    saveStateToServer(updated);
  };

  // 9. Downloader Logic
  const handleAddDownloadQueue = (item: Partial<DownloaderQueueItem>) => {
    const updated = {
      ...db,
      downloaderQueue: [item as DownloaderQueueItem, ...db.downloaderQueue]
    };
    setDb(updated);
    saveStateToServer(updated);
    triggerToast(`Added ${item.name} to downloads queue.`, "info");
  };

  const handleUpdateDownloadProgress = (id: string, progress: number, status: string) => {
    const updatedQueue = db.downloaderQueue.map(dl => {
      if (dl.id === id) {
        return { ...dl, progress, status: status as any };
      }
      return dl;
    });

    setDb(prev => prev ? { ...prev, downloaderQueue: updatedQueue } : null);
  };

  const handleDeleteDownloadItem = (id: string) => {
    const updated = {
      ...db,
      downloaderQueue: db.downloaderQueue.filter(dl => dl.id !== id)
    };
    setDb(updated);
    saveStateToServer(updated);
  };

  // Convert downloaded item to Indexed Asset
  const handleImportDownloadedAsset = async (dlItem: DownloaderQueueItem) => {
    // Process asset categories
    await handleAddAsset({
      name: dlItem.name,
      type: dlItem.category === "SFX" || dlItem.category === "Music" ? "Audio" : dlItem.category === "Documentary Footage" ? "Video" : "Image",
      url: dlItem.url,
      thumbnailUrl: dlItem.url,
      category: dlItem.category,
      tags: dlItem.name.split(".")[0].split("_").filter(t => t.length > 2),
      metadata: {
        size: dlItem.size,
        license: dlItem.license,
        sourceUrl: dlItem.url
      }
    });

    // Remove from queue
    handleDeleteDownloadItem(dlItem.id);
  };

  // 10. AI Suggestions (Home View)
  const handleTriggerAiSuggestions = async () => {
    setIsLoadingAi(true);
    setAiSuggestions([]);

    try {
      // Find current active project script to gather text context
      const matchProj = db.projects.find(p => p.activeProfileId === activeProfile.id);
      const scriptText = matchProj ? matchProj.notes.script : "";

      const response = await fetch("/api/ai/suggest-assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          textContext: scriptText || "Documentary video about geographic landmarks and historical maps",
          currentAssets: db.assets,
          styleDna: activeProfile.styleDna
        })
      });

      const data = await response.json();
      if (data.success && data.suggestions) {
        setAiSuggestions(data.suggestions);
        triggerToast("AI Suggestions generated successfully!", "success");
      } else {
        throw new Error();
      }
    } catch (err) {
      console.error(err);
      // Fallback
      setAiSuggestions([
        { name: "SQLite database storage graphic", type: "Image", tags: ["database", "graphic"] },
        { name: "Historical Map Overlay", type: "Image", tags: ["historical", "map"] }
      ]);
      triggerToast("Using fallback suggestions due to error.", "warning");
    } finally {
      setIsLoadingAi(false);
    }
  };

  // 11. Global search submit
  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!headerSearchQuery.trim()) return;
    setActiveTab("library");
  };

  const handleUpdateSettings = (newSettings: Settings) => {
    const updated = {
      ...db,
      settings: newSettings
    };
    setDb(updated);
    saveStateToServer(updated);
    triggerToast("System configuration saved.", "success");
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans flex flex-col antialiased">
      
      {/* Toast alert banner */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-bounce">
          <div className={`px-4 py-3 rounded-xl border shadow-2xl flex items-center gap-2.5 text-xs font-semibold ${
            toast.type === "success" ? "bg-emerald-950 border-emerald-800 text-emerald-300" :
            toast.type === "warning" ? "bg-red-950 border-red-900 text-red-400" :
            "bg-zinc-900 border-zinc-700 text-zinc-200"
          }`}>
            <ShieldCheck className="w-4 h-4" />
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Main Top Header Navigation */}
      <header className="bg-zinc-900/60 border-b border-zinc-900 backdrop-blur-md px-6 py-3 flex items-center justify-between sticky top-0 z-30">
        
        {/* Brand logo */}
        <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => setActiveTab("home")}>
          <div className="w-8 h-8 rounded-lg bg-violet-600 flex items-center justify-center shadow-lg shadow-violet-500/20">
            <Dna className="w-4.5 h-4.5 text-white" />
          </div>
          <div>
            <span className="font-display font-bold text-sm tracking-wide text-zinc-50">ATLAS</span>
            <span className="text-[10px] block text-zinc-500 font-mono -mt-1 font-bold">CREATOR OS V0.2</span>
          </div>
        </div>

        {/* Global Search Bar */}
        <form onSubmit={handleGlobalSearch} className="hidden md:flex items-center relative max-w-md w-full mx-6">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
          <input 
            type="text" 
            placeholder="Global search assets, scripts, research..."
            value={headerSearchQuery}
            onChange={(e) => setHeaderSearchQuery(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800/80 rounded-xl pl-9 pr-4 py-2 text-xs text-zinc-300 placeholder-zinc-500 focus:outline-none focus:border-violet-500 transition-colors"
          />
        </form>

        {/* Workspace Profile Switcher Dropdown */}
        <div className="relative">
          <button 
            onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
            className="flex items-center gap-2.5 bg-zinc-950 hover:bg-zinc-900 border border-zinc-850 hover:border-zinc-700 px-3 py-1.5 rounded-xl transition-all text-xs text-zinc-200"
          >
            <div className="w-5 h-5 rounded-full overflow-hidden border border-zinc-800 flex-shrink-0">
              <img src={activeProfile.avatar} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            </div>
            <span className="font-medium truncate max-w-[110px]">{activeProfile.name}</span>
            <ChevronDown className="w-3.5 h-3.5 text-zinc-500" />
          </button>

          {profileDropdownOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl bg-zinc-900 border border-zinc-800 shadow-2xl p-1.5 space-y-1 z-40 text-xs">
              <span className="text-[10px] font-mono font-bold text-zinc-500 px-2.5 py-1 block">SWITCH CREATOR DNA:</span>
              
              {db.profiles.map(p => (
                <button
                  key={p.id}
                  onClick={() => handleSwitchProfile(p.id)}
                  className={`w-full text-left px-2.5 py-2 rounded-lg flex items-center gap-2.5 transition-all ${
                    p.id === activeProfile.id ? "bg-violet-950/40 text-violet-300 font-semibold" : "hover:bg-zinc-950 text-zinc-400"
                  }`}
                >
                  <img src={p.avatar} alt="" className="w-4 h-4 rounded-full object-cover" referrerPolicy="no-referrer" />
                  <span className="truncate">{p.name}</span>
                </button>
              ))}

              {activeProfile.linkedAccounts && activeProfile.linkedAccounts.length > 0 && (
                <>
                  <div className="h-px bg-zinc-800 my-1"></div>
                  <span className="text-[10px] font-mono font-bold text-zinc-500 px-2.5 py-1 block">LINKED FEEDS:</span>
                  {activeProfile.linkedAccounts.map((acc, idx) => (
                    <div key={idx} className="px-2.5 py-1.5 text-zinc-400 flex items-center justify-between text-[11px]">
                      <a href={acc.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-white">
                        <img src={acc.profilePicUrl} alt={acc.username} className="w-5 h-5 rounded-full" referrerPolicy="no-referrer" />
                        <span className="capitalize">{acc.platform}</span>: <span className="font-mono text-zinc-300">{acc.username}</span>
                      </a>
                      <button onClick={() => handleRemoveLinkedAccount(acc.username)} className="text-zinc-600 hover:text-red-400"><Trash2 className="w-3 h-3" /></button>
                    </div>
                  ))}
                </>
              )}

              <div className="p-2.5 mt-2 bg-zinc-950 rounded-lg space-y-2">
                <input placeholder="Platform (e.g. YouTube)" className="w-full bg-zinc-900 rounded p-1 text-[10px]" id="new-plat" />
                <input placeholder="Username" className="w-full bg-zinc-900 rounded p-1 text-[10px]" id="new-user" />
                <input placeholder="URL" className="w-full bg-zinc-900 rounded p-1 text-[10px]" id="new-url" />
                <input placeholder="Profile Pic URL (Optional)" className="w-full bg-zinc-900 rounded p-1 text-[10px]" id="new-pic" />
                <button onClick={() => {
                   const plat = (document.getElementById('new-plat') as HTMLInputElement).value;
                   const user = (document.getElementById('new-user') as HTMLInputElement).value;
                   const url = (document.getElementById('new-url') as HTMLInputElement).value;
                   const pic = (document.getElementById('new-pic') as HTMLInputElement).value;
                   if (plat && user && url) {
                       handleAddLinkedAccount(plat, user, url, pic);
                       (document.getElementById('new-plat') as HTMLInputElement).value = '';
                       (document.getElementById('new-user') as HTMLInputElement).value = '';
                       (document.getElementById('new-url') as HTMLInputElement).value = '';
                       (document.getElementById('new-pic') as HTMLInputElement).value = '';
                   }
                }} className="w-full bg-violet-600 text-[10px] py-1 rounded">Add Link</button>
              </div>
            </div>
          )}
        </div>

      </header>

      {/* Full Workspace Window Layout */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left Side Tab Navigation Drawer */}
        <aside className="w-16 md:w-52 bg-zinc-950 border-r border-zinc-900/80 flex flex-col justify-between py-4 select-none flex-shrink-0">
          
          <div className="space-y-6">
            <span className="hidden md:block text-[10px] font-mono text-zinc-500 font-bold px-5">WORKSPACE PANELS</span>
            
            <nav className="space-y-1 px-2.5">
              {[
                { id: "home", label: "Dashboard", icon: LayoutDashboard },
                { id: "library", label: "Asset Browser", icon: FolderOpen },
                { id: "style-dna", label: "Style DNA Studio", icon: Dna },
                { id: "research", label: "Research Portal", icon: BookOpen },
                { id: "projects", label: "Projects Lab", icon: Film },
                { id: "downloader", label: "Media Grabber", icon: DownloadCloud },
              ].map(tab => {
                const isActive = activeTab === tab.id;
                const IconComp = tab.icon;

                return (
                  <button
                    key={tab.id}
                    onClick={() => { setActiveTab(tab.id); }}
                    className={`w-full rounded-xl p-2.5 md:px-3 md:py-2.5 flex items-center justify-center md:justify-start gap-3 transition-all ${
                      isActive 
                        ? "bg-violet-600 text-white shadow-lg shadow-violet-500/10 font-semibold" 
                        : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/40"
                    }`}
                  >
                    <IconComp className="w-4.5 h-4.5" />
                    <span className="hidden md:block text-xs">{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Bottom Settings Link */}
          <div className="px-2.5 space-y-1">
            <button
              onClick={() => setActiveTab("settings")}
              className={`w-full rounded-xl p-2.5 md:px-3 md:py-2.5 flex items-center justify-center md:justify-start gap-3 transition-all ${
                activeTab === "settings" 
                  ? "bg-violet-600 text-white" 
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/40"
              }`}
            >
              <SettingsIcon className="w-4.5 h-4.5" />
              <span className="hidden md:block text-xs">Settings</span>
            </button>
          </div>

        </aside>

        {/* Main Content Area Box */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-zinc-950/20">
          
          {activeTab === "home" && (
            <HomeTab 
              db={db}
              onNavigate={(tab) => setActiveTab(tab)}
              onSelectProject={(projId) => { setActiveProjectId(projId); setActiveTab("projects"); }}
              onSelectAsset={(asset) => { setActiveAsset(asset); setActiveTab("library"); }}
              onTriggerAiSuggestions={handleTriggerAiSuggestions}
              aiSuggestions={aiSuggestions}
              isLoadingAi={isLoadingAi}
            />
          )}

          {activeTab === "library" && (
            <LibraryTab 
              db={db}
              onSelectAsset={setActiveAsset}
              onToggleFavorite={handleToggleFavorite}
              onDeleteAsset={handleDeleteAsset}
              onAddAsset={handleAddAsset}
              activeAsset={activeAsset}
            />
          )}

          {activeTab === "style-dna" && (
            <StyleDnaTab 
              db={db}
              onUpdateStyleDna={handleUpdateStyleDna}
              onCreateProfile={handleCreateProfile}
              onRenameProfile={handleRenameProfile}
              onDeleteProfile={handleDeleteProfile}
              onDuplicateProfile={handleDuplicateProfile}
              onExportProfile={handleExportProfile}
              onImportProfile={handleImportProfile}
              onSwitchProfile={handleSwitchProfile}
            />
          )}

          {activeTab === "research" && (
            <ResearchTab 
              db={db}
              onAddBookmark={handleAddBookmark}
              onDeleteBookmark={handleDeleteBookmark}
              onAddSearchHistory={handleAddSearchHistory}
              onDeleteSearchHistory={handleDeleteSearchHistory}
            />
          )}

          {activeTab === "projects" && (
            <ProjectsTab 
              db={db}
              activeProjectId={activeProjectId}
              onSelectProject={setActiveProjectId}
              onCreateProject={handleCreateProject}
              onDeleteProject={handleDeleteProject}
              onUpdateProjectScript={handleUpdateProjectScript}
              onUpdateProjectSources={handleUpdateProjectSources}
            />
          )}

          {activeTab === "downloader" && (
            <DownloaderTab 
              db={db}
              onAddDownloadQueue={handleAddDownloadQueue}
              onUpdateDownloadProgress={handleUpdateDownloadProgress}
              onDeleteDownloadItem={handleDeleteDownloadItem}
              onImportDownloadedAsset={handleImportDownloadedAsset}
              onUpdateSettings={handleUpdateSettings}
            />
          )}

          {activeTab === "settings" && (
            <SettingsTab 
              db={db}
              onUpdateSettings={handleUpdateSettings}
            />
          )}

        </main>

      </div>

    </div>
  );
}
