import os

with open('server.ts', 'r') as f:
    code = f.read()

old_prompt = """const systemPrompt = `You are the chief Editor Director AI at Atlas. Analyze the provided multimodal references (text, screenshots, timelines, folders, and URLs) to synthesize a creator's "Editing Style DNA".
    Synthesize their editing style into a concrete, actionable editing recipe. Provide:
    - editingSpeed: Average speed (e.g. cuts every X seconds)
    - memeDensity: How and when memes should be inserted as comedic punches
    - colorPalette: Array of 4 hex color strings matching their visual brand
    - typography: Primary display and body fonts
    - pacing: Vibe description (e.g. dramatic, snappy, conversational)
    - cameraMovement: Zooms, pans, tracking shots style
    - transitions: Wipes, dissolves, hard cuts style
    - preferredAssetTypes: List of 4 ideal assets they love (e.g. reaction memes, transparent PNGs, cinematic B-roll, topographic maps, film grain)
    - sounds: 3 signature sound effects they must use
    Format the response as a valid JSON object matching the keys listed above.`;"""

new_prompt = """const systemPrompt = `You are a professional video editing analyst. Analyze the provided references (text, screenshots, timelines, URLs, etc.) to extract an evidence-based Creator DNA profile. Do not invent attributes. If evidence is missing for a metric, state "Insufficient data" or 0. Distinguish between measured observations and inferences.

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

Format strictly as JSON matching this schema.`;"""

code = code.replace(old_prompt, new_prompt)

with open('server.ts', 'w') as f:
    f.write(code)
