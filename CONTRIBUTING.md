# Contributing to Chainmark AI

Contributions that strengthen detection accuracy, cryptographic verification, wire-protocol compatibility, or operator ergonomics are welcome.

---

## Repository Structure

| Component | Stack | Role |
| --- | --- | --- |
| `crates/` | Rust (Axum, Tokio, P-256, AES-GCM) | High-performance egress gateway, detectors, vault, streaming prefix-hold buffer, and Merkle signer |
| `api/`, `db/` | Bun, Hono, Drizzle ORM, PostgreSQL | Cloud portal API (sessions, org-scoped RBAC, API keys, zero-plaintext ingest, analytics) |
| `chainmark/` | Python 3.11+, FastAPI, cryptography | Core verifier CLI (`chainmark-verify`) and reference Python gateway |
| `frontend/` | React 19, Vite, Tailwind CSS, oxlint | Landing page, interactive testbench Playground, docs portal, and workspace dashboard |

---

## Development Setup

### Prerequisites
- **Rust** (`rustup` stable toolchain + `cargo clippy`)
- **Bun** (`>= 1.1`) for Cloud API, Drizzle migrations, and frontend
- **Python 3.11+** with **`uv`** (`astral.sh/uv`) for `chainmark-verify` and pytest
- **PostgreSQL 16** (local instance or `docker compose up -d postgres`)

### First-Time Setup

```bash
cp .env.example .env
# Populate DATABASE_URL and generate a fresh 64-char hex CHAINMARK_MASTER_KEY

bun install
bun run db:push

cd frontend && bun install && cd ..
uv sync --extra dev
```

Or launch the isolated container stack (requires Docker):

```powershell
.\scripts\docker_up.ps1
```

---

## Quality & Verification Gates

Run all relevant checks locally before opening a pull request:

```bash
# Rust gateway & core crates (push schema first if testing PostgreSQL bridge locally)
cargo clippy --workspace --all-targets
cargo test --workspace

# Cloud API integration suite
bun run test:cloud

# Frontend linter & production bundle
cd frontend && bun run lint && bun run build

# Python verifier & reference suite
uv run pytest -v
```

### Engineering Rules

Read [`agents.md`](agents.md) before modifying detectors, cryptography, or proxy handlers:
- Never log raw prompts, PII, secrets, or sensitive tool output.
- Every new detector, cryptographic helper, or proxy adapter must include deterministic unit/integration tests.
- Keep pull requests focused on a single concern (avoid mixing backend proxy changes with UI styling diffs).
- Follow Conventional Commits (`feat(scope): ...`, `fix(scope): ...`, `docs(scope): ...`, `chore(scope): ...`).
