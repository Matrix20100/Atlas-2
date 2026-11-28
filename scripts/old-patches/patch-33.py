import re

with open('src/components/DownloaderTab.tsx', 'r') as f:
    code = f.read()

# I want to add RefreshCcw after Fetch Assets button. Let's see if it's already there because I did insert new_buttons but it was just appending maybe?
print(code.find('Refresh Results'))

