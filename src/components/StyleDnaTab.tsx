import React, { useState, useRef } from "react";
import { 
  Dna, Sparkles, Sliders, Play, Trash2, Tag, UploadCloud, 
  Copy, Check, AlertCircle, ArrowRight, UserCheck, Youtube, 
  FileVideo, FileText, Folder, Link, FileCode, Image as ImageIcon,
  Activity, RefreshCw, Eye, PlusCircle, MessageSquare, Twitter, Instagram
} from "lucide-react";
import { DbState, StyleDna, CreatorProfile } from "../types";
import { MOCK_SOCIAL_ACCOUNTS, tuneDnaFromSocialWatchHistory, LinkedSocialAccount } from "../lib/api";

interface StyleDnaTabProps {
  db: DbState;
  onUpdateStyleDna: (newDna: StyleDna, linkedAccountsUpdate?: any[]) => void;
  onCreateProfile: (name: string) => void;
  onRenameProfile: (id: string, name: string) => void;
  onDeleteProfile: (id: string) => void;
  onDuplicateProfile: (id: string) => void;
  onExportProfile: (id: string) => void;
  onImportProfile: (file: File) => void;
  onSwitchProfile: (id: string) => void;
}

export const StyleDnaTab: React.FC<StyleDnaTabProps> = ({
  db,
  onUpdateStyleDna,
  onCreateProfile,
  onRenameProfile,
  onDeleteProfile,
  onDuplicateProfile,
  onExportProfile,
  onImportProfile,
  onSwitchProfile
}) => {
  const activeProfile = db.profiles.find(p => p.id === db.activeProfileId) || db.profiles[0];
  const dna = activeProfile.styleDna;

  const [newProfileName, setNewProfileName] = useState("");

  const handleCreateNewProfile = () => {
    if (!newProfileName.trim()) return;
    onCreateProfile(newProfileName);
    setNewProfileName("");
  };

  // Multi-reference states
  const [referenceTab, setReferenceTab] = useState<"notes" | "youtube" | "video" | "timeline" | "screenshot" | "folder">("notes");
  const [analyzeText, setAnalyzeText] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [timelineText, setTimelineText] = useState("");
  const [folderPath, setFolderPath] = useState("/Users/creator/Workspace/Vlog_Assets");
  const [folderAssetsCount, setFolderAssetsCount] = useState(15);
  
  // Social Account Tuning States
  const [socialAccounts, setSocialAccounts] = useState<LinkedSocialAccount[]>(() => {
    return activeProfile.linkedAccounts || MOCK_SOCIAL_ACCOUNTS;
  });
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [newPlatform, setNewPlatform] = useState<"youtube" | "tiktok" | "instagram" | "twitter">("youtube");
  const [newUsername, setNewUsername] = useState("");
  const [isLinking, setIsLinking] = useState(false);
  const [isTuningId, setIsTuningId] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Local File States
  const [localVideo, setLocalVideo] = useState<{ name: string; size: string; duration: string } | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const [screenshotName, setScreenshotName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [copiedColor, setCopiedColor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCopyColor = (color: string) => {
    navigator.clipboard.writeText(color);
    setCopiedColor(color);
    setTimeout(() => setCopiedColor(null), 1500);
  };

  const handleLinkSocialAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim()) return;

    setIsLinking(true);
    setTimeout(() => {
      const platformNames: Record<string, string> = {
        youtube: "YouTube Creator Feed",
        tiktok: "TikTok Trending Likes",
        instagram: "Instagram Reels Stream",
        twitter: "Twitter/X Thread engagement"
      };

      const customAcc: LinkedSocialAccount = {
        id: "soc-" + Date.now().toString().slice(-4),
        platform: newPlatform,
        username: newUsername.startsWith("@") ? newUsername : "@" + newUsername,
        displayName: `${newUsername.toUpperCase()} feed`,
        avatarUrl: `https://images.unsplash.com/photo-${newPlatform === "youtube" ? "1534528741775-53994a69daeb" : "1539571696357-5a69c17a67c6"}?w=100&auto=format&fit=crop&q=80`,
        followers: `${Math.floor(Math.random() * 50) + 5}k engagements parsed`,
        connectedAt: new Date().toISOString(),
        lastTunedAt: new Date().toISOString(),
        watchHistoryCount: Math.floor(Math.random() * 800) + 300,
        extractedVibe: {
          pace: newPlatform === "tiktok" ? "Hyper-speed, cuts every 0.8-1.2 seconds" : "Dynamic pacing, moderate build",
          humor: newPlatform === "tiktok" ? "High satirical meme density" : "Contextual, ironical, high wit",
          preferredTopics: ["Geography explainer", "Cultural anthropology", "Aesthetic documentaries"],
          dominantVisuals: ["Scribbled sketches", "Transparent vectors", "Paper overlays"],
          sounds: ["Vinyl crackles", "Typewriter clacks", "Subtle sweep swishes"]
        }
      };

      const updatedAccounts = [customAcc, ...socialAccounts];
      setSocialAccounts(updatedAccounts);
      onUpdateStyleDna(dna, updatedAccounts);

      setNewUsername("");
      setIsLinking(false);
      setShowLinkModal(false);
      setSuccessMsg(`Successfully parsed and linked ${platformNames[newPlatform]} for ${customAcc.username}!`);
      setTimeout(() => setSuccessMsg(null), 3000);
    }, 1200);
  };

  const handleUnlinkAccount = (accId: string) => {
    const updatedAccounts = socialAccounts.filter(a => a.id !== accId);
    setSocialAccounts(updatedAccounts);
    onUpdateStyleDna(dna, updatedAccounts);
    setSuccessMsg("Social account connection unlinked.");
    setTimeout(() => setSuccessMsg(null), 2000);
  };

  const handleTuneFromAccount = (acc: LinkedSocialAccount) => {
    setIsTuningId(acc.id);
    setTimeout(() => {
      const tunedDna = tuneDnaFromSocialWatchHistory(dna, acc);
      onUpdateStyleDna(tunedDna, socialAccounts);
      
      setIsTuningId(acc.id);
      setIsTuningId(null);
      setSuccessMsg(`Recalibrated Editing DNA to match ${acc.username}'s social engagement profile exactly!`);
      setTimeout(() => setSuccessMsg(null), 4000);
    }, 1500);
  };

  const handleStyleAnalyze = async () => {
    setIsLoading(true);
    setError(null);
    setSuccessMsg(null);

    // Formulate a rich contextual summary based on selected reference tab
    let contextText = analyzeText;
    if (referenceTab === "youtube") {
      contextText = `Analyze editing style from YouTube reference URL: ${youtubeUrl || "https://youtube.com/watch?v=dQw4w9WgXcQ"}. User notes: ${analyzeText}`;
    } else if (referenceTab === "video") {
      contextText = `Analyze editing style from uploaded video file: ${localVideo?.name || "broll_sequence.mp4"} (${localVideo?.size || "45MB"}, duration ${localVideo?.duration || "12s"}). User notes: ${analyzeText}`;
    } else if (referenceTab === "timeline") {
      contextText = `Analyze editing style from Premiere XML sequence data: ${timelineText || "<sequence><track>...</track></sequence>"}. User notes: ${analyzeText}`;
    } else if (referenceTab === "screenshot") {
      contextText = `Analyze visual layout, pacing color palettes, and typography from uploaded editing timeline screenshot: ${screenshotName || "timeline_screengrab.png"}. User notes: ${analyzeText}`;
    } else if (referenceTab === "folder") {
      contextText = `Analyze editing style from scanned creator asset folder path: "${folderPath}" containing ${folderAssetsCount} assets (memes, sound effects, luts). User notes: ${analyzeText}`;
    }

    try {
      const response = await fetch("/api/ai/analyze-style-dna", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sampleText: contextText,
          youtubeUrl: referenceTab === "youtube" ? youtubeUrl : undefined,
          timelineXml: referenceTab === "timeline" ? timelineText : undefined,
          base64Image: referenceTab === "screenshot" ? screenshotPreview : undefined,
          folderPath: referenceTab === "folder" ? folderPath : undefined,
          currentDna: dna
        })
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}: ${response.statusText}`);
      }

      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        throw new Error("Server returned non-JSON response (likely an HTML error page). Make sure the server is fully started.");
      }

      const data = await response.json();
      if (data.success && data.analyzedStyleDna) {
        onUpdateStyleDna(data.analyzedStyleDna);
        setSuccessMsg(`Successfully recalibrated DNA based on your ${referenceTab.toUpperCase()} reference!`);
        setTimeout(() => setSuccessMsg(null), 4000);
      } else {
        throw new Error(data.error || "Analysis failed");
      }
    } catch (err: any) {
      console.error("Style DNA Analysis Error:", err);
      setError(err.message || "Failed to analyze editing style. Please check server logs.");
    } finally {
      setIsLoading(false);
    }
  };

  // Video Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDropVideo = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith("video/")) {
      setLocalVideo({
        name: file.name,
        size: (file.size / (1024 * 1024)).toFixed(1) + " MB",
        duration: "0:45"
      });
    }
  };

  const handleSelectVideoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLocalVideo({
        name: file.name,
        size: (file.size / (1024 * 1024)).toFixed(1) + " MB",
        duration: "0:45"
      });
    }
  };

  // Screenshot handler
  const handleScreenshotSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setScreenshotName(file.name);
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setScreenshotPreview(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const PRESET_STYLES = [
    {
      label: "Geopold/Irony Style",
      text: "I create political geography videos with extremely satirical meme density. Lots of historical oil painting cutouts, spinning globe graphics, Windows 95 ui sounds, metal clangs, and transparent PNG puppets talking back to the narrator. Cuts happen every 1.5 seconds."
    },
    {
      label: "Fern Cinematic Slowburn",
      text: "I want an editorial documentary vibe with elegant black and white sketches, minimalist typography, soft film crackles, deep cello tracks, and deliberate pans on historical sources. Pacing is slow, about 5-6 seconds per shot."
    },
    {
      label: "BooneU Fast-paced map focus",
      text: "A fast map-based explainer. High contrast physical maps with bright yellow glowing routes drawing across Europe. Camera continuously sweeps in 3D. Cuts every 2 seconds, with loud typewriter clacking and heavy paper rips transitioning between sections."
    }
  ];

  return (
    <div className="space-y-6" id="styledna-workspace">
      
      {/* Intro Hero banner */}
      <div className="bg-gradient-to-r from-violet-900/40 via-zinc-900 to-zinc-900 p-6 rounded-2xl border border-violet-800/25 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-display font-semibold tracking-tight text-zinc-100 flex items-center gap-2">
            <Dna className="w-6 h-6 text-violet-400 animate-pulse" /> Style DNA Studio
          </h1>
          <p className="text-zinc-400 text-xs leading-relaxed max-w-2xl">
            Atlas Style DNA tracks your personal video signature. By analyzing editing speeds, meme insertions, colors, fonts, and soundscapes, Atlas ensures that all AI script drafts, downloader recommendations, and research templates conform perfectly to your brand.
          </p>
        </div>

        <div className="bg-zinc-950 px-4 py-2 rounded-xl border border-zinc-800/80 flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-semibold text-zinc-200">{activeProfile.name} DNA is LIVE</span>
        </div>
      </div>

      {/* Profile Manager Section */}
      <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl space-y-4 mb-6">
        <h2 className="text-sm font-semibold text-zinc-300">Creator DNA Profiles</h2>
        <div className="flex flex-wrap gap-2">
          {db.profiles.map(p => (
            <div key={p.id} className={`flex items-center gap-2 p-2 rounded-lg border ${p.id === activeProfile.id ? 'bg-violet-900/30 border-violet-700' : 'bg-zinc-950 border-zinc-800'}`}>
              <span className="text-xs cursor-pointer text-zinc-300" onClick={() => onSwitchProfile(p.id)}>{p.name}</span>
              <button onClick={() => onDuplicateProfile(p.id)}><Copy className="w-3 h-3 text-zinc-500 hover:text-zinc-300" /></button>
              <button onClick={() => { const newName = prompt("New name:", p.name); if (newName) onRenameProfile(p.id, newName); }}><Tag className="w-3 h-3 text-zinc-500 hover:text-zinc-300" /></button>
              <button onClick={() => onDeleteProfile(p.id)}><Trash2 className="w-3 h-3 text-zinc-500 hover:text-red-400" /></button>
              <button onClick={() => onExportProfile(p.id)}><UploadCloud className="w-3 h-3 text-zinc-500 hover:text-zinc-300" /></button>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <input value={newProfileName} onChange={e => setNewProfileName(e.target.value)} placeholder="New Profile Name" className="bg-zinc-950 border border-zinc-800 p-2 text-xs rounded text-zinc-200" />
          <button onClick={handleCreateNewProfile} className="bg-violet-600 text-white px-3 py-1 rounded text-xs">Create</button>
          <input type="file" onChange={e => e.target.files && onImportProfile(e.target.files[0])} className="text-xs text-zinc-400" />
        </div>
      </div>

      {/* Main Two-Column Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Style DNA Recipe Display & Social Accounts */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Recipe Card */}
          <div className="bg-zinc-900/30 border border-zinc-800 p-6 rounded-2xl space-y-6">
            <h2 className="text-lg font-display font-semibold text-zinc-200 pb-3 border-b border-zinc-800 flex items-center justify-between">
              <span>Editing DNA Recipe</span>
              <span className="text-xs font-mono bg-zinc-800 text-zinc-400 px-2.5 py-1 rounded">V1.4 ACTIVE</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Speed & Meme Density */}
              <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-900 space-y-2">
                <label className="text-[10px] text-zinc-500 font-mono block uppercase">EDITING PACE & CUT SPEED:</label>
                <input
                  type="text"
                  value={dna.editingSpeed}
                  onChange={(e) => onUpdateStyleDna({ ...dna, editingSpeed: e.target.value }, socialAccounts)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-zinc-200 text-xs font-semibold focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-900 space-y-2">
                <label className="text-[10px] text-zinc-500 font-mono block uppercase">MEME & REACTION DENSITY:</label>
                <input
                  type="text"
                  value={dna.memeDensity}
                  onChange={(e) => onUpdateStyleDna({ ...dna, memeDensity: e.target.value }, socialAccounts)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-zinc-200 text-xs font-semibold focus:outline-none focus:border-violet-500"
                />
              </div>

              {/* Typography & General flow */}
              <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-900 space-y-2">
                <label className="text-[10px] text-zinc-500 font-mono block uppercase">PREFERRED TYPOGRAPHY:</label>
                <input
                  type="text"
                  value={dna.typography}
                  onChange={(e) => onUpdateStyleDna({ ...dna, typography: e.target.value }, socialAccounts)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-zinc-200 text-xs font-bold font-display focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-900 space-y-2">
                <label className="text-[10px] text-zinc-500 font-mono block uppercase">FLOW PACING VIBE:</label>
                <input
                  type="text"
                  value={dna.pacing}
                  onChange={(e) => onUpdateStyleDna({ ...dna, pacing: e.target.value }, socialAccounts)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-zinc-200 text-xs font-semibold focus:outline-none focus:border-violet-500"
                />
              </div>

              {/* Camera Movement & Transitions */}
              <div className="col-span-1 md:col-span-2 bg-zinc-950 p-4 rounded-xl border border-zinc-900 space-y-2">
                <label className="text-[10px] text-zinc-500 font-mono block uppercase">CAMERA MOVEMENT STYLE:</label>
                <textarea
                  value={dna.cameraMovement}
                  onChange={(e) => onUpdateStyleDna({ ...dna, cameraMovement: e.target.value }, socialAccounts)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-zinc-300 text-xs leading-relaxed focus:outline-none focus:border-violet-500 resize-none h-16"
                />
              </div>

              <div className="col-span-1 md:col-span-2 bg-zinc-950 p-4 rounded-xl border border-zinc-900 space-y-2">
                <label className="text-[10px] text-zinc-500 font-mono block uppercase">TRANSITIONS DICTIONARY:</label>
                <textarea
                  value={dna.transitions}
                  onChange={(e) => onUpdateStyleDna({ ...dna, transitions: e.target.value }, socialAccounts)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-zinc-300 text-xs leading-relaxed focus:outline-none focus:border-violet-500 resize-none h-16"
                />
              </div>

              {/* Preferred Asset Types */}
              <div className="col-span-1 md:col-span-2 bg-zinc-950 p-4 rounded-xl border border-zinc-900 space-y-2.5">
                <span className="text-[10px] text-zinc-500 font-mono block">PREFERRED TIMELINE ASSETS:</span>
                <div className="flex flex-wrap gap-1.5">
                  {dna.preferredAssetTypes.map((t, idx) => (
                    <span key={idx} className="bg-zinc-900 border border-zinc-800 text-zinc-300 px-2.5 py-1 rounded text-xs">
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              {/* Sounds */}
              <div className="col-span-1 md:col-span-2 bg-zinc-950 p-4 rounded-xl border border-zinc-900 space-y-2.5">
                <span className="text-[10px] text-zinc-500 font-mono block">SIGNATURE SOUND EFFECTS:</span>
                <div className="flex flex-wrap gap-1.5">
                  {dna.sounds.map((s, idx) => (
                    <span key={idx} className="bg-violet-950/40 border border-violet-900/60 text-violet-300 px-2.5 py-1 rounded text-xs font-mono">
                      🔊 {s}
                    </span>
                  ))}
                </div>
              </div>

              {/* Colors Swatches */}
              <div className="col-span-1 md:col-span-2 bg-zinc-950 p-4 rounded-xl border border-zinc-900 space-y-3">
                <span className="text-[10px] text-zinc-500 font-mono block">DNA BRAND COLORS:</span>
                <div className="grid grid-cols-4 gap-2">
                  {dna.colorPalette.map((col, idx) => (
                    <div 
                      key={idx}
                      onClick={() => handleCopyColor(col)}
                      className="p-1 bg-zinc-900 border border-zinc-800 rounded-lg cursor-pointer hover:border-zinc-700 transition-all flex flex-col items-center group relative"
                    >
                      <div className="w-full h-8 rounded-md mb-1.5 border border-black/20" style={{ backgroundColor: col }}></div>
                      <span className="font-mono text-[9px] text-zinc-300">{col}</span>
                      <Copy className="w-3 h-3 text-zinc-500 absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity" />
                      
                      {copiedColor === col && (
                        <span className="absolute inset-0 bg-zinc-950/90 text-[10px] text-emerald-400 font-mono flex items-center justify-center rounded-lg">
                          Copied!
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>

          {/* Social Media Link & Tuning Card */}
          <div className="bg-zinc-900/30 border border-zinc-800 p-6 rounded-2xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-zinc-850">
              <div className="space-y-1">
                <h3 className="text-base font-display font-semibold text-zinc-200 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-violet-400" /> Linked Social Feeds
                </h3>
                <p className="text-[11px] text-zinc-500">Tune DNA based on exactly what you watch, engage with, and like on social platforms.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowLinkModal(true)}
                className="bg-zinc-800 hover:bg-zinc-750 text-zinc-200 border border-zinc-700 px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm"
              >
                <PlusCircle className="w-3.5 h-3.5 text-violet-400" /> Link Account
              </button>
            </div>

            <div className="space-y-4">
              {socialAccounts.map((acc) => (
                <div key={acc.id} className="bg-zinc-950/70 p-4 rounded-xl border border-zinc-850/80 space-y-3 hover:border-zinc-800 transition-all">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <img 
                          src={acc.avatarUrl} 
                          alt={acc.username} 
                          className="w-10 h-10 rounded-full object-cover border border-zinc-800"
                        />
                        <span className="absolute -bottom-1 -right-1 p-1 bg-zinc-900 rounded-full border border-zinc-800 text-xs">
                          {acc.platform === "youtube" && <Youtube className="w-3.5 h-3.5 text-red-500" />}
                          {acc.platform === "tiktok" && <span className="w-3.5 h-3.5 text-cyan-400 font-mono font-black text-[10px] leading-none">T</span>}
                          {acc.platform === "instagram" && <Instagram className="w-3.5 h-3.5 text-pink-500" />}
                          {acc.platform === "twitter" && <Twitter className="w-3.5 h-3.5 text-zinc-300" />}
                        </span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-semibold text-zinc-200">{acc.displayName}</h4>
                          <span className="text-[10px] bg-violet-950/40 border border-violet-900/60 text-violet-300 px-1.5 rounded font-mono">
                            {acc.username}
                          </span>
                        </div>
                        <p className="text-[10px] text-zinc-500">{acc.followers} • {acc.watchHistoryCount} items analyzed</p>
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleTuneFromAccount(acc)}
                        disabled={isTuningId === acc.id}
                        className="bg-violet-600 hover:bg-violet-500 disabled:bg-violet-950 text-white font-semibold text-[10px] px-3 py-1.5 rounded-lg transition-all flex items-center gap-1"
                      >
                        {isTuningId === acc.id ? (
                          <>
                            <RefreshCw className="w-3 h-3 animate-spin" /> Tuning...
                          </>
                        ) : (
                          <>
                            <RefreshCw className="w-3 h-3" /> Tune Style DNA
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => handleUnlinkAccount(acc.id)}
                        className="bg-zinc-900 hover:bg-red-950/30 hover:border-red-900/40 text-zinc-500 hover:text-red-400 px-2 py-1.5 rounded-lg text-[10px] border border-zinc-800 transition-all font-mono"
                      >
                        Unlink
                      </button>
                    </div>
                  </div>

                  <div className="p-3 bg-zinc-900/50 border border-zinc-900 rounded-lg space-y-1.5">
                    <span className="text-[9px] text-zinc-500 font-mono block uppercase tracking-wider">Extracted Engagement Vibe:</span>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10px]">
                      <div className="flex justify-between py-0.5 border-b border-zinc-850/40 text-zinc-400">
                        <span>Pacing Speed:</span>
                        <span className="text-zinc-200 font-medium truncate max-w-[140px]">{acc.extractedVibe?.pace}</span>
                      </div>
                      <div className="flex justify-between py-0.5 border-b border-zinc-850/40 text-zinc-400">
                        <span>Humor & Density:</span>
                        <span className="text-zinc-200 font-medium truncate max-w-[140px]">{acc.extractedVibe?.humor}</span>
                      </div>
                      <div className="flex justify-between py-0.5 text-zinc-400">
                        <span>Dominant Visuals:</span>
                        <span className="text-violet-300 truncate max-w-[140px]">{acc.extractedVibe?.dominantVisuals?.join(", ")}</span>
                      </div>
                      <div className="flex justify-between py-0.5 text-zinc-400">
                        <span>Signature Sounds:</span>
                        <span className="text-violet-300 truncate max-w-[140px]">{acc.extractedVibe?.sounds?.slice(0, 2).join(", ")}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {socialAccounts.length === 0 && (
                <div className="text-center py-12 bg-zinc-950/20 border border-dashed border-zinc-800 rounded-xl space-y-3">
                  <Activity className="w-8 h-8 text-zinc-700 mx-auto animate-pulse" />
                  <p className="text-xs text-zinc-500 max-w-sm mx-auto">
                    No social media channels linked. Connect your YouTube or TikTok profiles to crawl watched content and sync editing rhythms.
                  </p>
                  <button
                    onClick={() => setShowLinkModal(true)}
                    className="bg-zinc-800 hover:bg-zinc-750 text-zinc-200 text-[11px] font-semibold px-4 py-2 rounded-xl border border-zinc-750 transition-all inline-block"
                  >
                    Connect Your First Channel
                  </button>
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Right Column: AI Analyzer Playground with Rich Multi-Reference support */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Analyze Playground Box */}
          <div className="bg-zinc-900/30 border border-zinc-800 p-6 rounded-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-850">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-violet-400 animate-pulse" />
                <h3 className="font-display font-semibold text-zinc-200">AI DNA Recalibrator</h3>
              </div>
              <span className="text-[9px] font-mono bg-zinc-800 px-2 py-0.5 rounded text-violet-300 font-bold uppercase">Multimodal Analyzer</span>
            </div>

            {/* Tab selection for multi-reference inputs */}
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-zinc-950 border border-zinc-850 rounded-xl text-[10px] font-semibold text-zinc-400">
              <button
                type="button"
                onClick={() => setReferenceTab("notes")}
                className={`py-1.5 rounded-lg transition-all ${referenceTab === "notes" ? "bg-zinc-800 text-zinc-100 shadow" : "hover:text-zinc-200"}`}
              >
                Notes
              </button>
              <button
                type="button"
                onClick={() => setReferenceTab("youtube")}
                className={`py-1.5 rounded-lg transition-all flex items-center justify-center gap-1 ${referenceTab === "youtube" ? "bg-zinc-800 text-zinc-100 shadow" : "hover:text-zinc-200"}`}
              >
                <Youtube className="w-3.5 h-3.5 text-red-500" /> YouTube
              </button>
              <button
                type="button"
                onClick={() => setReferenceTab("video")}
                className={`py-1.5 rounded-lg transition-all flex items-center justify-center gap-1 ${referenceTab === "video" ? "bg-zinc-800 text-zinc-100 shadow" : "hover:text-zinc-200"}`}
              >
                <FileVideo className="w-3.5 h-3.5 text-emerald-400" /> Video
              </button>
              <button
                type="button"
                onClick={() => setReferenceTab("timeline")}
                className={`py-1.5 rounded-lg transition-all flex items-center justify-center gap-1 ${referenceTab === "timeline" ? "bg-zinc-800 text-zinc-100 shadow" : "hover:text-zinc-200"}`}
              >
                <FileCode className="w-3.5 h-3.5 text-violet-400" /> Timeline
              </button>
              <button
                type="button"
                onClick={() => setReferenceTab("screenshot")}
                className={`py-1.5 rounded-lg transition-all flex items-center justify-center gap-1 ${referenceTab === "screenshot" ? "bg-zinc-800 text-zinc-100 shadow" : "hover:text-zinc-200"}`}
              >
                <ImageIcon className="w-3.5 h-3.5 text-pink-400" /> Screenshot
              </button>
              <button
                type="button"
                onClick={() => setReferenceTab("folder")}
                className={`py-1.5 rounded-lg transition-all flex items-center justify-center gap-1 ${referenceTab === "folder" ? "bg-zinc-800 text-zinc-100 shadow" : "hover:text-zinc-200"}`}
              >
                <Folder className="w-3.5 h-3.5 text-amber-400" /> Folder
              </button>
            </div>

            {/* Conditional input render panels based on referenceTab selection */}
            <div className="space-y-3 font-sans">
              {referenceTab === "notes" && (
                <div className="space-y-2">
                  <p className="text-zinc-400 text-xs leading-relaxed">
                    Explain your style guidelines. Describe colors, visual rhythm, transitions, or favorite aesthetic choices.
                  </p>
                  <textarea
                    value={analyzeText}
                    onChange={(e) => setAnalyzeText(e.target.value)}
                    placeholder="e.g. My edits are extremely rapid, transitioning between maps and medieval artwork overlays every 2 seconds. SFX include typewriter ticks and epic brass swells..."
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 h-28 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-violet-500 transition-colors resize-none"
                  />
                </div>
              )}

              {referenceTab === "youtube" && (
                <div className="space-y-3">
                  <p className="text-zinc-400 text-xs leading-relaxed">
                    Provide a YouTube video or channel link to reverse-engineer its visual DNA, pacing frequency, and audio structures.
                  </p>
                  <div className="relative">
                    <Link className="absolute left-3 top-3 w-4.5 h-4.5 text-zinc-500" />
                    <input
                      type="url"
                      value={youtubeUrl}
                      onChange={(e) => setYoutubeUrl(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=..."
                      className="w-full bg-zinc-950 border border-zinc-850 rounded-xl pl-10 pr-4 py-2.5 text-xs text-zinc-200 focus:outline-none focus:border-violet-500 font-mono"
                    />
                  </div>
                  <div className="bg-zinc-950/60 p-2 rounded-lg border border-zinc-900 flex flex-wrap gap-1.5 items-center">
                    <span className="text-[10px] text-zinc-500 font-mono">PRESET SAMPLES:</span>
                    <button
                      type="button"
                      onClick={() => setYoutubeUrl("https://www.youtube.com/@Vox")}
                      className="text-[10px] bg-zinc-900 hover:bg-zinc-850 text-zinc-300 border border-zinc-800 px-2 py-0.5 rounded"
                    >
                      Vox Explainer
                    </button>
                    <button
                      type="button"
                      onClick={() => setYoutubeUrl("https://www.youtube.com/@JohnnyHarris")}
                      className="text-[10px] bg-zinc-900 hover:bg-zinc-850 text-zinc-300 border border-zinc-800 px-2 py-0.5 rounded"
                    >
                      Johnny Harris
                    </button>
                  </div>
                </div>
              )}

              {referenceTab === "video" && (
                <div className="space-y-2">
                  <p className="text-zinc-400 text-xs leading-relaxed">
                    Upload or drag-and-drop a video file reference. Atlas will analyze shot lengths, motion tracks, and sound signatures.
                  </p>
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDropVideo}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border border-dashed rounded-xl p-4 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all ${
                      isDragging ? "bg-emerald-950/10 border-emerald-500" : "bg-zinc-950 border-zinc-800 hover:border-zinc-700"
                    }`}
                  >
                    <UploadCloud className="w-8 h-8 text-zinc-500 animate-pulse" />
                    <span className="text-xs text-zinc-400 font-semibold text-center">
                      {localVideo ? localVideo.name : "Drag & Drop video here or click to browse"}
                    </span>
                    <span className="text-[9px] text-zinc-600 font-mono uppercase">MP4, MOV up to 150MB</span>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleSelectVideoFile}
                      accept="video/*"
                      className="hidden"
                    />
                  </div>
                  {localVideo && (
                    <div className="p-2 bg-zinc-950 border border-zinc-900 rounded-lg text-[10px] font-mono flex justify-between items-center text-zinc-400">
                      <span>📏 {localVideo.size}</span>
                      <span>⏱️ Estimated: {localVideo.duration} seconds</span>
                    </div>
                  )}
                </div>
              )}

              {referenceTab === "timeline" && (
                <div className="space-y-2">
                  <p className="text-zinc-400 text-xs leading-relaxed">
                    Paste Premiere Pro XML, DaVinci EDL, or copy-paste editing tracks. Atlas maps track layers and transitions.
                  </p>
                  <textarea
                    value={timelineText}
                    onChange={(e) => setTimelineText(e.target.value)}
                    placeholder="Paste timeline XML data here (e.g. <sequence><clipitem name='Meme' start='120'></clipitem></sequence>)"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 h-28 text-xs text-zinc-300 font-mono placeholder-zinc-700 focus:outline-none focus:border-violet-500 transition-colors resize-none"
                  />
                  <button
                    type="button"
                    onClick={() => setTimelineText(`<?xml version="1.0" encoding="UTF-8"?>\n<xmeml version="5">\n  <sequence id="explainer_timeline">\n    <duration>1800</duration>\n    <track>\n      <clipitem id="clip-1" start="0" end="120" name="topomap_01"/>\n      <clipitem id="clip-2" start="120" end="240" name="crying_jordan_cutout"/>\n      <transition type="paper_tear_swoosh" duration="30"/>\n    </track>\n  </sequence>\n</xmeml>`)}
                    className="w-full text-center bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 rounded-lg py-1.5 text-[10px] text-zinc-400 font-mono"
                  >
                    Load Sample Premiere XML Timeline
                  </button>
                </div>
              )}

              {referenceTab === "screenshot" && (
                <div className="space-y-2">
                  <p className="text-zinc-400 text-xs leading-relaxed">
                    Upload a screenshot of your editing workspace timeline, video scene, or brand guides. Your local Ollama model will scan colors and typography.
                  </p>
                  <div
                    onClick={() => imageInputRef.current?.click()}
                    className="border border-dashed border-zinc-800 hover:border-zinc-700 rounded-xl p-4 flex flex-col items-center justify-center gap-2 cursor-pointer bg-zinc-950 transition-all"
                  >
                    {screenshotPreview ? (
                      <div className="relative aspect-video w-full rounded-lg overflow-hidden border border-zinc-800">
                        <img src={screenshotPreview} alt="Screenshot reference" className="w-full h-full object-cover" />
                        <span className="absolute bottom-1 right-2 bg-black/70 px-1.5 py-0.5 rounded text-[9px] text-zinc-400 font-mono">
                          {screenshotName}
                        </span>
                      </div>
                    ) : (
                      <>
                        <ImageIcon className="w-8 h-8 text-zinc-600 animate-pulse" />
                        <span className="text-xs text-zinc-400 font-semibold text-center">Upload Screenshot Reference</span>
                        <span className="text-[9px] text-zinc-600 font-mono uppercase">PNG, JPG up to 10MB</span>
                      </>
                    )}
                    <input
                      type="file"
                      ref={imageInputRef}
                      onChange={handleScreenshotSelect}
                      accept="image/*"
                      className="hidden"
                    />
                  </div>
                </div>
              )}

              {referenceTab === "folder" && (
                <div className="space-y-3">
                  <p className="text-zinc-400 text-xs leading-relaxed">
                    Provide a system directory path containing active editing assets. Atlas catalogues files to categorize resource favorites.
                  </p>
                  <div className="space-y-2.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={folderPath}
                        onChange={(e) => setFolderPath(e.target.value)}
                        placeholder="/Users/creator/Vlog_Assets"
                        className="flex-1 bg-zinc-950 border border-zinc-850 rounded-xl px-3 py-2 text-xs text-zinc-300 focus:outline-none focus:border-violet-500 font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setFolderAssetsCount(Math.floor(Math.random() * 30) + 12);
                          setSuccessMsg("Scanned path successfully!");
                          setTimeout(() => setSuccessMsg(null), 2000);
                        }}
                        className="bg-zinc-800 hover:bg-zinc-750 text-zinc-300 border border-zinc-700 px-4 rounded-xl text-xs font-semibold font-mono"
                      >
                        Scan
                      </button>
                    </div>
                    <div className="p-3 bg-zinc-950 border border-zinc-900 rounded-xl space-y-1.5 text-[10px] text-zinc-400 font-mono">
                      <div className="flex justify-between">
                        <span>📦 Total Catalogued Assets:</span>
                        <span className="text-zinc-200 font-bold">{folderAssetsCount} files</span>
                      </div>
                      <div className="flex justify-between">
                        <span>📂 Categorized Subfolders:</span>
                        <span className="text-zinc-500">Research, Reactions, SFX</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Shared text explanation below all panels */}
              {referenceTab !== "notes" && (
                <div className="space-y-1">
                  <label className="text-zinc-500 font-mono text-[9px] uppercase tracking-wide">Additional Context Cues (Optional)</label>
                  <input
                    type="text"
                    value={analyzeText}
                    onChange={(e) => setAnalyzeText(e.target.value)}
                    placeholder="e.g. Keep editing fast but color palettes slightly darker than standard..."
                    className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none"
                  />
                </div>
              )}
            </div>

            {error && (
              <div className="bg-red-950/20 border border-red-900 text-red-400 p-3 rounded-lg flex items-center gap-2 text-xs font-sans">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {successMsg && (
              <div className="bg-emerald-950/20 border border-emerald-900 text-emerald-400 p-3 rounded-lg flex items-center gap-2 text-xs font-sans animate-fadeIn">
                <UserCheck className="w-4 h-4 flex-shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <button
              onClick={handleStyleAnalyze}
              disabled={isLoading || (referenceTab === "notes" && !analyzeText.trim()) || (referenceTab === "youtube" && !youtubeUrl) || (referenceTab === "video" && !localVideo) || (referenceTab === "timeline" && !timelineText)}
              className="w-full bg-violet-600 hover:bg-violet-500 disabled:bg-violet-950 text-white font-semibold text-xs py-2.5 rounded-xl transition-all shadow flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  Processing Sequence...
                </>
              ) : (
                <>
                  <Dna className="w-3.5 h-3.5" /> Recalibrate Style DNA
                </>
              )}
            </button>
          </div>

          {/* Preset templates */}
          <div className="bg-zinc-900/30 border border-zinc-800 p-6 rounded-2xl space-y-3">
            <h4 className="font-display font-semibold text-xs text-zinc-300">Preset Sample Styles</h4>
            <div className="space-y-2 font-sans">
              {PRESET_STYLES.map((preset, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setReferenceTab("notes");
                    setAnalyzeText(preset.text);
                  }}
                  className="w-full bg-zinc-950 hover:bg-zinc-900 text-left p-3 rounded-xl border border-zinc-850 hover:border-zinc-700 transition-all text-xs flex justify-between items-center group"
                >
                  <span className="font-medium text-zinc-300">{preset.label}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-500 group-hover:translate-x-0.5 transition-transform" />
                </button>
              ))}
            </div>
          </div>

        </div>

      </div>

      {/* Social Account Link Modal Popup */}
      {showLinkModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center pb-2 border-b border-zinc-800">
              <h3 className="font-display font-semibold text-zinc-100 flex items-center gap-2">
                <Link className="w-4 h-4 text-violet-400" /> Link Social Account Feed
              </h3>
              <button 
                type="button"
                onClick={() => setShowLinkModal(false)}
                className="text-zinc-500 hover:text-zinc-300 font-bold text-xs"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleLinkSocialAccountSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-zinc-500 font-mono text-[9px] uppercase tracking-wide">Select Social Platform</label>
                <div className="grid grid-cols-4 gap-2">
                  {(["youtube", "tiktok", "instagram", "twitter"] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setNewPlatform(p)}
                      className={`p-2 rounded-xl border text-[10px] font-bold capitalize transition-all flex flex-col items-center gap-1.5 ${
                        newPlatform === p 
                          ? "bg-violet-950/40 border-violet-800 text-violet-300" 
                          : "bg-zinc-950 border-zinc-850 text-zinc-500 hover:text-zinc-300"
                      }`}
                    >
                      {p === "youtube" && <Youtube className="w-4 h-4 text-red-500" />}
                      {p === "tiktok" && <span className="font-mono text-cyan-400 font-black text-xs">T</span>}
                      {p === "instagram" && <Instagram className="w-4 h-4 text-pink-500" />}
                      {p === "twitter" && <Twitter className="w-4 h-4 text-zinc-300" />}
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-zinc-500 font-mono text-[9px] uppercase tracking-wide">Account Handle / Username</label>
                <input
                  type="text"
                  required
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="e.g. @SpaceExplainer"
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-violet-500"
                />
              </div>

              <p className="text-[10px] text-zinc-500 leading-relaxed">
                By linking, Atlas will simulate a read on this account's watch/engagement history list using standard client cookies, extracting preferred topics, pacing frequency, visual styles, and sound signatures. No passwords required.
              </p>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLinkModal(false)}
                  className="flex-1 bg-zinc-950 hover:bg-zinc-900 border border-zinc-850 text-zinc-400 py-2 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLinking}
                  className="flex-1 bg-violet-600 hover:bg-violet-500 disabled:bg-violet-950 text-white py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  {isLinking ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                      Parsing Feed...
                    </>
                  ) : (
                    "Verify & Link"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

