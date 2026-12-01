# Chainmark AI — Design System

Visual system across the landing experience, documentation portal, authentication views, and operator dashboard.

## Palette & Surfaces

- **Ground:** `#000000` (obsidian) with elevated panels `#050505` / `#070707` / `#0b0b0b`
- **Borders:** `1px solid` hairlines (`#242424`, `#333333`) with `2px–3px` corners
- **Text:** `#f2efe9` primary cream, `#dedad3` soft body, `#9a958c` muted metadata
- **Brand & State Accent:** `#a855f7` primary violet, `#c084fc` active highlight, `#7c3aed` deep accent (used strictly to communicate brand identity, tokenization seam transformations, and verified state)

## Typography

| Role | Family | Files |
| --- | --- | --- |
| Display headings & numerals | `DotGothic16` | `landing.css`, `dashboard.css`, `docs.css` |
| UI & prose body | `Inter` | `landing.css`, `dashboard.css`, `auth.css` |
| Digests, sequences, commands & telemetry | `JetBrains Mono` | All UI surfaces |
| Workflow topology labels & edge annotations | `IBM Plex Sans`, `Newsreader` | `FlowField.jsx`, `landing.css` |

## Key Visual Components

- [`frontend/src/components/BrandMark.jsx`](frontend/src/components/BrandMark.jsx) — 6-fold interwoven geometric chain aperture SVG + center star
- [`frontend/src/HeroSeam.jsx`](frontend/src/HeroSeam.jsx) — 2.5D isometric agent/seam/model stack linked to an appending Merkle evidence spine
- [`frontend/src/FlowField.jsx`](frontend/src/FlowField.jsx) — Request-path architectural graph
- [`frontend/src/ScanFlow.jsx`](frontend/src/ScanFlow.jsx) — Side-by-side raw outbound vs. sealed inbound payload walkthrough
