# Atlas Creator OS - Environment Configuration
#
# Atlas runs entirely on local AI. All AI features (Style DNA analysis,
# search-query expansion, asset scoring, script writing, etc.) are powered
# by a local Ollama instance. No cloud AI API keys are required or used.
#
# OLLAMA_BASE_URL: Override if your Ollama instance runs somewhere other
# than the default. Most users can leave this unset.
OLLAMA_BASE_URL="http://127.0.0.1:11434"

# PORT: Port the Atlas server listens on.
PORT=3000
