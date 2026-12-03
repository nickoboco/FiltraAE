# Chrome Web Store & Edge Add-ons Listing — Quick Filter for AutomationEdge Requests

> Last Updated: 2026-12-03

## Store Listing

**Extension Name** [REQUIRED]
Quick Filter for AutomationEdge Requests

**Short Description** [REQUIRED]
Filter AutomationEdge OnDemand requests instantly with one-click status, date, agent, workflow, and preset buttons.

**Detailed Description** [REQUIRED]
Quick Filter for AutomationEdge Requests adds a compact, instant filter bar at the top of the AutomationEdge OnDemand Requests page so you can find workflow executions in seconds instead of building multi-step filter queries every time.

Note: This is an independent, unofficial productivity tool and is not affiliated with or endorsed by AutomationEdge.

KEY FEATURES
• One-Click Status Buttons — Toggle single or multiple execution statuses (Complete, Failure, ExecutionStarted, InProgress, New, AwaitingInput, Cancelled, Terminated, and more) at a glance.
• Quick Date Shortcuts — Filter by Today, Yesterday, Last 7 Days, Last 30 Days, or pick custom From / To dates.
• Agent Chips & Favorites — Clickable agent buttons with star pinning so your most-used agents stay at the front.
• Fast Workflow Search — Searchable workflow dropdown with favorite pinning for instant access.
• Request ID & Attribute Lookup — Filter by one or multiple Request IDs (comma-separated), Submitted By, Source ID, Source, Root Request ID, or input/output attributes.
• One-Click Saved Presets — Save your favorite filter combinations (such as "Today's Failures" or "In Execution") and apply them with a single click.
• Collapsible & Persistent — Click the top bar to collapse or expand anytime; automatically remembers your last filter, presets, and favorites across visits while keeping the official AutomationEdge table, pagination, details, and CSV export working normally.

HOW TO USE
1. Open https://ondemand.automationedge.com/#/requests/list while signed in.
2. Click any Status, Date, or Agent button to filter immediately, or type a Workflow Name / Request ID and press Enter.
3. Click "★ Salvar preset" to save any active filter combination for one-click reuse, or "Limpar tudo" to reset all filters.

PRIVACY & SECURITY
Your filter presets, favorites, and last filter selection are stored locally on your device. This extension never collects analytics, never tracks browsing history, and never sends your tokens, credentials, or request data to external servers.

PERMISSIONS
• Storage — Used solely to save your filter presets, pinned favorite workflows/agents, and last filter settings locally in your browser.
• Site Access (https://ondemand.automationedge.com/*) — Needed only to display the quick filter bar on the AutomationEdge Requests page and trigger table filtering within your active session.

SUPPORT
Found a bug or have a feature suggestion? Open an issue in our public GitHub repository or email nickolas.selhorst@gmail.com.

Version 1.2.1 — Profiles, favorites, hidden agents, presets, and last filters are now isolated per AutomationEdge portal/company (tenant), so switching accounts on the same domain never mixes favorites or workflows across companies.

**Category** [REQUIRED]
Productivity

**Single Purpose** [REQUIRED]
Adds a quick filter toolbar to the AutomationEdge OnDemand Requests page for faster filtering by status, date, agent, workflow, and request ID.

**Primary Language** [REQUIRED]
English

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon [REQUIRED] | 128×128 PNG | ✅ Ready | `icons/icon128.png` |
| Screenshot 1 [REQUIRED] | 1280×800 or 640×400 | ⬜ Capture on live AE page | `store-assets/screenshot-1.png` |
| Small Promo Tile [RECOMMENDED] | 440×280 PNG | ✅ Ready | `store-assets/promo-440x280.png` |

### Screenshot Notes
- Capture `1280×800` screenshot on `https://ondemand.automationedge.com/#/requests/list` showing the Quick Filter bar expanded with Status/Agent buttons and filtered rows below (blur any sensitive tenant/customer workflow names if needed).

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| `storage` | permissions | Stores user-created filter presets, pinned favorite workflows/agents, bar collapsed state, and last used filter locally in the browser. |
| `https://ondemand.automationedge.com/*` | content_scripts.matches | Required to display the quick filter toolbar inside the AutomationEdge OnDemand Requests page and apply filters using the user's existing authenticated session (no broad `host_permissions` needed). |

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** No

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

**Privacy Policy URL** [REQUIRED]
`https://github.com/nickoboco/quick-filter-automationedge-requests/blob/main/PRIVACY.md` (or enable GitHub Pages for a standalone HTML URL).

## Distribution

**Visibility**: Public
**Regions**: All regions

## Developer Info

**Publisher Name** [REQUIRED]
Nickolas Selhorst

**Contact Email** [REQUIRED]
nickolas.selhorst@gmail.com

**Support URL / Email** [RECOMMENDED]
`https://github.com/nickoboco/quick-filter-automationedge-requests/issues`

**Homepage URL** [RECOMMENDED]
`https://github.com/nickoboco/quick-filter-automationedge-requests`

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 1.2.6 | 2026-12-03 | Enforce same-origin URL validation in `page_bridge.js`, remove redundant `host_permissions`, validate MAIN→ISOLATED events, and fix `createDefaultPresets()` when deleting a portal profile while a tab is open | Draft |
| 1.2.5 | 2026-12-03 | Automatically fetch and display filtered total record count (`/workflowinstances/totalrecords`) in the Quick Filter top bar | Published on GitHub |
| 1.2.4 | 2026-12-03 | Add AutomationEdge orange icon, redesign popup cards with live Limpar filtro sync and OnDemand shortcut, and silence 401/403 extension error noise | Published on GitHub |
| 1.2.3 | 2026-12-03 | Ignore detached input blur commits when favoriting/re-rendering and require exact applied match for active favorite pills | Published on GitHub |
| 1.2.2 | 2026-12-03 | Fix newly favorited workflow pill toggle state (`appliedFilter` check) and validate 22 E2E usability scenarios | Published on GitHub |
| 1.2.1 | 2026-12-03 | Isolate presets, favorites, hidden agents, catalogs, and last filter per tenant/portal (orgCode) across login switches | Published on GitHub |
| 1.1.1 | 2026-12-03 | Use exact match (eq) when selecting a workflow from dropdown/favorites and add Exact (=) / Contains (~) toggle | Published on GitHub |
| 1.1.0 | 2026-12-03 | Toggle off active presets on second click, hide/restore legacy agents under + Mais, and add quick × remove button on favorite workflow pills | Published on GitHub |
| 1.0.0 | 2026-12-03 | Initial release with instant quick filters, agent chips, workflow autocomplete, favorites, presets, and collapsible bar | Published on GitHub |
