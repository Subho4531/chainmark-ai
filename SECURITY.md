# Security Policy

## Reporting a Vulnerability

Chainmark AI is a security boundary protecting sensitive data before it reaches external models. Please **do not** open public GitHub issues for suspected security bugs, vault weaknesses, signature bypasses, authentication flaws, or plaintext leakage regressions.

Report vulnerabilities privately through **GitHub Security Advisories**:
- https://github.com/Subho4531/chainmark-ai/security/advisories/new

Include in your report:
- Affected component (`crates/chainmark-proxy`, `crates/chainmark-vault`, `api/`, `chainmark/`, or `frontend/`)
- Reproduction payload or steps using synthetic test values
- Expected fail-closed behavior vs. observed behavior

We aim to acknowledge reports within **48 hours** and provide an initial remediation plan within **5 business days**.

---

## Supported Versions

| Branch / Release | Supported |
| --- | --- |
| `master` (active development `0.2.x`) | Yes |
| Earlier snapshots | No |

---

## Cryptographic & Security Design Invariants

Every pull request and release must uphold these invariants:

1. **Zero Plaintext Sensitive Egress & Logging** — Raw prompts, detected PII/credentials, and tool outputs must never be written to stdout, logs, metrics, or unencrypted disk storage. Events store only SHA-256 digests (`input_digest`, `sanitized_digest`) and opaque tokens.
2. **AES-256-GCM with Fresh Random Nonces** — Each vaulted value is encrypted with AES-256-GCM using a fresh 12-byte cryptographic random IV (`OsRng` in Rust, `os.urandom(12)` in Python). Never reuse `(key, IV)` pairs.
3. **Deterministic Tamper-Evident Evidence Chains** — Events use strictly monotonic sequence numbers (`0, 1, 2, ...`), chained SHA-256 node hashes, binary Merkle roots, and ECDSA P-256 signatures verifiable offline with [`chainmark-verify`](chainmark/evidence/verifier_cli.py).
4. **Fail-Closed Policy Enforcement** — When `FAIL_CLOSED=true` (default), uncertain or failing security evaluations block forwarding rather than leaking raw text downstream.

---

## Handling Secrets in Local Development

- Never commit `.env`, `.env.docker`, `.pem` private keys, API keys, or `CHAINMARK_MASTER_KEY` values to git.
- `.env.docker.example` contains test-only defaults strictly for local sandbox containers; rotate keys before deploying anywhere beyond localhost.
