import os

with open('src/components/DownloaderTab.tsx', 'r') as f:
    code = f.read()

code = code.replace('setEnabledProviderIds(prev => [...prev, uniqueId]);', 'setEnabledProviderIds(prev => [...prev, newProv.id]);')

with open('src/components/DownloaderTab.tsx', 'w') as f:
    f.write(code)
