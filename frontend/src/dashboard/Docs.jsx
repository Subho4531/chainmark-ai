import { ArrowUpRight } from 'lucide-react'
import { Link } from '../router'
import DocsPortal from '../docs/DocsPortal'

export default function Docs() {
  return (
    <div className="docs">
      <header className="dash-page-head">
        <div>
          <p className="dash-eyebrow">Reference</p>
          <h1 className="dash-title">Documentation</h1>
          <p className="dash-lede">
            Complete engineering documentation for the Rust proxy gateway, Option 2 Cloud control
            plane, deterministic detectors, and offline verifier.
          </p>
        </div>
        <Link className="dash-btn dash-btn-ghost" to="/docs">
          Standalone reader
          <ArrowUpRight size={14} />
        </Link>
      </header>

      <DocsPortal variant="dashboard" initialDocId="overview" />
    </div>
  )
}
