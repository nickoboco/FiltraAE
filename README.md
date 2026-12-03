# FiltraAE

<img width="1280" height="800" alt="ondemand automationedge com_ (1)" src="https://github.com/user-attachments/assets/5db8da36-248b-4702-96c4-4519a2ce18e5" />


> Extensão não oficial para Google Chrome e Microsoft Edge (Manifest V3) que adiciona uma barra de filtros rápidos instantânea no topo da página de **Requests** do AutomationEdge OnDemand (`https://ondemand.automationedge.com/#/requests/list`).

*[Read in English below](#english)*

---

## Recursos (Português - Brasil)

- **Botões de Status em 1 Clique (multi-seleção)**: combine `Complete`, `Failure`, `ExecutionStarted`, `InProgress`, `New`, `AwaitingInput`, `Cancelled`, `Terminated` e secundários em `+ Mais (4)` (`Retry`, `Diverted`, `Resubmitted`, `Expired`) com disparo automático e debounce.
- **Atalhos Rápidos de Data**: filtre por **Hoje**, **Ontem**, **Últimos 7 dias**, **Últimos 30 dias** ou informe um intervalo personalizado **De / Até**.
- **Chips de Agents com Favoritos e Ocultar Legados**: selecione múltiplos agents, fixe os mais usados no início com `★` e oculte agents legados (`−`) movendo-os para `+ Mais (N)`.
- **Busca de Workflow com Match Exato (`=`) ou Contém (`~`)**: dropdown pesquisável com pílulas de workflows favoritos e botão `×` direto na pílula; sem disparar requisições enquanto você digita (busca ao selecionar, apertar `Enter`, clicar em `🔍` ou sair do campo).
- **Request ID e Parâmetros Extras**: busque um ou vários Request IDs separados por vírgula (`1001, 1002`), ou alterne para `Submitted By`, `Source ID`, `Source`, `Root Request ID`, `Input Attr 1/2` e `Output Attr 1`.
- **Contador Total Real (`Total: X`)**: consulta `/workflowinstances/totalrecords` automaticamente para mostrar na barra superior quantos registros o filtro retorna, independente do `page size` da tabela.
- **Presets em 1 Clique (Liga/Desliga)**: salve combinações de filtros em `★ Salvar preset`; clique uma vez para aplicar e clique novamente no mesmo preset para desativar.
- **Isolamento por Portal (Multi-Tenant)**: presets, favoritos, agents ocultos, catálogos e último filtro ficam isolados por `orgCode` — ao sair de um portal e logar em outro no mesmo link, nada mistura entre empresas.
- **Barra Recolhível & Popup Elegante**: clique na área livre da barra superior para recolher ou expandir; no popup da extensão veja os portais configurados, acesse o OnDemand e limpe o filtro ativo sincronizado ao vivo.

## Instalação Manual (Modo Desenvolvedor)

1. Baixe e extraia o `filtraae-v<versão>.zip` na aba **[Releases](https://github.com/nickoboco/FiltraAE/releases)** (ou clone este repositório).
2. Acesse `chrome://extensions` (Chrome) ou `edge://extensions` (Edge).
3. Ative o **Modo do desenvolvedor** (*Developer mode*).
4. Clique em **Carregar sem compactação** (*Load unpacked*) e selecione a pasta extraída.
5. Acesse `https://ondemand.automationedge.com/#/requests/list`.

## Gerar Pacote ZIP para Loja

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\package.ps1
```

Gera `dist/filtraae-v<versão>.zip` contendo apenas os arquivos de runtime da extensão.

## Privacidade e Segurança

Consulte [PRIVACY.md](./PRIVACY.md). Todas as configurações, presets e favoritos são armazenados exclusivamente no navegador do usuário (`chrome.storage.local`), isolados por portal (`orgCode`). A extensão não usa cookies de terceiros, não coleta telemetria, não persiste `X-session-token` em disco e se comunica somente com a origem oficial `https://ondemand.automationedge.com`.

## Aviso Legal

Este projeto é independente, open source e não oficial — não possui vínculo, patrocínio ou manutenção pela AutomationEdge.

---

## English

> Unofficial Chrome & Microsoft Edge (Manifest V3) extension that adds an instant quick-filter bar to the AutomationEdge OnDemand **Requests** page (`https://ondemand.automationedge.com/#/requests/list`).

### Features

- **One-Click Status Chips (Multi-Select)**: Toggle primary statuses (`Complete`, `Failure`, `ExecutionStarted`, `InProgress`, `New`, `AwaitingInput`, `Cancelled`, `Terminated`) plus secondary ones under `+ Mais (4)` (`Retry`, `Diverted`, `Resubmitted`, `Expired`).
- **Quick Date Shortcuts**: Filter by **Hoje** (Today), **Ontem** (Yesterday), **Últimos 7 dias** (Last 7 days), **Últimos 30 dias** (Last 30 days), or custom **From / To** dates.
- **Agent Chips with Favorites & Hide Legacy**: Multi-select agents, pin favorites (`★`) to the front, and hide legacy agents (`−`) into `+ Mais (N)`.
- **Workflow Autocomplete with Exact (`=`) vs Contains (`~`) Match**: Searchable workflow list with favorite pills and inline `×` removal; never triggers premature requests while typing.
- **Request ID & Attribute Lookup**: Filter by single or multiple comma-separated Request IDs, or switch to `Submitted By`, `Source ID`, `Source`, `Root Request ID`, or `Input/Output Attr`.
- **Automatic Total Record Counter (`Total: X`)**: Automatically queries `/workflowinstances/totalrecords` for the active filter so the true total count is always visible regardless of page size.
- **One-Click Saved Presets (Toggle On/Off)**: Save custom filter combinations and click again to deactivate.
- **Per-Tenant Portal Isolation**: Profiles, presets, favorites, hidden agents, and last filters are isolated per `orgCode` across portal switches on the same domain.
- **Collapsible Bar & Live Popup Sync**: Click the header bar to collapse/expand; manage saved portal filters cleanly from the extension popup.

### Install from Release ZIP / Source

1. Download and extract `filtraae-v<version>.zip` from **[Releases](https://github.com/nickoboco/FiltraAE/releases)** (or clone this repository).
2. Open `chrome://extensions` (Chrome) or `edge://extensions` (Edge).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the extracted folder.

### Build Store ZIP Package

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\package.ps1
```

Outputs `dist/filtraae-v<version>.zip` with only runtime extension files.

### Privacy & Disclaimer

See [PRIVACY.md](./PRIVACY.md). All settings, presets, and favorites stay strictly local on your device (`chrome.storage.local`). No telemetry, no analytics, and no external servers.  
This is an independent, open-source community project and is not affiliated with, endorsed by, or maintained by AutomationEdge.
