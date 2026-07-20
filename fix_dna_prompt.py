const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

// Remove the global ai initialization entirely
const initPattern = /const apiKey = process\.env\.GEMINI_API_KEY;\nif \(apiKey\) \{\n\s+try \{\n\s+ai = new GoogleGenAI\([\s\S]*?\}\n/m;
code = code.replace(initPattern, '');

// Ensure require is not used for GoogleGenAI inside callAI, because we imported it at the top
code = code.replace(/const \{ GoogleGenAI \} = require\("@google\/genai"\);\n/, '');

fs.writeFileSync('server.ts', code);
