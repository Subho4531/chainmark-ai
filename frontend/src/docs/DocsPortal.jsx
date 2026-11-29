import { useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  Copy,
  FileText,
  Folder,
  FolderOpen,
  Menu,
  Search,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react'
import { Link } from '../router'
import { useAuth } from '../auth/AuthContext'
import { markSrc, markSrcSet } from '../logo'
import { DOCS_PAGES, DOCS_TREE, ORDERED_DOCS } from './docsData'
import './docs.css'

function collectParentIds(nodes, parents = []) {
  for (const node of nodes) {
    if (node.children?.length) {
      parents.push(node.id)
      collectParentIds(node.children, parents)
    }
  }
  return parents
}

const ALL_GROUP_IDS = collectParentIds(DOCS_TREE)

function findNodeAncestors(nodes, targetId, trail = []) {
  for (const node of nodes) {
    if (node.id === targetId) return trail
    if (node.children?.length) {
      const found = findNodeAncestors(node.children, targetId, [...trail, node.id])
      if (found) return found
    }
  }
  return null
}

function pageMatchesQuery(id, q) {
  const page = DOCS_PAGES[id]
  if (!page) return false
  if (
    page.title.toLowerCase().includes(q) ||
    page.category.toLowerCase().includes(q) ||
    page.lede.toLowerCase().includes(q)
  ) {
    return true
  }
  return page.sections?.some((sec) => sec.heading.toLowerCase().includes(q)) ?? false
}

function filterTree(nodes, query) {
  if (!query) return nodes
  const q = query.trim().toLowerCase()
  const filtered = []
  for (const node of nodes) {
    const titleHit = node.title.toLowerCase().includes(q)
    const leafHit = DOCS_PAGES[node.id] ? pageMatchesQuery(node.id, q) : false
    if (node.children?.length) {
      const matchedChildren = filterTree(node.children, q)
      if (matchedChildren.length > 0 || titleHit) {
        filtered.push({
          ...node,
          children: matchedChildren.length > 0 ? matchedChildren : node.children,
        })
      }
    } else if (titleHit || leafHit) {
      filtered.push(node)
    }
  }
  return filtered
}

function CodeBlock({ lang = 'bash', title, code, onCopy, copiedKey, marker }) {
  const isCopied = copiedKey === marker
  return (
    <div className="cm-code-wrap">
      <div className="cm-code-head">
        <div className="cm-code-meta">
          <span className="cm-code-lang">{lang}</span>
          {title ? <span className="cm-code-title">{title}</span> : null}
        </div>
        <button
          type="button"
          className="cm-copy-btn"
          onClick={() => onCopy(code, marker)}
          aria-label={`Copy ${title || lang} snippet`}
        >
          {isCopied ? <Check size={13} /> : <Copy size={13} />}
          <span>{isCopied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="cm-code-pre">
        <code>{code}</code>
      </pre>
    </div>
  )
}

function TreeBranch({ node, depth, activeId, expandedSet, forceExpand, onToggle, onSelect }) {
  const hasChildren = Boolean(node.children?.length)
  const isLeaf = Boolean(DOCS_PAGES[node.id]) && !hasChildren
  const isExpanded = forceExpand || expandedSet.has(node.id)
  const isActive = activeId === node.id

  if (hasChildren) {
    return (
      <li className={`cm-tree-item is-branch depth-${depth}`}>
        <button
          type="button"
          className={`cm-tree-toggle ${depth === 0 ? 'is-root-folder' : ''}`}
          aria-expanded={isExpanded}
          onClick={() => onToggle(node.id)}
        >
          <ChevronRight
            size={13}
            className={`cm-tree-chevron ${isExpanded ? 'is-open' : ''}`}
            aria-hidden="true"
          />
          {depth === 0 ? null : isExpanded ? (
            <FolderOpen size={13} className="cm-tree-folder-icon" aria-hidden="true" />
          ) : (
            <Folder size={13} className="cm-tree-folder-icon" aria-hidden="true" />
          )}
          <span className="cm-tree-label">{node.title}</span>
        </button>

        {isExpanded ? (
          <ul className="cm-tree-children" role="group">
            {node.children.map((child) => (
              <TreeBranch
                key={child.id}
                node={child}
                depth={depth + 1}
                activeId={activeId}
                expandedSet={expandedSet}
                forceExpand={forceExpand}
                onToggle={onToggle}
                onSelect={onSelect}
              />
            ))}
          </ul>
        ) : null}
      </li>
    )
  }

  return (
    <li className={`cm-tree-item is-leaf depth-${depth}`}>
      <button
        type="button"
        className={`cm-tree-leaf-btn ${isActive ? 'is-active' : ''}`}
        aria-current={isActive ? 'page' : undefined}
        onClick={() => isLeaf && onSelect(node.id)}
      >
        <FileText size={12} className="cm-tree-file-icon" aria-hidden="true" />
        <span className="cm-tree-leaf-label">{node.title}</span>
        {node.badge ? <span className="cm-tree-badge">{node.badge}</span> : null}
      </button>
    </li>
  )
}

export default function DocsPortal({
  variant = 'standalone',
  initialDocId = 'overview',
  onNavigateDoc,
}) {
  const { user } = useAuth()
  const safeInitial = DOCS_PAGES[initialDocId] ? initialDocId : 'overview'
  const [internalDocId, setInternalDocId] = useState(safeInitial)
  const activeId = DOCS_PAGES[initialDocId] && variant === 'standalone' ? initialDocId : internalDocId

  const [query, setQuery] = useState('')
  const [copiedKey, setCopiedKey] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const articleRef = useRef(null)

  const [expandedSet, setExpandedSet] = useState(() => {
    const ancestors = findNodeAncestors(DOCS_TREE, safeInitial) || []
    return new Set(['getting-started', 'quickstart', 'core-engine', 'protocols', ...ancestors])
  })

  const activePage = DOCS_PAGES[activeId] || DOCS_PAGES.overview
  const filteredTree = useMemo(() => filterTree(DOCS_TREE, query), [query])
  const forceExpand = query.trim().length > 0

  const currentIdx = useMemo(
    () => ORDERED_DOCS.findIndex((p) => p.id === activePage.id),
    [activePage.id],
  )
  const prevPage = currentIdx > 0 ? ORDERED_DOCS[currentIdx - 1] : null
  const nextPage =
    currentIdx >= 0 && currentIdx < ORDERED_DOCS.length - 1 ? ORDERED_DOCS[currentIdx + 1] : null

  const toggleGroup = (id) => {
    setExpandedSet((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const expandAll = () => setExpandedSet(new Set(ALL_GROUP_IDS))
  const collapseAll = () => setExpandedSet(new Set())

  const selectDoc = (id) => {
    if (!DOCS_PAGES[id]) return
    const ancestors = findNodeAncestors(DOCS_TREE, id) || []
    setExpandedSet((prev) => {
      const next = new Set(prev)
      for (const anc of ancestors) next.add(anc)
      return next
    })
    setInternalDocId(id)
    setSidebarOpen(false)
    if (onNavigateDoc) {
      onNavigateDoc(id)
    }
    if (articleRef.current) {
      articleRef.current.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const handleCopy = async (text, marker) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(marker)
      window.setTimeout(() => setCopiedKey(''), 1800)
    } catch {
      setCopiedKey('')
    }
  }

  const scrollToSection = (sectionId) => {
    const root = articleRef.current || document
    const el = root.querySelector(`[data-doc-section="${sectionId}"]`)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const isStandalone = variant === 'standalone'

  return (
    <div className={`cm-docs is-${variant}`}>
      {isStandalone ? (
        <header className="cm-docs-topbar">
          <div className="cm-docs-topbar-left">
            <button
              type="button"
              className="cm-docs-mobile-btn"
              aria-label={sidebarOpen ? 'Close navigation' : 'Open navigation'}
              onClick={() => setSidebarOpen((v) => !v)}
            >
              {sidebarOpen ? <X size={17} /> : <Menu size={17} />}
            </button>
            <Link className="cm-docs-brand" to="/" aria-label="Chainmark AI home">
              <img
                src={markSrc(26)}
                srcSet={markSrcSet(26)}
                sizes="26px"
                alt=""
                width="26"
                height="26"
                decoding="async"
              />
              <span className="cm-docs-brand-word">
                CHAINMARK
                <em>DOCS</em>
              </span>
            </Link>
          </div>

          <div className="cm-docs-topbar-links">
            <Link to="/" className="cm-docs-top-link">
              Home
            </Link>
            <Link to="/testbench" className="cm-docs-top-link">
              Testbench
            </Link>
            {user ? (
              <Link to="/dashboard" className="cm-docs-top-cta">
                Dashboard
                <ArrowUpRight size={13} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="cm-docs-top-link">
                  Log in
                </Link>
                <Link to="/signup" className="cm-docs-top-cta">
                  Sign up
                </Link>
              </>
            )}
          </div>
        </header>
      ) : null}

      <div className="cm-docs-frame">
        {/* Left collapsible tree sidebar */}
        <aside
          className={`cm-docs-sidebar ${sidebarOpen ? 'is-open' : ''}`}
          aria-label="Documentation hierarchy"
        >
          <div className="cm-docs-sidebar-head">
            <label className="cm-docs-search">
              <Search size={13} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search docs…"
                aria-label="Search documentation"
              />
              {query ? (
                <button
                  type="button"
                  className="cm-search-clear"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                >
                  <X size={12} />
                </button>
              ) : null}
            </label>

            <div className="cm-tree-controls">
              <span>Contents</span>
              <div className="cm-tree-control-btns">
                <button type="button" onClick={expandAll}>
                  Expand all
                </button>
                <span aria-hidden="true">·</span>
                <button type="button" onClick={collapseAll}>
                  Collapse all
                </button>
              </div>
            </div>
          </div>

          <nav className="cm-docs-tree-scroll" aria-label="Documentation tree">
            {filteredTree.length === 0 ? (
              <p className="cm-tree-empty">No pages match &ldquo;{query}&rdquo;.</p>
            ) : (
              <ul className="cm-tree-root" role="tree">
                {filteredTree.map((group) => (
                  <TreeBranch
                    key={group.id}
                    node={group}
                    depth={0}
                    activeId={activePage.id}
                    expandedSet={expandedSet}
                    forceExpand={forceExpand}
                    onToggle={toggleGroup}
                    onSelect={selectDoc}
                  />
                ))}
              </ul>
            )}
          </nav>
        </aside>

        {/* Center formatted documentation reader */}
        <article
          ref={articleRef}
          className="cm-docs-article"
          aria-label={activePage.title}
        >
          <div className="cm-doc-header">
            <div className="cm-doc-breadcrumb">
              <span>Docs</span>
              <ChevronRight size={12} aria-hidden="true" />
              <span>{activePage.category}</span>
              {activePage.badge ? <span className="cm-doc-badge">{activePage.badge}</span> : null}
            </div>
            <h2 className="cm-doc-title">{activePage.title}</h2>
            <p className="cm-doc-lede">{activePage.lede}</p>
          </div>

          <div className="cm-doc-sections">
            {(activePage.sections || []).map((section) => (
              <section
                key={section.id}
                data-doc-section={section.id}
                className="cm-doc-section"
              >
                <h3 className="cm-doc-h2">
                  <button
                    type="button"
                    className="cm-doc-anchor"
                    onClick={() => scrollToSection(section.id)}
                    aria-label={`Jump to ${section.heading}`}
                  >
                    #
                  </button>
                  {section.heading}
                </h3>

                {(section.paragraphs || []).map((para, idx) => (
                  <p key={idx} className="cm-doc-p">
                    {para}
                  </p>
                ))}

                {section.steps ? (
                  <div className="cm-doc-steps">
                    {section.steps.map((step) => (
                      <div key={step.num} className="cm-doc-step">
                        <div className="cm-doc-step-top">
                          <span className="cm-doc-step-num">{step.num}</span>
                          <strong>{step.title}</strong>
                        </div>
                        <p>{step.detail}</p>
                        {step.code ? (
                          <div className="cm-doc-step-cmd">
                            <code>{step.code}</code>
                            <button
                              type="button"
                              onClick={() => handleCopy(step.code, `step-${section.id}-${step.num}`)}
                              aria-label={`Copy command for ${step.title}`}
                            >
                              {copiedKey === `step-${section.id}-${step.num}` ? (
                                <Check size={12} />
                              ) : (
                                <Copy size={12} />
                              )}
                            </button>
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : null}

                {section.table ? (
                  <div className="cm-doc-table-wrap">
                    <table className="cm-doc-table">
                      <thead>
                        <tr>
                          {section.table.headers.map((head) => (
                            <th key={head} scope="col">
                              {head}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {section.table.rows.map((row, rIdx) => (
                          <tr key={rIdx}>
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className={cIdx === 0 ? 'is-key' : ''}>
                                {cIdx === 0 || cell.startsWith('/') || cell.startsWith('[') ? (
                                  <code>{cell}</code>
                                ) : (
                                  cell
                                )}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}

                {section.codeBlock ? (
                  <CodeBlock
                    lang={section.codeBlock.lang}
                    title={section.codeBlock.title}
                    code={section.codeBlock.code}
                    onCopy={handleCopy}
                    copiedKey={copiedKey}
                    marker={`code-${activePage.id}-${section.id}`}
                  />
                ) : null}

                {section.callout ? (
                  <div className={`cm-doc-callout is-${section.callout.tone || 'note'}`}>
                    <div className="cm-callout-head">
                      {section.callout.tone === 'warning' ? (
                        <ShieldAlert size={14} />
                      ) : section.callout.tone === 'invariant' ? (
                        <ShieldCheck size={14} />
                      ) : (
                        <Terminal size={14} />
                      )}
                      <strong>{section.callout.title}</strong>
                    </div>
                    <ul>
                      {section.callout.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {section.errors ? (
                  <ul className="cm-doc-errors">
                    {section.errors.map((err) => (
                      <li key={err.code}>
                        <code>{err.code}</code>
                        <strong>{err.title}</strong>
                        <span>{err.text}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ))}
          </div>

          <footer className="cm-doc-pager" aria-label="Adjacent documentation pages">
            {prevPage ? (
              <button
                type="button"
                className="cm-pager-card"
                onClick={() => selectDoc(prevPage.id)}
              >
                <span className="cm-pager-dir">
                  <ArrowLeft size={12} /> Previous
                </span>
                <strong>{prevPage.title}</strong>
              </button>
            ) : (
              <div />
            )}

            {nextPage ? (
              <button
                type="button"
                className="cm-pager-card is-next"
                onClick={() => selectDoc(nextPage.id)}
              >
                <span className="cm-pager-dir">
                  Next <ArrowRight size={12} />
                </span>
                <strong>{nextPage.title}</strong>
              </button>
            ) : null}
          </footer>
        </article>

        {/* Right sticky On-this-page outline */}
        <aside className="cm-docs-toc" aria-label="On this page">
          <p className="cm-toc-label">On this page</p>
          <ul className="cm-toc-list">
            {(activePage.sections || []).map((section) => (
              <li key={section.id}>
                <button type="button" onClick={() => scrollToSection(section.id)}>
                  {section.heading}
                </button>
              </li>
            ))}
          </ul>

          <div className="cm-toc-meta">
            <span>Spec ID</span>
            <code>{activePage.id}</code>
          </div>
        </aside>
      </div>
    </div>
  )
}
