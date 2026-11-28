import os

with open('src/components/DownloaderTab.tsx', 'r') as f:
    code = f.read()

state_old = """  const [newProvName, setNewProvName] = useState("");
  const [newProvDesc, setNewProvDesc] = useState("");
  const [newProvType, setNewProvType] = useState("Stock Media");
  const [newProvSups, setNewProvSups] = useState<string[]>(["Image"]);
  const [newProvIcon, setNewProvIcon] = useState("Image");
  const [customProvError, setCustomProvError] = useState("");
  const [customProvSuccess, setCustomProvSuccess] = useState("");"""

state_new = """  const [newProvName, setNewProvName] = useState("");
  const [newProvDesc, setNewProvDesc] = useState("");
  const [newProvType, setNewProvType] = useState("Stock Media");
  const [newProvSups, setNewProvSups] = useState<string[]>(["Image"]);
  const [newProvIcon, setNewProvIcon] = useState("Image");
  
  const [newProvWeb, setNewProvWeb] = useState("");
  const [newProvApi, setNewProvApi] = useState("");
  const [newProvSearch, setNewProvSearch] = useState("");
  const [newProvDl, setNewProvDl] = useState("");
  const [newProvAuth, setNewProvAuth] = useState("");
  const [newProvPriority, setNewProvPriority] = useState("1");
  const [newProvCategories, setNewProvCategories] = useState("");
  
  const [editingProviderId, setEditingProviderId] = useState<string | null>(null);
  const [customProvError, setCustomProvError] = useState("");
  const [customProvSuccess, setCustomProvSuccess] = useState("");"""

code = code.replace(state_old, state_new)

# and we have an issue with uniqueId inside handleRegisterCustomProvider
code = code.replace('const uniqueId = "custom-provider-" + Date.now().toString().slice(-4);', '')

with open('src/components/DownloaderTab.tsx', 'w') as f:
    f.write(code)
