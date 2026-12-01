import { useEffect, useState } from 'react'
import BrandMark from './components/BrandMark'

const SCENARIOS = [
  { tag: 'PAN', algo: 'Luhn ✓', raw: '4242 •••• 4242', tok: 'cm_pan_91c4', digest: 'a4f9·2e1c' },
  { tag: 'KEY', algo: 'Entropy', raw: 'sk_live_94fA…', tok: 'cm_key_7b02', digest: '8c31·d40a' },
  { tag: 'IBAN', algo: 'Mod97 ✓', raw: 'DE89 3704…00', tok: 'cm_iban_3d88', digest: 'f10e·77b9' },
  { tag: 'UID', algo: 'Verhoeff ✓', raw: '7992 8410 52', tok: 'cm_uid_5a19', digest: '29bd·c831' },
  { tag: 'MAIL', algo: 'Pattern', raw: 'bill@acme.io', tok: 'cm_mail_4e61', digest: '64a2·09f4' },
]

const CX = 170
const SLOT_YS = [72, 168, 264, 360]
const EXIT_Y = -26

function buildInitialBlocks() {
  const initial = []
  let prev = '0000·0000'
  for (let i = 0; i < 4; i += 1) {
    const seq = 39 + i
    const scenario = SCENARIOS[i % SCENARIOS.length]
    initial.push({
      seq,
      prev,
      ...scenario,
      animatedMount: false,
    })
    prev = scenario.digest
  }
  return initial
}

function formatSeq(seq) {
  return String(seq).padStart(4, '0')
}

function isoPlate(cx, cy, rx, ry, depth) {
  return {
    top: `${cx},${cy - ry} ${cx + rx},${cy} ${cx},${cy + ry} ${cx - rx},${cy}`,
    bevelLeft: `${cx - rx},${cy} ${cx},${cy + ry} ${cx},${cy + ry + depth} ${cx - rx},${cy + depth}`,
    bevelRight: `${cx},${cy + ry} ${cx + rx},${cy} ${cx + rx},${cy + depth} ${cx},${cy + ry + depth}`,
  }
}

function isoGridLines(cx, cy, rx, ry) {
  const steps = [-0.45, 0, 0.45]
  const lines = []
  steps.forEach((t, idx) => {
    const dx = rx * 0.5
    const dy = ry * 0.5
    const ox = t * dx
    const oy = t * dy
    lines.push({
      id: `u-${idx}`,
      x1: cx + ox - dx,
      y1: cy + oy + dy,
      x2: cx + ox + dx,
      y2: cy + oy - dy,
    })
    lines.push({
      id: `v-${idx}`,
      x1: cx - ox - dx,
      y1: cy + oy - dy,
      x2: cx - ox + dx,
      y2: cy + oy + dy,
    })
  })
  return lines
}

const AGENT_PLATE = isoPlate(CX, 110, 112, 54, 7)
const SEAM_PLATE = isoPlate(CX, 282, 138, 66, 9)
const MODEL_PLATE = isoPlate(CX, 456, 112, 54, 7)

const AGENT_GRID = isoGridLines(CX, 110, 112, 54)
const SEAM_GRID = isoGridLines(CX, 282, 138, 66)
const MODEL_GRID = isoGridLines(CX, 456, 112, 54)

/**
 * Hero graphic: Layered 2.5D interceptor planes synchronized with a live
 * strictly-monotonic Merkle evidence chain spine.
 *
 * Each beat triggers an outbound raw signal downward into the Chainmark plane,
 * ripples the isometric aperture, sends an opaque token onto the foundation
 * model plane, shoots a signature tap across the PCB trace, and commits the
 * newly sealed block into the spine upon arrival (t=680ms).
 */
export default function HeroSeam() {
  const [state, setState] = useState(() => {
    const initial = buildInitialBlocks()
    const head = initial[initial.length - 1]
    return {
      beat: 0,
      headSeq: head.seq,
      egressScenario: head,
      sealedScenario: head,
      blocks: initial,
    }
  })

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (media.matches) return undefined

    let startTimer = 0
    let sealTimer = 0
    let loopTimer = 0
    let reduced = media.matches

    const runBeat = () => {
      if (reduced || document.visibilityState === 'hidden') return

      let targetSeq = 0
      setState((prev) => {
        targetSeq = prev.headSeq + 1
        const scenario = SCENARIOS[(targetSeq - 39) % SCENARIOS.length]
        return {
          ...prev,
          beat: prev.beat + 1,
          egressScenario: scenario,
        }
      })

      window.clearTimeout(sealTimer)
      sealTimer = window.setTimeout(() => {
        if (reduced || document.visibilityState === 'hidden') return
        setState((prev) => {
          const nextSeq = prev.headSeq + 1
          const scenario = SCENARIOS[(nextSeq - 39) % SCENARIOS.length]
          const tailBlock = prev.blocks[prev.blocks.length - 1]
          const nextBlock = {
            seq: nextSeq,
            prev: tailBlock ? tailBlock.digest : '0000·0000',
            ...scenario,
            animatedMount: true,
          }
          return {
            ...prev,
            headSeq: nextSeq,
            sealedScenario: scenario,
            blocks: [...prev.blocks.slice(-4), nextBlock],
          }
        })
      }, 680)
    }

    const startCycle = () => {
      window.clearTimeout(startTimer)
      window.clearTimeout(sealTimer)
      window.clearInterval(loopTimer)
      if (reduced || document.visibilityState === 'hidden') return
      startTimer = window.setTimeout(() => {
        runBeat()
        loopTimer = window.setInterval(runBeat, 3500)
      }, 180)
    }

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        window.clearTimeout(startTimer)
        window.clearTimeout(sealTimer)
        window.clearInterval(loopTimer)
      } else {
        startCycle()
      }
    }

    const onMotionChange = (event) => {
      reduced = event.matches
      if (reduced) {
        window.clearTimeout(startTimer)
        window.clearTimeout(sealTimer)
        window.clearInterval(loopTimer)
      } else {
        startCycle()
      }
    }

    startCycle()
    document.addEventListener('visibilitychange', onVisibility)
    media.addEventListener('change', onMotionChange)

    return () => {
      window.clearTimeout(startTimer)
      window.clearTimeout(sealTimer)
      window.clearInterval(loopTimer)
      document.removeEventListener('visibilitychange', onVisibility)
      media.removeEventListener('change', onMotionChange)
    }
  }, [])

  const { beat, headSeq, egressScenario, sealedScenario, blocks } = state
  const isExitingTop = blocks.length === 5

  return (
    <div className="seam">
      <svg
        className="seam-svg"
        viewBox="0 0 568 536"
        fill="none"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <radialGradient id="hs-seam-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#a855f7" stopOpacity="0.24" />
            <stop offset="65%" stopColor="#7c3aed" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="hs-seam-surface" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#160f28" />
            <stop offset="50%" stopColor="#0e091b" />
            <stop offset="100%" stopColor="#090712" />
          </linearGradient>

          <linearGradient id="hs-beam-raw" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f2efe9" stopOpacity="0" />
            <stop offset="50%" stopColor="#f2efe9" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
          </linearGradient>

          <linearGradient id="hs-beam-tok" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.12" />
            <stop offset="50%" stopColor="#a855f7" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#f3e8ff" stopOpacity="1" />
          </linearGradient>

          <linearGradient id="hs-beam-ret-tok" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#c084fc" stopOpacity="0.96" />
          </linearGradient>

          <linearGradient id="hs-beam-ret-raw" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#f2efe9" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.95" />
          </linearGradient>

          <linearGradient id="hs-chain-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="8%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="94%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>

          <mask id="hs-chain-mask">
            <rect x="350" y="54" width="214" height="404" fill="url(#hs-chain-fade)" />
          </mask>
        </defs>

        {/* Ambient ground shadow beneath stack ---------------------------- */}
        <ellipse cx={CX} cy="496" rx="142" ry="34" fill="url(#hs-seam-glow)" opacity="0.45" />
        <ellipse cx={CX} cy="316" rx="156" ry="44" fill="url(#hs-seam-glow)" />

        {/* ================================================================
            LAYER 1 · PLANE 03 — FOUNDATION MODEL (Bottom Wafer)
            ================================================================ */}
        <g className="hs-plane hs-plane-model">
          <polygon points={MODEL_PLATE.bevelLeft} className="hs-bevel-l" />
          <polygon points={MODEL_PLATE.bevelRight} className="hs-bevel-r" />
          <polygon points={MODEL_PLATE.top} className="hs-top-model" />
          {MODEL_GRID.map((line) => (
            <line key={`mg-${line.id}`} {...line} className="hs-grid-line" />
          ))}
          <ellipse cx="146" cy="450" rx="6.5" ry="3.2" className="hs-port-well is-tok" />
          <ellipse cx="194" cy="462" rx="6.5" ry="3.2" className="hs-port-well is-dim" />
          <g transform="translate(146 450)">
            <g className="hs-scale-iso">
              <circle
                key={`mp-${beat}`}
                cx="0"
                cy="0"
                r="7.5"
                className={`hs-ring-ping is-tok ${beat > 0 ? 'is-live' : ''}`}
              />
            </g>
          </g>
        </g>

        {/* ================================================================
            LAYER 2 · LOWER SHAFTS (Chainmark Seam <-> Foundation Model)
            ================================================================ */}
        <g className="hs-shafts-lower">
          <line x1="146" y1="292" x2="146" y2="450" className="hs-rail is-tok" />
          <line x1="146" y1="292" x2="146" y2="450" className="hs-rail-flow is-down is-tok" />

          <line x1="194" y1="462" x2="194" y2="300" className="hs-rail is-ret" />
          <line x1="194" y1="462" x2="194" y2="300" className="hs-rail-flow is-up is-tok" />

          {beat > 0 ? (
            <g key={`low-${beat}`}>
              <rect
                x="143"
                y="296"
                width="6"
                height="30"
                rx="3"
                fill="url(#hs-beam-tok)"
                className="hs-pulse hs-pulse-down-tok"
              />
              <rect
                x="191"
                y="432"
                width="6"
                height="28"
                rx="3"
                fill="url(#hs-beam-ret-tok)"
                className="hs-pulse hs-pulse-up-tok"
              />
            </g>
          ) : (
            <rect
              x="143"
              y="376"
              width="6"
              height="26"
              rx="3"
              fill="url(#hs-beam-tok)"
              opacity="0.88"
            />
          )}
        </g>

        {/* ================================================================
            LAYER 3 · PLANE 02 — CHAINMARK SEAM (Middle Hero Focal Wafer)
            ================================================================ */}
        <g className="hs-plane hs-plane-seam">
          <polygon points={SEAM_PLATE.bevelLeft} className="hs-bevel-seam-l" />
          <polygon points={SEAM_PLATE.bevelRight} className="hs-bevel-seam-r" />
          <polygon points={SEAM_PLATE.top} fill="url(#hs-seam-surface)" className="hs-top-seam" />

          {SEAM_GRID.map((line) => (
            <line key={`sg-${line.id}`} {...line} className="hs-grid-line is-seam" />
          ))}

          <polygon
            points={isoPlate(CX, 282, 114, 54.5, 0).top}
            className="hs-seam-inner-rim"
          />

          <g transform={`translate(${CX} 282)`}>
            <g className="hs-scale-iso">
              <circle cx="0" cy="0" r="46" className="hs-iris-ring" />
              <circle cx="0" cy="0" r="30" className="hs-iris-ring is-inner" />
              {beat > 0 && (
                <circle key={`rip-${beat}`} cx="0" cy="0" r="32" className="hs-seam-ripple" />
              )}
            </g>
          </g>

          <ellipse cx="146" cy="274" rx="7" ry="3.5" className="hs-port-well is-raw" />
          <circle cx="146" cy="274" r="2.2" className="hs-port-dot" />
          <ellipse cx="194" cy="290" rx="6.5" ry="3.2" className="hs-port-well is-tok" />
          <circle cx="194" cy="290" r="2" className="hs-port-dot is-tok" />

          <circle
            cx={CX}
            cy="275"
            r="17"
            className={`hs-logo-collar ${beat > 0 ? 'is-live' : ''}`}
            key={`lc-${beat}`}
          />
          <BrandMark asGroup className="hs-logo" x={CX - 14} y={261} size={28} />

          <circle cx="308" cy="282" r="2.8" className="hs-tap-pad" />
        </g>

        {/* ================================================================
            LAYER 4 · UPPER SHAFTS (Agent Runtime <-> Chainmark Seam)
            ================================================================ */}
        <g className="hs-shafts-upper">
          <line x1="146" y1="148" x2="146" y2="274" className="hs-rail" />
          <line x1="146" y1="148" x2="146" y2="274" className="hs-rail-flow is-down" />

          <line x1="194" y1="290" x2="194" y2="152" className="hs-rail is-ret" />
          <line x1="194" y1="290" x2="194" y2="152" className="hs-rail-flow is-up" />

          {beat > 0 && (
            <g key={`up-${beat}`}>
              <rect
                x="143.5"
                y="148"
                width="5"
                height="28"
                rx="2.5"
                fill="url(#hs-beam-raw)"
                className="hs-pulse hs-pulse-down-raw"
              />
              <rect
                x="191.5"
                y="262"
                width="5"
                height="26"
                rx="2.5"
                fill="url(#hs-beam-ret-raw)"
                className="hs-pulse hs-pulse-up-raw"
              />
            </g>
          )}
        </g>

        {/* ================================================================
            LAYER 5 · PLANE 01 — AGENT RUNTIME (Top Wafer)
            ================================================================ */}
        <g className="hs-plane hs-plane-agent">
          <polygon points={AGENT_PLATE.bevelLeft} className="hs-bevel-l" />
          <polygon points={AGENT_PLATE.bevelRight} className="hs-bevel-r" />
          <polygon points={AGENT_PLATE.top} className="hs-top-agent" />
          {AGENT_GRID.map((line) => (
            <line key={`ag-${line.id}`} {...line} className="hs-grid-line" />
          ))}

          <ellipse cx="146" cy="104" rx="6" ry="3" className="hs-port-well is-raw" />
          <circle
            key={`ep-${beat}`}
            cx="146"
            cy="104"
            r="2.4"
            className={`hs-emitter-dot ${beat > 0 ? 'is-live' : ''}`}
          />
          <ellipse cx="194" cy="116" rx="5.5" ry="2.8" className="hs-port-well is-dim" />
        </g>

        {/* ================================================================
            LEFT CALLOUTS — Technical Blueprint Annotations
            ================================================================ */}
        <g className="hs-callouts">
          <polyline points="146,68 132,44 12,44" className="hs-leader" />
          <circle cx="146" cy="68" r="2.2" className="hs-leader-dot" />
          <text x="12" y="34" className="hs-label-title">
            01 // AGENT RUNTIME
          </text>
          <text x="12" y="58" className="hs-label-sub">
            raw · {egressScenario.raw}
          </text>

          <polyline points="134,233 122,218 12,218" className="hs-leader is-seam" />
          <circle cx="134" cy="233" r="2.2" className="hs-leader-dot is-seam" />
          <text x="12" y="208" className="hs-label-title is-seam">
            02 // CHAINMARK SEAM
          </text>
          <g key={`st-${beat}`} className={`hs-stages ${beat > 0 ? 'is-live' : ''}`}>
            <text x="12" y="233" className="hs-stage hs-stage-1">
              <tspan className="hs-stage-k">DET</tspan>
            </text>
            <text x="41" y="233" className="hs-stage hs-stage-2">
              <tspan className="hs-stage-k">· TOK</tspan>
            </text>
            <text x="80" y="233" className="hs-stage hs-stage-3">
              <tspan className="hs-stage-k">· SIG</tspan>
            </text>
          </g>

          <polyline points="146,504 12,504" className="hs-leader" />
          <circle cx="146" cy="504" r="2.2" className="hs-leader-dot is-tok" />
          <text x="12" y="495" className="hs-label-title">
            03 // FOUNDATION MODEL
          </text>
          <text x="12" y="519" className="hs-label-sub is-tok">
            {sealedScenario.tok} · 0 plaintext
          </text>
        </g>

        {/* ================================================================
            PCB SEAL CONDUIT (Chainmark Seam -> Evidence Chain Mint Dock)
            ================================================================ */}
        <g className="hs-conduit">
          <path
            d="M 308 282 H 328 L 336 290 V 389 L 344 397 H 362"
            className="hs-conduit-base"
          />
          {beat > 0 && (
            <path
              key={`cd-${beat}`}
              d="M 308 282 H 328 L 336 290 V 389 L 344 397 H 362"
              pathLength="100"
              className="hs-conduit-pulse"
            />
          )}
          <circle cx="362" cy="397" r="2.6" className="hs-tap-pad" />
        </g>

        {/* ================================================================
            RIGHT COLUMN — APPENDING EVIDENCE CHAIN SPINE
            ================================================================ */}
        <g className="hs-evidence">
          <text x="362" y="34" className="hs-chain-head-title">
            EVIDENCE CHAIN
          </text>
          <text x="554" y="34" className="hs-seq-head">
            SEQ #{formatSeq(headSeq)}
          </text>
          <line x1="362" y1="44" x2="554" y2="44" className="hs-head-rule" />

          <line x1="458" y1="60" x2="458" y2="442" className="hs-spine-axis" />

          <g className="hs-mint-frame">
            <path d="M 357 368 V 355 H 370" />
            <path d="M 546 355 H 559 V 368" />
            <path d="M 357 426 V 439 H 370" />
            <path d="M 546 439 H 559 V 426" />
          </g>

          <g mask="url(#hs-chain-mask)">
            {blocks.map((block, index) => {
              const slotIndex = isExitingTop ? index - 1 : index
              const yPos = slotIndex < 0 ? EXIT_Y : SLOT_YS[slotIndex]
              const isNewest = block.seq === headSeq
              const slotOpacity =
                slotIndex < 0 ? 0 : slotIndex === 0 ? 0.58 : slotIndex === 1 ? 0.78 : slotIndex === 2 ? 0.92 : 1

              return (
                <g
                  key={block.seq}
                  className={`hs-ev-slot ${isNewest ? 'is-head' : ''}`}
                  style={{
                    transform: `translate3d(362px, ${yPos}px, 0)`,
                    opacity: slotOpacity,
                  }}
                >
                  <g className={`hs-ev-inner ${block.animatedMount ? 'is-enter' : ''}`}>
                    <line x1="96" y1="-22" x2="96" y2="0" className="hs-link-stem" />
                    <polygon points="96,-14 99,-11 96,-8 93,-11" className="hs-link-node" />

                    <rect
                      x="0"
                      y="0"
                      width="192"
                      height="74"
                      rx="3"
                      className={`hs-ev-card ${isNewest ? 'is-newest' : ''}`}
                    />

                    <text x="12" y="21" className="hs-ev-seq">
                      #{formatSeq(block.seq)}
                    </text>
                    <rect x="54" y="10.5" width="32" height="14" rx="2" className="hs-ev-pill" />
                    <text x="70" y="20.5" className="hs-ev-pill-t">
                      {block.tag}
                    </text>
                    <text x="180" y="21" className={`hs-ev-sig ${isNewest ? 'is-newest' : ''}`}>
                      P-256 ✓
                    </text>

                    <text x="12" y="43" className="hs-ev-tok">
                      {block.tok}
                    </text>
                    <text x="180" y="43" className="hs-ev-algo">
                      {block.algo}
                    </text>

                    <text x="12" y="61" className="hs-ev-hash">
                      prev:{block.prev} → sha:{block.digest}
                    </text>
                  </g>
                </g>
              )
            })}
          </g>

          <text x="458" y="460" className="hs-chain-foot">
            FAIL-CLOSED · MONOTONIC 0 → {headSeq}
          </text>
        </g>
      </svg>

      <p className="seam-cap">
        every hop crosses the seam · sealed with ecdsa p-256
      </p>
    </div>
  )
}
