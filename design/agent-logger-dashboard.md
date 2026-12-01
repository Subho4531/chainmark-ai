# Chainmark AI — Agent Logger Dashboard Design

**Status:** Design template (Nov 2026)
**Scope:** New console page — `/dashboard/agents` (working title: Agent Log)
**Theme source:** `.impeccable/design-full.md` + `frontend/src/dashboard/dashboard.css`
**Product context:** Extends the existing evidence chain (`chainmark.evidence`) from
LLM-boundary events to full agent lifecycle events — tool calls, policy decisions,
chain seals — all sealed into the same Merkle hash chain.

---

## 1. What the page is

A flight-recorder view for one agent session. Every agent action that crosses the
Chainmark seam lands as a node in the evidence chain; this page makes the chain
**inspectable**: what happened, in what order, whether it still verifies.

**Primary actions**
1. **Verify chain** — recomputes sequence continuity, hash linkage, and (when a
   signed pack exists) the ECDSA signature. Result is shown as a transcript line,
   not a toast.
2. **Export evidence pack** — downloads the signed ZIP (`manifest.json`,
   `events.jsonl`, `signature.sig`, `public_key.pem`).

**Secondary actions:** filter by event type, copy any digest, jump to a node.

**Design principle — the ledger is the UI.** Rows are evidence nodes, not log
lines. Sequence numbers and digests are the visual anchors; everything else is
metadata. If a value can't be proven, the page says so — same fail-closed voice
as the gateway.

**Audience:** the engineer who wired the agent, the auditor replaying a session,
the DPO checking a policy decision after the fact.

---

## 2. Art direction

Inherits the landing/dashboard system unchanged — no new hues, no new radii.

- Black field, hairline borders, 2–3px radii. Orange is **state**: sequence
  numbers, active filters, verify-passed marks, the seam between agent and model.
- JetBrains Mono for every digest, sequence number, timestamp, event type, and
  command. Inter for prose. DotGothic16 only for the page title and stat values.
- No green "success" color exists in this system — verification success is
  `VERIFIED` in `--orange-hot`, matching the landing terminal transcript.
- Diagrams stay explanatory: the chain rail is a drawn SVG path with node ticks,
  not a stock chart.

---

## 3. Tokens

Reuse `.dash` custom properties verbatim (`--bg` `#000`, `--panel` `#060606`,
`--line` `#1d1d1d`, `--orange` `#ff571a`, `--mono`, `--pixel`, etc.). Page adds
only semantic aliases:

| Token | Value | Use |
|---|---|---|
| `--seq` | `var(--orange)` | sequence numbers, node indices |
| `--digest` | `#b6b1a8` | hash values, dimmed further on hover-reveal |
| `--warn-line` | `rgba(255,87,26,.32)` | border for blocked/policy events |
| `--ok-line` | `rgba(255,87,26,.18)` | border for clean allow events |

State colors remain monochrome + orange. A `BLOCKED_*` policy action gets the
stronger orange border; `ALLOW`/`TOKENIZE_AND_FORWARD` gets the quieter one.
There is no red — blocked is a policy outcome, not an error.

---

## 4. Page anatomy

```
┌─ dash-top (existing shell, nav gains "Agents" item) ─────────────┐
│
│  Page head:  eyebrow "evidence plane" · title "Agent log"        │
│              lede · session picker · [Verify chain] [Export]     │
│
│  ┌─ Stat strip (4 cells, .ov-stat pattern) ────────────────────┐ │
│  │ events · entities masked · policy blocks · chain height     │ │
│  └─────────────────────────────────────────────────────────────┘ │
│
│  ┌─ Chain rail (full width) ───────────────────────────────────┐ │
│  │ drawn SVG: node ticks seq 0→n, broken links render as a    │ │
│  │ gap; current head pulses once on load, then static         │ │
│  └─────────────────────────────────────────────────────────────┘ │
│
│  ┌─ Event table (main, ~1.6fr) ──┐  ┌─ Node inspector (1fr) ──┐ │
│  │ seq │ time │ type │ action   │  │ selected node's full      │ │
│  │     │      │      │ digests… │  │ record: all fields,      │ │
│  │     │      │      │          │  │ prev_hash → node_hash,   │ │
│  │     │      │      │          │  │ signature status         │ │
│  └──────────────────────────────┘  └──────────────────────────┘ │
│
│  Verify transcript strip (collapsible, .ov-cmd pattern):
│    $ chainmark-verify events.jsonl manifest.json
│    sequence 0..41 continuous · 42 links intact · merkle root …
│    signature ECDSA P-256 … VALID · result VERIFIED · exit 0
└──────────────────────────────────────────────────────────────────┘
```

### 4.1 Page head

- Eyebrow: `evidence plane · session <id>` in mono orange.
- Title: `Agent log` in `--pixel`.
- Lede: one sentence — "Every agent action sealed into the session's Merkle
  chain. Digests only; raw payloads never leave the vault."
- Right side: session selector (mono, hairline) + the two primary actions.
  `Verify chain` is ghost; `Export pack` is primary orange.

### 4.2 Stat strip

Four `.ov-stat` cells:

| Label | Value | Foot |
|---|---|---|
| `chain height` | `42` | `seq 0 → 41 · monotonic` |
| `entities masked` | `17` | `6 types · vault scoped` |
| `policy blocks` | `1` | `BLOCKED_UNREDACTABLE` |
| `merkle root` | `9f3a…c1d0` | truncated mono, copy on click |

### 4.3 Chain rail

Full-width panel, ~120px. SVG draws the node hashes as ticks on a horizontal
rail, seq numbers above in orange mono. Links between adjacent nodes are
1px hairlines; a broken `prev_hash` renders that segment dashed and the
inspector flags it. Hovering a tick highlights the corresponding table row
(bidirectional selection). Static frame must remain readable — ticks, numbers,
and one caption `seq 0 → n · sha-256 chained`.

### 4.4 Event table

Columns: `seq` (orange mono), `time` (mono, UTC), `event_type` (mono
uppercase), `policy_action` (chip: orange-outline for tokenize/block, dim for
allow), `entities` (comma list or `—`), `input → output` (two truncated
digests with a `→`), `node_hash` (truncated, hover reveals full + copy).

Row states:
- default: `#0a0a0a` hover
- selected: `rgba(255,87,26,.05)` background + left 2px orange edge
- blocked events: `policy_action` chip gets `--warn-line` border

New events append at the bottom with a 240ms fade-rise; no layout shift
(reserve row height).

### 4.5 Node inspector

Right column, sticky. Shows the selected `EvidenceEvent` as a key/value ledger:

```
seq            07
session        sess_9f2c…
event_type     TOOL_CALL_EGRESS
action         TOKENIZE_AND_FORWARD
entities       PAN, EMAIL
tokens         cm_pan_9f2c…, cm_mail_41ab…
input_digest   3b1e…
sanitized      77aa…
prev_hash      5c02…
node_hash      e91f…
```

Footer of inspector: `verify this node` link that runs the single-node hash
check client-side and prints `node hash OK` / `MISMATCH` in mono.

### 4.6 Verify transcript

Reuses the `.ov-cmd` terminal pattern. Lines are mono 10.5–11.5px; the final
`result VERIFIED · exit 0` line is `--orange-hot`. Failure renders the first
broken index and stops — same fail-closed posture as `verify_chain()`.

---

## 5. Event taxonomy (what the logger records)

Extends `EvidenceEvent.event_type`. All values uppercase snake:

| Event type | When | Typical action |
|---|---|---|
| `AGENT_SESSION_OPEN` | agent registers a session | `ALLOW` |
| `AGENT_SESSION_CLOSE` | session ends / exports | `SEAL` |
| `TOOL_CALL_EGRESS` | tool args leave the agent | `TOKENIZE_AND_FORWARD` / `BLOCKED_UNREDACTABLE` |
| `TOOL_RESULT_INGRESS` | tool output returns | `DETOKENIZE_FOR_CLIENT` |
| `LLM_PROMPT_EGRESS` | existing proxy event | unchanged |
| `LLM_COMPLETION_INGRESS` | existing proxy event | unchanged |
| `POLICY_DECISION` | evaluator allow/deny | `ALLOW` / `BLOCKED_POLICY` |
| `CHAIN_SEAL` | periodic Merkle root snapshot | `SEAL` |

Schema note for implementation: agent events that aren't prompt→response pairs
should carry `payload_digest` (hash of canonical JSON) rather than forcing the
`input_digest`/`sanitized_digest` pair. `entities_detected`, `tokens_mapped`,
`policy_action`, `prev_hash`, `node_hash` stay identical — the chain math
doesn't change.

---

## 6. Motion

Same rules as landing: slow, mechanical, quiet.

- Row append: 240ms rise + fade, `cubic-bezier(0.2,0.7,0.2,1)`.
- Selection: instant background, 160ms edge fade.
- Chain rail head tick: one 600ms pulse on load, then static.
- Verify run: transcript lines appear sequentially, 90ms stagger, final line
  holds. No spinner, no progress bar — the transcript *is* the progress.
- `prefers-reduced-motion`: all of the above collapse; rail renders final state.

---

## 7. Responsive

| Breakpoint | Changes |
|---|---|
| ≤1080 | inspector drops below table; stat strip 2×2 |
| ≤760 | chain rail hides tick labels, keeps rail + caption; table becomes card list (seq + type + action per card, tap expands inspector inline) |
| ≤560 | stat strip 1 column… no — 2 columns, values stay `--pixel` 24px; verify transcript scrolls horizontally with `overflow-wrap:anywhere` on digests |

No horizontal page scroll at any width.

---

## 8. Accessibility

- Table has real `<th scope>`; the card-list mobile variant keeps the same
  DOM order so screen readers get seq → type → action.
- Chain rail is `aria-hidden` decorative; the same info exists as the stat
  strip and table.
- Verify transcript uses `role="log"` `aria-live="polite"` so results are
  announced without stealing focus.
- Every truncated digest has a copy button with `aria-label="Copy node hash"`;
  full value is in the inspector, never only in `title`.
- Selected row uses `aria-selected` inside `role="grid"` or plain list semantics
  — pick one, don't mix.

---

## 9. Copy & voice

- Labels lowercase mono (`chain height`, `policy blocks`, `verify chain`).
- Verification speaks in the verifier's own words: `sequence continuous`,
  `links intact`, `signature VALID`, `result VERIFIED · exit 0`.
- Empty states are factual: `no events sealed for this session` — never
  "Looks like nothing here!".
- Blocked events name the policy reason, not an error: `sensitive_value_
  could_not_be_neutralized`, matching the gateway's 422 detail.

---

## 10. Implementation guardrails

1. **Reuse `.dash` tokens and `.ov-*`/`.pg-*`/`.dash-panel` classes** — this page
   should add ~150 lines to `dashboard.css`, not a new stylesheet.
2. **Orange marks chain position and state only.** Digests are cream/gray;
   only `seq`, the rail, and verified marks are orange.
3. **Digests are mono, always.** Truncate with middle-ellipsis (`3b1e…c1d0`),
   never end-ellipsis — the tail is the distinguishing part.
4. **The page must work with zero events** — empty chain rail, `seq —` head,
   verify returns `empty chain · nothing to verify`.
5. **No raw payloads.** The inspector shows digests and metadata only; if a
   future field would carry content, it goes through the vault first.
6. **Verify must run the same checks as `chainmark-verify`** — sequence
  continuity, prev_hash linkage, node hash recomputation, then signature.
   Client-side for UX, CLI remains the source of truth for auditors.
