const fs = require('fs');
let code = fs.readFileSync('server_copy4.ts', 'utf-8');

// Replace specific route blocks
// /api/gemini/generate-script
code = code.replace(/const response = await ai\.models\.generateContent\([\s\S]*?const result = JSON\.parse\(responseText\);/g, (match) => {
    return `const dbSettings = readDb().settings;
    const aiRes = await callAI(textPrompt, [], dbSettings);
    if (!aiRes.success) throw new Error(aiRes.error);
    const result = JSON.parse(aiRes.responseText || "{}");`;
});

fs.writeFileSync('server_copy5.ts', code);
