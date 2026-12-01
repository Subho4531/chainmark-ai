# Architecture Overview

Chainmark AI enforces an application-agnostic boundary between autonomous agent runtimes and external model providers. The repository pairs a low-latency **Rust/Axum proxy** with a **Bun/Hono cloud plane**, a **PostgreSQL persistence bridge**, a **React console**, and an **offline Python verification CLI**.

---

## System Topology

```mermaid
flowchart TB
  subgraph Client["Agent Process (Trusted Host)"]
    SDK["Unchanged SDK / MCP Client"]
    Verify["chainmark-verify CLI (Offline)"]
  end

  subgraph Proxy["chainmark-proxy (Axum :8000)"]
    Router["Protocol Adapters\n(/v1/chat/completions, /v1/messages, /mcp)"]
    Detectors["chainmark-detectors\nVerhoeff · Luhn · PAN · SSN · MRN · Jigsaw"]
    Vault["chainmark-vault\nAES-256-GCM + Session HMAC Tokens"]
    Buffer["chainmark-buffer\nSSE Prefix-Hold Restorer"]
    Evidence["chainmark-evidence\nSHA-256 Merkle DAG + ECDSA P-256"]
  end

  subgraph Persistence["Data & Cloud Plane"]
    PG[("PostgreSQL\nsessions · vault_records · merkle_events · evidence_packs")]
    Cloud["api/ (Bun + Hono :3001)\nAuth · API Keys · Zero-Plaintext Ingest"]
    UI["frontend/ (React 19 + Vite :5173)\nOverview · Playground · Docs"]
  end

  SDK -->|"HTTP / SSE (X-Chainmark-Session-Id)"| Router
  Router --> Detectors --> Vault
  Vault -->|"Tokenized payloads only"| Upstream["External Model Provider"]
  Upstream -->|"Tokens / SSE deltas"| Buffer --> Router --> SDK
  Detectors --> Evidence
  Vault --> Evidence
  Evidence <--> PG
  Vault <--> PG
  Evidence -.->|"POST /api/ingest/events"| Cloud
  Cloud <--> PG
  UI --> Cloud
  UI --> Proxy
  Evidence -->|"evidence_pack_<id>.zip"| Verify
```

---

## Rust Core Workspace (`crates/`)

| Crate | Responsibility |
| --- | --- |
| [`chainmark-types`](../crates/chainmark-types/src/lib.rs) | Shared entity classifications (`EntityType`), detection spans, and tamper-evident `EvidenceEvent` structs. |
| [`chainmark-detectors`](../crates/chainmark-detectors/src/lib.rs) | Deterministic pattern extractors + mathematical validators (Verhoeff checksums for Aadhaar, Luhn check digits for cards, Indian PAN, SSN, MRN) and `SessionTaintEngine` sliding-window jigsaw assembly across turns. |
| [`chainmark-vault`](../crates/chainmark-vault/src/lib.rs) | Derives session subkeys via HMAC-SHA256 from `CHAINMARK_MASTER_KEY`, encrypts sensitive values with AES-256-GCM + fresh 12-byte cryptographic IVs, produces stable typed tokens `[CM_TOKEN_<TYPE>_<HEX32>]`, and performs strict detokenization. |
| [`chainmark-buffer`](../crates/chainmark-buffer/src/lib.rs) | `StreamTokenRestorer` buffers streaming Server-Sent Events (SSE) across chunk boundaries whenever a `[CM_TOKEN_...]` prefix appears mid-chunk, releasing plain text immediately and resolving complete tokens cleanly. |
| [`chainmark-evidence`](../crates/chainmark-evidence/src/lib.rs) | Maintains per-session `MerkleHashChain` with strictly monotonic `sequence` numbers (`0..n`), SHA-256 hash chaining, binary Merkle root calculation, ECDSA P-256 signing, and offline ZIP export generation. |
| [`chainmark-proxy`](../crates/chainmark-proxy/src/lib.rs) | Axum ASGI-compatible gateway handling OpenAI, Anthropic, and MCP routes, PostgreSQL write-through/hydration (`PgStore`), and optional non-blocking cloud telemetry forwarding. |

---

## Persistence & Hydration (`PgStore` + Drizzle)

Schema definitions live in [`db/schema.ts`](../db/schema.ts) and synchronize via `bun run db:push`.

- **Write-through vaulting:** Sealed AES-256-GCM ciphertexts, nonces, and token digests write into `vault_records` (`sessions`, `vault_records`, `merkle_events`, `evidence_packs`). Plaintext values are never stored outside encrypted ciphertexts.
- **Process-restart hydration:** When `AppState::ensure_hydrated` encounters a session ID absent from memory, `PgStore` loads existing encrypted vault records and the ordered Merkle event history from PostgreSQL so streaming detokenization and monotonic sequence continuity survive proxy restarts.
- **In-memory fallback:** When `DATABASE_URL` is omitted (e.g., local unit isolation), the proxy runs in-memory while continuing to generate cryptographically signed evidence bundles.

---

## Cloud API (`api/`) & Console (`frontend/`)

- **Hono Cloud API (`api/`):** Cookie-based session authentication (`/api/auth/*`), organization-scoped API key lifecycle (`/api/keys`), bearer-authenticated zero-plaintext telemetry ingestion (`/api/ingest/*`), and verified session analytics/exports (`/api/analytics/*`).
- **Frontend Console (`frontend/`):** Public marketing landing page (`/`), interactive Testbench Playground (`/testbench`), tree-structured documentation portal (`/docs`), authentication flows (`/login`, `/signup`), and workspace dashboard (`/dashboard`).

---

## Offline Audit Contract (`chainmark-verify`)

An exported `evidence_pack_<session_id>.zip` bundle contains four self-contained artifacts:
1. `manifest.json` — `session_id`, `total_events`, `merkle_root`, and `public_key`
2. `events.jsonl` — newline-delimited events carrying `sequence`, `event_type`, `input_digest`, `sanitized_digest`, `policy_action`, `entities_detected`, `tokens_mapped`, `prev_hash`, and `node_hash`
3. `signature.sig` — Base64-encoded ECDSA P-256 signature over the Merkle root
4. `public_key.pem` — PEM-encoded verification key

Auditors verify continuity (`0..n`), `prev_hash` linkage, recomputed binary Merkle root, and P-256 signature locally using `uv run chainmark-verify <zip_path>` with zero network dependencies.
