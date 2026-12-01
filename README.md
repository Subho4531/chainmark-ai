<div align="center">
  <img src="frontend/public/favicon.svg" alt="Chainmark AI mark" width="56" height="56" />
  <h1>Chainmark AI</h1>
  <p><strong>Cryptographic egress guard and offline-verifiable evidence layer for autonomous AI agents.</strong></p>

  <p>
    <a href="https://github.com/Subho4531/chainmark-ai/actions/workflows/ci.yml"><img src="https://github.com/Subho4531/chainmark-ai/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache--2.0-7c3aed.svg" alt="License: Apache-2.0" /></a>
    <img src="https://img.shields.io/badge/Rust-Gateway%20%26%20Core-1f1f24?logo=rust" alt="Rust Gateway" />
    <img src="https://img.shields.io/badge/Bun%20%2B%20Hono-Cloud%20API-1f1f24?logo=bun" alt="Bun Hono API" />
    <img src="https://img.shields.io/badge/Python%203.11%2B-Verifier%20CLI-1f1f24?logo=python" alt="Python Verifier" />
  </p>
</div>

---

Chainmark sits cleanly on the boundary between autonomous AI agents and external foundation models. It intercepts outbound OpenAI, Anthropic, and MCP traffic, detects sensitive values (including fragments split across turns), seals them inside an **AES-256-GCM** vault behind deterministic HMAC-derived tokens, restores responses only inside your own perimeter, and records every decision into a strictly monotonic **SHA-256 Merkle chain** signed with **ECDSA P-256**.

## Architecture

```mermaid
flowchart LR
  Agent["Agent Runtime (OpenAI / Anthropic / MCP SDK)"] -->|"Raw egress"| Gateway["chainmark-proxy (Rust / Axum :8000)"]
  subgraph Perimeter["Trusted Perimeter"]
    Gateway -->|"Verhoeff / Luhn / Taint"| Detectors["chainmark-detectors"]
    Detectors -->|"AES-256-GCM + HMAC tokens"| Vault["chainmark-vault"]
    Gateway -->|"Monotonic hash + P-256 sig"| Evidence["chainmark-evidence"]
    Evidence <-->|"Write-through / hydration"| Postgres[("PostgreSQL + Drizzle")]
    Gateway -.->|"Signed digest telemetry"| CloudAPI["Hono Cloud API (:3001)"]
    CloudAPI <--> Postgres
    Console["React Console & Docs (:5173)"] --> CloudAPI
    Console --> Gateway
  end
  Vault -->|"Tokenized payloads only (0 plaintext)"| Upstream["Upstream LLM (OpenAI / Anthropic / Gemini)"]
  Upstream -->|"Tokenized reply / SSE stream"| Buffer["chainmark-buffer (Prefix-hold restorer)"]
  Buffer -->|"Restored reply"| Agent
  Evidence -->|"Signed ZIP pack"| Verifier["chainmark-verify CLI (Offline)"]
```

---

## Core Security & Verification Guarantees

| Capability | Mechanism | Guarantee |
| --- | --- | --- |
| **Zero Plaintext Egress** | [`chainmark-detectors`](crates/chainmark-detectors) + [`chainmark-vault`](crates/chainmark-vault) | Sensitive entities (`PAN`, `SSN`, `MRN`, `Aadhaar`, payment cards) are replaced with `[CM_TOKEN_<TYPE>_<HEX32>]` before leaving the host. |
| **Multi-Turn Jigsaw Detection** | `SessionTaintEngine` sliding window | Detects sensitive numbers split across sequential prompts or tool outputs inside the same session. |
| **Symmetric Encryption** | AES-256-GCM + per-session HMAC-SHA256 | Every encrypted secret uses a fresh 12-byte cryptographic random IV; tokens remain deterministic within a session and opaque outside it. |
| **Streaming Restoration** | [`StreamTokenRestorer`](crates/chainmark-buffer) | Holds only boundary prefixes cleanly across SSE chunks so `[CM_TOKEN_...]` split across stream tokens restores seamlessly. |
| **Tamper-Evident Audit** | [`chainmark-evidence`](crates/chainmark-evidence) | Monotonically sequenced (`0..n`) SHA-256 hash chains, binary Merkle roots, and ECDSA P-256 signatures — no raw prompts logged. |
| **Offline Admissibility** | [`chainmark-verify`](chainmark/evidence/verifier_cli.py) | Standalone verifier audits exported ZIP packs (`manifest.json`, `events.jsonl`, `signature.sig`, `public_key.pem`) air-gapped. |
| **Fail-Closed Default** | `FAIL_CLOSED=true` | Policy or vault errors halt outbound forwarding instead of degrading to unredacted passthrough. |

---

## Monorepo Layout

```text
chainmark-ai/
├── crates/
│   ├── chainmark-types/        Shared entity types, policy enums, and evidence schemas
│   ├── chainmark-detectors/    Verhoeff, Luhn, PAN, SSN, MRN & multi-turn taint graph
│   ├── chainmark-vault/        AES-256-GCM vault, HMAC tokenization, strict detokenizer
│   ├── chainmark-buffer/       Streaming prefix-hold token restorer for SSE chunks
│   ├── chainmark-evidence/     Monotonic Merkle DAG, ECDSA P-256 signer, ZIP pack builder
│   └── chainmark-proxy/        Axum egress gateway + PostgreSQL bridge + cloud forwarder
├── api/                        Bun + Hono managed Cloud API (auth, org keys, ingest, analytics)
├── db/                         Drizzle ORM schema & vault/Merkle persistence helpers
├── chainmark/                  Python reference gateway & offline `chainmark-verify` CLI
├── frontend/                   React 19 + Vite landing site, playground, docs portal & dashboard
├── tests/                      Python deterministic pytest suite
├── scripts/                    Local dev runners, Docker startup, & Bun API test scripts
├── docs/                       Architecture notes, Docker guide, & protocol specs
├── agents.md                   Prime security & engineering invariants
├── SECURITY.md                 Vulnerability disclosure policy & crypto invariants
└── LICENSE                     Apache License 2.0
```

---

## Quickstart

### 1. Full Stack via Docker Compose

Spins up PostgreSQL (`:5433`), one-shot Drizzle schema migration, Hono Cloud API (`:3002`), Rust Egress Proxy (`:8010`), and nginx-served React Console (`:8080`):

```powershell
.\scripts\docker_up.ps1
```

Or directly on Linux/macOS:

```bash
docker compose up -d --build
```

See [docs/DOCKER.md](docs/DOCKER.md) for port overrides, health checks, and compose tips.

### 2. Local Development Loop

**Prerequisites:** Rust (`stable`), [Bun](https://bun.sh), Python 3.11+ with [uv](https://docs.astral.sh/uv/), and PostgreSQL 16.

```bash
cp .env.example .env
# Set DATABASE_URL and generate a fresh 64-character hex CHAINMARK_MASTER_KEY

bun install
bun run db:push
cd frontend && bun install && cd ..
```

Start all services in separate terminals (or run `python scripts/run_local.py` for the Rust proxy + frontend):

```bash
# Terminal 1 — Rust Egress Proxy (:8000)
cargo run -p chainmark-proxy

# Terminal 2 — Hono Cloud API (:3001)
bun run api

# Terminal 3 — React Console (:5173)
cd frontend && bun run dev
```

### 3. Point Any SDK at the Gateway

Keep your existing OpenAI or Anthropic SDK unchanged — just swap the base URL and pass a consistent session ID:

```bash
export OPENAI_BASE_URL="http://localhost:8000/v1"
export ANTHROPIC_BASE_URL="http://localhost:8000"
# Header per agent session: X-Chainmark-Session-Id: agent-session-01
```

### 4. Offline Evidence Verification

Download an evidence pack (`GET /v1/evidence/export/{session_id}`) and audit it without network access:

```bash
uv sync --extra dev
uv run chainmark-verify evidence_pack_session-01.zip
```

---

## Configuration (`.env`)

All local defaults live in [`.env.example`](.env.example). **Never commit `.env` or live credentials.**

| Variable | Required | Purpose |
| --- | --- | --- |
| `CHAINMARK_MASTER_KEY` | Yes | 64-hex-character (32-byte) AES-256-GCM / HMAC root key |
| `DATABASE_URL` | Optional | PostgreSQL URI (`postgresql://user:pass@localhost:5432/chainmark`); falls back to in-memory mode if unset |
| `HOST` / `PORT` | Optional | Gateway bind address (defaults: `0.0.0.0` / `8000`) |
| `FAIL_CLOSED` | Optional | Block outbound calls if security evaluation errors (`true` by default) |
| `API_PORT` / `AUTH_SECRET` | Cloud API | Hono API port (`3001`) and session/HMAC signing secret |
| `CHAINMARK_CLOUD_URL` | Optional | Forward signed non-plaintext telemetry events to Cloud API (`http://localhost:3001`) |
| `CHAINMARK_API_TOKEN` | Optional | Org-scoped `cm_live_...` API key generated from the Cloud Dashboard |

---

## HTTP Surfaces

### Rust Egress Proxy (`:8000`)

| Method & Route | Purpose |
| --- | --- |
| `GET /health` | Gateway health, PostgreSQL status, active policies & signing public key |
| `POST /v1/chat/completions` | OpenAI-compatible proxy (streaming SSE + non-streaming with detokenization) |
| `POST /v1/messages` | Anthropic Messages proxy with PII detection, vaulting, and streaming restore |
| `POST /mcp`, `POST /mcp/message`, `GET /mcp/sse` | Model Context Protocol intercepted tool/transport proxy |
| `POST /cloak`, `POST /v1/cloak` | Standalone detect + vault tokenization endpoint |
| `POST /uncloak`, `/uncloak/:cloak_request_id` | Restore tokens for a cloaked session |
| `GET /v1/evidence/verify/:session_id` | Verify monotonic Merkle continuity & ECDSA P-256 signature |
| `GET /v1/evidence/export/:session_id` | Export signed ZIP audit bundle (`manifest.json`, `events.jsonl`, `signature.sig`) |
| `GET /api/sessions` | Session list & tamper-evidence status for the console |

### Managed Cloud API (`:3001`)

| Prefix | Purpose |
| --- | --- |
| `GET /api/cloud/health` | Cloud API + Drizzle PostgreSQL health check |
| `/api/auth` (`POST /signup`, `/login`, `/logout`, `GET /me`) | Cookie-backed workspace authentication |
| `/api/keys` (`GET /`, `POST /`, `/:id/rotate`, `DELETE /:id`) | Scoped `cm_live_...` API key management |
| `/api/ingest` (`POST /events`, `POST /evidence-pack`) | Zero-plaintext telemetry ingestion signed with HMAC/bearer auth |
| `/api/analytics` (`GET /overview`, `/sessions`, `/:id/verify`, `/:id/export`) | Multi-tenant analytics & downloadable evidence packs |

---

## Running Tests

```bash
# Rust crates + Axum integration + Postgres bridge tests
cargo clippy --workspace --all-targets
cargo test --workspace

# Cloud Hono API integration suite
bun run test:cloud

# Frontend lint & build
cd frontend && bun run lint && bun run build

# Python core & verifier test suite
uv run pytest -v
```

---

## Documentation & Governance

- [Architecture Guide](docs/ARCHITECTURE.md) — Crate responsibilities, stream prefix-hold algorithm, and persistence bridge
- [Docker Stack Guide](docs/DOCKER.md) — Compose services, port configuration, and debugging
- [Engineering Invariants](agents.md) — Non-negotiable security and protocol constraints
- [Security Policy](SECURITY.md) — Responsible disclosure and cryptographic guarantees
- [Contributing](CONTRIBUTING.md) · [Code of Conduct](CODE_OF_CONDUCT.md)

## License

Licensed under the [Apache License 2.0](LICENSE).
