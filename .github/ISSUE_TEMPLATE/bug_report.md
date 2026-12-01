---
name: Bug report
about: Report a reproducible bug in the gateway, cloud API, console, or verifier CLI
title: "[bug]: "
labels:
  - bug
---

## Component
- [ ] Rust Egress Gateway (`crates/chainmark-proxy`)
- [ ] Detectors / Vault / Evidence Core (`crates/` or `chainmark/`)
- [ ] Cloud API & Postgres Schema (`api/`, `db/`)
- [ ] Web Console / Docs (`frontend/`)
- [ ] Docker / Local Tooling

## Description
A clear summary of what went wrong.

## Reproduction steps
1. Configuration / deployment mode (Docker Compose, local Rust + Bun, or Python FastAPI):
2. Exact request or command run:
3. Observed output vs expected behavior:

> **Security notice:** Redact or replace any real API keys, `CHAINMARK_MASTER_KEY`, customer PII, or internal URLs before submitting. Use synthetic test values (for example `4242 4242 4242 4242`).

## Environment
- Commit SHA or branch:
- OS / Runtime (`cargo --version`, `bun --version`, `uv --version`):
