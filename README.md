# Quick Filter for AutomationEdge Requests

<img width="1280" height="800" alt="image" src="https://github.com/user-attachments/assets/71cf7d06-5fd4-4045-b316-47ef3b29225f" />


> Unofficial Chrome & Microsoft Edge (Manifest V3) extension that adds an instant quick-filter bar to `https://ondemand.automationedge.com/#/requests/list`.

*[Leia em Português abaixo](#português-brasil)*

---

## Features (English)

- **Instant Status Chips**: Multi-select status buttons (`Complete`, `Failure`, `ExecutionStarted`, `InProgress`, `New`, `AwaitingInput`, `Cancelled`, `Terminated`, plus `Retry`, `Diverted`, `Resubmitted`, `Expired`).
- **Quick Date Shortcuts**: Filter by **Today**, **Yesterday**, **Last 7 days**, **Last 30 days**, or custom **From / To** dates.
- **Agent Chips with Favorites**: Multi-select clickable agent buttons with `★` pinning to keep favorite agents first.
- **Workflow Autocomplete**: Searchable workflow input with `★` favorite shortcuts (searches on `Enter`, `🔍`, dropdown pick, or blur — never mid-typing).
- **Request ID & Attribute Search**: Filter by one or multiple comma-separated Request IDs, Submitted By, Source ID, Source, Root Request ID, or Input/Output attributes.
- **One-Click Saved Presets**: Save any filter combination and apply it in one click.
- **Collapsible & Persistent**: Click the top bar to collapse/expand; remembers your last filter, presets, and favorites locally while keeping AutomationEdge's native table, pagination, details, and CSV export intact.

## Install from Source / Release ZIP

1. Download and extract the release `.zip` (or clone this repository).
2. Open `chrome://extensions` (Chrome) or `edge://extensions` (Edge).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the extracted extension folder.

## Build Store ZIP Package

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\package.ps1
```

Outputs `dist/quick-filter-automationedge-requests-v<version>.zip` with only runtime extension files.

## Privacy

See [PRIVACY.md](./PRIVACY.md). All settings, presets, and favorites stay strictly local on your device (`chrome.storage.local`). No telemetry, no analytics, and no external servers.

## Disclaimer

This is an independent, open-source community project and is not affiliated with, endorsed by, or maintained by AutomationEdge.

---

## Português (Brasil)

Extensão (Chrome e Microsoft Edge, Manifest V3) que adiciona uma barra de filtros rápidos diretamente no topo da página `https://ondemand.automationedge.com/#/requests/list`.

### Recursos
- **Status (multi-seleção)**: chips clicáveis com atualização automática na tabela.
- **Dia / Período**: botões `Hoje`, `Ontem`, `Últimos 7 dias`, `Últimos 30 dias` e seletores `De` / `Até`.
- **Agents em botões**: chips clicáveis com multi-seleção e `☆`/`★` para fixar favoritos no início.
- **Workflow Name**: busca com autocomplete e favoritos (`★`), disparando apenas ao concluir (`Enter`, `🔍`, seleção na lista ou sair do campo).
- **Request ID / Parâmetro**: aceita múltiplos IDs separados por vírgula ou busca em `Submitted By`, `Source ID`, `Source`, `Root Req ID`, `Input Attr 1/2` e `Output Attr 1`.
- **Presets em 1 clique & Barra recolhível**: clique na barra superior para recolher/expandir; tudo é salvo localmente no navegador.

### Instalação manual (Modo desenvolvedor)
1. Baixe e extraia o `.zip` da seção **Releases** (ou clone o repositório).
2. Acesse `edge://extensions` (Edge) ou `chrome://extensions` (Chrome).
3. Ative o **Modo de desenvolvedor**.
4. Clique em **Carregar sem compactação** e selecione a pasta extraída.
5. Abra `https://ondemand.automationedge.com/#/requests/list`.
