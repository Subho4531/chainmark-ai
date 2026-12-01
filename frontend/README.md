# Chainmark AI Frontend

React 19 + Vite console, public landing page, documentation portal, and interactive detector testbench.

## Routes

| Path | Component | Access | Purpose |
| --- | --- | --- | --- |
| `/` | `Landing.jsx` | Public | Architecture overview, `HeroSeam` 2.5D pipeline & evidence chain visual |
| `/docs`, `/docs/*` | `DocsPortal.jsx` | Public | Tree-structured gateway, vault, and verifier documentation |
| `/testbench` | `Testbench.jsx` | Public | Live `/cloak` & `/uncloak` playground against running proxy |
| `/login`, `/signup` | `AuthPage.jsx` | Public | Cloud workspace session sign-in / sign-up |
| `/dashboard`, `/playground`, `/api-keys` | `DashboardLayout.jsx` | Authenticated | Workspace overview, telemetry analytics, and `cm_live_` key management |

## Development Commands

```bash
cd frontend
bun install
bun run dev       # Vite dev server on http://localhost:5173
bun run lint      # oxlint static analysis
bun run build     # Production bundle in frontend/dist/
```

Vite dev server proxies `/api`, `/cloak`, `/uncloak`, `/health`, and `/v1` requests according to `frontend/vite.config.js`.
