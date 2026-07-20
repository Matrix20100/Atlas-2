import re

with open('server_copy2.ts', 'r') as f:
    content = f.read()

# Replace 1: analyze-asset (lines ~651, 681)
# It has two generateContent calls (one for image, one for text)

# For all of them, the pattern is generally:
# const response = await ai.models.generateContent({
#   ...
# });
# let responseText = response.text || "{}"; (or similar)

# We can replace the whole block if we are careful.

# Actually, I can just write a generic regex that replaces:
# const response = await ai.models.generateContent({ ... up to ... });
# with:
# const dbSettings = readDb().settings;
# const aiRes = await callAI(textPrompt, imagePart ? [imagePart] : [], dbSettings);
# if (!aiRes.success) throw new Error(aiRes.error);
# let responseText = aiRes.responseText || "{}";

def replacer(m):
    return """const dbSettings = readDb().settings;
      const images = typeof base64Image !== 'undefined' && base64Image ? [base64Image] : [];
      const promptToUse = typeof textPrompt !== 'undefined' ? textPrompt : (typeof promptPart !== 'undefined' ? promptPart.text : "Analyze this.");
      const aiRes = await callAI(promptToUse, images, dbSettings);
      if (!aiRes.success) throw new Error(aiRes.error);
      let responseText = aiRes.responseText || "{}";
"""

new_content = re.sub(r'const response = await ai\.models\.generateContent\(\{.*?\}\);.*?responseText = response\.text.*?;\n', replacer, content, flags=re.DOTALL)

with open('server_copy4.ts', 'w') as f:
    f.write(new_content)
