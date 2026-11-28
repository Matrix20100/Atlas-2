import os

with open('server.ts', 'r') as f:
    code = f.read()

# Replace res.status(500) with res.json
code = code.replace('res.status(500).json({ success: false, error: err.message });', 'res.json({ success: false, error: err.message });')

# Replace the aiRes check throwing error:
# if (!aiRes.success) throw new Error(aiRes.error);
# to return the error
code = code.replace('if (!aiRes.success) throw new Error(aiRes.error);', 'if (!aiRes.success) return res.json({ success: false, error: aiRes.error });')

with open('server.ts', 'w') as f:
    f.write(code)
