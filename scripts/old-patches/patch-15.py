import re

with open('server.ts', 'r') as f:
    code = f.read()

# I want to add task parameter to callAI
# async function callAI(prompt: string, imagesBase64: string[] = [], dbSettings: any): Promise<{...
# I will change it to:
# async function callAI(prompt: string, imagesBase64: string[] = [], dbSettings: any, task: string = "model"): Promise<{...

new_call_ai_sig = "async function callAI(prompt: string, imagesBase64: string[] = [], dbSettings: any, task: string = 'model'): Promise<{success: boolean, responseText?: string, error?: string}> {"
code = code.replace(
    "async function callAI(prompt: string, imagesBase64: string[] = [], dbSettings: any): Promise<{success: boolean, responseText?: string, error?: string}> {",
    new_call_ai_sig
)

# Replace the model selection
code = code.replace(
    "model: dbSettings.ollama.model || 'llama3',",
    "model: dbSettings.ollama[task] || dbSettings.ollama.model || 'llama3',"
)

# And in the routes we can pass the task.
# 3. AI Asset Analysis (OCR, Captioning, Smart Tagging)
# /api/gemini/analyze-asset
code = code.replace(
    "const aiResult = await callAI(prompt, images, dbSettings);",
    "const aiResult = await callAI(prompt, images, dbSettings, 'ocrModel');"
)

# /api/gemini/generate-dna
code = code.replace(
    "const aiResult = await callAI(prompt, images, dbSettings);",
    "const aiResult = await callAI(prompt, images, dbSettings, 'styleDnaModel');"
)

# If there is asset search or script writing, I don't see them yet, but we'll leave it as default.
with open('server.ts', 'w') as f:
    f.write(code)

