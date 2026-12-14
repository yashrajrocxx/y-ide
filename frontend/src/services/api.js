const API_BASE = import.meta.env.VITE_API_URL || "/api";

export async function loginUser(username) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Login request failed" }));
    throw new Error(err.detail || "Login request failed");
  }
  return res.json();
}
export const checkUserExists = loginUser;

export async function registerUser(username, email) {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, email })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Registration failed" }));
    throw new Error(err.detail || "Registration failed");
  }
  return res.json();
}

export async function provisionWorkspace(username) {
  const res = await fetch(`${API_BASE}/provision`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username })
  });
  if (!res.ok) throw new Error((await res.json()).detail || "Failed to provision workspace");
  return res.json();
}

export async function getWorkspaceStatus(username) {
  const res = await fetch(`${API_BASE}/status/${username}`);
  if (!res.ok) throw new Error("Failed to get workspace status");
  return res.json();
}

export async function listWorkspaces() {
  const res = await fetch(`${API_BASE}/workspaces/list`);
  if (!res.ok) throw new Error("Failed to list workspaces");
  return res.json();
}

export async function createWorkspace(name) {
  const res = await fetch(`${API_BASE}/workspaces/create`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name })
  });
  if (!res.ok) throw new Error("Failed to create workspace");
  return res.json();
}

export async function listFolders(username) {
  const res = await fetch(`${API_BASE}/files/folders/${username}`);
  if (!res.ok) throw new Error("Failed to list folders");
  return res.json();
}

export async function searchWorkspace(username, query, { matchCase = false, regex = false, matchWord = false } = {}) {
  const params = new URLSearchParams({
    q: query,
    match_case: matchCase,
    regex: regex,
    match_word: matchWord
  });
  const res = await fetch(`${API_BASE}/files/search/${username}?${params.toString()}`);
  if (!res.ok) throw new Error("Failed to search workspace");
  return res.json();
}

export async function fetchFileTree(username, subpath = "") {
  const res = await fetch(`${API_BASE}/files/tree/${username}?subpath=${encodeURIComponent(subpath)}`);
  if (!res.ok) throw new Error("Failed to load file tree");
  return res.json();
}

export async function readFile(username, filepath) {
  const res = await fetch(`${API_BASE}/files/read/${username}?filepath=${encodeURIComponent(filepath)}`);
  if (!res.ok) throw new Error("Failed to read file");
  return res.json();
}

export async function writeFile(username, filepath, content) {
  const res = await fetch(`${API_BASE}/files/write/${username}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ filepath, content })
  });
  if (!res.ok) throw new Error("Failed to save file");
  return res.json();
}

export async function createDirectory(username, dirpath) {
  const res = await fetch(`${API_BASE}/files/mkdir/${username}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dirpath })
  });
  if (!res.ok) throw new Error("Failed to create folder");
  return res.json();
}

export async function deleteFile(username, filepath) {
  const res = await fetch(`${API_BASE}/files/delete/${username}?filepath=${encodeURIComponent(filepath)}`, {
    method: "DELETE"
  });
  if (!res.ok) throw new Error("Failed to delete file");
  return res.json();
}

export async function renameFile(username, old_path, new_path) {
  const res = await fetch(`${API_BASE}/files/rename/${username}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ old_path, new_path })
  });
  if (!res.ok) throw new Error("Failed to rename file/folder");
  return res.json();
}

export async function patchFile(username, filepath, search_string, replace_string) {
  const res = await fetch(`${API_BASE}/files/patch/${username}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ filepath, search_string, replace_string })
  });
  if (!res.ok) throw new Error("Failed to patch file");
  return res.json();
}

export async function startLiveServer(username, command = null) {
  const res = await fetch(`${API_BASE}/live-server/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, command })
  });
  if (!res.ok) throw new Error("Failed to start live server");
  return res.json();
}

export async function getLiveServerStatus(username) {
  const res = await fetch(`${API_BASE}/live-server/status/${username}`);
  if (!res.ok) throw new Error("Failed to get live server status");
  return res.json();
}

export async function fetchChatHistory(username, folder = "") {
  const res = await fetch(`${API_BASE}/agent/chat-history/${username}?folder=${encodeURIComponent(folder)}`);
  if (!res.ok) throw new Error("Failed to load chat history");
  return res.json();
}

export async function saveChatHistory(username, folder = "", messages = []) {
  const res = await fetch(`${API_BASE}/agent/chat-history/${username}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ folder, messages })
  });
  if (!res.ok) throw new Error("Failed to save chat history");
  return res.json();
}

export async function fetchAvailableModels(username = "", apiKey = "") {
  const params = new URLSearchParams();
  if (username) params.append("username", username);
  if (apiKey) params.append("api_key", apiKey);
  const res = await fetch(`${API_BASE}/agent/models?${params.toString()}`);
  if (!res.ok) throw new Error("Failed to load AI models");
  return res.json();
}

export async function fetchDeepseekModels(apiKey) {
  const res = await fetch(`${API_BASE}/agent/models/deepseek`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ api_key: apiKey })
  });
  if (!res.ok) throw new Error("Failed to fetch models from DeepSeek");
  return res.json();
}

export async function fetchUserSettings(username) {
  const res = await fetch(`${API_BASE}/agent/user-settings/${encodeURIComponent(username)}`);
  if (!res.ok) throw new Error("Failed to load user settings");
  return res.json();
}

export async function saveUserSettings(username, settings) {
  const res = await fetch(`${API_BASE}/agent/user-settings/${encodeURIComponent(username)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(settings)
  });
  if (!res.ok) throw new Error("Failed to save user settings");
  return res.json();
}

export async function testAIConnection({ provider, api_key, url }) {
  const res = await fetch(`${API_BASE}/agent/test-connection`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ provider, api_key, url })
  });
  if (!res.ok) throw new Error("Failed to test AI connection");
  return res.json();
}

export async function sendJarvisMessage(arg1, prompt, history = [], active_file = null, selected_code = null, code_context = null, project_folder = null, model = "local", provider = null, api_key = null) {
  // Support both object invocation: sendJarvisMessage({ username, prompt, ... }) and positional
  let payload;
  if (typeof arg1 === 'object' && arg1 !== null && arg1.username && arg1.prompt !== undefined) {
    const cleanHistory = (Array.isArray(arg1.history) ? arg1.history : [])
      .filter(m => m && typeof m === 'object' && m.role && m.content && !String(m.content).startsWith('Error:') && !String(m.content).startsWith('⚠️'))
      .map(m => ({ role: m.role, content: String(m.content) }));

    payload = {
      username: arg1.username,
      prompt: arg1.prompt,
      history: cleanHistory,
      active_file: arg1.active_file || arg1.activeFile,
      project_folder: arg1.project_folder || arg1.activeFolder,
      selected_code: arg1.selected_code || arg1.selectedCode,
      code_context: arg1.code_context || arg1.codeContext,
      model: arg1.model || "local",
      provider: arg1.provider || null,
      api_key: arg1.api_key || arg1.apiKey || null
    };
  } else {
    const cleanHistory = (Array.isArray(history) ? history : [])
      .filter(m => m && typeof m === 'object' && m.role && m.content && !String(m.content).startsWith('Error:') && !String(m.content).startsWith('⚠️'))
      .map(m => ({ role: m.role, content: String(m.content) }));

    payload = {
      username: arg1,
      prompt,
      history: cleanHistory,
      active_file,
      project_folder,
      selected_code,
      code_context,
      model,
      provider,
      api_key
    };
  }

  const res = await fetch(`${API_BASE}/agent/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    let errorMsg = "Agent execution failed";
    try {
      const errData = await res.json();
      if (typeof errData.detail === 'string') {
        errorMsg = errData.detail;
      } else if (Array.isArray(errData.detail)) {
        errorMsg = errData.detail.map(d => d.msg || JSON.stringify(d)).join(", ");
      } else if (errData.detail) {
        errorMsg = JSON.stringify(errData.detail);
      } else if (errData.message) {
        errorMsg = errData.message;
      }
    } catch {}
    throw new Error(errorMsg);
  }
  return res.json();
}

export const getContainerStatus = getWorkspaceStatus;
export const getLiveServerInfo = getLiveServerStatus;

export async function applyTaskSheet(username, tasks, projectFolder = null) {
  const res = await fetch(`${API_BASE}/agent/apply-task-sheet`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username,
      tasks,
      project_folder: projectFolder
    })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Failed to apply task sheet" }));
    throw new Error(err.detail || "Failed to apply task sheet");
  }
  return res.json();
}

export function getRawFileUrl(username, filepath) {
  const cleanPath = (filepath || '').replace(/^\//, '');
  return `${API_BASE}/files/raw/${encodeURIComponent(username)}/${cleanPath}`;
}

