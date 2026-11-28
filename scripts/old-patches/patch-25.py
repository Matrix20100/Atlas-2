import re

with open('src/components/DownloaderTab.tsx', 'r') as f:
    code = f.read()

# I want to add a ref for cache
# const cacheRef = useRef<Record<string, ProviderAsset[]>>({});
# just before search functions

cache_ref_str = """
  // Caching
  const cacheRef = useRef<Record<string, typeof searchResults>>({});
  
  const handleUnifiedSearchQuery = async (queryToRun: string, forceRefresh = false) => {
    if (!queryToRun.trim()) return;
    
    // Cache key incorporates query, category, and selected solo provider
    const cacheKey = `${queryToRun.trim().toLowerCase()}_${selectedCategory}_${soloProviderId}`;
    
    if (!forceRefresh && cacheRef.current[cacheKey]) {
      setSearchResults(cacheRef.current[cacheKey]);
      return;
    }

    setIsSearching(true);
    setSearchResults([]);
    await new Promise(resolve => setTimeout(resolve, 300));

    try {
      let targets = providers.filter(p => enabledProviderIds.includes(p.id));
      if (soloProviderId !== "all") {
        targets = providers.filter(p => p.id === soloProviderId);
      }

      const promises = targets.map(async (provider) => {
        try {
          return await provider.search(queryToRun);
        } catch (err) {
          console.error(`Search failed for provider: ${provider.name}`, err);
          return [];
        }
      });

      const chunkResults = await Promise.all(promises);
      let mergedResults = chunkResults.flat();

      if (selectedCategory !== "All") {
        mergedResults = mergedResults.filter(item => {
          if (selectedCategory === "Images") return item.type === "Image";
          if (selectedCategory === "Videos") return item.type === "Video";
          if (selectedCategory === "Audio") return item.type === "Audio";
          if (selectedCategory === "Memes & GIFs") return item.category.includes("Meme") || item.category.includes("GIF") || item.tags.includes("meme");
          if (selectedCategory === "Icons & SVGs") return item.category.includes("Vector") || item.metadata.format === "SVG";
          if (selectedCategory === "Audio & SFX") return item.category.includes("SFX") || item.category.includes("Music");
          if (selectedCategory === "LUTs & Templates") return item.category.includes("LUT") || item.category.includes("Texture");
          return true;
        });
      }

      // Duplicate detection
      const uniqueAssets: typeof mergedResults = [];
      const seenUrls = new Set<string>();
      const seenNames = new Set<string>();

      for (const item of mergedResults) {
        const simpleName = item.name.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (seenUrls.has(item.url) || seenNames.has(simpleName)) {
           continue; // Skip duplicate
        }
        seenUrls.add(item.url);
        seenNames.add(simpleName);
        uniqueAssets.push(item);
      }
      
      mergedResults = uniqueAssets;
      
      // Store in cache
      cacheRef.current[cacheKey] = mergedResults;

      setSearchResults(mergedResults);
    } catch (err) {
      console.error("Unified search query click failed", err);
    } finally {
      setIsSearching(false);
    }
  };
"""

# Replace handleUnifiedSearchQuery
start_q = code.find("const handleUnifiedSearchQuery = async (queryToRun: string) => {")
end_q = code.find("  // Providers lists", start_q)

code = code[:start_q] + cache_ref_str + "\n" + code[end_q:]

# Now replace handleUnifiedSearch
new_handleUnified = """
  // Unified Search Interface - query all enabled providers or solo provider
  const handleUnifiedSearch = async (e: React.FormEvent, forceRefresh = false) => {
    e?.preventDefault();
    if (!searchQuery.trim()) return;
    await handleUnifiedSearchQuery(searchQuery, forceRefresh);
  };
"""
start_h = code.find("  // Unified Search Interface - query all enabled providers or solo provider")
end_h = code.find("  const handleQueueDownload = (item: ProviderAsset) => {", start_h)

code = code[:start_h] + new_handleUnified + "\n" + code[end_h:]

# Now update the Refresh button in UI
# we will add a refresh button after Fetch Assets button
new_buttons = """
              <button 
                type="submit"
                className="bg-violet-600 hover:bg-violet-500 text-white px-6 py-3 rounded-xl text-xs font-semibold transition-all shadow-lg hover:shadow-violet-500/10 flex items-center gap-2"
              >
                <Search className="w-4.5 h-4.5" />
                Fetch Assets
              </button>
              <button 
                type="button"
                onClick={(e) => handleUnifiedSearch(e, true)}
                className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-4 py-3 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2"
                title="Bypass cache and force refresh results"
              >
                <RefreshCcw className="w-4.5 h-4.5" />
                Refresh Results
              </button>
"""

start_btn = code.find('<button \n                type="submit"\n                className="bg-violet-600')
if start_btn == -1:
    print("could not find button")
end_btn = code.find('</button>', start_btn) + 9

code = code[:start_btn] + new_buttons + code[end_btn:]

# Check if RefreshCcw is imported
if "RefreshCcw" not in code:
    code = code.replace('import { ', 'import { RefreshCcw, ')

with open('src/components/DownloaderTab.tsx', 'w') as f:
    f.write(code)

