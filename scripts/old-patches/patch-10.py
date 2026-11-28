import os

with open('src/App.tsx', 'r') as f:
    code = f.read()

old_func = """  const handleCreateProfile = (name: string) => {
    const newProfile: CreatorProfile = {
      id: "p-" + Date.now().toString().slice(-4),
      name,
      avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${name}`,
      styleDna: {
        editingSpeed: "Moderate",
        memeDensity: "None",
        colorPalette: ["#18181b", "#ffffff"],
        typography: "Inter",
        pacing: "Moderate",
        cameraMovement: "None",
        transitions: "Cut",
        preferredAssetTypes: [],
        sounds: []
      },
      description: "",
      platform: "General",
      stats: {
        totalAssets: 0,
        totalProjects: 0,
        totalDownloads: 0
      }
    };
    const updated = { ...db, profiles: [...db.profiles, newProfile], activeProfileId: newProfile.id };
    setDb(updated);
    saveStateToServer(updated);
    triggerToast(`Created new profile: ${name}`, "success");
  };"""

new_func = """  const handleCreateProfile = async (inputStr: string) => {
    let name = inputStr;
    let avatar = `https://api.dicebear.com/7.x/initials/svg?seed=${inputStr}`;
    let platform = "General";
    
    if (inputStr.startsWith("http")) {
      try {
        triggerToast("Fetching profile metadata...", "info");
        const res = await fetch("/api/scrape-creator", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: inputStr })
        });
        const data = await res.json();
        if (data.success) {
           name = data.name;
           avatar = data.avatar;
           platform = data.platform;
        }
      } catch (err) {
        console.warn("Failed to scrape creator", err);
      }
    }
    
    const newProfile: CreatorProfile = {
      id: "p-" + Date.now().toString().slice(-4),
      name,
      avatar,
      styleDna: {
        editingSpeed: "Moderate",
        memeDensity: "None",
        colorPalette: ["#18181b", "#ffffff"],
        typography: "Inter",
        pacing: "Moderate",
        cameraMovement: "None",
        transitions: "Cut",
        preferredAssetTypes: [],
        sounds: []
      },
      description: "",
      platform,
      stats: {
        totalAssets: 0,
        totalProjects: 0,
        totalDownloads: 0
      }
    };
    
    // We must use functional state update in case db changed while awaiting
    setDb(prevDb => {
       const updated = { ...prevDb, profiles: [...prevDb.profiles, newProfile], activeProfileId: newProfile.id };
       saveStateToServer(updated);
       triggerToast(`Created new profile: ${name}`, "success");
       return updated;
    });
  };"""

code = code.replace(old_func, new_func)

with open('src/App.tsx', 'w') as f:
    f.write(code)
