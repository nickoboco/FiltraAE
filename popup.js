const PROFILE_PREFIX = "aeQfProfile_v2_";
const ONDEMAND_URL = "https://ondemand.automationedge.com/";

function hasSavedFilter(lastFilter) {
  if (!lastFilter || typeof lastFilter !== "object") return false;
  return Boolean(
    (Array.isArray(lastFilter.statuses) && lastFilter.statuses.length) ||
      (lastFilter.dateFrom && lastFilter.dateFrom.trim()) ||
      (lastFilter.dateTo && lastFilter.dateTo.trim()) ||
      (Array.isArray(lastFilter.agents) && lastFilter.agents.length) ||
      (lastFilter.agent && lastFilter.agent.trim()) ||
      (lastFilter.workflow && lastFilter.workflow.trim()) ||
      (lastFilter.extraValue && lastFilter.extraValue.trim())
  );
}

function showFeedback(text) {
  const el = document.getElementById("feedback");
  if (!el) return;
  el.textContent = text;
  el.classList.add("is-visible");
  setTimeout(() => {
    el.classList.remove("is-visible");
  }, 2600);
}

function makeMetric(text) {
  const span = document.createElement("span");
  span.className = "metric-chip";
  span.textContent = text;
  return span;
}

async function renderStats() {
  const box = document.getElementById("stats");
  const countEl = document.getElementById("portal-count");
  const resetBtn = document.getElementById("reset-last");
  if (!box) return;

  try {
    const all = await chrome.storage.local.get(null);
    const profileEntries = Object.entries(all || {})
      .filter(([k, v]) => k.startsWith(PROFILE_PREFIX) && v && typeof v === "object")
      .sort(([a], [b]) => a.localeCompare(b));

    if (countEl) countEl.textContent = String(profileEntries.length);

    box.textContent = "";
    if (!profileEntries.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "Nenhum portal salvo ainda. Abra o AutomationEdge OnDemand para carregar o painel.";
      box.appendChild(empty);
      if (resetBtn) resetBtn.disabled = true;
      return;
    }

    let anyActiveFilter = false;

    for (const [key, s] of profileEntries) {
      const org = s?.orgCode || key.replace(PROFILE_PREFIX, "").replace(/^org:/, "");
      const presetsCount = Array.isArray(s?.presets) ? s.presets.length : 0;
      const favWf = Array.isArray(s?.favoriteWorkflows) ? s.favoriteWorkflows.length : 0;
      const favAg = Array.isArray(s?.favoriteAgents) ? s.favoriteAgents.length : 0;
      const activeFilter = hasSavedFilter(s?.lastFilter);
      if (activeFilter) anyActiveFilter = true;

      const card = document.createElement("article");
      card.className = `portal-card${activeFilter ? " has-filter" : ""}`;

      const top = document.createElement("div");
      top.className = "portal-top";

      const nameWrap = document.createElement("div");
      nameWrap.className = "portal-name-wrap";

      const orgSpan = document.createElement("span");
      orgSpan.className = "portal-org";
      orgSpan.textContent = org;
      orgSpan.title = org;
      nameWrap.appendChild(orgSpan);

      const badge = document.createElement("span");
      badge.className = `filter-badge${activeFilter ? "" : " idle"}`;
      badge.textContent = activeFilter ? "Filtro ativo" : "Sem filtro";
      nameWrap.appendChild(badge);

      const rmBtn = document.createElement("button");
      rmBtn.type = "button";
      rmBtn.className = "portal-rm";
      rmBtn.textContent = "×";
      rmBtn.title = `Remover perfil salvo de ${org}`;
      rmBtn.setAttribute("aria-label", `Remover perfil salvo de ${org}`);
      rmBtn.addEventListener("click", async () => {
        try {
          await chrome.storage.local.remove([key]);
          showFeedback(`Perfil ${org} removido.`);
          await renderStats();
        } catch {
          // Ignore storage error
        }
      });

      top.appendChild(nameWrap);
      top.appendChild(rmBtn);
      card.appendChild(top);

      const metrics = document.createElement("div");
      metrics.className = "portal-metrics";
      metrics.appendChild(makeMetric(`${presetsCount} ${presetsCount === 1 ? "preset" : "presets"}`));
      metrics.appendChild(makeMetric(`${favWf} WF ★`));
      metrics.appendChild(makeMetric(`${favAg} Agent ★`));
      card.appendChild(metrics);

      box.appendChild(card);
    }

    if (resetBtn) resetBtn.disabled = !anyActiveFilter;
  } catch {
    box.textContent = "";
    const err = document.createElement("div");
    err.className = "empty-state";
    err.textContent = "Não foi possível ler o armazenamento local.";
    box.appendChild(err);
  }
}

document.getElementById("open-ae").addEventListener("click", async () => {
  try {
    if (chrome?.tabs?.create) {
      await chrome.tabs.create({ url: ONDEMAND_URL });
      return;
    }
  } catch {
    // Fallback below
  }
  window.open(ONDEMAND_URL, "_blank", "noopener,noreferrer");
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
      showFeedback("Filtro ativo limpo.");
    }
    await renderStats();
  } catch {
    // Ignore storage errors
  }
});

renderStats();
