const fs = require('fs');
let code = fs.readFileSync('server_copy2.ts', 'utf-8');

// Replace /api/gemini/* to /api/ai/* (so it matches what front-end uses, wait, front-end still uses /api/gemini! So I should keep the route names, but change the implementation).
// The user says: "Either: Rename them to provider-neutral routes... or Keep the route names temporarily but ensure they internally use callAI() instead of directly invoking Gemini."
// I will keep the route names so I don't have to change all the frontend files, but I will make them use callAI.

code = code.replace(/const response = await ai\.models\.generateContent\(\{[\s\S]*?config: \{[\s\S]*?\}\s*\}\);\s*let responseText = response\.text \|\| "\{\}";/g, (match) => {
    // We'll replace it entirely by parsing out textPrompt and base64Image if it exists.
    return `const aiResponse = await callAI(textPrompt, base64Image ? [base64Image] : [], req.body.dbSettings || readDb().settings);
    if (!aiResponse.success) { throw new Error(aiResponse.error); }
    let responseText = aiResponse.responseText || "{}";`;
});

// Wait, the regex above doesn't perfectly match all.
fs.writeFileSync('server_copy3.ts', code);
