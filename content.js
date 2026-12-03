(() => {
  if (window.__AE_QF_CONTENT_LOADED__) return;
  window.__AE_QF_CONTENT_LOADED__ = true;

  const GLOBAL_PREFS_KEY = "aeRequestsQuickFilterGlobal_v2";
  const PROFILE_PREFIX = "aeQfProfile_v2_";
  const LEGACY_STORAGE_KEY = "aeRequestsQuickFilterState_v1";

  const PRIMARY_STATUSES = [
    { key: "Complete", label: "Complete", color: "#198754" },
    { key: "Failure", label: "Failure", color: "#dc3545" },
    { key: "ExecutionStarted", label: "ExecutionStarted", color: "#0d6efd" },
    { key: "InProgress", label: "InProgress", color: "#0dcaf0" },
    { key: "New", label: "New", color: "#6c757d" },
    { key: "AwaitingInput", label: "AwaitingInput", color: "#fd7e14" },
    { key: "Cancelled", label: "Cancelled", color: "#6f42c1" },
    { key: "Terminated", label: "Terminated", color: "#b02a37" }
  ];

  const SECONDARY_STATUSES = [
    { key: "Retry", label: "Retry", color: "#ffc107" },
    { key: "Diverted", label: "Diverted", color: "#20c997" },
    { key: "Resubmitted", label: "Resubmitted", color: "#6610f2" },
    { key: "Expired", label: "Expired", color: "#adb5bd" }
  ];

  const EXTRA_FIELDS = [
    { key: "id", label: "Request ID" },
    { key: "userId", label: "Submitted By" },
    { key: "sourceId", label: "Source ID" },
    { key: "source", label: "Source" },
    { key: "rootRequestId", label: "Root Req ID" },
    { key: "inputAttribute1", label: "Input Attr 1" },
    { key: "inputAttribute2", label: "Input Attr 2" },
    { key: "attribute1", label: "Output Attr 1" }
  ];

  const DEFAULT_PRESETS = [
    {
      id: "preset-failures-today",
      name: "Falhas de Hoje",
      filter: {
        statuses: ["Failure"],
        datePreset: "today",
        dateFrom: "",
        dateTo: "",
        workflow: "",
        agents: [],
        extraField: "id",
        extraValue: ""
      }
    },
    {
      id: "preset-in-exec",
      name: "Em Execução",
      filter: {
        statuses: ["ExecutionStarted", "InProgress", "AwaitingInput"],
        datePreset: "",
        dateFrom: "",
        dateTo: "",
        workflow: "",
        agents: [],
        extraField: "id",
        extraValue: ""
      }
    }
  ];

  function createEmptyFilter() {
    return {
      statuses: [],
      datePreset: "",
      dateFrom: "",
      dateTo: "",
      workflow: "",
      workflowExact: false,
      agents: [],
      extraField: "id",
      extraValue: ""
    };
  }

  function cloneFilter(f) {
    const base = createEmptyFilter();
    if (!f || typeof f !== "object") return base;
    let agents = [];
    if (Array.isArray(f.agents)) {
      agents = [...f.agents];
    } else if (typeof f.agent === "string" && f.agent.trim()) {
      agents = [f.agent.trim()];
    }
    return {
      statuses: Array.isArray(f.statuses) ? [...f.statuses] : [],
      datePreset: typeof f.datePreset === "string" ? f.datePreset : "",
      dateFrom: typeof f.dateFrom === "string" ? f.dateFrom : "",
      dateTo: typeof f.dateTo === "string" ? f.dateTo : "",
      workflow: typeof f.workflow === "string" ? f.workflow : "",
      workflowExact: Boolean(f.workflowExact),
      agents,
      extraField: typeof f.extraField === "string" ? f.extraField : "id",
      extraValue: typeof f.extraValue === "string" ? f.extraValue : ""
    };
  }

  function formatLocalDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function resolveDateRange(datePreset, dateFrom, dateTo) {
    if (datePreset) {
      const now = new Date();
      const today = formatLocalDate(now);
      if (datePreset === "today") return { from: today, to: today };
      if (datePreset === "yesterday") {
        const y = new Date(now);
        y.setDate(y.getDate() - 1);
        const ys = formatLocalDate(y);
        return { from: ys, to: ys };
      }
      if (datePreset === "last7") {
        const s = new Date(now);
        s.setDate(s.getDate() - 6);
        return { from: formatLocalDate(s), to: today };
      }
      if (datePreset === "last30") {
        const s = new Date(now);
        s.setDate(s.getDate() - 29);
        return { from: formatLocalDate(s), to: today };
      }
    }
    return { from: dateFrom || "", to: dateTo || "" };
  }

  function hasAnyFilterValue(f) {
    if (!f) return false;
    return Boolean(
      (f.statuses && f.statuses.length) ||
        f.datePreset ||
        f.dateFrom ||
        f.dateTo ||
        (f.workflow && f.workflow.trim()) ||
        (f.agents && f.agents.length) ||
        (f.extraValue && f.extraValue.trim())
    );
  }

  function filtersEqual(a, b) {
    return JSON.stringify(cloneFilter(a)) === JSON.stringify(cloneFilter(b));
  }

  function buildSearchFilters(filter) {
    const conditions = [];

    // Status
    if (filter.statuses.length === 1) {
      conditions.push({
        column: { columnName: "status", dataType: "enum" },
        operator: "eq",
        values: [filter.statuses[0]],
        hasError: false
      });
    } else if (filter.statuses.length > 1) {
      conditions.push({
        group: {
          conditionType: "OR",
          expand: true,
          conditions: filter.statuses.map((st) => ({
            column: { columnName: "status", dataType: "enum" },
            operator: "eq",
            values: [st],
            hasError: false
          }))
        }
      });
    }

    // Date
    const { from, to } = resolveDateRange(
      filter.datePreset,
      filter.dateFrom,
      filter.dateTo
    );
    if (from && to) {
      if (from === to) {
        conditions.push({
          column: { columnName: "createdDate", dataType: "date" },
          operator: "eq",
          values: [from],
          hasError: false
        });
      } else {
        const [start, end] = from <= to ? [from, to] : [to, from];
        conditions.push({
          column: { columnName: "createdDate", dataType: "date" },
          operator: "bt",
          values: [start, end],
          hasError: false
        });
      }
    } else if (from) {
      conditions.push({
        column: { columnName: "createdDate", dataType: "date" },
        operator: "eq",
        values: [from],
        hasError: false
      });
    } else if (to) {
      conditions.push({
        column: { columnName: "createdDate", dataType: "date" },
        operator: "lt",
        values: [to],
        hasError: false
      });
    }

    // Workflow Name
    const wf = (filter.workflow || "").trim();
    if (wf) {
      conditions.push({
        column: { columnName: "workflowConfiguration.name", dataType: "string" },
        operator: filter.workflowExact ? "eq" : "like",
        values: [wf],
        hasError: false
      });
    }

    // Agent Name (multi-select chips)
    if (filter.agents.length === 1) {
      conditions.push({
        column: { columnName: "agent.agentName", dataType: "string" },
        operator: "eq",
        values: [filter.agents[0]],
        hasError: false
      });
    } else if (filter.agents.length > 1) {
      conditions.push({
        group: {
          conditionType: "OR",
          expand: true,
          conditions: filter.agents.map((ag) => ({
            column: { columnName: "agent.agentName", dataType: "string" },
            operator: "eq",
            values: [ag],
            hasError: false
          }))
        }
      });
    }

    // Extra field (ID or text attribute)
    const extraVal = (filter.extraValue || "").trim();
    if (extraVal) {
      const field = filter.extraField || "id";
      if (field === "id" || field === "rootRequestId") {
        const ids = extraVal
          .split(/[\s,;]+/)
          .map((s) => s.trim())
          .filter((s) => /^\d+$/.test(s))
          .map((s) => Number(s))
          .filter((n) => Number.isSafeInteger(n));
        if (ids.length === 1) {
          conditions.push({
            column: { columnName: field, dataType: "int" },
            operator: "eq",
            values: [ids[0]],
            hasError: false
          });
        } else if (ids.length > 1) {
          conditions.push({
            group: {
              conditionType: "OR",
              expand: true,
              conditions: ids.map((idNum) => ({
                column: { columnName: field, dataType: "int" },
                operator: "eq",
                values: [idNum],
                hasError: false
              }))
            }
          });
        }
      } else {
        conditions.push({
          column: { columnName: field, dataType: "string" },
          operator: "like",
          values: [extraVal],
          hasError: false
        });
      }
    }

    if (conditions.length === 0) return null;
    if (conditions.length === 1) {
      const only = conditions[0];
      if (only.group) {
        return {
          conditionType: only.group.conditionType,
          conditions: only.group.conditions
        };
      }
      return {
        conditionType: "",
        conditions: [only]
      };
    }

    return {
      conditionType: "AND",
      conditions
    };
  }

  function summarizeFilter(filter) {
    if (!hasAnyFilterValue(filter)) return "Nenhum filtro rápido ativo";
    const parts = [];
    if (filter.statuses.length) parts.push(`Status: ${filter.statuses.join(", ")}`);
    const presetLabels = {
      today: "Hoje",
      yesterday: "Ontem",
      last7: "Últimos 7d",
      last30: "Últimos 30d"
    };
    if (filter.datePreset) {
      parts.push(`Dia: ${presetLabels[filter.datePreset] || filter.datePreset}`);
    } else if (filter.dateFrom || filter.dateTo) {
      parts.push(
        `Dia: ${filter.dateFrom || "..."}${
          filter.dateTo && filter.dateTo !== filter.dateFrom
            ? " → " + filter.dateTo
            : ""
        }`
      );
    }
    if (filter.workflow.trim()) parts.push(`WF: ${filter.workflow.trim()}`);
    if (filter.agents.length) parts.push(`Agent: ${filter.agents.join(", ")}`);
    if (filter.extraValue.trim()) {
      const lbl =
        EXTRA_FIELDS.find((x) => x.key === filter.extraField)?.label ||
        filter.extraField;
      parts.push(`${lbl}: ${filter.extraValue.trim()}`);
    }
    return parts.join(" • ");
  }

  function createDefaultPresets() {
    return DEFAULT_PRESETS.map((p) => ({
      ...p,
      filter: cloneFilter(p.filter)
    }));
  }

  const store = {
    loaded: false,
    profileLoaded: false,
    scopeKey: null,
    orgCode: null,
    collapsed: false,
    showMoreStatuses: false,
    showMoreAgents: false,
    presets: createDefaultPresets(),
    favoriteWorkflows: [],
    favoriteAgents: [],
    hiddenAgents: [],
    knownWorkflows: [],
    knownAgents: [],
    appliedFilter: createEmptyFilter(),
    draftFilter: createEmptyFilter(),
    activePresetId: null,
    isApplyingOnPage: false,
    autoAppliedThisMount: false,
    savingPresetOpen: false,
    lastApiError: null,
    totalRecords: null,
    totalRecordsLoading: false
  };

  function resetProfileStore() {
    store.profileLoaded = false;
    store.showMoreAgents = false;
    store.presets = createDefaultPresets();
    store.favoriteWorkflows = [];
    store.favoriteAgents = [];
    store.hiddenAgents = [];
    store.knownWorkflows = [];
    store.knownAgents = [];
    store.appliedFilter = createEmptyFilter();
    store.draftFilter = createEmptyFilter();
    store.activePresetId = null;
    store.isApplyingOnPage = false;
    store.autoAppliedThisMount = false;
    store.savingPresetOpen = false;
    store.lastApiError = null;
    store.totalRecords = null;
    store.totalRecordsLoading = false;
  }

  async function loadGlobalPrefs() {
    if (!chrome?.storage?.local) {
      store.loaded = true;
      return;
    }
    try {
      const res = await chrome.storage.local.get([GLOBAL_PREFS_KEY]);
      const g = res?.[GLOBAL_PREFS_KEY];
      if (g && typeof g === "object") {
        store.collapsed = Boolean(g.collapsed);
      }
    } catch {
      // Ignore storage errors
    } finally {
      store.loaded = true;
    }
  }

  async function loadProfileForScope(scopeKey, orgCode) {
    cancelAutoApply();
    resetProfileStore();
    store.scopeKey = scopeKey;
    store.orgCode = orgCode || null;

    if (!scopeKey || !chrome?.storage?.local) {
      store.profileLoaded = Boolean(scopeKey);
      renderBar();
      return;
    }

    try {
      const key = PROFILE_PREFIX + scopeKey;
      const res = await chrome.storage.local.get([key]);
      if (store.scopeKey !== scopeKey) return;

      const saved = res?.[key];
      if (saved && typeof saved === "object") {
        if (Array.isArray(saved.presets)) store.presets = saved.presets;
        if (Array.isArray(saved.favoriteWorkflows))
          store.favoriteWorkflows = saved.favoriteWorkflows;
        if (Array.isArray(saved.favoriteAgents))
          store.favoriteAgents = saved.favoriteAgents;
        if (Array.isArray(saved.hiddenAgents))
          store.hiddenAgents = saved.hiddenAgents;
        if (Array.isArray(saved.knownWorkflows)) {
          store.knownWorkflows = mergeUnique(
            store.knownWorkflows,
            saved.knownWorkflows
          ).list;
        }
        if (Array.isArray(saved.knownAgents)) {
          store.knownAgents = mergeUnique(
            store.knownAgents,
            saved.knownAgents
          ).list;
        }
        if (saved.lastFilter) {
          store.appliedFilter = cloneFilter(saved.lastFilter);
          store.draftFilter = cloneFilter(saved.lastFilter);
          store.isApplyingOnPage = hasAnyFilterValue(store.appliedFilter);
        }
        if (saved.activePresetId) store.activePresetId = saved.activePresetId;
      }
      store.profileLoaded = true;
    } catch {
      // Ignore storage errors
    }

    renderBar();
    window.dispatchEvent(new CustomEvent("ae-qf-fetch-catalogs"));

    if (
      isRequestsPage() &&
      store.scopeKey === scopeKey &&
      !store.autoAppliedThisMount &&
      hasAnyFilterValue(store.appliedFilter)
    ) {
      store.autoAppliedThisMount = true;
      setTimeout(() => {
        if (
          isRequestsPage() &&
          store.scopeKey === scopeKey &&
          hasAnyFilterValue(store.appliedFilter)
        ) {
          applyFilterToPage(
            store.appliedFilter,
            store.activePresetId,
            false
          );
        }
      }, 250);
    } else if (isRequestsPage() && store.scopeKey === scopeKey) {
      window.dispatchEvent(
        new CustomEvent("ae-qf-fetch-total", { detail: { searchFilters: null } })
      );
    }
  }

  async function saveStorage() {
    if (!chrome?.storage?.local) return;
    try {
      const payload = {
        [GLOBAL_PREFS_KEY]: {
          collapsed: store.collapsed
        }
      };
      if (store.scopeKey && store.profileLoaded) {
        payload[PROFILE_PREFIX + store.scopeKey] = {
          orgCode: store.orgCode,
          presets: store.presets,
          favoriteWorkflows: store.favoriteWorkflows,
          favoriteAgents: store.favoriteAgents,
          hiddenAgents: store.hiddenAgents,
          knownWorkflows: store.knownWorkflows.slice(0, 250),
          knownAgents: store.knownAgents.slice(0, 150),
          lastFilter: store.appliedFilter,
          activePresetId: store.activePresetId
        };
      }
      await chrome.storage.local.set(payload);
      await chrome.storage.local.remove?.([LEGACY_STORAGE_KEY]);
    } catch {
      // Ignore storage errors
    }
  }

  const MAX_CATALOG_ITEM_LEN = 160;
  const ORG_CODE_RE = /^[A-Z0-9_-]{1,64}$/;

  function sanitizeOrgScope(rawScope, rawOrg) {
    if (typeof rawOrg !== "string" || typeof rawScope !== "string") return null;
    const org = rawOrg.trim().toUpperCase();
    if (!ORG_CODE_RE.test(org) || org === "ALL") return null;
    const expectedScope = `org:${org}`;
    if (rawScope !== expectedScope) return null;
    return { scopeKey: expectedScope, orgCode: org };
  }

  function mergeUnique(existing, incoming, maxItems = 250) {
    const safeExisting = Array.isArray(existing) ? existing : [];
    const set = new Set(safeExisting);
    let changed = false;
    const items = Array.isArray(incoming) ? incoming.slice(0, maxItems) : [];
    for (const item of items) {
      if (typeof item === "string") {
        const trimmed = item.trim();
        if (trimmed && trimmed.length <= MAX_CATALOG_ITEM_LEN && !set.has(trimmed)) {
          if (set.size >= maxItems) break;
          set.add(trimmed);
          changed = true;
        }
      }
    }
    return { list: [...set].sort((a, b) => a.localeCompare(b)), changed };
  }

  let autoApplyTimer = null;

  function cancelAutoApply() {
    if (autoApplyTimer) {
      clearTimeout(autoApplyTimer);
      autoApplyTimer = null;
    }
  }

  function scheduleAutoApply(delayMs = 220, { skipRenderIfFocused = false } = {}) {
    cancelAutoApply();
    updateStatusIndicator(true);
    autoApplyTimer = setTimeout(() => {
      autoApplyTimer = null;
      applyFilterToPage(
        store.draftFilter,
        store.activePresetId,
        false,
        { skipRenderIfFocused }
      );
    }, delayMs);
  }

  function applyFilterToPage(
    filter,
    presetId = null,
    skipRefresh = false,
    { skipRenderIfFocused = false } = {}
  ) {
    cancelAutoApply();
    store.lastApiError = null;
    store.appliedFilter = cloneFilter(filter);
    store.draftFilter = cloneFilter(filter);
    store.activePresetId = presetId;
    const searchFilters = buildSearchFilters(store.appliedFilter);
    store.isApplyingOnPage = Boolean(searchFilters);
    saveStorage();

    window.dispatchEvent(
      new CustomEvent("ae-qf-apply", {
        detail: {
          active: Boolean(searchFilters),
          searchFilters,
          skipRefresh
        }
      })
    );
    const hasFocus = Boolean(document.querySelector("#ae-qf-bar input:focus"));
    if (skipRenderIfFocused && hasFocus) {
      updateStatusIndicator(false);
    } else {
      renderBar();
    }
  }

  function clearAllFilters() {
    cancelAutoApply();
    store.lastApiError = null;
    store.appliedFilter = createEmptyFilter();
    store.draftFilter = createEmptyFilter();
    store.activePresetId = null;
    store.isApplyingOnPage = false;
    saveStorage();

    window.dispatchEvent(
      new CustomEvent("ae-qf-apply", {
        detail: {
          active: false,
          searchFilters: null,
          skipRefresh: false
        }
      })
    );
    renderBar();
  }

  function toggleFavorite(kind, value) {
    const v = (value || "").trim();
    if (!v) return;
    const key = kind === "workflow" ? "favoriteWorkflows" : "favoriteAgents";
    const list = store[key];
    const idx = list.indexOf(v);
    if (idx === -1) {
      store[key] = [...list, v].sort((a, b) => a.localeCompare(b));
      if (kind === "agent") {
        store.hiddenAgents = store.hiddenAgents.filter((x) => x !== v);
      }
    } else {
      store[key] = list.filter((x) => x !== v);
    }
    saveStorage();
    renderBar();
  }

  function toggleHideAgent(agentName) {
    const v = (agentName || "").trim();
    if (!v) return;
    const isHidden = store.hiddenAgents.includes(v);
    if (isHidden) {
      store.hiddenAgents = store.hiddenAgents.filter((x) => x !== v);
    } else {
      store.hiddenAgents = [...store.hiddenAgents, v].sort((a, b) =>
        a.localeCompare(b)
      );
      store.favoriteAgents = store.favoriteAgents.filter((x) => x !== v);
    }
    saveStorage();
    renderBar();
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function buildComboBox({
    label,
    placeholder,
    value,
    appliedValue,
    exactMatch,
    appliedExact,
    onToggleExact,
    items,
    favorites,
    onChange,
    onSelect,
    onToggleFav,
    onSubmit,
    onCommitIfChanged
  }) {
    const field = el("div", "ae-qf-field");
    const top = el("div", "ae-qf-field-top");
    top.appendChild(el("span", "ae-qf-field-label", label));
    if (typeof onToggleExact === "function") {
      const modeBtn = el(
        "button",
        `ae-qf-mode-badge${exactMatch ? " is-exact" : ""}`,
        exactMatch ? "Exato (=)" : "Contém (~)"
      );
      modeBtn.type = "button";
      modeBtn.title = exactMatch
        ? "Busca apenas pelo nome exato. Clique para mudar para Contém (~)"
        : "Busca qualquer workflow que contenha o texto. Clique para mudar para Exato (=)";
      modeBtn.addEventListener("mousedown", (e) => e.preventDefault());
      modeBtn.addEventListener("click", () => onToggleExact());
      top.appendChild(modeBtn);
    }
    field.appendChild(top);

    const combo = el("div", "ae-qf-combo");
    const input = el("input", "ae-qf-input");
    input.type = "text";
    input.placeholder = placeholder;
    input.value = value;

    const actions = el("div", "ae-qf-combo-actions");
    const isFav = Boolean(value.trim() && favorites.includes(value.trim()));
    const favBtn = el(
      "button",
      `ae-qf-icon-btn${isFav ? " is-fav" : ""}`,
      isFav ? "★" : "☆"
    );
    favBtn.type = "button";
    favBtn.title = isFav ? "Remover dos favoritos" : "Fixar nos favoritos";
    favBtn.style.display = value.trim() ? "inline-flex" : "none";
    favBtn.addEventListener("mousedown", (e) => e.preventDefault());
    favBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      onToggleFav(input.value);
    });

    const clearBtn = el("button", "ae-qf-icon-btn", "×");
    clearBtn.type = "button";
    clearBtn.title = "Limpar campo";
    clearBtn.style.display = value ? "inline-flex" : "none";
    clearBtn.addEventListener("mousedown", (e) => e.preventDefault());
    clearBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      input.value = "";
      clearBtn.style.display = "none";
      onSelect("");
    });

    const searchBtn = el("button", "ae-qf-icon-btn", "🔍");
    searchBtn.type = "button";
    searchBtn.title = "Buscar (Enter)";
    searchBtn.addEventListener("mousedown", (e) => e.preventDefault());
    searchBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      dropdown.classList.remove("is-open");
      onSubmit();
    });

    actions.appendChild(favBtn);
    actions.appendChild(clearBtn);
    actions.appendChild(searchBtn);
    combo.appendChild(input);
    combo.appendChild(actions);
    field.appendChild(combo);

    const dropdown = el("div", "ae-qf-dropdown");
    field.appendChild(dropdown);

    function renderDropdown(query) {
      dropdown.textContent = "";
      const q = (query || "").trim().toLowerCase();
      const allSorted = [
        ...favorites.filter((f) => f.toLowerCase().includes(q)),
        ...items.filter(
          (item) => !favorites.includes(item) && item.toLowerCase().includes(q)
        )
      ].slice(0, 60);

      if (!allSorted.length) {
        dropdown.appendChild(
          el(
            "div",
            "ae-qf-dropdown-empty",
            items.length ? "Nenhum item encontrado" : "Digite para filtrar (lista carrega da página)"
          )
        );
        return;
      }

      for (const name of allSorted) {
        const row = el("div", "ae-qf-dropdown-item");
        const favFlag = favorites.includes(name);
        const nameSpan = el("span", "ae-qf-dropdown-name", name);
        nameSpan.title = name;

        const rowStar = el(
          "button",
          `ae-qf-icon-btn${favFlag ? " is-fav" : ""}`,
          favFlag ? "★" : "☆"
        );
        rowStar.type = "button";
        rowStar.title = favFlag ? "Remover favorito" : "Fixar favorito";
        rowStar.addEventListener("mousedown", (e) => {
          e.preventDefault();
          e.stopPropagation();
          onToggleFav(name);
        });

        row.addEventListener("mousedown", (e) => {
          e.preventDefault();
          input.value = name;
          dropdown.classList.remove("is-open");
          onSelect(name);
        });

        row.appendChild(nameSpan);
        row.appendChild(rowStar);
        dropdown.appendChild(row);
      }
    }

    input.addEventListener("focus", () => {
      window.dispatchEvent(new CustomEvent("ae-qf-fetch-catalogs"));
      renderDropdown(input.value);
      dropdown.classList.add("is-open");
    });

    input.addEventListener("input", () => {
      clearBtn.style.display = input.value ? "inline-flex" : "none";
      const hasText = Boolean(input.value.trim());
      const curFav = Boolean(
        hasText && favorites.includes(input.value.trim())
      );
      favBtn.style.display = hasText ? "inline-flex" : "none";
      favBtn.textContent = curFav ? "★" : "☆";
      favBtn.classList.toggle("is-fav", curFav);
      onChange(input.value);
      renderDropdown(input.value);
      dropdown.classList.add("is-open");
    });

    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault();
        dropdown.classList.remove("is-open");
        onSubmit();
      } else if (e.key === "Escape") {
        dropdown.classList.remove("is-open");
      }
    });

    input.addEventListener("blur", () => {
      setTimeout(() => {
        dropdown.classList.remove("is-open");
        if (!input.isConnected) return;
        if (onCommitIfChanged) onCommitIfChanged();
      }, 160);
    });

    if (favorites.length) {
      const favRow = el("div", "ae-qf-fav-row");
      for (const fav of favorites.slice(0, 12)) {
        const isPillSelected =
          (appliedValue !== undefined ? appliedValue : value).trim() === fav &&
          value.trim() === fav &&
          (appliedExact === undefined || Boolean(appliedExact));
        const pillWrap = el(
          "div",
          `ae-qf-fav-pill${isPillSelected ? " is-selected" : ""}`
        );
        const pillBtn = el("button", "ae-qf-fav-pill-btn", `★ ${fav}`);
        pillBtn.type = "button";
        pillBtn.title = fav;
        pillBtn.addEventListener("mousedown", (e) => e.preventDefault());
        pillBtn.addEventListener("click", () => {
          const next = isPillSelected ? "" : fav;
          onSelect(next);
        });

        const rmBtn = el("button", "ae-qf-fav-pill-rm", "×");
        rmBtn.type = "button";
        rmBtn.title = `Remover "${fav}" dos favoritos`;
        rmBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          onToggleFav(fav);
        });

        pillWrap.appendChild(pillBtn);
        pillWrap.appendChild(rmBtn);
        favRow.appendChild(pillWrap);
      }
      field.appendChild(favRow);
    }

    return field;
  }

  function updateStatusIndicator(isPending = false) {
    const hasActive =
      store.isApplyingOnPage && hasAnyFilterValue(store.appliedFilter);
    const dot = document.getElementById("ae-qf-brand-dot");
    if (dot) {
      dot.className = `ae-qf-brand-dot${
        isPending ? " is-dirty" : hasActive ? " is-active" : ""
      }`;
      dot.title = isPending
        ? "Aplicando filtro..."
        : hasActive
        ? "Filtro rápido ativo na tabela"
        : "Sem filtro rápido ativo";
    }
  }

  function formatTotalBadgeText() {
    if (store.totalRecordsLoading) return "Total: ...";
    if (typeof store.totalRecords === "number") {
      return `Total: ${store.totalRecords.toLocaleString("pt-BR")}`;
    }
    return "Total: —";
  }

  function updateTotalBadge() {
    const badge = document.getElementById("ae-qf-total-badge");
    if (!badge) return;
    const hasActive =
      store.isApplyingOnPage && hasAnyFilterValue(store.appliedFilter);
    badge.className = `ae-qf-total-badge${
      store.totalRecordsLoading
        ? " is-loading"
        : hasActive && typeof store.totalRecords === "number"
        ? " is-filtered"
        : ""
    }`;
    badge.textContent = formatTotalBadgeText();
  }

  function renderBar() {
    const bar = document.getElementById("ae-qf-bar");
    if (!bar) return;

    bar.classList.toggle("ae-qf-bar-collapsed", store.collapsed);
    bar.textContent = "";

    const isPending = Boolean(autoApplyTimer);
    const hasActive = store.isApplyingOnPage && hasAnyFilterValue(store.appliedFilter);

    // Header
    const header = el("div", "ae-qf-header");
    header.title = store.collapsed
      ? "Clique na barra superior para expandir"
      : "Clique na barra superior para recolher";
    header.addEventListener("click", (e) => {
      const target = e.target;
      if (
        target instanceof Element &&
        target.closest(
          "button, input, select, textarea, a, .ae-qf-chip, .ae-qf-save-inline"
        )
      ) {
        return;
      }
      store.collapsed = !store.collapsed;
      saveStorage();
      renderBar();
    });
    const headerLeft = el("div", "ae-qf-header-left");

    const brand = el("div", "ae-qf-brand");
    const dot = el(
      "span",
      `ae-qf-brand-dot${isPending ? " is-dirty" : hasActive ? " is-active" : ""}`
    );
    dot.id = "ae-qf-brand-dot";
    dot.title = isPending
      ? "Aplicando filtro..."
      : hasActive
      ? "Filtro rápido ativo na tabela"
      : "Sem filtro rápido ativo";
    brand.appendChild(dot);
    brand.appendChild(el("span", null, "Quick Filter"));
    if (store.orgCode) {
      const orgBadge = el("span", "ae-qf-org-badge", store.orgCode);
      orgBadge.title = `Perfil isolado para o portal ${store.orgCode}`;
      brand.appendChild(orgBadge);
    }
    headerLeft.appendChild(brand);

    // Presets strip
    const presetsStrip = el("div", "ae-qf-presets-strip");
    for (const preset of store.presets) {
      const isSelected =
        hasActive &&
        store.activePresetId === preset.id &&
        filtersEqual(store.appliedFilter, preset.filter);
      const chip = el(
        "button",
        `ae-qf-chip ae-qf-chip-preset${isSelected ? " is-selected" : ""}`
      );
      chip.type = "button";
      const summary = summarizeFilter(cloneFilter(preset.filter));
      chip.title = isSelected
        ? `Ativo (${summary}) — clique novamente para desativar`
        : summary;
      chip.appendChild(el("span", null, preset.name));

      const rm = el("span", "ae-qf-chip-remove", "×");
      rm.title = "Excluir preset";
      rm.addEventListener("click", (e) => {
        e.stopPropagation();
        store.presets = store.presets.filter((p) => p.id !== preset.id);
        if (store.activePresetId === preset.id) store.activePresetId = null;
        saveStorage();
        renderBar();
      });
      chip.appendChild(rm);

      chip.addEventListener("click", () => {
        if (isSelected) {
          clearAllFilters();
        } else {
          applyFilterToPage(cloneFilter(preset.filter), preset.id, false);
        }
      });
      presetsStrip.appendChild(chip);
    }

    if (store.savingPresetOpen) {
      const wrap = el("div", "ae-qf-save-inline");
      const nameInput = el("input", "ae-qf-input");
      nameInput.type = "text";
      nameInput.placeholder = "Nome do preset...";
      const saveOk = el("button", "ae-qf-btn ae-qf-btn-primary", "OK");
      saveOk.type = "button";
      const saveCancel = el("button", "ae-qf-btn", "×");
      saveCancel.type = "button";

      const commitSave = () => {
        const name = nameInput.value.trim();
        if (!name || !hasAnyFilterValue(store.draftFilter)) {
          store.savingPresetOpen = false;
          renderBar();
          return;
        }
        const newPreset = {
          id: "preset-" + Date.now(),
          name,
          filter: cloneFilter(store.draftFilter)
        };
        store.presets = [...store.presets, newPreset];
        store.savingPresetOpen = false;
        store.activePresetId = newPreset.id;
        saveStorage();
        renderBar();
      };

      saveOk.addEventListener("click", commitSave);
      saveCancel.addEventListener("click", () => {
        store.savingPresetOpen = false;
        renderBar();
      });
      nameInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) {
          e.preventDefault();
          commitSave();
        } else if (e.key === "Escape") {
          store.savingPresetOpen = false;
          renderBar();
        }
      });

      wrap.appendChild(nameInput);
      wrap.appendChild(saveOk);
      wrap.appendChild(saveCancel);
      presetsStrip.appendChild(wrap);
      setTimeout(() => nameInput.focus(), 0);
    } else if (hasAnyFilterValue(store.draftFilter)) {
      const addPreset = el(
        "button",
        "ae-qf-chip ae-qf-chip-ghost",
        "★ Salvar preset"
      );
      addPreset.type = "button";
      addPreset.addEventListener("click", () => {
        store.savingPresetOpen = true;
        renderBar();
      });
      presetsStrip.appendChild(addPreset);
    }

    headerLeft.appendChild(presetsStrip);

    if (store.collapsed) {
      const summary = el(
        "span",
        "ae-qf-summary",
        summarizeFilter(store.appliedFilter)
      );
      summary.title = summary.textContent;
      headerLeft.appendChild(summary);
    }

    // Header actions
    const headerActions = el("div", "ae-qf-header-actions");

    const totalBadge = el(
      "button",
      `ae-qf-total-badge${
        store.totalRecordsLoading
          ? " is-loading"
          : hasActive && typeof store.totalRecords === "number"
          ? " is-filtered"
          : ""
      }`,
      formatTotalBadgeText()
    );
    totalBadge.type = "button";
    totalBadge.id = "ae-qf-total-badge";
    totalBadge.title =
      "Total de registros retornados pelo filtro atual (clique para atualizar)";
    totalBadge.addEventListener("click", (e) => {
      e.stopPropagation();
      window.dispatchEvent(
        new CustomEvent("ae-qf-fetch-total", {
          detail: { searchFilters: buildSearchFilters(store.appliedFilter) }
        })
      );
    });

    const clearBtn = el("button", "ae-qf-btn ae-qf-btn-danger-ghost", "Limpar tudo");
    clearBtn.type = "button";
    clearBtn.addEventListener("click", clearAllFilters);

    const toggleBtn = el(
      "button",
      "ae-qf-btn",
      store.collapsed ? "Expandir ▾" : "Recolher ▴"
    );
    toggleBtn.type = "button";
    toggleBtn.addEventListener("click", () => {
      store.collapsed = !store.collapsed;
      saveStorage();
      renderBar();
    });

    headerActions.appendChild(totalBadge);
    headerActions.appendChild(clearBtn);
    headerActions.appendChild(toggleBtn);

    header.appendChild(headerLeft);
    header.appendChild(headerActions);
    bar.appendChild(header);

    // Body
    const body = el("div", "ae-qf-body");

    // 1. Status row
    const statusRow = el("div", "ae-qf-row");
    statusRow.appendChild(el("div", "ae-qf-row-label", "Status"));
    const statusChips = el("div", "ae-qf-chips");
    const visibleStatuses = store.showMoreStatuses
      ? [...PRIMARY_STATUSES, ...SECONDARY_STATUSES]
      : PRIMARY_STATUSES;

    for (const st of visibleStatuses) {
      const selected = store.draftFilter.statuses.includes(st.key);
      const chip = el(
        "button",
        `ae-qf-chip${selected ? " is-selected" : ""}`
      );
      chip.type = "button";
      const dotSpan = el("span", "ae-qf-chip-dot");
      dotSpan.style.background = st.color;
      chip.appendChild(dotSpan);
      chip.appendChild(el("span", null, st.label));
      chip.addEventListener("click", () => {
        const list = store.draftFilter.statuses;
        store.draftFilter.statuses = selected
          ? list.filter((x) => x !== st.key)
          : [...list, st.key];
        store.activePresetId = null;
        renderBar();
        scheduleAutoApply(220);
      });
      statusChips.appendChild(chip);
    }

    const moreBtn = el(
      "button",
      "ae-qf-chip ae-qf-chip-ghost",
      store.showMoreStatuses ? "− Menos" : "+ Mais (4)"
    );
    moreBtn.type = "button";
    moreBtn.addEventListener("click", () => {
      store.showMoreStatuses = !store.showMoreStatuses;
      renderBar();
    });
    statusChips.appendChild(moreBtn);
    statusRow.appendChild(statusChips);
    body.appendChild(statusRow);

    // 2. Date row
    const dateRow = el("div", "ae-qf-row");
    dateRow.appendChild(el("div", "ae-qf-row-label", "Dia"));
    const dateChips = el("div", "ae-qf-chips");
    const datePresets = [
      { key: "today", label: "Hoje" },
      { key: "yesterday", label: "Ontem" },
      { key: "last7", label: "Últimos 7 dias" },
      { key: "last30", label: "Últimos 30 dias" }
    ];

    const resolved = resolveDateRange(
      store.draftFilter.datePreset,
      store.draftFilter.dateFrom,
      store.draftFilter.dateTo
    );

    for (const dp of datePresets) {
      const selected = store.draftFilter.datePreset === dp.key;
      const chip = el(
        "button",
        `ae-qf-chip${selected ? " is-selected" : ""}`,
        dp.label
      );
      chip.type = "button";
      chip.addEventListener("click", () => {
        if (selected) {
          store.draftFilter.datePreset = "";
          store.draftFilter.dateFrom = "";
          store.draftFilter.dateTo = "";
        } else {
          store.draftFilter.datePreset = dp.key;
          const r = resolveDateRange(dp.key, "", "");
          store.draftFilter.dateFrom = r.from;
          store.draftFilter.dateTo = r.to;
        }
        store.activePresetId = null;
        renderBar();
        scheduleAutoApply(220);
      });
      dateChips.appendChild(chip);
    }

    const datesGroup = el("div", "ae-qf-dates-group");
    const fromWrap = el("label", "ae-qf-date-wrap");
    fromWrap.appendChild(el("span", null, "De:"));
    const fromInput = el("input", "ae-qf-input");
    fromInput.type = "date";
    fromInput.value = resolved.from;
    fromInput.addEventListener("change", () => {
      store.draftFilter.datePreset = "";
      store.draftFilter.dateFrom = fromInput.value;
      store.activePresetId = null;
      renderBar();
      scheduleAutoApply(150);
    });
    fromWrap.appendChild(fromInput);

    const toWrap = el("label", "ae-qf-date-wrap");
    toWrap.appendChild(el("span", null, "Até:"));
    const toInput = el("input", "ae-qf-input");
    toInput.type = "date";
    toInput.value = resolved.to;
    toInput.addEventListener("change", () => {
      store.draftFilter.datePreset = "";
      store.draftFilter.dateTo = toInput.value;
      store.activePresetId = null;
      renderBar();
      scheduleAutoApply(150);
    });
    toWrap.appendChild(toInput);

    datesGroup.appendChild(fromWrap);
    datesGroup.appendChild(toWrap);

    if (resolved.from || resolved.to) {
      const clearDateBtn = el("button", "ae-qf-icon-btn", "×");
      clearDateBtn.type = "button";
      clearDateBtn.title = "Limpar data";
      clearDateBtn.addEventListener("click", () => {
        store.draftFilter.datePreset = "";
        store.draftFilter.dateFrom = "";
        store.draftFilter.dateTo = "";
        store.activePresetId = null;
        renderBar();
        scheduleAutoApply(150);
      });
      datesGroup.appendChild(clearDateBtn);
    }

    dateChips.appendChild(datesGroup);
    dateRow.appendChild(dateChips);
    body.appendChild(dateRow);

    // 3. Agent chips row
    const agentRow = el("div", "ae-qf-row");
    agentRow.appendChild(el("div", "ae-qf-row-label", "Agent"));
    const agentChips = el("div", "ae-qf-chips");

    const allAgents = [...new Set([
      ...store.favoriteAgents,
      ...store.draftFilter.agents,
      ...store.knownAgents
    ])].sort((a, b) => {
      const ah = store.hiddenAgents.includes(a) ? 1 : 0;
      const bh = store.hiddenAgents.includes(b) ? 1 : 0;
      if (ah !== bh) return ah - bh;
      const af = store.favoriteAgents.includes(a) ? 0 : 1;
      const bf = store.favoriteAgents.includes(b) ? 0 : 1;
      if (af !== bf) return af - bf;
      return a.localeCompare(b);
    });

    if (!allAgents.length) {
      agentChips.appendChild(
        el("span", "ae-qf-muted-hint", "Carregando agents...")
      );
      const reloadAgBtn = el("button", "ae-qf-chip ae-qf-chip-ghost", "↻ Atualizar");
      reloadAgBtn.type = "button";
      reloadAgBtn.addEventListener("click", () => {
        window.dispatchEvent(new CustomEvent("ae-qf-fetch-catalogs"));
      });
      agentChips.appendChild(reloadAgBtn);
    } else {
      const AGENT_LIMIT = 10;
      const nonHiddenAgents = allAgents.filter(
        (ag) => !store.hiddenAgents.includes(ag)
      );
      const visibleAgents = store.showMoreAgents
        ? allAgents
        : allAgents.filter((ag) => {
            if (store.draftFilter.agents.includes(ag)) return true;
            if (store.hiddenAgents.includes(ag)) return false;
            return nonHiddenAgents.indexOf(ag) < AGENT_LIMIT;
          });

      for (const ag of visibleAgents) {
        const selected = store.draftFilter.agents.includes(ag);
        const isFavAg = store.favoriteAgents.includes(ag);
        const isHiddenAg = store.hiddenAgents.includes(ag);
        const chip = el(
          "button",
          `ae-qf-chip${selected ? " is-selected" : ""}${
            isFavAg ? " is-fav-chip" : ""
          }${isHiddenAg ? " is-hidden-agent" : ""}`
        );
        chip.type = "button";
        chip.title = isHiddenAg ? `${ag} (oculto — clique em ↩ para reexibir)` : ag;
        chip.appendChild(el("span", null, ag));

        const star = el(
          "span",
          `ae-qf-chip-star${isFavAg ? " is-fav" : ""}`,
          isFavAg ? "★" : "☆"
        );
        star.title = isFavAg
          ? "Favorito fixado no topo — clique para remover"
          : "Fixar agent como favorito no topo";
        star.addEventListener("click", (e) => {
          e.stopPropagation();
          toggleFavorite("agent", ag);
        });
        chip.appendChild(star);

        const hideBtn = el(
          "span",
          "ae-qf-chip-hide",
          isHiddenAg ? "↩" : "−"
        );
        hideBtn.title = isHiddenAg
          ? "Reexibir agent nos botões principais"
          : "Ocultar agent (mover para + Mais)";
        hideBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          toggleHideAgent(ag);
        });
        chip.appendChild(hideBtn);

        chip.addEventListener("click", () => {
          const list = store.draftFilter.agents;
          store.draftFilter.agents = selected
            ? list.filter((x) => x !== ag)
            : [...list, ag];
          store.activePresetId = null;
          renderBar();
          scheduleAutoApply(220);
        });
        agentChips.appendChild(chip);
      }

      if (allAgents.length > visibleAgents.length || store.showMoreAgents) {
        const hiddenCount = Math.max(0, allAgents.length - visibleAgents.length);
        const moreAgBtn = el(
          "button",
          "ae-qf-chip ae-qf-chip-ghost",
          store.showMoreAgents ? "− Menos" : `+ Mais (${hiddenCount})`
        );
        moreAgBtn.type = "button";
        moreAgBtn.addEventListener("click", () => {
          store.showMoreAgents = !store.showMoreAgents;
          renderBar();
        });
        agentChips.appendChild(moreAgBtn);
      }
    }

    agentRow.appendChild(agentChips);
    body.appendChild(agentRow);

    // 4. Workflow + ID/Attribute row
    const fieldsRow = el("div", "ae-qf-row");
    fieldsRow.appendChild(el("div", "ae-qf-row-label", "Campos"));
    const grid = el("div", "ae-qf-fields-grid");

    grid.appendChild(
      buildComboBox({
        label: "Workflow Name (Enter ou 🔍)",
        placeholder: "Digite o workflow e aperte Enter...",
        value: store.draftFilter.workflow,
        appliedValue: store.appliedFilter.workflow,
        exactMatch: store.draftFilter.workflowExact,
        appliedExact: store.appliedFilter.workflowExact,
        onToggleExact: () => {
          store.draftFilter.workflowExact = !store.draftFilter.workflowExact;
          store.activePresetId = null;
          if (store.draftFilter.workflow.trim()) {
            applyFilterToPage(store.draftFilter, null, false);
          } else {
            renderBar();
          }
        },
        items: store.knownWorkflows,
        favorites: store.favoriteWorkflows,
        onChange: (val) => {
          store.draftFilter.workflow = val;
          store.draftFilter.workflowExact = false;
          store.activePresetId = null;
        },
        onSelect: (val) => {
          store.draftFilter.workflow = val;
          store.draftFilter.workflowExact = Boolean(val && val.trim());
          store.activePresetId = null;
          applyFilterToPage(store.draftFilter, null, false);
        },
        onToggleFav: (val) => toggleFavorite("workflow", val),
        onSubmit: () => applyFilterToPage(store.draftFilter, null, false),
        onCommitIfChanged: () => {
          if (
            store.draftFilter.workflow.trim() !==
            store.appliedFilter.workflow.trim()
          ) {
            applyFilterToPage(store.draftFilter, null, false);
          }
        }
      })
    );

    const extraFieldBox = el("div", "ae-qf-field");
    const extraTop = el("div", "ae-qf-field-top");
    extraTop.appendChild(
      el("span", "ae-qf-field-label", "Request ID / Parâmetro (Enter ou 🔍)")
    );
    extraFieldBox.appendChild(extraTop);

    const extraGroup = el("div", "ae-qf-extra-group");
    const extraSelect = el("select", "ae-qf-select");
    for (const opt of EXTRA_FIELDS) {
      const o = el("option", null, opt.label);
      o.value = opt.key;
      if (opt.key === store.draftFilter.extraField) o.selected = true;
      extraSelect.appendChild(o);
    }
    extraSelect.addEventListener("change", () => {
      store.draftFilter.extraField = extraSelect.value;
      store.activePresetId = null;
      renderBar();
      if (store.draftFilter.extraValue.trim()) {
        scheduleAutoApply(150);
      }
    });

    const extraCombo = el("div", "ae-qf-combo");
    const extraInput = el("input", "ae-qf-input");
    extraInput.type = "text";
    extraInput.placeholder =
      store.draftFilter.extraField === "id" ||
      store.draftFilter.extraField === "rootRequestId"
        ? "Ex: 12345 ou 123, 456"
        : "Texto / valor...";
    extraInput.value = store.draftFilter.extraValue;

    const extraActions = el("div", "ae-qf-combo-actions");
    const extraClearBtn = el("button", "ae-qf-icon-btn", "×");
    extraClearBtn.type = "button";
    extraClearBtn.title = "Limpar campo";
    extraClearBtn.style.display = extraInput.value ? "inline-flex" : "none";
    extraClearBtn.addEventListener("mousedown", (e) => e.preventDefault());
    extraClearBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      extraInput.value = "";
      store.draftFilter.extraValue = "";
      store.activePresetId = null;
      extraClearBtn.style.display = "none";
      applyFilterToPage(store.draftFilter, null, false);
    });

    const extraSearchBtn = el("button", "ae-qf-icon-btn", "🔍");
    extraSearchBtn.type = "button";
    extraSearchBtn.title = "Buscar (Enter)";
    extraSearchBtn.addEventListener("mousedown", (e) => e.preventDefault());
    extraSearchBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      applyFilterToPage(store.draftFilter, null, false);
    });

    extraActions.appendChild(extraClearBtn);
    extraActions.appendChild(extraSearchBtn);
    extraCombo.appendChild(extraInput);
    extraCombo.appendChild(extraActions);

    extraInput.addEventListener("input", () => {
      store.draftFilter.extraValue = extraInput.value;
      store.activePresetId = null;
      extraClearBtn.style.display = extraInput.value ? "inline-flex" : "none";
    });
    extraInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault();
        applyFilterToPage(store.draftFilter, null, false);
      }
    });
    extraInput.addEventListener("blur", () => {
      setTimeout(() => {
        if (!extraInput.isConnected) return;
        if (
          store.draftFilter.extraValue.trim() !==
          store.appliedFilter.extraValue.trim()
        ) {
          applyFilterToPage(store.draftFilter, null, false);
        }
      }, 160);
    });

    extraGroup.appendChild(extraSelect);
    extraGroup.appendChild(extraCombo);
    extraFieldBox.appendChild(extraGroup);
    grid.appendChild(extraFieldBox);

    fieldsRow.appendChild(grid);
    body.appendChild(fieldsRow);

    if (store.lastApiError) {
      const errBox = el("div", "ae-qf-error-banner");
      errBox.appendChild(
        el(
          "span",
          null,
          `Erro da API (${store.lastApiError.status}): ${store.lastApiError.summary}`
        )
      );
      const dismissErr = el("button", "ae-qf-icon-btn", "×");
      dismissErr.type = "button";
      dismissErr.addEventListener("click", () => {
        store.lastApiError = null;
        renderBar();
      });
      errBox.appendChild(dismissErr);
      body.appendChild(errBox);
    }

    bar.appendChild(body);
  }

  function isRequestsPage() {
    const hash = (location.hash || "").toLowerCase();
    return (
      (hash === "#/requests" ||
        hash.startsWith("#/requests/list") ||
        hash.startsWith("#/requests?")) &&
      !hash.includes("monitoring")
    );
  }

  function syncMount() {
    const existing = document.getElementById("ae-qf-bar");

    if (!isRequestsPage()) {
      if (existing) existing.remove();
      store.autoAppliedThisMount = false;
      return;
    }

    const anchor = document.querySelector("ng-component .top-margin-lg");
    const hasAdvSearch = Boolean(document.querySelector("ng-component adv-search"));
    if (!anchor || !hasAdvSearch) return;

    if (!existing) {
      const bar = el("div");
      bar.id = "ae-qf-bar";
      anchor.parentNode.insertBefore(bar, anchor);
      renderBar();
      window.dispatchEvent(new CustomEvent("ae-qf-request-scope"));
    }
  }

  // Listen to portal scope, catalog data & native yield events from page_bridge.js
  window.addEventListener("ae-qf-scope-changed", (e) => {
    const detail = e.detail || {};
    if (!detail.scopeKey && !detail.orgCode) {
      cancelAutoApply();
      store.scopeKey = null;
      store.orgCode = null;
      resetProfileStore();
      if (document.getElementById("ae-qf-bar")) renderBar();
      return;
    }
    const valid = sanitizeOrgScope(detail.scopeKey, detail.orgCode);
    if (!valid) return;
    if (valid.scopeKey !== store.scopeKey || !store.profileLoaded) {
      loadProfileForScope(valid.scopeKey, valid.orgCode);
    }
  });

  window.addEventListener("ae-qf-catalog-items", (e) => {
    const detail = e.detail || {};
    if (!store.scopeKey) return;
    if (
      typeof detail.scopeKey !== "string" ||
      detail.scopeKey !== store.scopeKey
    ) {
      return;
    }
    const wfMerged = mergeUnique(store.knownWorkflows, detail.workflows, 250);
    const agMerged = mergeUnique(store.knownAgents, detail.agents, 150);
    if (wfMerged.changed || agMerged.changed) {
      store.knownWorkflows = wfMerged.list;
      store.knownAgents = agMerged.list;
      saveStorage();
      if (
        document.getElementById("ae-qf-bar") &&
        !document.querySelector("#ae-qf-bar input:focus")
      ) {
        renderBar();
      }
    }
  });

  window.addEventListener("ae-qf-session-ready", () => {
    window.dispatchEvent(new CustomEvent("ae-qf-fetch-catalogs"));
    if (isRequestsPage()) {
      window.dispatchEvent(
        new CustomEvent("ae-qf-fetch-total", {
          detail: { searchFilters: buildSearchFilters(store.appliedFilter) }
        })
      );
    }
  });

  window.addEventListener("ae-qf-total-records", (e) => {
    const detail = e.detail || {};
    if (detail.scopeKey && store.scopeKey && detail.scopeKey !== store.scopeKey) {
      return;
    }
    store.totalRecordsLoading = Boolean(detail.loading);
    if (!store.totalRecordsLoading) {
      store.totalRecords =
        typeof detail.total === "number" && Number.isFinite(detail.total)
          ? detail.total
          : null;
    }
    updateTotalBadge();
  });

  window.addEventListener("ae-qf-native-yield", () => {
    cancelAutoApply();
    store.isApplyingOnPage = false;
    store.activePresetId = null;
    store.lastApiError = null;
    store.totalRecords = null;
    store.totalRecordsLoading = false;
    store.appliedFilter = createEmptyFilter();
    store.draftFilter = createEmptyFilter();
    saveStorage();
    renderBar();
  });

  window.addEventListener("ae-qf-api-error", (e) => {
    const detail = e.detail || {};
    const rawResp =
      typeof detail.response === "string" ? detail.response.slice(0, 400) : "";
    let msg = rawResp || "Erro ao consultar API";
    try {
      const parsed = JSON.parse(rawResp);
      if (typeof parsed?.message === "string" && parsed.message.trim()) {
        msg = parsed.message.slice(0, 300);
      }
    } catch {
      // Keep raw response snippet
    }
    const statusNum =
      typeof detail.status === "number" && Number.isInteger(detail.status)
        ? detail.status
        : 500;
    store.lastApiError = {
      status: statusNum,
      summary: msg.slice(0, 300)
    };
    if (
      document.getElementById("ae-qf-bar") &&
      !document.querySelector("#ae-qf-bar input:focus")
    ) {
      renderBar();
    }
  });

  let syncScheduled = false;
  function scheduleSync() {
    if (syncScheduled) return;
    syncScheduled = true;
    requestAnimationFrame(() => {
      syncScheduled = false;
      if (store.loaded) syncMount();
    });
  }

  async function init() {
    await loadGlobalPrefs();
    syncMount();
    if (chrome?.storage?.onChanged?.addListener) {
      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName !== "local" || !store.scopeKey) return;
        const change = changes[PROFILE_PREFIX + store.scopeKey];
        if (!change) return;
        const nv = change.newValue;
        if (!nv) {
          store.presets = createDefaultPresets();
          store.favoriteWorkflows = [];
          store.favoriteAgents = [];
          store.hiddenAgents = [];
          store.activePresetId = null;
          store.appliedFilter = createEmptyFilter();
          store.draftFilter = createEmptyFilter();
          store.isApplyingOnPage = false;
          if (isRequestsPage()) {
            window.dispatchEvent(
              new CustomEvent("ae-qf-apply", {
                detail: { active: false, searchFilters: null, skipRefresh: false }
              })
            );
            renderBar();
          }
          return;
        }
        if (nv.lastFilter === null && hasAnyFilterValue(store.appliedFilter)) {
          cancelAutoApply();
          store.lastApiError = null;
          store.appliedFilter = createEmptyFilter();
          store.draftFilter = createEmptyFilter();
          store.activePresetId = null;
          store.isApplyingOnPage = false;
          if (isRequestsPage()) {
            window.dispatchEvent(
              new CustomEvent("ae-qf-apply", {
                detail: { active: false, searchFilters: null, skipRefresh: false }
              })
            );
            renderBar();
          }
        }
      });
    }
    window.addEventListener("hashchange", scheduleSync);
    window.addEventListener("popstate", scheduleSync);
    const observer = new MutationObserver(scheduleSync);
    observer.observe(document.body, { childList: true, subtree: true });
  }

  init();
})();
