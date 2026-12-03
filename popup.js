const STORAGE_KEY = "aeRequestsQuickFilterState_v1";
const TARGET_URL = "https://ondemand.automationedge.com/#/requests/list";

async function renderStats() {
  const box = document.getElementById("stats");
  if (!box) return;
  try {
    const res = await chrome.storage.local.get([STORAGE_KEY]);
    const s = res?.[STORAGE_KEY] || {};
    const presets = Array.isArray(s.presets) ? s.presets.length : 0;
    const favWf = Array.isArray(s.favoriteWorkflows) ? s.favoriteWorkflows.length : 0;
    const favAg = Array.isArray(s.favoriteAgents) ? s.favoriteAgents.length : 0;
    const knownWf = Array.isArray(s.knownWorkflows) ? s.knownWorkflows.length : 0;
    const knownAg = Array.isArray(s.knownAgents) ? s.knownAgents.length : 0;

    box.textContent = "";
    const lines = [
      `Presets salvos: ${presets}`,
      `Workflows: ${knownWf} (${favWf} favoritos)`,
      `Agents: ${knownAg} (${favAg} favoritos)`
    ];
    for (const line of lines) {
      const div = document.createElement("div");
      div.textContent = line;
      box.appendChild(div);
    }
  } catch {
    box.textContent = "Não foi possível ler o armazenamento local.";
  }
}

document.getElementById("open-ae").addEventListener("click", async () => {
  try {
    if (chrome?.tabs?.create) {
      await chrome.tabs.create({ url: TARGET_URL });
      return;
    }
  } catch {
    // Fallback below
  }
  window.open(TARGET_URL, "_blank", "noopener,noreferrer");
});

document.getElementById("reset-last").addEventListener("click", async () => {
  try {
    const res = await chrome.storage.local.get([STORAGE_KEY]);
    const s = res?.[STORAGE_KEY];
    if (!s) return;
    s.lastFilter = null;
    s.activePresetId = null;
    await chrome.storage.local.set({ [STORAGE_KEY]: s });
    await renderStats();
  } catch {
    // Ignore storage errors
  }
});

renderStats();
