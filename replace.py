import os

with open('src/components/DownloaderTab.tsx', 'r') as f:
    code = f.read()
    
# Remove unused icons if any
# We added 'Edit', 'Del', 'Test' text buttons, so we should be good.

