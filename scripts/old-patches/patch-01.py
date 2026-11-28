import os

with open('src/types.ts', 'r') as f:
    code = f.read()

old_dna = """export interface StyleDna {
  editingSpeed: string;
  memeDensity: string;
  colorPalette: string[];
  typography: string;
  pacing: string;
  cameraMovement: string;
  transitions: string;
  preferredAssetTypes: string[];
  sounds: string[];
}"""

new_dna = """export interface StyleDna {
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
}"""

code = code.replace(old_dna, new_dna)

with open('src/types.ts', 'w') as f:
    f.write(code)
