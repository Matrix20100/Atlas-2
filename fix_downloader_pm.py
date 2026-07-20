export interface StyleDna {
  averageCutsPerMinute?: string | number;
  averageSceneDuration?: string;
  averageZoomFrequency?: string;
  cameraMovementFrequency?: string;
  textDensity?: string;
  memeFrequency?: string;
  greenscreenFrequency?: string;
  pngFrequency?: string;
  gifFrequency?: string;
  documentaryFootageFrequency?: string;
  mapsUsage?: string;
  wikipediaUsage?: string;
  googleSearchUsage?: string;
  fakeUiUsage?: string;
  overlayFrequency?: string;
  motionGraphicsUsage?: string;
  soundEffectsPerMinute?: string | number;
  musicChangeFrequency?: string;
  averageJokeSpacing?: string;
  visualDensity?: string;
  informationDensity?: string;
  pacing?: string;
  colorPalette?: string[];
  typography?: string;
  preferredAssetTypes?: string[];
  missingEvidence?: string[];
  // Legacy
  editingSpeed?: string;
  memeDensity?: string;
  cameraMovement?: string;
  transitions?: string;
  sounds?: string[];
}

export interface LinkedAccount {
  platform: string;
  username: string;
  url: string;
  profilePicUrl?: string;
  extractedVibe?: {
    pace: string;
    humor: string;
    preferredTopics: string[];
    dominantVisuals: string[];
    sounds: string[];
  };
}

export interface CreatorProfile {
  id: string;
  name: string;
  avatar: string;
  description: string;
  platform: string; // e.g. "YouTube vlogging", "TikTok/Shorts", "Documentary", "Motion Graphics", "Gaming Streamer", "Thumbnail Design"
  stats: {
    totalAssets: number;
    totalProjects: number;
    totalDownloads: number;
  };
  notes: string;
  styleDna: StyleDna;
  linkedAccounts?: LinkedAccount[]; // For social tuning
}

export interface AssetMetadata {
  resolution?: string;
  duration?: string;
  format?: string;
  size?: string;
  license?: string;
  sourceUrl?: string;
  sampleRate?: string;
  // Enriched Source and Attribution Metadata fields
  sourceWebsite?: string;
  author?: string;
  dateAdded?: string;
  dateDownloaded?: string;
  importMethod?: string;
  localPath?: string;
  originalFilename?: string;
  customFilename?: string;
  notes?: string;
  projectIds?: string[];
  previewUrl?: string;
  attribution?: string;
}

export interface Asset {
  id: string;
  name: string;
  type: "Image" | "Video" | "Audio";
  url: string;
  thumbnailUrl?: string;
  tags: string[];
  category: string;
  rating: number;
  hash: string;
  metadata: AssetMetadata;
  ocrText?: string;
  aiCaption?: string;
  isFavorite: boolean;
  profileIds: string[];
  sourceUrl?: string; // Root level convenience path
}

export interface ProjectSource {
  id: string;
  title: string;
  url: string;
  summary: string;
  // Enriched fields matching AssetMetadata
  website?: string;
  author?: string;
  license?: string;
  dateAdded?: string;
  notes?: string;
  category?: string;
  attribution?: string;
}

export interface ProjectNotes {
  script: string;
  timelineNotes: string;
  generalNotes: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  activeProfileId: string;
  createdDate: string;
  status: "Planning" | "In Progress" | "Completed" | "Archived";
  folders: string[];
  notes: ProjectNotes;
  sources: ProjectSource[];
  associatedAssetIds: string[];
}

export interface SearchHistory {
  id: string;
  query: string;
  timestamp: string;
}

export interface Bookmark {
  id: string;
  title: string;
  url: string;
  note: string;
}

export interface ResearchData {
  history: SearchHistory[];
  bookmarks: Bookmark[];
}

export interface DownloaderQueueItem {
  id: string;
  name: string;
  source: string;
  url: string;
  status: "Queued" | "Downloading" | "Completed" | "Failed";
  progress: number;
  size: string;
  license: string;
  category: string;
}

export interface OllamaConfig {
  baseUrl: string;
  enabled: boolean;
  model: string;
}

export interface ProviderConfig {
  id: string;
  name: string;
  enabled: boolean;
  apiKey?: string;
  quality: "standard" | "high" | "raw";
  targetFolder: string;
  websiteUrl: string; // Added for requirement
  apiEndpoint?: string; // Added for requirement
  searchEndpoint?: string; // Added for requirement
  downloadEndpoint?: string; // Added for requirement
  category: string; // Added for requirement
  priority: number; // Added for requirement
  description: string; // Added for requirement
}

export interface Settings {
  libraryPath: string;
  downloadPath: string;
  theme: string;
  autoTagOnImport: boolean;
  hashingEnabled: boolean;
  thumbnailCacheSize: string;
  concurrencyLimit: number;
  providers: ProviderConfig[];
  enabledProviders?: string[];
  providerOrder?: string[];
  ollama: OllamaConfig; // Added for requirement
}

export interface DbState {
  profiles: CreatorProfile[];
  activeProfileId: string;
  assets: Asset[];
  projects: Project[];
  research: ResearchData;
  downloaderQueue: DownloaderQueueItem[];
  settings: Settings;
}

