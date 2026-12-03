const PROFILE_PREFIX = "aeQfProfile_v2_";
const TARGET_URL = "https://ondemand.automationedge.com/#/requests/list";

async function renderStats() {
  const box = document.getElementById("stats");
  if (!box) return;
  try {
    const all = await chrome.storage.local.get(null);
    const profileEntries = Object.entries(all || {}).filter(([k]) =>
      k.startsWith(PROFILE_PREFIX)
    );

    box.textContent = "";
    if (!profileEntries.length) {
      box.textContent = "Nenhum portal salvo ainda. Abra o AutomationEdge Requests.";
      return;
    }

    const summary = document.createElement("div");
    summary.textContent = `Portais configurados: ${profileEntries.length}`;
    summary.style.fontWeight = "600";
    summary.style.marginBottom = "4px";
    box.appendChild(summary);

    for (const [key, s] of profileEntries) {
      const org = s?.orgCode || key.replace(PROFILE_PREFIX, "").replace(/^org:/, "");
      const presets = Array.isArray(s?.presets) ? s.presets.length : 0;
      const favWf = Array.isArray(s?.favoriteWorkflows) ? s.favoriteWorkflows.length : 0;
      const favAg = Array.isArray(s?.favoriteAgents) ? s.favoriteAgents.length : 0;
      const div = document.createElement("div");
      div.textContent = `${org}: ${presets} presets • ${favWf} WF★ • ${favAg} Agent★`;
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
    const all = await chrome.storage.local.get(null);
    const updates = {};
    for (const [key, val] of Object.entries(all || {})) {
      if (key.startsWith(PROFILE_PREFIX) && val && typeof val === "object") {
        updates[key] = { ...val, lastFilter: null, activePresetId: null };
      }
    }
    if (Object.keys(updates).length) {
      await chrome.storage.local.set(updates);
    }
    await renderStats();
  } catch {
    // Ignore storage errors
  }
});

renderStats();
