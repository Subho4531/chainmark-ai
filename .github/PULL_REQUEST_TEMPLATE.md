## Summary
Describe what changed and why.

## Scope
- [ ] Rust Proxy / Core (`crates/`)
- [ ] Cloud API / Schema (`api/`, `db/`)
- [ ] Python Core / Verifier (`chainmark/`)
- [ ] Frontend (`frontend/`)
- [ ] Docs / CI / Tooling

## Security & Cryptographic Invariants
- [ ] Zero raw prompts, PII, or secrets are logged to stdout, logs, or unencrypted storage.
- [ ] Any encryption uses AES-256-GCM with fresh per-operation 12-byte random IVs.
- [ ] Any evidence/chain modification preserves strictly monotonic sequencing (`0..n`), SHA-256 digests, and ECDSA P-256 verification.
- [ ] No `.env`, private keys, or real tokens are included in the diff.

## Verification
- [ ] `cargo test --workspace`
- [ ] `bun run test:cloud`
- [ ] `cd frontend && bun run lint && bun run build`
- [ ] `uv run pytest -v` *(when touching `chainmark/` or `tests/`)*
