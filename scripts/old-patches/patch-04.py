import re

with open('src/components/DownloaderTab.tsx', 'r') as f:
    code = f.read()

code = code.replace('import { ', 'import { RefreshCcw, ', 1)

with open('src/components/DownloaderTab.tsx', 'w') as f:
    f.write(code)
