# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: engineers and security leads wiring autonomous AI agents (ADK,
LangGraph, CrewAI, AutoGen-style runtimes) that touch customer PII/PHI.
Secondary: auditors and DPOs who must verify what an agent did without trusting
the vendor (inferred from plan.md roles and the offline-verifier positioning;
no direct user research on file).

## Product Purpose

Chainmark AI is a cryptographic guard and evidence layer for AI agents. It
intercepts OpenAI- and Gemini-compatible LLM traffic, detects sensitive
entities — including fragments assembled across multi-turn sessions — swaps
them for reversible typed tokens through an AES-256-GCM vault, and seals every
decision into a tamper-evident, monotonically sequenced hash chain that can be
verified offline. Slogan: "Stop the leak, and prove it."

## Positioning

The evidence is the differentiator: a self-contained, offline-verifiable proof
trail (Merkle chain + ECDSA P-256 signature) that requires no account, no
network call, and no trust in the vendor. Neighboring products can copy
redaction; they cannot truthfully copy air-gapped admissibility.

## Operating Context

- Agents call LLMs through the Chainmark gateway (`/v1/chat/completions`,
  Gemini `generateContent`), or use `/cloak`/`/uncloak` for arbitrary text.
- Operators inspect sessions in a web console and download signed evidence
  packs (ZIP: manifest, events.jsonl, signature, public key).
- Auditors run `chainmark-verify` on air-gapped machines.
- Local dev stack: Python gateway (uv/FastAPI) + React/Vite console; Docker
  compose adds Postgres and a cloud API.

## Capabilities and Constraints

- Zero raw sensitive egress: detected entities MUST be tokenized before
  forwarding; fail-closed (HTTP 422/403-class block) on vault/policy failure.
- AES-256-GCM with fresh 12-byte IV per operation; ECDSA P-256 + SHA-256
  signatures; strictly monotonic sequence numbers.
- Evidence events carry SHA-256 digests, never raw payloads.
- Protocol compatibility with standard OpenAI and Gemini REST formats is a
  hard constraint; no mandatory client SDK.
- Invariants are codified in AGENTS.md and plan.md §3.

## Brand Commitments

- Name: Chainmark AI. Voice: short declarative sentences, concrete mechanisms
  over adjectives, no exclamation marks, no invented customers or metrics.
- "Proof, not promises" is the incumbent landing-page principle (from
  .impeccable/design-full.md); carried forward as product truth even though
  the visual world is being replaced.
- Self-host / open-source exit hatch must remain visible (GitHub, docs, specs).

## Evidence on Hand

- `plan.md` (architecture, roadmap, threat model), `agents.md` (invariants),
  `docs/specs/spec1.md`, `spec2.md`.
- Working gateway, vault, detector, evidence chain, and pytest suite in
  `chainmark/` + `tests/`.
- Incumbent landing page (`frontend/src/Landing.jsx`, `landing.css`) and its
  design documentation (`.impeccable/design-full.md`) — visual reference only,
  world is being replaced.
- No customers, testimonials, benchmarks, or pricing evidence on file — future
  work must not fabricate them.

## Product Principles

1. Zero plaintext sensitive leakage, always — digests and tokens only.
2. Fail closed on security decisions; degrade gracefully only on metrics.
3. Evidence must verify offline and without vendor trust.
4. Transparent protocol compatibility — the guard should be invisible to
   well-behaved clients.
5. Show the mechanism, not the claim — real commands, real digests, real
   verifier output.
