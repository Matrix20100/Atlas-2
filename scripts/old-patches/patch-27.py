import re

with open('src/components/DownloaderTab.tsx', 'r') as f:
    code = f.read()

code = code.replace("""      async search(query: string) {
                  async search(query: string) {""", """      async search(query: string) {""")

with open('src/components/DownloaderTab.tsx', 'w') as f:
    f.write(code)
