import os

with open('server.ts', 'r') as f:
    code = f.read()

old_catch = """    } catch (err: any) {
      console.error("Ollama failed:", err);
      return { success: false, error: "Ollama is unavailable. Please ensure Ollama is installed and running, or switch to a cloud provider in Settings. Error: " + err.message };
    }"""

new_catch = """    } catch (err: any) {
      console.error("Ollama failed:", err);
      const url = dbSettings.ollama.baseUrl || 'http://127.0.0.1:11434';
      let guidance = "Atlas could not connect to Ollama.\\n\\nPlease ensure Ollama is installed and running.\\n\\nExpected address:\\n" + url;
      if (url.includes('localhost') || url.includes('127.0.0.1')) {
         guidance += "\\n\\nNote: Atlas is running in a cloud environment where 'localhost' refers to the cloud container, NOT your personal computer. To use a local Ollama instance, you must expose it via a tunnel (like ngrok) or switch to a Cloud AI provider.";
      }
      return { success: false, error: guidance };
    }"""

code = code.replace(old_catch, new_catch)

with open('server.ts', 'w') as f:
    f.write(code)
