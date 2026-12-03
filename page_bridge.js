(() => {
  if (window.__AE_QF_BRIDGE_INSTALLED__) return;
  window.__AE_QF_BRIDGE_INSTALLED__ = true;

  const state = {
    active: false,
    searchFilters: null,
    forceNullUntil: 0,
    sessionToken: null,
    baseUrl: "/aeengine/rest",
    orgCode: null,
    scopeKey: null,
    programmaticTrigger: false,
    catalogFetchedAt: 0,
    totalFetchController: null,
    totalFetchSeq: 0
  };

  function emit(name, detail) {
    window.dispatchEvent(new CustomEvent(name, { detail }));
  }

  function setOrgCode(rawOrg) {
    const org = String(rawOrg || "").trim().toUpperCase();
    if (!org || org === "ALL") return;
    const nextScope = `org:${org}`;
    if (state.orgCode !== org || state.scopeKey !== nextScope) {
      state.orgCode = org;
      state.scopeKey = nextScope;
      state.catalogFetchedAt = 0;
      emit("ae-qf-scope-changed", {
        scopeKey: state.scopeKey,
        orgCode: state.orgCode
      });
    }
  }

  function resetSessionScope() {
    state.active = false;
    state.searchFilters = null;
    state.forceNullUntil = 0;
    state.orgCode = null;
    state.scopeKey = null;
    state.catalogFetchedAt = 0;
    if (state.totalFetchController) {
      try {
        state.totalFetchController.abort();
      } catch {}
      state.totalFetchController = null;
    }
    state.totalFetchSeq += 1;
    emit("ae-qf-scope-changed", { scopeKey: null, orgCode: null });
  }

  function getPageOrigin() {
    return typeof window.location?.origin === "string" &&
      window.location.origin !== "null"
      ? window.location.origin
      : "https://ondemand.automationedge.com";
  }

  function resolveSameOriginUrl(url) {
    if (!url || typeof url !== "string") return null;
    try {
      const origin = getPageOrigin();
      const parsed = new URL(url, origin);
      if (
        (parsed.protocol === "https:" || parsed.protocol === "http:") &&
        parsed.origin === origin
      ) {
        return parsed;
      }
    } catch {
      // Invalid URL
    }
    return null;
  }

  function extractBaseAndOrg(url) {
    const parsed = resolveSameOriginUrl(url);
    if (!parsed) return null;
    const pathname = parsed.pathname || "";
    const restIdx = pathname.indexOf("/aeengine/rest");
    if (restIdx !== -1) {
      const candidateBase =
        parsed.origin + pathname.slice(0, restIdx + "/aeengine/rest".length);
      if (resolveSameOriginUrl(candidateBase)) {
        state.baseUrl = candidateBase;
      }
    }
    const tenantMatch = pathname.match(/\/tenants\/([^/?#]+)\//);
    if (tenantMatch && tenantMatch[1] && tenantMatch[1].toLowerCase() !== "all") {
      setOrgCode(tenantMatch[1]);
      return tenantMatch[1];
    }
    const agentMatch = pathname.match(/\/aeengine\/rest\/([^/?#]+)\/(?:monitoring\/)?agents/);
    if (agentMatch && agentMatch[1] && agentMatch[1].toLowerCase() !== "tenants") {
      setOrgCode(agentMatch[1]);
      return agentMatch[1];
    }
    return null;
  }

  function isTargetSearchEndpoint(url) {
    const parsed = resolveSameOriginUrl(url);
    if (!parsed) return false;
    const path = parsed.pathname;
    return (
      path.endsWith("/workflowinstances") ||
      path.endsWith("/workflowinstances/totalrecords") ||
      path.endsWith("/workflowinstances/download")
    );
  }

  function clearNativeLocalStorage() {
    try {
      const keys = Object.keys(localStorage).filter((k) =>
        k.startsWith("requestSearchFilters-")
      );
      for (const k of keys) {
        localStorage.removeItem(k);
      }
    } catch {
      // Ignore storage errors
    }
  }

  function findNativeAdvClearButton() {
    if (typeof document.querySelectorAll !== "function") return null;
    const buttons = document.querySelectorAll(
      'adv-search button[data-testid="-adv-search-clear"], adv-search button[data-testid="-adv-search-clear-panel"], adv-search button'
    );
    for (const btn of buttons) {
      if (
        btn.getAttribute?.("data-testid")?.includes("adv-search-clear") ||
        btn.querySelector?.("i.fa-times, .fa-times")
      ) {
        return btn;
      }
    }
    return null;
  }

  function clearNativeUiIfNeeded() {
    state.programmaticTrigger = true;
    try {
      const advClear = findNativeAdvClearButton();
      if (advClear) {
        advClear.click();
        return true;
      }
      if (typeof document.querySelectorAll === "function") {
        const pills = document.querySelectorAll(".status-item.bg-success-subtle");
        if (pills.length) {
          pills[0].dispatchEvent(new MouseEvent("mouseenter", { bubbles: true }));
          pills[0].click();
          return true;
        }
      }
      return false;
    } finally {
      setTimeout(() => {
        state.programmaticTrigger = false;
      }, 60);
    }
  }

  function collectCatalogFromInstances(jsonText) {
    try {
      const parsed = JSON.parse(jsonText);
      const rows = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.data)
        ? parsed.data
        : [];
      if (!rows.length) return;
      const fallbackOrg =
        rows[0]?.orgCode ||
        rows[0]?.tenantCode ||
        rows[0]?.workflowConfiguration?.orgCode;
      if (!state.orgCode && fallbackOrg) {
        setOrgCode(fallbackOrg);
      }
      const workflows = new Set();
      const agents = new Set();
      for (const row of rows) {
        const wfName = row?.workflowConfiguration?.name || row?.workflowName;
        if (wfName && typeof wfName === "string") workflows.add(wfName.trim());
        const agName = row?.agentName || row?.agent?.agentName;
        if (agName && typeof agName === "string") agents.add(agName.trim());
      }
      if (workflows.size || agents.size) {
        emit("ae-qf-catalog-items", {
          scopeKey: state.scopeKey,
          workflows: [...workflows],
          agents: [...agents]
        });
      }
    } catch {
      // Non-JSON or unexpected shape
    }
  }

  // Intercept XMLHttpRequest so we capture session token and override search payload natively
  const origOpen = XMLHttpRequest.prototype.open;
  const origSetHeader = XMLHttpRequest.prototype.setRequestHeader;
  const origSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (method, url) {
    const urlStr = String(url || "");
    const parsed = resolveSameOriginUrl(urlStr);
    this.__aeQf = {
      method: String(method || "GET").toUpperCase(),
      url: urlStr,
      pathname: parsed ? parsed.pathname : "",
      sameOrigin: Boolean(parsed),
      orgFromUrl: extractBaseAndOrg(urlStr)
    };
    return origOpen.apply(this, arguments);
  };

  XMLHttpRequest.prototype.setRequestHeader = function (name, value) {
    if (
      this.__aeQf?.sameOrigin &&
      typeof name === "string" &&
      name.toLowerCase() === "x-session-token" &&
      value
    ) {
      const nextTok = String(value);
      if (state.sessionToken && state.sessionToken !== nextTok) {
        resetSessionScope();
        if (this.__aeQf?.orgFromUrl) {
          setOrgCode(this.__aeQf.orgFromUrl);
        }
      }
      const isNewSession = state.sessionToken !== nextTok;
      state.sessionToken = nextTok;
      if (isNewSession) {
        emit("ae-qf-session-ready", { hasToken: true });
      }
    }
    return origSetHeader.apply(this, arguments);
  };

  XMLHttpRequest.prototype.send = function (body) {
    const info = this.__aeQf;
    let outgoingBody = body;
    const cleanPath = info?.sameOrigin ? info.pathname : "";

    if (info?.sameOrigin && cleanPath.endsWith("/logout")) {
      state.sessionToken = null;
      resetSessionScope();
    }

    if (info?.sameOrigin && cleanPath.endsWith("/authenticate")) {
      this.addEventListener("load", () => {
        if (this.status >= 200 && this.status < 300 && this.responseText) {
          try {
            const data = JSON.parse(this.responseText);
            if (data?.orgCode) setOrgCode(data.orgCode);
          } catch {
            // Ignore non-JSON authenticate response
          }
        }
      });
    }

    if (info?.sameOrigin && info.method === "POST" && isTargetSearchEndpoint(info.url)) {
      if (state.active) {
        outgoingBody = JSON.stringify({ searchFilters: state.searchFilters });
        setTimeout(() => clearNativeLocalStorage(), 0);
      } else if (Date.now() < state.forceNullUntil) {
        outgoingBody = JSON.stringify({ searchFilters: null });
        setTimeout(() => clearNativeLocalStorage(), 0);
      }
    }

    if (info?.sameOrigin && cleanPath.endsWith("/workflowinstances/totalrecords")) {
      this.addEventListener("load", () => {
        if (this.status >= 200 && this.status < 300) {
          const total = parseTotalRecords(this.responseText);
          if (total !== null) {
            emit("ae-qf-total-records", {
              total,
              loading: false,
              scopeKey: state.scopeKey
            });
          }
        }
      });
    }

    if (info?.sameOrigin && cleanPath.endsWith("/workflowinstances")) {
      this.addEventListener("load", () => {
        if (this.status >= 200 && this.status < 300 && this.responseText) {
          collectCatalogFromInstances(this.responseText);
        } else if (this.status === 401 || this.status === 403) {
          if (this.status === 401) {
            state.sessionToken = null;
            state.active = false;
          }
        } else if (this.status >= 400 && state.active) {
          emit("ae-qf-api-error", {
            status: this.status,
            sent: outgoingBody,
            response: String(this.responseText || "").slice(0, 400)
          });
        }
      });
    }

    return origSend.call(this, outgoingBody);
  };

  function triggerNativeTableRefresh() {
    state.programmaticTrigger = true;
    try {
      const firstPageBtn = document.querySelector(
        'ae-pagination button[name="first-page"]:not([disabled])'
      );
      if (firstPageBtn) {
        firstPageBtn.click();
        return true;
      }

      const sizeSelect = document.querySelector(
        "ae-pagination select#pageSize2, ae-pagination select#pageSize"
      );
      if (sizeSelect) {
        sizeSelect.dispatchEvent(new Event("change", { bubbles: true }));
        return true;
      }

      const refreshBtn = document.querySelector(
        'ae-pagination button[name="refresh-btn"]'
      );
      if (refreshBtn) {
        refreshBtn.click();
        return true;
      }
      return false;
    } finally {
      setTimeout(() => {
        state.programmaticTrigger = false;
      }, 50);
    }
  }

  function parseTotalRecords(text) {
    if (text === null || text === undefined) return null;
    const trimmed = String(text).trim();
    if (!trimmed) return null;
    if (/^\d+$/.test(trimmed)) return Number(trimmed);
    try {
      const parsed = JSON.parse(trimmed);
      if (typeof parsed === "number" && Number.isFinite(parsed)) return parsed;
      if (typeof parsed?.totalRecords === "number") return parsed.totalRecords;
      if (typeof parsed?.total === "number") return parsed.total;
      if (typeof parsed?.count === "number") return parsed.count;
    } catch {
      // Non-JSON totalrecords response
    }
    return null;
  }

  async function fetchTotalRecords(searchFilters) {
    if (!state.sessionToken || typeof fetch !== "function") return;
    const targetUrl = resolveSameOriginUrl(
      `${state.baseUrl}/workflowinstances/totalrecords`
    );
    if (!targetUrl) return;
    if (state.totalFetchController) {
      try {
        state.totalFetchController.abort();
      } catch {}
      state.totalFetchController = null;
    }
    const seq = ++state.totalFetchSeq;
    const scopeAtStart = state.scopeKey;
    const ctrl =
      typeof AbortController === "function" ? new AbortController() : null;
    state.totalFetchController = ctrl;
    emit("ae-qf-total-records", {
      loading: true,
      total: null,
      scopeKey: scopeAtStart
    });

    try {
      const res = await fetch(targetUrl.toString(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-session-token": state.sessionToken
        },
        body: JSON.stringify({ searchFilters: searchFilters ?? null }),
        credentials: "same-origin",
        ...(ctrl ? { signal: ctrl.signal } : {})
      });
      if (seq !== state.totalFetchSeq || state.scopeKey !== scopeAtStart) return;
      if (!res.ok) {
        if (res.status === 401) {
          state.sessionToken = null;
          state.active = false;
        }
        emit("ae-qf-total-records", {
          loading: false,
          total: null,
          scopeKey: scopeAtStart
        });
        return;
      }
      const total = parseTotalRecords(await res.text());
      if (seq === state.totalFetchSeq && state.scopeKey === scopeAtStart) {
        emit("ae-qf-total-records", {
          loading: false,
          total,
          scopeKey: scopeAtStart
        });
      }
    } catch (err) {
      if (err?.name === "AbortError") return;
      if (seq === state.totalFetchSeq && state.scopeKey === scopeAtStart) {
        emit("ae-qf-total-records", {
          loading: false,
          total: null,
          scopeKey: scopeAtStart
        });
      }
    }
  }

  async function fetchJsonWithToken(url) {
    if (!state.sessionToken) return null;
    const targetUrl = resolveSameOriginUrl(url);
    if (!targetUrl) return null;
    const res = await fetch(targetUrl.toString(), {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "X-session-token": state.sessionToken
      },
      credentials: "same-origin"
    });
    if (!res.ok) return null;
    return res.json();
  }

  function extractNames(payload, candidateKeys) {
    const out = new Set();
    const arr = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.workflows)
      ? payload.workflows
      : Array.isArray(payload?.agents)
      ? payload.agents
      : [];
    for (const item of arr) {
      if (typeof item === "string" && item.trim()) {
        out.add(item.trim());
      } else if (item && typeof item === "object") {
        for (const k of candidateKeys) {
          const val = item[k];
          if (typeof val === "string" && val.trim()) {
            out.add(val.trim());
            break;
          }
        }
      }
    }
    return [...out];
  }

  async function fetchCatalogInto(url, candidateKeys, targetSet) {
    try {
      const data = await fetchJsonWithToken(url);
      for (const name of extractNames(data, candidateKeys)) {
        targetSet.add(name);
      }
    } catch {
      // Ignore individual catalog endpoint failures
    }
  }

  async function fetchCatalogs() {
    if (!state.sessionToken) return;
    const now = Date.now();
    if (now - state.catalogFetchedAt < 15000) return;
    state.catalogFetchedAt = now;

    const workflows = new Set();
    const agents = new Set();

    const tasks = [
      fetchCatalogInto(
        `${state.baseUrl}/agentList`,
        ["agentName", "name", "displayName"],
        agents
      ),
      fetchCatalogInto(
        `${state.baseUrl}/workflows/runtime`,
        ["workflowName", "name", "displayName"],
        workflows
      )
    ];

    if (state.orgCode) {
      const org = encodeURIComponent(state.orgCode);
      tasks.push(
        fetchCatalogInto(
          `${state.baseUrl}/tenants/${org}/workflows?active=true&excludeAssisted=false`,
          ["workflowName", "name", "displayName"],
          workflows
        )
      );
      tasks.push(
        fetchCatalogInto(
          `${state.baseUrl}/${org}/agents`,
          ["agentName", "name", "displayName"],
          agents
        )
      );
    }

    await Promise.allSettled(tasks);
    if (workflows.size || agents.size) {
      emit("ae-qf-catalog-items", {
        scopeKey: state.scopeKey,
        workflows: [...workflows],
        agents: [...agents]
      });
    }
  }

  window.addEventListener("ae-qf-apply", (e) => {
    const detail = e.detail || {};
    state.active = Boolean(detail.active);
    state.searchFilters = detail.searchFilters ?? null;
    clearNativeLocalStorage();

    if (!state.active) {
      state.forceNullUntil = Date.now() + 1500;
      if (!detail.skipRefresh) {
        const clearedNative = clearNativeUiIfNeeded();
        const triggered = clearedNative ? true : triggerNativeTableRefresh();
        emit("ae-qf-apply-ack", { triggered, active: false });
        fetchTotalRecords(null);
      }
      return;
    }

    state.forceNullUntil = 0;
    if (!detail.skipRefresh) {
      // If a native adv-search filter was stuck in the DOM, clear it first so it fires a clean doSearch intercepted by state.active
      const clearedNative = clearNativeUiIfNeeded();
      const triggered = clearedNative ? true : triggerNativeTableRefresh();
      emit("ae-qf-apply-ack", { triggered, active: state.active });
      fetchTotalRecords(state.searchFilters);
    }
  });

  window.addEventListener("ae-qf-fetch-total", (e) => {
    const detail = e.detail || {};
    const sf =
      detail.searchFilters !== undefined
        ? detail.searchFilters
        : state.active
        ? state.searchFilters
        : null;
    fetchTotalRecords(sf);
  });

  window.addEventListener("ae-qf-fetch-catalogs", () => {
    fetchCatalogs();
  });

  window.addEventListener("ae-qf-request-scope", () => {
    emit("ae-qf-scope-changed", {
      scopeKey: state.scopeKey,
      orgCode: state.orgCode
    });
  });

  // Yield when the user explicitly interacts with AutomationEdge's native filter controls
  document.addEventListener(
    "click",
    (e) => {
      if (state.programmaticTrigger) return;
      const target = e.target;
      if (!(target instanceof Element)) return;
      if (target.closest("#ae-qf-bar")) return;

      const isNativeQuick = Boolean(target.closest(".status-item"));
      const isNativeAdvAction = Boolean(
        target.closest(
          'adv-search button[data-testid="-adv-search-clear"], adv-search button[data-testid="-adv-search-clear-panel"], adv-search button[data-testid="-adv-search-apply"], #offcanvasRight .adv-query-result button'
        )
      );

      if (isNativeQuick || isNativeAdvAction) {
        if (state.active) {
          state.active = false;
          state.searchFilters = null;
          emit("ae-qf-native-yield", {
            reason: isNativeQuick ? "quick-pill" : "adv-search"
          });
        }
      }
    },
    true
  );
})();
