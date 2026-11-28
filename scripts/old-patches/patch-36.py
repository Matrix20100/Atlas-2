import re

with open('src/components/DownloaderTab.tsx', 'r') as f:
    code = f.read()

new_search_logic = """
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

    try {
      let targets = providers.filter(p => enabledProviderIds.includes(p.id));
      if (soloProviderId !== "all") {
        targets = providers.filter(p => p.id === soloProviderId);
      }

      let searchQueries = [queryToRun];
      
      if (prioritizeStyleMatch) {
         try {
            const expandRes = await fetch("/api/gemini/expand-search", {
               method: "POST",
               headers: { "Content-Type": "application/json" },
               body: JSON.stringify({ query: queryToRun, dna: (db.settings as any).creatorDna, dbSettings: db.settings, task: "searchModel" })
            });
            const expandData = await expandRes.json();
            if (expandData.success && expandData.keywords) {
               searchQueries = [queryToRun, ...expandData.keywords.slice(0, 1)];
            }
         } catch(e) {
            console.error("Expand search failed", e);
         }
      }

      let allPromises: Promise<any>[] = [];
      for (const q of searchQueries) {
         for (const provider of targets) {
            allPromises.push(
               provider.search(q).catch(err => {
                  console.error(`Search failed for provider: ${provider.name}`, err);
                  return [];
               })
            );
         }
      }

      const chunkResults = await Promise.all(allPromises);
      let mergedResults = chunkResults.flat();

      if (selectedCategory !== "All") {
        mergedResults = mergedResults.filter(item => {
          if (!item) return false;
          if (selectedCategory === "Images") return item.type === "Image";
          if (selectedCategory === "Videos") return item.type === "Video";
          if (selectedCategory === "Audio") return item.type === "Audio";
          if (selectedCategory === "Memes & GIFs") return item.category.includes("Meme") || item.category.includes("GIF") || (item.tags || []).includes("meme");
          if (selectedCategory === "Icons & SVGs") return item.category.includes("Vector") || item.metadata?.format === "SVG";
          if (selectedCategory === "Audio & SFX") return item.category.includes("SFX") || item.category.includes("Music") || item.type === "Audio";
          if (selectedCategory === "LUTs & Templates") return item.category.includes("LUT") || item.category.includes("Texture");
          return true;
        });
      }

      // Duplicate detection
      const uniqueAssets: typeof mergedResults = [];
      const seenUrls = new Set<string>();
      const seenNames = new Set<string>();

      for (const item of mergedResults) {
        if (!item || !item.name) continue;
        const simpleName = item.name.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (seenUrls.has(item.url) || seenNames.has(simpleName)) {
           continue; // Skip duplicate
        }
        seenUrls.add(item.url);
        seenNames.add(simpleName);
        uniqueAssets.push(item);
      }
      
      mergedResults = uniqueAssets;
      
      if (prioritizeStyleMatch && mergedResults.length > 0) {
         try {
            const scoreRes = await fetch("/api/gemini/score-assets", {
               method: "POST",
               headers: { "Content-Type": "application/json" },
               body: JSON.stringify({ query: queryToRun, dna: (db.settings as any).creatorDna, assets: mergedResults, dbSettings: db.settings, task: "searchModel" })
            });
            const scoreData = await scoreRes.json();
            if (scoreData.success && scoreData.scores) {
               mergedResults.sort((a, b) => {
                  const scoreA = scoreData.scores[a.id] || 0;
                  const scoreB = scoreData.scores[b.id] || 0;
                  return scoreB - scoreA;
               });
            }
         } catch(e) {
            console.error("Score assets failed", e);
         }
      }
      
      cacheRef.current[cacheKey] = mergedResults;
      setSearchResults(mergedResults);
    } catch (err) {
      console.error("Unified search query click failed", err);
    } finally {
      setIsSearching(false);
    }
  };
"""

start_idx = code.find("const handleUnifiedSearchQuery = async (queryToRun: string, forceRefresh = false) => {")
if start_idx != -1:
    end_idx = code.find("  // Providers lists", start_idx)
    code = code[:start_idx] + new_search_logic + "\n" + code[end_idx:]
    with open('src/components/DownloaderTab.tsx', 'w') as f:
        f.write(code)
    print("Replaced handleUnifiedSearchQuery")
else:
    print("Failed to find handleUnifiedSearchQuery")

