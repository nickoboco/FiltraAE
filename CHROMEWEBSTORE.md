# Chrome Web Store & Edge Add-ons Listing — FiltraAE

> Last Updated: 2026-12-03

## Store Listing (Página Pública — Português BR)

**Nome da extensão (Extension Name)** [OBRIGATÓRIO — deve bater exatamente com `manifest.json`]
FiltraAE

**Resumo (Short Description — máx. 132 caracteres)** [OBRIGATÓRIO]
Filtre requests do AutomationEdge OnDemand em 1 clique por status, dia, agent, workflow, request ID e presets salvos.

**Descrição detalhada (Detailed Description)** [OBRIGATÓRIO]
O FiltraAE adiciona uma barra compacta de filtros rápidos no topo da página de Requests do AutomationEdge OnDemand, permitindo encontrar execuções em segundos sem precisar montar consultas avançadas passo a passo toda vez.

Observação: esta é uma ferramenta independente e não oficial de produtividade, sem vínculo ou endosso da AutomationEdge.

PRINCIPAIS RECURSOS
• Botões de Status em 1 Clique — Combine um ou mais status (Complete, Failure, ExecutionStarted, InProgress, New, AwaitingInput, Cancelled, Terminated e secundários em "+ Mais") sem precisar abrir filtros manuais.
• Atalhos Rápidos de Data — Filtre por Hoje, Ontem, Últimos 7 dias, Últimos 30 dias ou informe o intervalo De / Até.
• Chips de Agents com Favoritos e Ocultar legados — Botões clicáveis com estrela (★) para fixar os agents mais usados no topo e opção (−) para recolher agents legados em "+ Mais".
• Busca de Workflow com Match Exato (=) ou Contém (~) — Dropdown pesquisável com pílulas de workflows favoritos e botão × rápido para remover favoritos.
• Request ID e Atributos — Busque um ou vários Request IDs separados por vírgula, além de Submitted By, Source ID, Source, Root Request ID ou Input/Output Attributes.
• Contador Total Automático — Exibe na barra superior a quantidade real de registros retornada pelo filtro, independente do page size da tabela.
• Presets Salvos em 1 Clique — Salve combinações de filtros (como "Falhas de Hoje" ou "Em Execução"), ative ou desative clicando novamente no mesmo preset.
• Isolamento por Portal (Tenant) — Presets, favoritos, agents ocultos e último filtro são salvos separadamente por empresa/orgCode ao trocar de conta.
• Barra Recolhível e Sincronizada — Clique no cabeçalho da barra para recolher ou expandir a qualquer momento; funciona em harmonia com a tabela, paginação e exportação CSV oficiais do AutomationEdge.

COMO USAR
1. Acesse https://ondemand.automationedge.com/#/requests/list após fazer login.
2. Clique nos chips de Status, Dia ou Agent para filtrar na hora, ou digite Workflow Name / Request ID e aperte Enter (ou 🔍).
3. Clique em "★ Salvar preset" para guardar a combinação atual, ou em "Limpar tudo" para resetar todos os filtros.

PRIVACIDADE E SEGURANÇA
Seus presets, favoritos, catálogo local e último filtro ficam salvos apenas localmente no seu navegador (chrome.storage.local), separados por portal. A extensão nunca coleta telemetria, nunca lê tokens fora do portal e nunca envia dados para servidores externos.

SUPORTE
Encontrou algum bug ou tem sugestão de melhoria? Abra uma issue no repositório público no GitHub ou envie e-mail para nickolas.selhorst@gmail.com.

**Categoria (Category)** [OBRIGATÓRIO]
Productivity (Produtividade)

**Finalidade única (Single Purpose — para aba Privacidade / revisão em inglês)** [OBRIGATÓRIO]
Adds a quick filter toolbar to the AutomationEdge OnDemand Requests page for faster filtering by status, date, agent, workflow, request ID, and saved presets.

**Idioma principal (Primary Language)** [OBRIGATÓRIO]
Portuguese (Brazil) / Português (Brasil)

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon [REQUIRED] | 128×128 PNG | ✅ Ready | `icons/icon128.png` |
| Screenshot 1 [REQUIRED] | 1280×800 or 640×400 | ⬜ Capture on live AE page | `store-assets/screenshot-1.png` |
| Small Promo Tile [RECOMMENDED] | 440×280 PNG | ✅ Ready | `store-assets/promo-440x280.png` |

### Screenshot Notes
- Capture `1280×800` screenshot on `https://ondemand.automationedge.com/#/requests/list` showing the FiltraAE bar expanded with Status/Agent buttons and filtered rows below (blur any sensitive tenant/customer workflow names if needed).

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
`https://github.com/nickoboco/FiltraAE/blob/main/PRIVACY.md` (or enable GitHub Pages for a standalone HTML URL).

## Distribution

**Visibility**: Public
**Regions**: All regions

## Developer Info

**Publisher Name** [REQUIRED]
Nickolas Selhorst

**Contact Email** [REQUIRED]
nickolas.selhorst@gmail.com

**Support URL / Email** [RECOMMENDED]
`https://github.com/nickoboco/FiltraAE/issues`

**Homepage URL** [RECOMMENDED]
`https://github.com/nickoboco/FiltraAE`

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 1.2.8 | 2026-12-03 | Ensure active quick filters always start deactivated on logout/re-login or new page load (no ghost active highlight) while keeping presets and favorites saved per portal | Draft |
| 1.2.7 | 2026-12-03 | Rename project and extension branding cleanly to FiltraAE (`manifest.json`, UI brand header, popup, docs, and `filtraae-v1.2.7.zip`) | Published on GitHub |
| 1.2.6 | 2026-12-03 | Enforce same-origin URL validation in `page_bridge.js`, remove redundant `host_permissions`, validate MAIN→ISOLATED events, and fix `createDefaultPresets()` when deleting a portal profile while a tab is open | Published on GitHub |
| 1.2.5 | 2026-12-03 | Automatically fetch and display filtered total record count (`/workflowinstances/totalrecords`) in the Quick Filter top bar | Published on GitHub |
| 1.2.4 | 2026-12-03 | Add AutomationEdge orange icon, redesign popup cards with live Limpar filtro sync and OnDemand shortcut, and silence 401/403 extension error noise | Published on GitHub |
| 1.2.3 | 2026-12-03 | Ignore detached input blur commits when favoriting/re-rendering and require exact applied match for active favorite pills | Published on GitHub |
| 1.2.2 | 2026-12-03 | Fix newly favorited workflow pill toggle state (`appliedFilter` check) and validate 22 E2E usability scenarios | Published on GitHub |
| 1.2.1 | 2026-12-03 | Isolate presets, favorites, hidden agents, catalogs, and last filter per tenant/portal (orgCode) across login switches | Published on GitHub |
| 1.1.1 | 2026-12-03 | Use exact match (eq) when selecting a workflow from dropdown/favorites and add Exact (=) / Contains (~) toggle | Published on GitHub |
| 1.1.0 | 2026-12-03 | Toggle off active presets on second click, hide/restore legacy agents under + Mais, and add quick × remove button on favorite workflow pills | Published on GitHub |
| 1.0.0 | 2026-12-03 | Initial release with instant quick filters, agent chips, workflow autocomplete, favorites, presets, and collapsible bar | Published on GitHub |
