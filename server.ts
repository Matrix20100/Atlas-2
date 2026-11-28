import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
// Atlas is a local app. Only listen on this machine unless HOST is set on purpose.
const HOST = process.env.HOST || "127.0.0.1";
const DB_FILE = path.join(process.cwd(), "atlas_db.json");

// Parse JSON request bodies
app.use(express.json({ limit: "50mb" }));

// Block other websites open in the browser from calling the local API
// (a page on any site can send requests to localhost). Requests with no
// Origin header (curl, same-origin GETs) are allowed.
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);
app.use("/api", (req, res, next) => {
  const origin = req.get("origin");
  if (!origin) return next();
  try {
    if (LOCAL_HOSTS.has(new URL(origin).hostname)) return next();
  } catch {}
  res.status(403).json({ success: false, message: "Requests from other sites are not allowed." });
});

// Default initial database state for Atlas Creator OS
const DEFAULT_DB_STATE = {
  profiles: [
    {
      id: "vox-explainer",
      name: "Vox Explainer",
      avatar: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=150&auto=format&fit=crop&q=60",
      description: "Clean, minimalist, satellite maps, historical sketches, sans-serif typography, paper textures, editorial design.",
      platform: "Documentary",
      stats: { totalAssets: 12, totalProjects: 2, totalDownloads: 25 },
      notes: "Focus on cartography, elegant data visualisations, and high-quality archival footage. Use Inter or Space Grotesk. Keep narration clean.",
      styleDna: {
        editingSpeed: "Medium (cuts every 3-5 seconds)",
        memeDensity: "Very Low (purely informational)",
        colorPalette: ["#1e293b", "#0f172a", "#38bdf8", "#e2e8f0"],
        typography: "Space Grotesk & Inter",
        pacing: "Deliberate, documentary flow",
        cameraMovement: "Subtle slow zooms, Ken Burns effect on stills",
        transitions: "Soft cross dissolves, camera panning pushes",
        preferredAssetTypes: ["Vector Maps", "Archival Photos", "Data Charts", "Paper Textures"],
        sounds: ["Deep ambient pads", "Analog film crackle", "Paper rustles"]
      }
    },
    {
      id: "internet-historian",
      name: "Internet Historian Style",
      avatar: "https://images.unsplash.com/photo-1601987177651-8edfe6c20009?w=150&auto=format&fit=crop&q=60",
      description: "Fast-paced, reaction memes, transparent PNG puppets, green screen inserts, fake newspapers, internet culture, heavy irony.",
      platform: "Meme Creator",
      stats: { totalAssets: 18, totalProjects: 1, totalDownloads: 45 },
      notes: "Every 2 seconds a PNG moves or a sound effect fires. Heavy use of metal clangs, slide whistles, and dramatic brass. Hide background with parchment papers.",
      styleDna: {
        editingSpeed: "Hyper-fast (cuts or changes every 1.5-2.5 seconds)",
        memeDensity: "High (reactions are punchlines, visual gags)",
        colorPalette: ["#3f3f46", "#18181b", "#fbbf24", "#ef4444"],
        typography: "Impact, Times New Roman, Comic Sans",
        pacing: "Energetic, comedic, theatrical",
        cameraMovement: "Violent camera shakes, rapid snap-zooms, keyframe slides",
        transitions: "Hard cuts, sliding wipes, spin transitions",
        preferredAssetTypes: ["Transparent PNGs", "Green Screen Videos", "Sticker overlays", "Classic memes"],
        sounds: ["Metal clang", "Dramatic boom", "Slide whistle", "SpongeBob steel string"]
      }
    },
    {
      id: "johnny-harris",
      name: "Johnny Harris Style",
      avatar: "https://images.unsplash.com/photo-1488190211105-8b0e65b80b4e?w=150&auto=format&fit=crop&q=60",
      description: "High-contrast satellite maps, intense physical maps, epic music, rich paper rustles, dramatic historical imagery, slow-motion footage.",
      platform: "Filmmaker",
      stats: { totalAssets: 15, totalProjects: 1, totalDownloads: 30 },
      notes: "Map tracking shots, paper texture overlays, highly cinematic photography, deep shadows, and bold yellow/blue map strokes.",
      styleDna: {
        editingSpeed: "Dynamic (slow cinematic builds with rapid montage)",
        memeDensity: "None",
        colorPalette: ["#020617", "#fbbf24", "#0369a1", "#0f172a"],
        typography: "Montserrat, Playfair Display",
        pacing: "Cinematic, dramatic, journalistic",
        cameraMovement: "3D map rotations, continuous camera drift, lens flare slides",
        transitions: "Map 3D wipes, ink splatters, fast zooms",
        preferredAssetTypes: ["3D Topo Maps", "Parchment papers", "Ink splatters", "Archival newspaper clippings"],
        sounds: ["Cinematic swooshes", "Loud paper rips", "Heavy typewriter clacks", "Epic orchestral swells"]
      }
    },
    {
      id: "shorts-editor",
      name: "Shorts Retention Editor",
      avatar: "https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=150&auto=format&fit=crop&q=60",
      description: "9:16 portrait focus, neon color stroke overlays, captions flashing 1-2 words at a time, high density of satisfying sound effects.",
      platform: "TikTok/Shorts",
      stats: { totalAssets: 8, totalProjects: 0, totalDownloads: 12 },
      notes: "Cuts occur on every single word. Sound triggers on key frames. Split-screen layout option in projects. Auto subtitles enabled.",
      styleDna: {
        editingSpeed: "Extreme (cuts every 0.8-1.5 seconds)",
        memeDensity: "Medium (highly expressive stickers and emojis)",
        colorPalette: ["#06b6d4", "#f43f5e", "#10b981", "#09090b"],
        typography: "Outfit, Arial Black",
        pacing: "Breathless, dopamine-driven loops",
        cameraMovement: "Continuous rapid zooms, scale pulses",
        transitions: "Whip pans, light leaks, glitch distortion",
        preferredAssetTypes: ["Vertical Footage", "Auto Captions", "Sound risers", "Satisfying loops"],
        sounds: ["Vine boom", "Camera shutter", "Whoosh whip", "Pop bell"]
      }
    },
    {
      id: "vlog-creator",
      name: "Aesthetic Vlogger",
      avatar: "https://images.unsplash.com/photo-1542206395-9feb3edaa68d?w=150&auto=format&fit=crop&q=60",
      description: "Warm golden tones, lo-fi beats, cozy slow-paced daily logs, minimal text plates, cozy lifestyle frames.",
      platform: "YouTube Vlogger",
      stats: { totalAssets: 14, totalProjects: 1, totalDownloads: 18 },
      notes: "Keep soundscapes organic. Focus on quiet lofi soundtracks. Minimal, thin sans-serif lower-third titles.",
      styleDna: {
        editingSpeed: "Slow-Medium (cuts every 5-7 seconds)",
        memeDensity: "None",
        colorPalette: ["#fef3c7", "#78350f", "#d97706", "#7c2d12"],
        typography: "Inter, Playfair Display",
        pacing: "Relaxed, conversational, slow-living",
        cameraMovement: "Handheld sway, gentle pans, shallow depth of field drift",
        transitions: "Fade to white, light cross dissolves",
        preferredAssetTypes: ["Lifestyle B-Roll", "Cozy textures", "Vlog plates", "Color LUTs"],
        sounds: ["Coffee machine steam", "Lofi vinyl keys", "Birds chirping", "Wind chimes"]
      }
    },
    {
      id: "motion-designer",
      name: "Creative Motion Studio",
      avatar: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=150&auto=format&fit=crop&q=60",
      description: "Sleek typography, custom shape transitions, smooth bezier-ease transitions, UI mockups, glowing geometric grids.",
      platform: "Motion Designer",
      stats: { totalAssets: 10, totalProjects: 0, totalDownloads: 20 },
      notes: "Vector-first focus. Clean SVG lines, 3D rotating items, glassmorphism overlays, and elegant keyboard clicks.",
      styleDna: {
        editingSpeed: "Fluid (pacing matches smooth ease curves)",
        memeDensity: "None",
        colorPalette: ["#a855f7", "#0ea5e9", "#1e1b4b", "#f8fafc"],
        typography: "Space Grotesk, JetBrains Mono",
        pacing: "Slick, professional, mechanical flow",
        cameraMovement: "Perfect linear motion, orthographic 3D rotations, zoom drifts",
        transitions: "Shape wipes, dynamic zoom push, vector slides",
        preferredAssetTypes: ["SVGs & Vectors", "3D Asset Models", "Abstract backgrounds", "Overlay grids"],
        sounds: ["Mouse click", "UI ping", "Digital sweep", "Air hiss swoosh"]
      }
    },
    {
      id: "game-streamer",
      name: "Pro Game Highlights",
      avatar: "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=150&auto=format&fit=crop&q=60",
      description: "High contrast neon green/purple accents, facecam borders, energetic commentary loops, game sound boards, speed zooms.",
      platform: "Game Streamer",
      stats: { totalAssets: 9, totalProjects: 0, totalDownloads: 22 },
      notes: "Stream clips cropped. Green screen templates overlayed on game clips. Chat widget triggers on major highlights.",
      styleDna: {
        editingSpeed: "Fast (cuts on kills/action moments)",
        memeDensity: "Medium-High (chat reactions, emote overlays)",
        colorPalette: ["#22c55e", "#a855f7", "#ec4899", "#020617"],
        typography: "Impact, Orbitron",
        pacing: "Hyper-energetic, punchy stream pace",
        cameraMovement: "Dynamic shake, screen zoom on reaction, crop frames",
        transitions: "Glitch transition, RGB split slides",
        preferredAssetTypes: ["Stream Overlay Clips", "Emote PNGs", "Gameplay highlights", "Scoreboards"],
        sounds: ["Kill confirmed sound", "Crowd gasp", "Anime ding", "8-bit chime"]
      }
    }
  ],
  activeProfileId: "vox-explainer",
  assets: [
    {
      id: "asset-1",
      name: "Vintage World Map High-Res",
      type: "Image",
      url: "https://images.unsplash.com/photo-1524661135-423995f22d0b?w=800&auto=format&fit=crop&q=60",
      tags: ["map", "historical", "vintage", "paper", "background"],
      category: "Historical Artwork",
      rating: 5,
      hash: "h_map_vintage_001",
      metadata: { resolution: "4096x2731", format: "JPEG", size: "4.2MB", license: "CC0", sourceUrl: "https://unsplash.com/photos/vintage-map" },
      ocrText: "NOVA TOTIUS TERRARUM ORBIS GEOGRAPHICA AC HYDROGRAPHICA TABULA Auct Henr Hondio",
      aiCaption: "A high-resolution vintage double-hemisphere world map from the 17th century with ornate border illustrations of historical elements and figures.",
      isFavorite: true,
      profileIds: ["vox-explainer", "johnny-harris"]
    },
    {
      id: "asset-2",
      name: "Crying Michael Jordan",
      type: "Image",
      url: "https://images.unsplash.com/photo-1531427186611-ecfd6d936c79?w=400&auto=format&fit=crop&q=60", // Representing high contrast meme
      tags: ["reaction", "meme", "funny", "sad", "transparent", "png"],
      category: "Reaction Memes",
      rating: 4,
      hash: "h_reaction_jordan",
      metadata: { resolution: "1200x1200", format: "PNG", size: "340KB", license: "Fair Use", sourceUrl: "https://memegen.link/jordan" },
      ocrText: "",
      aiCaption: "Popular crying reaction face meme cutout with transparent alpha background.",
      isFavorite: true,
      profileIds: ["internet-historian"]
    },
    {
      id: "asset-3",
      name: "Parchment Paper Texture",
      type: "Image",
      url: "https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?w=800&auto=format&fit=crop&q=60",
      tags: ["texture", "paper", "background", "parchment", "vintage"],
      category: "Paper Textures",
      rating: 5,
      hash: "h_texture_parchment_01",
      metadata: { resolution: "3000x2000", format: "WebP", size: "1.1MB", license: "Pixabay", sourceUrl: "https://pixabay.com/photos/parchment-paper" },
      ocrText: "",
      aiCaption: "Worn, yellowed antique parchment paper texture with dark, burnt edges and fibrous surface details.",
      isFavorite: false,
      profileIds: ["vox-explainer", "internet-historian", "johnny-harris"]
    },
    {
      id: "asset-4",
      name: "Cinematic Drone Aerial Alps",
      type: "Video",
      url: "https://assets.mixkit.co/videos/preview/mixkit-beautiful-aerial-view-of-snowy-mountains-and-clouds-42207-large.mp4",
      thumbnailUrl: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=600&auto=format&fit=crop&q=60",
      tags: ["cinematic", "drone", "b-roll", "nature", "mountains", "footage"],
      category: "Documentary Footage",
      rating: 5,
      hash: "h_video_alps_01",
      metadata: { resolution: "1920x1080", duration: "14s", format: "MP4", size: "18.5MB", license: "Mixkit License", sourceUrl: "https://mixkit.co/free-stock-video/aerial-view-of-snowy-mountains/" },
      aiCaption: "Aerial drone footage sweeping slowly over majestic, snow-capped Swiss Alps during golden hour.",
      isFavorite: true,
      profileIds: ["vox-explainer", "johnny-harris"]
    },
    {
      id: "asset-5",
      name: "Shocked Face Meme Overlay",
      type: "Video",
      url: "https://assets.mixkit.co/videos/preview/mixkit-young-man-with-shocked-expression-points-upwards-48767-large.mp4",
      thumbnailUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=60",
      tags: ["green screen", "meme", "reaction", "funny", "overlay"],
      category: "Greenscreen Memes",
      rating: 4,
      hash: "h_video_shock_01",
      metadata: { resolution: "1080x1080", duration: "5s", format: "MP4", size: "4.1MB", license: "Pexels Free", sourceUrl: "https://pexels.com/video/shocked-actor" },
      aiCaption: "Reaction clip of an actor looking shocked and pointing, ready for background removal or meme insert.",
      isFavorite: false,
      profileIds: ["internet-historian"]
    },
    {
      id: "asset-6",
      name: "Retro Metal Clang Boom",
      type: "Audio",
      url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3", // Mock file
      tags: ["clang", "sfx", "boom", "punchline", "funny", "impact"],
      category: "SFX",
      rating: 5,
      hash: "h_audio_clang_01",
      metadata: { sampleRate: "48kHz", duration: "2.1s", format: "MP3", size: "140KB", license: "Freesound", sourceUrl: "https://freesound.org/people/metal-impact" },
      aiCaption: "High impact metal industrial clang sound followed by a deep sub bass boom. Perfect for sudden comedic jump cuts.",
      isFavorite: true,
      profileIds: ["internet-historian"]
    },
    {
      id: "asset-7",
      name: "Deep Narrative Ambient Pad",
      type: "Audio",
      url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3", // Mock file
      tags: ["ambient", "music", "background", "synth", "moody", "vox"],
      category: "Music",
      rating: 4,
      hash: "h_audio_pad_02",
      metadata: { sampleRate: "44.1kHz", duration: "2m 14s", format: "MP3", size: "4.8MB", license: "Wikimedia Commons", sourceUrl: "https://commons.wikimedia.org/wiki/File:Ambient_Pad_G_Minor.mp3" },
      aiCaption: "Ethereal, dark synthesizer pad in G minor. Ideal background score for intellectual narration or mystery explainers.",
      isFavorite: false,
      profileIds: ["vox-explainer", "johnny-harris"]
    },
    {
      id: "asset-8",
      name: "Fake Newspaper Headline Creator",
      type: "Image",
      url: "https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=600&auto=format&fit=crop&q=60",
      tags: ["newspaper", "headline", "fake", "overlay", "vintage"],
      category: "Fake Newspapers",
      rating: 4,
      hash: "h_newspaper_creator",
      metadata: { resolution: "1500x2200", format: "PNG", size: "1.4MB", license: "CC0", sourceUrl: "https://unsplash.com/photos/newspaper" },
      ocrText: "THE DAILY CHRONICLE - EXTRAORDINARY DISCOVERY IN THE ATLANTIC OCEAN",
      aiCaption: "A template overlay of a distressed yellowed vintage newspaper page with custom headlines and engraving illustrations.",
      isFavorite: false,
      profileIds: ["internet-historian", "vox-explainer"]
    }
  ],
  projects: [
    {
      id: "project-dance",
      name: "Why Humans Dance",
      description: "A fast-paced cultural documentary analyzing the evolutionary origin of rhythmic body movement.",
      activeProfileId: "vox-explainer",
      createdDate: "2026-07-15",
      status: "In Progress",
      folders: ["Research", "Sources", "Maps", "Historical Images", "PNG", "Reactions", "Paper Textures", "SFX", "Music"],
      notes: {
        script: `[00:00 - NARRATOR]
Why do we do this? (Cut to: Crying Michael Jordan in vintage ballroom)
Seriously. Body movement to rhythmic vibration is a bizarre evolutionary trait.
Yet, every culture, in every era, does it.

[00:15 - MAP DISSOLVE]
Let's travel back 30,000 years to the Bhimbetka rock shelters in India. (Visual: Satellite zoom on India, fade in rock painting PNG)

[00:30 - SOUND IMPACT]
Boom. Rock art depicting group dances. Let's analyze why.`,
        timelineNotes: "- Intro: Keep background ticking beat under narrator's voice.\n- 00:08: Fast zoom onto world map.\n- 00:18: Slide in prehistoric rock painting transparent PNG.\n- 00:25: Sound cue 'Metal Clang' right as caveman meme appears.",
        generalNotes: "Make sure the paper texture is overlayed at 15% opacity with 'Multiply' blend mode in Premiere. Soundtrack needs to transition from deep tribal drums to modern electronic synthesizer.",
      },
      sources: [
        { id: "src-1", title: "Evolutionary Origins of Dance (Harvard Study)", url: "https://harvard.edu/dance-evolution", summary: "Dance evolved as a social bonding mechanism that synchronized group behavior and built trust among early hominids." },
        { id: "src-2", title: "Bhimbetka rock shelters Wikipedia", url: "https://en.wikipedia.org/wiki/Bhimbetka_rock_shelters", summary: "UNESCO site containing cave paintings from the Mesolithic period showing dance, animals, and tribal rites." }
      ],
      associatedAssetIds: ["asset-1", "asset-3", "asset-4", "asset-7"]
    },
    {
      id: "project-roman-roads",
      name: "The Rise of Roman Roads",
      description: "A geographic-focused video detailing the logistics, engineering, and geopolitics behind the Roman Empire's road system.",
      activeProfileId: "johnny-harris",
      createdDate: "2026-07-18",
      status: "Planning",
      folders: ["Research", "Sources", "Maps", "Archival Clips", "SFX", "Narrative Theme"],
      notes: {
        script: `[00:00 - cinematic map sweep]
Rome didn't build an empire with swords.
They built it with stones. 80,000 kilometers of paved stone roads.

[00:20 - type clack sound]
All roads lead to Rome. It wasn't a slogan. It was a literal design directive.`,
        timelineNotes: "- Start with a slow topographic zoom on the Mediterranean.\n- Use custom yellow glow for Roman roads as they branch out over Europe.\n- Paper tear transition into ancient coin close-up.",
        generalNotes: "Keep color grading warm, high contrast, almost cinematic documentary standard. Use Montserrat font."
      },
      sources: [
        { id: "src-roman-1", title: "Viae Romanae - The Roman Engineering Masterpieces", url: "https://romae.org/viae-romanae", summary: "Detailed breakdown of the standard roman road strata: statumen, rudus, nucleus, and summa crusta." }
      ],
      associatedAssetIds: ["asset-1", "asset-3", "asset-7"]
    }
  ],
  research: {
    history: [
      { id: "h-1", query: "ancient roman roads map high resolution", timestamp: "2026-07-19T14:22:00Z" },
      { id: "h-2", query: "why did early human tribes dance", timestamp: "2026-07-18T10:15:00Z" },
      { id: "h-3", query: "medieval paper textures CC0 free", timestamp: "2026-07-17T11:45:00Z" }
    ],
    bookmarks: [
      { id: "b-1", title: "Cartography of the Roman Empire", url: "https://orbis.stanford.edu/", note: "Stanford Geospatial Network Model of the Roman World. Great for routes mapping and calculating travel times." },
      { id: "b-2", title: "Internet Meme Archive Database", url: "https://knowyourmeme.com/", note: "The go-to database for researching green screen reactions and cutout memes." }
    ]
  },
  downloaderQueue: [
    {
      id: "dl-1",
      name: "old_crumpled_paper.jpg",
      source: "Pixabay",
      url: "https://images.unsplash.com/photo-1517842645767-c639042777db?w=600&auto=format&fit=crop&q=60",
      status: "Completed",
      progress: 100,
      size: "2.4 MB",
      license: "Pixabay License (Free for commercial use)",
      category: "Paper Textures"
    },
    {
      id: "dl-2",
      name: "slide_whistle_funny.wav",
      source: "Freesound",
      url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
      status: "Downloading",
      progress: 45,
      size: "820 KB",
      license: "CC BY 3.0",
      category: "SFX"
    },
    {
      id: "dl-3",
      name: "medieval_illustration_castle.png",
      source: "Wikimedia Commons",
      url: "https://images.unsplash.com/photo-1508849789987-4e5333c12b78?w=600&auto=format&fit=crop&q=60",
      status: "Queued",
      progress: 0,
      size: "4.1 MB",
      license: "Public Domain",
      category: "Historical Artwork"
    }
  ],
  settings: {
    libraryPath: "/Users/creator/AtlasWorkspace/Library",
    downloadPath: "/Users/creator/AtlasWorkspace/Downloads",
    theme: "Dark Slate",
    // Ollama is the one and only AI provider. No cloud AI, no API keys.
    ollama: {
      baseUrl: "http://127.0.0.1:11434",
      enabled: true,
      model: ""
    },
    autoTagOnImport: true,
    hashingEnabled: true,
    thumbnailCacheSize: "5 GB",
    concurrencyLimit: 4,
    // Only providers actually registered in src/lib/providers.ts belong here.
    // Do not list providers that have no working implementation.
    providers: [
      { id: "wikimedia", name: "Wikimedia Commons", enabled: true, quality: "standard", targetFolder: "Historical Artwork" },
      { id: "internet-archive", name: "Internet Archive", enabled: true, quality: "standard", targetFolder: "Downloads" }
    ],
    enabledProviders: ["wikimedia", "internet-archive"]
  }
};

// Database helper operations (Safe, simple file based persistence)
function readDb() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_DB_STATE, null, 2));
    return DEFAULT_DB_STATE;
  }
  try {
    const data = fs.readFileSync(DB_FILE, "utf-8");
    const parsed = JSON.parse(data);
    
    // Database Migration & Integrity Guard
    let updated = false;
    
    // 1. Ensure all profiles have "platform" field
    parsed.profiles = parsed.profiles.map((p: any) => {
      if (!p.platform) {
        updated = true;
        let platformVal = "Documentary";
        if (p.id === "vox-explainer") platformVal = "Documentary";
        else if (p.id === "internet-historian") platformVal = "Meme Creator";
        else if (p.id === "johnny-harris") platformVal = "Filmmaker";
        return { ...p, platform: platformVal };
      }
      return p;
    });

    // 2. Ensure we have the new expanded 7 profiles if not present
    const existingIds = parsed.profiles.map((p: any) => p.id);
    DEFAULT_DB_STATE.profiles.forEach((pDef) => {
      if (!existingIds.includes(pDef.id)) {
        updated = true;
        parsed.profiles.push(pDef);
      }
    });

    // 3. Ensure Settings has providers
    if (!parsed.settings.providers) {
      updated = true;
      parsed.settings.providers = DEFAULT_DB_STATE.settings.providers;
    }

    // 4. Ensure Settings has ollama
    if (!parsed.settings.ollama) {
      updated = true;
      parsed.settings.ollama = DEFAULT_DB_STATE.settings.ollama;
    }

    // 5. Strip stale/fake provider entries that have no real implementation
    // in src/lib/providers.ts (leftover from a previous mock-provider setup).
    const REAL_PROVIDER_IDS = new Set(["wikimedia", "internet-archive"]);
    const customProviderIds = new Set((parsed.settings.customProviders || []).map((p: any) => p.id));
    const isKnownProvider = (id: string) => REAL_PROVIDER_IDS.has(id) || customProviderIds.has(id);

    if (Array.isArray(parsed.settings.providers) && parsed.settings.providers.some((p: any) => !isKnownProvider(p.id))) {
      updated = true;
      parsed.settings.providers = parsed.settings.providers.filter((p: any) => isKnownProvider(p.id));
      if (parsed.settings.providers.length === 0) {
        parsed.settings.providers = DEFAULT_DB_STATE.settings.providers;
      }
    }
    if (Array.isArray(parsed.settings.enabledProviders) && parsed.settings.enabledProviders.some((id: string) => !isKnownProvider(id))) {
      updated = true;
      parsed.settings.enabledProviders = parsed.settings.enabledProviders.filter(isKnownProvider);
      if (parsed.settings.enabledProviders.length === 0) {
        parsed.settings.enabledProviders = ["wikimedia", "internet-archive", ...customProviderIds];
      }
    }

    // 6. Remove any leftover cloud AI configuration — Ollama is the only provider.
    if ('geminiModel' in parsed.settings) {
      updated = true;
      delete parsed.settings.geminiModel;
    }

    if (updated) {
      console.log("Database successfully migrated with universal platform schemas and providers.");
      fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2));
    }

    return parsed;
  } catch (err) {
    // Keep a copy of the unreadable file so the library can be recovered,
    // instead of letting the next save silently overwrite it with demo data.
    try {
      const backup = DB_FILE.replace(/\.json$/, `.unreadable-${Date.now()}.json`);
      fs.copyFileSync(DB_FILE, backup);
      console.error(`Error reading db file. Saved a copy to ${backup}. Returning default state.`, err);
    } catch (copyErr) {
      console.error("Error reading db file and could not back it up", err, copyErr);
    }
    return DEFAULT_DB_STATE;
  }
}

// A saved database must have the same basic shape readDb() relies on.
function isValidDbState(data: any): string | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return "body must be a JSON object";
  for (const key of ["profiles", "assets", "projects"]) {
    if (!Array.isArray(data[key])) return `"${key}" must be an array`;
  }
  if (!data.settings || typeof data.settings !== "object" || Array.isArray(data.settings)) return `"settings" must be an object`;
  return null;
}

function writeDb(data: any) {
  try {
    // Write to a temp file then rename, so a crash mid-write can't corrupt the
    // library, and keep the previous version as atlas_db.json.bak.
    const tmp = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
    if (fs.existsSync(DB_FILE)) fs.copyFileSync(DB_FILE, `${DB_FILE}.bak`);
    fs.renameSync(tmp, DB_FILE);
    return true;
  } catch (err) {
    console.error("Error writing db file", err);
    return false;
  }
}

// Ensure database file is initialized on startup
readDb();



// ---------------------------------------------------------
// Local AI (Ollama) — the ONLY AI provider Atlas supports.
// There is no cloud fallback and no assumption about being
// hosted remotely. Reachability is always determined by
// actually calling the Ollama HTTP API, never guessed from
// the shape of the URL.
// ---------------------------------------------------------

function getOllamaBaseUrl(dbSettings: any): string {
  return (dbSettings?.ollama?.baseUrl || process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/$/, '');
}

// Ground-truth connectivity check. This is the ONLY thing Atlas trusts
// to decide whether Ollama is reachable — never a hardcoded assumption
// about the hosting environment.
async function checkOllamaReachable(baseUrl: string, timeoutMs = 4000): Promise<{ reachable: boolean; models: any[]; error?: string }> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(`${baseUrl}/api/tags`, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) {
      return { reachable: false, models: [], error: `Ollama responded with HTTP ${res.status}` };
    }
    const data = await res.json();
    return { reachable: true, models: data.models || [] };
  } catch (err: any) {
    const msg = err?.name === 'AbortError'
      ? 'Timed out waiting for Ollama to respond.'
      : (err?.message || 'Could not reach Ollama.');
    return { reachable: false, models: [], error: msg };
  }
}

// Extracts a JSON object/array from a raw LLM response even when the
// model wraps it in prose, code fences, or trailing commentary. Local
// models are far less reliable than hosted ones about emitting *only*
// JSON, so this needs to be forgiving rather than a bare JSON.parse.
function extractJson(raw: string): { ok: true; value: any } | { ok: false; error: string } {
  if (!raw || !raw.trim()) return { ok: false, error: 'Model returned an empty response.' };

  let text = raw.trim();

  // Strip code fences if present.
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) text = fenceMatch[1].trim();

  // Direct parse first (covers the common well-behaved case).
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    // Fall through to extraction.
  }

  // Find the outermost balanced {...} or [...] block and try that —
  // handles models that add a sentence before/after the JSON.
  const candidates: string[] = [];
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    candidates.push(text.slice(firstBrace, lastBrace + 1));
  }
  const firstBracket = text.indexOf('[');
  const lastBracket = text.lastIndexOf(']');
  if (firstBracket !== -1 && lastBracket > firstBracket) {
    candidates.push(text.slice(firstBracket, lastBracket + 1));
  }

  for (const candidate of candidates) {
    try {
      return { ok: true, value: JSON.parse(candidate) };
    } catch {
      // Try a light repair pass: trailing commas are the most common
      // local-model mistake.
      try {
        const repaired = candidate.replace(/,(\s*[}\]])/g, '$1');
        return { ok: true, value: JSON.parse(repaired) };
      } catch {
        continue;
      }
    }
  }

  return { ok: false, error: 'Model response was not valid JSON and could not be repaired.' };
}

// Helper for AI calls. Ollama-only — there is no cloud AI fallback anywhere
// in Atlas. `task` selects a per-feature model override (e.g. "searchModel",
// "styleDnaModel") falling back to the user's default model.
async function callAI(prompt: string, imagesBase64: string[] = [], dbSettings: any, task: string = 'model'): Promise<{success: boolean, responseText?: string, error?: string}> {
  const baseUrl = getOllamaBaseUrl(dbSettings);

  // Always verify reachability first. This is the single source of truth —
  // no environment guessing, no hardcoded "you're in the cloud" messaging.
  const status = await checkOllamaReachable(baseUrl);
  if (!status.reachable) {
    return {
      success: false,
      error:
        `Atlas could not reach Ollama at ${baseUrl}/api/tags.\n\n` +
        `${status.error || 'Connection failed.'}\n\n` +
        `To fix this:\n` +
        `1. Make sure Ollama is installed (https://ollama.com).\n` +
        `2. Start it, e.g. run "ollama serve" or open the Ollama app.\n` +
        `3. Confirm it's listening by running "ollama list" or visiting ${baseUrl}/api/tags in a browser.\n` +
        `4. If Ollama runs on a different host/port, set it in Settings → Local AI Models.`
    };
  }

  if (status.models.length === 0) {
    return {
      success: false,
      error: `Ollama is running, but no models are installed. Pull one from Settings → Local AI Models (e.g. "llama3.2" or "qwen2.5:0.5b").`
    };
  }

  const model = dbSettings?.ollama?.[task] || dbSettings?.ollama?.model || status.models[0]?.name;

  try {
    const ollamaImages = imagesBase64.map(img => img.includes(',') ? img.split(',')[1] : img);

    const response = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        prompt,
        images: ollamaImages.length > 0 ? ollamaImages : undefined,
        stream: false
      })
    });
    if (!response.ok) {
      const bodyText = await response.text().catch(() => '');
      throw new Error(`Ollama HTTP error ${response.status}${bodyText ? ': ' + bodyText.slice(0, 300) : ''}`);
    }
    const data = await response.json();

    let resultText = data.response || "";
    if (resultText.includes('```json')) {
      resultText = resultText.replace(/```json/g, '').replace(/```/g, '').trim();
    } else if (resultText.includes('```')) {
      resultText = resultText.replace(/```/g, '').trim();
    }

    return { success: true, responseText: resultText };
  } catch (err: any) {
    console.error("Ollama generate failed:", err);
    return { success: false, error: `Ollama request failed: ${err.message || err}` };
  }
}



// 4. AI Keyword Expansion & Ranking for Universal Search
app.post("/api/ai/expand-search", async (req, res) => {
  const { query, dna, dbSettings, task } = req.body;
  try {
    const prompt = `You are a search assistant for a universal creator asset search engine. 
    The user is searching for: "${query}"
    
    The creator's DNA (style/preferences) is:
    ${dna ? JSON.stringify(dna) : 'None specified.'}
    
    1. Analyze the intent of this search.
    2. Expand the search query into 3 highly effective alternative search keywords or short phrases.
    3. Return ONLY a JSON object with this structure:
    {
      "intent": "Short explanation of what the user is really looking for",
      "keywords": ["keyword 1", "keyword 2", "keyword 3"]
    }
    `;

    const aiResult = await callAI(prompt, [], dbSettings, task || 'searchModel');
    if (!aiResult.success) {
       // Degrade gracefully: the caller falls back to the raw query on failure.
       return res.json({ success: false, error: aiResult.error });
    }

    const parsed = extractJson(aiResult.responseText || "");
    if (!parsed.ok) {
      return res.json({ success: false, error: parsed.error });
    }
    res.json({ success: true, ...parsed.value });
  } catch (err: any) {
    res.json({ success: false, error: err.message });
  }
});

// 5. AI Relevance Scoring
app.post("/api/ai/score-assets", async (req, res) => {
  const { query, dna, assets, dbSettings, task } = req.body;
  try {
    // To save tokens, we only send basic info
    const assetList = assets.map((a: any) => ({ id: a.id, name: a.name, category: a.category })).slice(0, 30);
    
    const prompt = `Rank these assets based on relevance to the query: "${query}" 
    and the creator's DNA: ${dna ? JSON.stringify(dna) : 'None'}
    
    Assets: ${JSON.stringify(assetList)}
    
    Return ONLY a JSON object mapping asset IDs to a score from 0 to 100.
    Example: { "asset_id_1": 95, "asset_id_2": 40 }
    `;

    const aiResult = await callAI(prompt, [], dbSettings, task || 'searchModel');
    if (!aiResult.success) {
       return res.json({ success: false, scores: {} });
    }

    const parsed = extractJson(aiResult.responseText || "");
    if (!parsed.ok) {
      return res.json({ success: false, scores: {} });
    }
    res.json({ success: true, scores: parsed.value });
  } catch (err: any) {
    res.json({ success: false, scores: {} });
  }
});

// --- API ROUTES ---


// Ollama detection

// Ollama API Integration Routes
//
// The `running` flag (a live GET to /api/tags) is the ONLY ground truth for
// whether Ollama is usable. `installed` is a best-effort signal from the CLI
// only used for messaging — it is never allowed to override `running`, since
// `ollama --version` can fail to resolve on PATH (common on Windows) even
// while the Ollama service is up and answering requests.
app.get("/api/ollama/check", async (req, res) => {
  const dbSettings = readDb().settings;
  const baseUrl = getOllamaBaseUrl(dbSettings);

  const status = await checkOllamaReachable(baseUrl);

  if (status.reachable) {
    // Ollama is unambiguously present and running — no need for the CLI check.
    return res.json({ installed: true, running: true, version: null, tags: status.models, baseUrl });
  }

  // Not reachable over HTTP. Try the CLI purely to improve the error message
  // (e.g. distinguish "not installed" from "installed but not running").
  const { exec } = require('child_process');
  exec('ollama --version', (error: any, stdout: any) => {
    const installed = !error;
    const version = installed ? String(stdout).trim() : null;
    res.json({ installed, running: false, version, tags: [], baseUrl, error: status.error });
  });
});

app.get("/api/ollama/tags", async (req, res) => {
  const dbSettings = readDb().settings;
  const baseUrl = getOllamaBaseUrl(dbSettings);
  const status = await checkOllamaReachable(baseUrl);
  if (!status.reachable) {
    return res.status(503).json({ success: false, error: status.error || "Ollama is not reachable." });
  }
  res.json({ success: true, models: status.models });
});

app.post("/api/ollama/pull", async (req, res) => {
  const { model } = req.body;
  if (!model) return res.status(400).json({ success: false, error: "Model name required" });

  const dbSettings = readDb().settings;
  const baseUrl = getOllamaBaseUrl(dbSettings);

  // Proxies Ollama's real streaming NDJSON pull-progress response straight
  // through to the client so the UI can show live download progress.
  res.setHeader('Content-Type', 'application/x-ndjson');
  res.setHeader('Transfer-Encoding', 'chunked');

  try {
    const response = await fetch(`${baseUrl}/api/pull`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: model })
    });

    if (!response.ok) {
      return res.status(response.status).json({ success: false, error: "Failed to pull" });
    }

    if (response.body) {
      // Node 18 fetch body is a ReadableStream
      for await (const chunk of response.body as any) {
        res.write(chunk);
      }
    }
    res.end();
  } catch (err: any) {
    res.write(JSON.stringify({ error: err.message }));
    res.end();
  }
});

app.delete("/api/ollama/delete", async (req, res) => {
  const { model } = req.body;
  const dbSettings = readDb().settings;
  const baseUrl = getOllamaBaseUrl(dbSettings);
  try {
    const response = await fetch(`${baseUrl}/api/delete`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: model })
    });
    if (!response.ok) throw new Error("Failed to delete model");
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Real model smoke-test — replaces the previous "(Mock)" alert in the UI.
app.post("/api/ollama/test-model", async (req, res) => {
  const { model } = req.body;
  if (!model) return res.status(400).json({ success: false, error: "Model name required" });

  const dbSettings = readDb().settings;
  const baseUrl = getOllamaBaseUrl(dbSettings);
  const status = await checkOllamaReachable(baseUrl);
  if (!status.reachable) {
    return res.status(503).json({ success: false, error: status.error || "Ollama is not reachable." });
  }

  try {
    const start = Date.now();
    const response = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, prompt: "Reply with the single word: OK", stream: false })
    });
    if (!response.ok) {
      const bodyText = await response.text().catch(() => '');
      return res.status(response.status).json({ success: false, error: `Model failed to respond (HTTP ${response.status}): ${bodyText.slice(0, 200)}` });
    }
    const data = await response.json();
    res.json({ success: true, responseText: data.response, latencyMs: Date.now() - start });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 1. Get database state
app.get("/api/db", (req, res) => {
  const db = readDb();
  res.json(db);
});

// 2. Save full database state
app.post("/api/db/save", (req, res) => {
  const invalid = isValidDbState(req.body);
  if (invalid) {
    return res.status(400).json({ success: false, message: `Refused to save database: ${invalid}` });
  }
  const success = writeDb(req.body);
  if (success) {
    res.json({ success: true, message: "Database saved successfully" });
  } else {
    res.status(500).json({ success: false, message: "Failed to save database" });
  }
});

// 3. AI Asset Analysis (OCR, Captioning, Smart Tagging)
app.post("/api/ai/analyze-asset", async (req, res) => {
  const { assetName, assetType, assetUrl, base64Image, dbSettings } = req.body;
  try {
    const images = base64Image ? [base64Image] : [];
    let prompt = "";
    if (base64Image) {
      prompt = `Analyze this image asset for documentary video production:
        1. Extract any visible text (OCR).
        2. Write a detailed professional descriptive caption.
        3. Suggest 6-8 relevant tags for asset organization.
        Format the response in JSON with the structure:
        { "ocrText": "...", "aiCaption": "...", "tags": ["tag1", "tag2", ...] }`;
    } else {
      prompt = `Analyze this ${assetType} metadata details:
      Name: "${assetName}"
      URL/Path: "${assetUrl}"
      
      Generate a professional creative documentary caption, 6-8 relevant tags, and estimate any overlay OCR texts if relevant.
      Format the response in JSON:
      { "ocrText": "...", "aiCaption": "...", "tags": ["tag1", "tag2", ...] }`;
    }
    const settings = dbSettings || readDb().settings;
    const aiRes = await callAI(prompt, images, settings);
    if (!aiRes.success) return res.json({ success: false, error: aiRes.error });
    const parsedJson = extractJson(aiRes.responseText || "");
    if (!parsedJson.ok) return res.json({ success: false, error: parsedJson.error });
    const result = parsedJson.value;
    res.json({
      success: true,
      simulated: false,
      tags: result.tags || [],
      ocrText: result.ocrText || "",
      aiCaption: result.aiCaption || "",
    });
  } catch (err: any) {
    console.error("Atlas AI Asset Analysis Error:", err);
    res.json({ success: false, error: err.message });
  }
});

// 4. AI Style DNA Analyzer
app.post("/api/ai/analyze-style-dna", async (req, res) => {
  const { sampleText, youtubeUrl, timelineXml, base64Image, folderPath, currentDna, dbSettings } = req.body;
  try {
    const images = base64Image ? [base64Image] : [];
    const systemPrompt = `You are a professional video editing analyst. Analyze the provided references (text, screenshots, timelines, URLs, etc.) to extract an evidence-based Creator DNA profile. Do not invent attributes. If evidence is missing for a metric, state "Insufficient data" or 0. Distinguish between measured observations and inferences.

Provide a JSON object with these EXACT keys based on metrics:
- averageCutsPerMinute: number or string (e.g. "24" or "Insufficient data")
- averageSceneDuration: string (e.g. "2.5s")
- averageZoomFrequency: string (e.g. "Every 15s")
- cameraMovementFrequency: string
- textDensity: string
- memeFrequency: string
- greenscreenFrequency: string
- pngFrequency: string
- gifFrequency: string
- documentaryFootageFrequency: string
- mapsUsage: string
- wikipediaUsage: string
- googleSearchUsage: string
- fakeUiUsage: string
- overlayFrequency: string
- motionGraphicsUsage: string
- soundEffectsPerMinute: number or string
- musicChangeFrequency: string
- averageJokeSpacing: string
- visualDensity: string
- informationDensity: string
- pacing: string (overall vibe)
- colorPalette: array of 4 hex strings
- typography: string (primary font)
- preferredAssetTypes: array of 4 strings (e.g. "reaction memes", "topographic maps")
- missingEvidence: array of strings (what you need more of to be certain)

Format strictly as JSON matching this schema.`;
    
    let prompt = "";
    if (base64Image) {
      prompt = `${systemPrompt}
      Analyze this screenshot reference:
      Context details: "${sampleText || ""}"
      Current Style DNA State: ${JSON.stringify(currentDna || {})}`;
    } else {
      prompt = `${systemPrompt}
      Analyze these references:
      User Description / Notes: "${sampleText || ""}"
      YouTube reference link: "${youtubeUrl || "(None)"}"
      XML timeline structure: "${timelineXml || "(None)"}"
      Folder path scanned: "${folderPath || "(None)"}"
      Current Style DNA State: ${JSON.stringify(currentDna || {})}`;
    }
    const settings = dbSettings || readDb().settings;
    const aiRes = await callAI(prompt, images, settings);
    if (!aiRes.success) return res.json({ success: false, error: aiRes.error });
    const parsedJson = extractJson(aiRes.responseText || "");
    if (!parsedJson.ok) return res.json({ success: false, error: parsedJson.error });
    const result = parsedJson.value;
    res.json({
      success: true,
      simulated: false,
      analyzedStyleDna: result,
    });
  } catch (err: any) {
    console.error("Atlas AI Style DNA Error:", err);
    res.json({ success: false, error: err.message });
  }
});

// 5. AI Script & Documentary Project Assistant
app.post("/api/ai/generate-script", async (req, res) => {
  const { notes, scriptIdea, styleDna, dbSettings } = req.body;
  try {
    const textPrompt = `You are an expert documentary script writer AI assisting a creator.
    User Idea/Notes: "${notes || scriptIdea || "I need a short documentary intro about a historical event."}"
    Creator Style DNA preferences: ${JSON.stringify(styleDna || {})}
    
    Write an engaging 30-second documentary intro script segment (3-4 sentences). 
    Provide:
    1. A list of timeline pacing notes.
    2. A list of 2 assets that should be searched or downloaded for this segment.
    
    Format the response as a JSON object with this exact schema:
    {
      "suggestedScript": "...",
      "suggestedTimelineNotes": "...",
      "suggestedAssets": [ { "name": "...", "type": "Image|Video|Audio", "tags": ["tag1", "tag2"] } ]
    }`;
    const settings = dbSettings || readDb().settings;
    const aiRes = await callAI(textPrompt, [], settings);
    if (!aiRes.success) return res.json({ success: false, error: aiRes.error });
    const parsedJson = extractJson(aiRes.responseText || "");
    if (!parsedJson.ok) return res.json({ success: false, error: parsedJson.error });
    const result = parsedJson.value;
    res.json({
      success: true,
      simulated: false,
      suggestedScript: result.suggestedScript || "",
      suggestedTimelineNotes: result.suggestedTimelineNotes || "",
      suggestedAssets: result.suggestedAssets || [],
    });
  } catch (err: any) {
    console.error("Atlas AI Script Error:", err);
    res.json({ success: false, error: err.message });
  }
});

// 6. AI Research & Source Summarizer
app.post("/api/ai/summarize-research", async (req, res) => {
  const { url, title, notes, dbSettings } = req.body;
  try {
    const textPrompt = `Summarize this documentary research source for a video creator:
    Title: "${title || "(Untitled)"}"
    URL: "${url}"
    User Notes: "${notes || "(No notes)"}"
    
    Write a highly-dense 3-sentence summary highlighting the golden nuggets of information, and suggest 3-4 perfect cataloguing tags.
    Format response as JSON:
    { "summary": "...", "tags": ["tag1", "tag2", ...] }`;
    const settings = dbSettings || readDb().settings;
    const aiRes = await callAI(textPrompt, [], settings);
    if (!aiRes.success) return res.json({ success: false, error: aiRes.error });
    const parsedJson = extractJson(aiRes.responseText || "");
    if (!parsedJson.ok) return res.json({ success: false, error: parsedJson.error });
    const result = parsedJson.value;
    res.json({
      success: true,
      simulated: false,
      summary: result.summary || "",
      tags: result.tags || [],
    });
  } catch (err: any) {
    console.error("Atlas AI Research Error:", err);
    res.json({ success: false, error: err.message });
  }
});

// 7. Dynamic AI Asset Suggestion (Based on script or timeline notes)
app.post("/api/ai/suggest-assets", async (req, res) => {
  const { timelineNotes, styleDna, dbSettings } = req.body;
  // The app sends the script as "textContext"; accept the older name too.
  const currentScriptContext = req.body.textContext ?? req.body.currentScriptContext ?? "";
  try {
    const textPrompt = `Suggest assets for the following documentary video context:
    Script Context: "${currentScriptContext}"
    Timeline Notes: "${timelineNotes}"
    Style DNA: ${JSON.stringify(styleDna || {})}
    
    Output 3 perfect visual or audio suggestions.
    Format response in JSON:
    {
      "suggestions": [
        { "name": "...", "type": "Image|Video|Audio", "tags": ["...", "..."], "description": "Why this matches editing style and narration." }
      ]
    }`;
    const settings = dbSettings || readDb().settings;
    const aiRes = await callAI(textPrompt, [], settings);
    if (!aiRes.success) return res.json({ success: false, error: aiRes.error });
    const parsedJson = extractJson(aiRes.responseText || "");
    if (!parsedJson.ok) return res.json({ success: false, error: parsedJson.error });
    const result = parsedJson.value;
    res.json({
      success: true,
      simulated: false,
      suggestions: result.suggestions || [],
    });
  } catch (err: any) {
    console.error("Atlas AI Asset Suggest Error:", err);
    res.json({ success: false, error: err.message });
  }
});

// 8. AI-Powered Viewer Retention Curve Predictor
app.post("/api/ai/predict-retention", async (req, res) => {
  const { timelineData, scriptText, dbSettings } = req.body;
  try {
    const textPrompt = `Act as a YouTube Viewer Retention algorithm predictor. Analyze this rough cut data:
    Script: "${scriptText}"
    Timeline: "${JSON.stringify(timelineData)}"
    
    Predict the overall video retention score (0-100) and identify critical engagement dips.
    Format response in JSON:
    {
      "score": 85,
      "points": [
        { "time": "10s", "retention": 95 },
        { "time": "20s", "retention": 90 },
        { "time": "30s", "retention": 85 },
        { "time": "40s", "retention": 76 },
        { "time": "50s", "retention": 79 },
        { "time": "60s", "retention": 72 }
      ],
      "criticalDips": [
        { "timecode": "00:20", "issue": "...", "recommendation": "..." }
      ]
    }`;
    const settings = dbSettings || readDb().settings;
    const aiRes = await callAI(textPrompt, [], settings);
    if (!aiRes.success) return res.json({ success: false, error: aiRes.error });
    const parsedJson = extractJson(aiRes.responseText || "");
    if (!parsedJson.ok) return res.json({ success: false, error: parsedJson.error });
    const result = parsedJson.value;
    res.json({
      success: true,
      simulated: false,
      score: result.score || 85,
      points: result.points || [],
      criticalDips: result.criticalDips || [],
    });
  } catch (err: any) {
    console.error("Atlas AI Retention Error:", err);
    res.json({ success: false, error: err.message });
  }
});

// 9. AI Reference Image Analyzer (Media Grabber visual search helper)
app.post("/api/ai/analyze-reference-image", async (req, res) => {
  const { base64Image, dbSettings } = req.body;
  try {
    const textPrompt = `Analyze this reference image (dragged into the media grabber). 
    Your goal is to extract visual attributes that will help a user search for similar stock footage or assets.
    
    Provide:
    1. A detailed 2-sentence visual description.
    2. An array of 4 suggested search queries to use on stock media sites.
    3. An array of 4 dominant hex colors.
    4. An array of 5 relevant keyword tags (tags).

    Format the response strictly as a valid JSON object matching this structure:
    {
      "description": "...",
      "searchQueries": ["query1", "query2", "query3", "query4"],
      "colors": ["#hex1", "#hex2", "#hex3", "#hex4"],
      "tags": ["tag1", "tag2", "tag3", "tag4", "tag5"]
    }`;
    const images = base64Image ? [base64Image] : [];
    const settings = dbSettings || readDb().settings;
    const aiRes = await callAI(textPrompt, images, settings);
    if (!aiRes.success) return res.json({ success: false, error: aiRes.error });
    const parsedJson = extractJson(aiRes.responseText || "");
    if (!parsedJson.ok) return res.json({ success: false, error: parsedJson.error });
    const result = parsedJson.value;
    res.json({
      success: true,
      simulated: false,
      description: result.description || "",
      searchQueries: result.searchQueries || [],
      colors: result.colors || [],
      tags: result.tags || [],
    });
  } catch (err: any) {
    console.error("Atlas AI Reference Image Analyzer Error:", err);
    res.json({ success: false, error: err.message });
  }
});

// 10. AI-Powered Provider Finder (Suggest and auto-generate specialized providers)
app.post("/api/ai/suggest-providers", async (req, res) => {
  const { providerUrl, userNotes, dbSettings } = req.body;
  try {
    const textPrompt = `You are an expert AI Media Librarian for Atlas. The user wants to add a new media provider/source to their search list.
    URL given: "${providerUrl || "(None)"}"
    User notes: "${userNotes || "(None)"}"
    
    Analyze the URL (if provided) and notes to suggest 3 specialized provider configurations. 
    Format response strictly as a JSON object:
    {
      "suggestions": [
        {
          "id": "...",
          "name": "...",
          "type": "Stock Media | Memes & GIFs | Icons & SVGs | Historical Archives | Audio & SFX | LUTs, Fonts & Templates",
          "description": "...",
          "supportedTypes": ["Image", "Video", "Audio"],
          "icon": "..."
        }
      ]
    }`;
    const settings = dbSettings || readDb().settings;
    const aiRes = await callAI(textPrompt, [], settings);
    if (!aiRes.success) return res.json({ success: false, error: aiRes.error });
    const parsedJson = extractJson(aiRes.responseText || "");
    if (!parsedJson.ok) return res.json({ success: false, error: parsedJson.error });
    const result = parsedJson.value;
    res.json({
      success: true,
      simulated: false,
      suggestions: result.suggestions || [],
    });
  } catch (err: any) {
    console.error("Atlas AI Provider Suggestion Error:", err);
    res.json({ success: false, error: err.message });
  }
});

// Setup development server or production static serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Atlas Creator OS server running on http://${HOST === "0.0.0.0" ? "localhost" : HOST}:${PORT}`);
  });
}

startServer();
