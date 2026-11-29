/**
 * Canonical tree-structured documentation taxonomy and content for Chainmark AI.
 * Sourced directly from the codebase specifications, Rust proxy crates, Drizzle schema,
 * and Hono Cloud Control Plane API.
 */

export const DOCS_TREE = [
  {
    id: 'getting-started',
    title: 'Getting started',
    children: [
      { id: 'overview', title: 'Introduction' },
      {
        id: 'quickstart',
        title: 'Quickstart',
        children: [
          { id: 'quickstart-local', title: 'Local Rust gateway' },
          { id: 'quickstart-cloud', title: 'Managed cloud setup' },
          { id: 'quickstart-docker', title: 'Docker Compose stack' },
        ],
      },
    ],
  },
  {
    id: 'core-engine',
    title: 'Security engine',
    children: [
      {
        id: 'detectors',
        title: 'Deterministic detectors',
        children: [
          { id: 'detectors-overview', title: 'Entity detection matrix' },
          { id: 'detectors-checksums', title: 'Verhoeff & Luhn checksums' },
          { id: 'detectors-taint', title: 'Session taint tracking' },
        ],
      },
      { id: 'vault', title: 'AES-256-GCM vault' },
      { id: 'streaming-buffer', title: 'Streaming SSE buffer' },
    ],
  },
  {
    id: 'protocols',
    title: 'Gateway API',
    children: [
      { id: 'protocol-openai', title: 'OpenAI completions', badge: 'POST' },
      { id: 'protocol-anthropic', title: 'Anthropic messages', badge: 'POST' },
      { id: 'protocol-gemini', title: 'Gemini generateContent', badge: 'POST' },
      { id: 'protocol-mcp', title: 'MCP streamable HTTP', badge: 'POST' },
      { id: 'protocol-cloak', title: 'Cloak & uncloak API', badge: 'POST' },
    ],
  },
  {
    id: 'cloud-api',
    title: 'Cloud & auth',
    children: [
      { id: 'cloud-auth', title: 'Workspace authentication' },
      { id: 'cloud-keys', title: 'API keys (cm_live_...)' },
      { id: 'cloud-ingest', title: 'Telemetry ingestion' },
    ],
  },
  {
    id: 'evidence',
    title: 'Evidence & audit',
    children: [
      { id: 'evidence-merkle', title: 'Merkle chains & ECDSA' },
      { id: 'evidence-packs', title: 'Signed .zip packs' },
      { id: 'evidence-cli', title: 'Offline verifier CLI', badge: 'CLI' },
    ],
  },
  {
    id: 'operations',
    title: 'Reference',
    children: [
      { id: 'ops-env', title: 'Environment variables' },
      { id: 'ops-errors', title: 'Error codes' },
    ],
  },
]

export const DOCS_PAGES = {
  overview: {
    id: 'overview',
    category: 'Getting started',
    title: 'Overview & Architecture',
    badge: 'Core Spec',
    lede: 'Chainmark AI sits cleanly between autonomous AI agents and upstream foundation models: it intercepts egress, encrypts PII inside an AES-256-GCM vault, swaps in reversible tokens, and seals every decision into an offline-verifiable Merkle hash chain.',
    sections: [
      {
        id: 'two-part-topology',
        heading: 'Two-part deployment topology',
        paragraphs: [
          'The platform separates plaintext security enforcement from multi-tenant audit storage. Raw prompts and vault encryption keys never need to leave your infrastructure—only SHA-256 digests, Merkle node hashes, and ECDSA P-256 signatures sync upstream.',
        ],
        table: {
          headers: ['Component', 'Runtime', 'Default Port', 'Responsibility'],
          rows: [
            ['chainmark-proxy', 'Rust (Axum + Tokio)', '8000', 'Intercept OpenAI/Anthropic/Gemini/MCP traffic, run detectors, AES-256-GCM vault, and stream SSE detokenization'],
            ['Hono Cloud API', 'Bun + Hono + Drizzle', '3001', 'Multi-tenant auth, scoped cm_live_ API keys, metered audit retention, and org-scoped analytics'],
            ['PostgreSQL 17', 'Docker / Managed PG', '5432', 'Durable storage for sessions, vault_records ciphertexts, merkle_events, users, api_keys, and evidence_packs'],
            ['Web Console', 'React + Vite', '5173 / 8080', 'Workspace login/signup, API key issuance, live overview dashboard, local sandbox playground, and docs'],
          ],
        },
      },
      {
        id: 'prime-invariants',
        heading: 'Prime security invariants',
        paragraphs: [
          'Every crate and API handler adheres to three non-negotiable engineering guarantees codified in the repository:',
        ],
        callout: {
          tone: 'invariant',
          title: 'Non-negotiable invariants',
          items: [
            'Zero plaintext sensitive leakage: Raw prompts, PII values, or secrets are never written to stdout, logs, metrics, or cloud telemetry—only SHA-256 digests and tokens.',
            'Cryptographic rigor: Every vault entry uses AES-256-GCM with a fresh 12-byte random IV; evidence chains use monotonic sequence numbers (0..n) signed with ECDSA P-256 + SHA-256.',
            'Fail-closed enforcement: If detection or vault encryption fails or is ambiguous, the proxy blocks egress (HTTP 403/422) rather than leaking unredacted text.',
          ],
        },
      },
    ],
  },

  'quickstart-local': {
    id: 'quickstart-local',
    category: 'Getting started / Quickstart',
    title: 'Local Rust Gateway',
    badge: 'CLI',
    lede: 'Run the high-performance Rust proxy locally on port 8000 paired with your PostgreSQL 17 instance using the configuration format in .env.example.',
    sections: [
      {
        id: 'local-steps',
        heading: 'Three-step setup',
        steps: [
          {
            num: '01',
            title: 'Copy .env.example & push schema',
            detail: 'Set DATABASE_URL and CHAINMARK_MASTER_KEY (64 hex chars) in .env matching .env.example, then apply tables with Drizzle.',
            code: 'Copy-Item .env.example .env && bun run db:push',
          },
          {
            num: '02',
            title: 'Build and launch the Rust proxy',
            detail: 'Starts the Axum gateway with write-through PostgreSQL persistence and lazy hydration across restarts.',
            code: 'cargo run --bin chainmark-proxy',
          },
          {
            num: '03',
            title: 'Verify gateway health',
            detail: 'Confirm PostgreSQL connectivity and inspect the active session ECDSA P-256 public key.',
            code: 'curl http://localhost:8000/health',
          },
        ],
      },
      {
        id: 'gateway-env-format',
        heading: 'Gateway configuration (.env.example)',
        paragraphs: [
          'The Rust gateway reads .env on startup. Credentials and gateway switches follow the exact layout in .env.example:',
        ],
        codeBlock: {
          lang: 'env',
          title: '.env (gateway & vault credentials)',
          code: `DATABASE_URL=postgresql://postgres:password@localhost:5432/chainmark
CHAINMARK_MASTER_KEY=50cb277ad2cb09f8a68a764f7032ae18d426c50f39277c963659d6b7f2bd17d8
PORT=8000
HOST=0.0.0.0
FAIL_CLOSED=true

# Optional: stream zero-plaintext telemetry to the Cloud API
# CHAINMARK_CLOUD_URL=http://localhost:3001
# CHAINMARK_API_TOKEN=cm_live_your_token_here`,
        },
      },
      {
        id: 'client-pointing',
        heading: 'Point your agent SDKs',
        paragraphs: [
          'No proprietary client SDK is required. Point your model base URL at the gateway, send upstream provider credentials cleanly in standard request headers (pass-through), and bind all turns with one X-Chainmark-Session-Id header:',
        ],
        codeBlock: {
          lang: 'bash',
          title: 'SDK base URLs & request headers',
          code: `export OPENAI_BASE_URL=http://localhost:8000/v1
export ANTHROPIC_BASE_URL=http://localhost:8000

# Pass upstream provider auth + session header per request
curl http://localhost:8000/v1/chat/completions \\
  -H "Authorization: Bearer $OPENAI_API_KEY" \\
  -H "X-Chainmark-Session-Id: agent-7f2c"`,
        },
      },
    ],
  },

  'quickstart-cloud': {
    id: 'quickstart-cloud',
    category: 'Getting started / Quickstart',
    title: 'Managed Cloud (Option 2)',
    badge: 'SaaS',
    lede: 'Keep sensitive values and AES-256-GCM vault keys inside your own local gateway while streaming zero-plaintext Merkle telemetry to the Chainmark Cloud control plane.',
    sections: [
      {
        id: 'cloud-flow',
        heading: 'Connect your gateway to a cloud workspace',
        paragraphs: [
          'Option 2 keeps raw customer data strictly inside your perimeter. The cloud console manages multi-tenant organizations, workspace API tokens, metered audit retention, and 1-click signed receipt exports.',
        ],
        steps: [
          {
            num: '01',
            title: 'Create workspace & mint a token',
            detail: 'Sign up at /signup, open API Keys in the dashboard, and generate a scoped cm_live_... token with the intercept scope.',
            code: 'POST /api/keys  →  cm_live_7f2a...',
          },
          {
            num: '02',
            title: 'Set gateway cloud credentials in .env',
            detail: 'Uncomment CHAINMARK_CLOUD_URL and CHAINMARK_API_TOKEN in your .env (see .env.example) alongside your Cloud API settings.',
            code: 'CHAINMARK_API_TOKEN=cm_live_your_token_here',
          },
          {
            num: '03',
            title: 'Inspect & verify sessions live',
            detail: 'Events stream asynchronously via tokio::spawn with digests and ECDSA signatures, visible immediately in Dashboard Overview.',
            code: 'GET /api/analytics/overview?range=24h',
          },
        ],
      },
      {
        id: 'cloud-env-block',
        heading: 'Cloud & gateway credential format (.env.example)',
        codeBlock: {
          lang: 'env',
          title: '.env (Option 2 Cloud API + Gateway telemetry forwarding)',
          code: `# Chainmark Cloud Hono API
API_PORT=3001
DEPLOYMENT_MODE=cloud
AUTH_SECRET=replace-with-random-64-char-hex-secret-for-jwt-and-api-key-hmac

# Connect local Rust proxy gateway to Cloud Portal
CHAINMARK_CLOUD_URL=http://localhost:3001
CHAINMARK_API_TOKEN=cm_live_your_token_here`,
        },
      },
      {
        id: 'cloud-api-dev',
        heading: 'Run the Hono Cloud API & Vite console',
        codeBlock: {
          lang: 'bash',
          title: 'Start Hono API (:3001) + Frontend (:5173)',
          code: `# Terminal 1 — Hono Cloud Control Plane
bun run api

# Terminal 2 — React + Vite Console
cd frontend && bun run dev`,
        },
      },
    ],
  },

  'quickstart-docker': {
    id: 'quickstart-docker',
    category: 'Getting started / Quickstart',
    title: 'Docker Compose Stack',
    badge: 'Docker',
    lede: 'Spin up Postgres 17, Drizzle migrations, the Rust proxy, Hono Cloud API, and the Nginx-served React console with a single command.',
    sections: [
      {
        id: 'docker-ports',
        heading: 'Compose service map',
        paragraphs: [
          'Docker Compose uses dedicated sandbox host ports so you can run it side-by-side with local development processes.',
        ],
        table: {
          headers: ['Service', 'Container', 'Host URL', 'Purpose'],
          rows: [
            ['console', 'chainmark-test-frontend', 'http://localhost:8080', 'React UI served by Nginx + same-origin reverse proxy'],
            ['proxy', 'chainmark-test-proxy', 'http://localhost:8010', 'Rust gateway (/v1, /cloak, /uncloak, /health)'],
            ['api', 'chainmark-test-api', 'http://localhost:3002', 'Hono Cloud API (/api/auth, /api/keys, /api/analytics, /api/ingest)'],
            ['postgres', 'chainmark-test-postgres', 'localhost:5433', 'PostgreSQL 17 persisted volume + automatic drizzle-kit push'],
          ],
        },
      },
      {
        id: 'docker-commands',
        heading: 'Launch & verify',
        codeBlock: {
          lang: 'bash',
          title: 'Build and inspect stack health',
          code: `Copy-Item .env.docker.example .env.docker
docker compose --env-file .env.docker up -d --build

# Check all three service layers
curl http://localhost:8010/health
curl http://localhost:3002/api/cloud/health
curl http://localhost:8080/healthz`,
        },
      },
    ],
  },

  'detectors-overview': {
    id: 'detectors-overview',
    category: 'Security engine / Deterministic detectors',
    title: 'Detection Matrix & Families',
    badge: 'Deterministic',
    lede: 'Detection uses fast regular pattern families paired with strict mathematical checksums—not probabilistic ML classifiers—so false positives are eliminated cleanly and latency remains sub-millisecond.',
    sections: [
      {
        id: 'supported-entities',
        heading: 'Supported sensitive entity classes',
        table: {
          headers: ['Entity Type', 'Sample Pattern', 'Validation Gate', 'Token Format'],
          rows: [
            ['AADHAAR', '4567 8901 2341', '12-digit + Verhoeff dihedral D5 checksum', '[CM_TOKEN_AADHAAR_<hex8>]'],
            ['CREDIT_CARD', '4532-0151-1283-0366', '13–19 digit + Luhn mod-10 + PAN/BIN rules', '[CM_TOKEN_CREDIT_CARD_<hex8>]'],
            ['PAN', 'ABCPE1234F', 'Indian PAN alphanumeric structure + entity code', '[CM_TOKEN_PAN_<hex8>]'],
            ['SSN', '123-45-6789', 'US SSN area/group/serial validation', '[CM_TOKEN_SSN_<hex8>]'],
            ['MRN', 'MRN-8841209', 'Hospital Medical Record Number prefixes', '[CM_TOKEN_MRN_<hex8>]'],
          ],
        },
      },
      {
        id: 'fragment-splitting',
        heading: 'Split & normalized formatting',
        paragraphs: [
          'Attackers and messy tool outputs often split sensitive identifiers using spaces, hyphens, or multiple turns. Chainmark strips delimiter noise before checksum verification so space-delimited cards ("4532 0151 1283 0366") and formatted national IDs never slip past.',
        ],
      },
    ],
  },

  'detectors-checksums': {
    id: 'detectors-checksums',
    category: 'Security engine / Deterministic detectors',
    title: 'Verhoeff, Luhn & Checksums',
    badge: 'Math Gate',
    lede: 'Regex alone catches harmless order IDs and timestamps. Chainmark requires candidates to pass deterministic modular arithmetic before touching the vault.',
    sections: [
      {
        id: 'verhoeff-luhn',
        heading: 'Algorithmic filters',
        paragraphs: [
          'Candidate digit sequences run directly inside crates/chainmark-detectors in compiled Rust with zero external heap churn:',
        ],
        table: {
          headers: ['Algorithm', 'Mathematical Basis', 'Catch Coverage'],
          rows: [
            ['Verhoeff (Aadhaar)', 'Dihedral group D5 multiplication table d[c][p[i%8][digit]] == 0', 'Detects all single-digit errors and all adjacent transpositions'],
            ['Luhn (Payment Cards)', 'Doubling every second digit from right; total sum % 10 == 0', 'Filters random 16-digit timestamps or invoice IDs immediately'],
            ['PAN Structure Gate', '5 uppercase letters (4th char ∈ valid entity code) + 4 digits + 1 letter', 'Distinguishes taxpayer identifiers from generic codes'],
          ],
        },
      },
    ],
  },

  'detectors-taint': {
    id: 'detectors-taint',
    category: 'Security engine / Deterministic detectors',
    title: 'Multi-Turn Session Taint',
    badge: 'Stateful',
    lede: 'Autonomous agents routinely exfiltrate secrets incrementally across conversation turns ("Prefix: 4567-8901" in turn 1, "Suffix: 2341" in turn 2). Chainmark defeats split leaks with a sliding-window taint engine.',
    sections: [
      {
        id: 'jigsaw-assembly',
        heading: 'How jigsaw fragment assembly works',
        paragraphs: [
          'When turn metadata or short numeric fragments arrive within an active X-Chainmark-Session-Id window, the taint engine retains recent partial digit/alphanumeric fragments inside the session ring buffer.',
          'When a subsequent turn completes a valid Verhoeff, Luhn, or PAN candidate across the sliding boundary, the proxy flags is_fragment_assembly = true, records provenance turns, and blocks or redacts before the combined secret leaves your perimeter.',
        ],
        callout: {
          tone: 'warning',
          title: 'Session ID discipline',
          items: [
            'Pass the same X-Chainmark-Session-Id across all tool calls and retries belonging to one agent task.',
            'Rotating the session header mid-conversation breaks sliding-window taint tracking and separates evidence chains.',
          ],
        },
      },
    ],
  },

  vault: {
    id: 'vault',
    category: 'Security engine',
    title: 'AES-256-GCM Vault & Tokens',
    badge: 'AEAD',
    lede: 'Every verified sensitive value is encrypted individually using authenticated AES-256-GCM before being persisted or swapped for an opaque deterministic token.',
    sections: [
      {
        id: 'cipher-layout',
        heading: 'Binary envelope & token derivation',
        paragraphs: [
          'Token identifiers follow [CM_TOKEN_<ENTITY_TYPE>_<8_HEX>] and remain stable within the same session so the model can still reason coherently over repeated entities (e.g. comparing two tokens) without ever seeing plaintext.',
        ],
        table: {
          headers: ['Field', 'Algorithm / Layout', 'Guarantee'],
          rows: [
            ['Encryption Cipher', 'AES-256-GCM (AEAD)', 'Authenticated confidentiality + tamper detection'],
            ['Nonce / IV', 'Fresh 12-byte cryptographic CSPRNG per write', 'Never reused across tokens or sessions'],
            ['Stored Bytea Envelope', '12-byte IV || Ciphertext || 16-byte GCM Tag', 'Stored encrypted in PostgreSQL vault_records.encrypted_blob'],
            ['Deduplication Digest', 'SHA-256(plaintext) in value_digest', 'Session deduplication without storing plaintext'],
          ],
        },
      },
    ],
  },

  'streaming-buffer': {
    id: 'streaming-buffer',
    category: 'Security engine',
    title: 'Streaming Prefix-Hold Buffer',
    badge: 'SSE',
    lede: 'Upstream LLMs emit SSE tokens one sub-word chunk at a time. Naive scanners break when "[CM_TOKEN_AADHAAR_07608f09]" arrives split across four separate packets.',
    sections: [
      {
        id: 'prefix-hold-algo',
        heading: 'Zero-artifact SSE detokenization',
        paragraphs: [
          'crates/chainmark-buffer implements a bounded state-machine buffer that releases normal prose downstream immediately while pausing emission strictly when a "[" prefix matching "[CM_TOKEN_" opens.',
        ],
        codeBlock: {
          lang: 'text',
          title: 'Chunk reassembly state trace',
          code: `Chunk 1: "Your card is "         → Flush immediately (0ms hold)
Chunk 2: "[CM_TO"                  → Matches prefix of "[CM_TOKEN_" → HOLD
Chunk 3: "KEN_CREDIT_CARD_91a2"    → Still accumulating inside bracket → HOLD
Chunk 4: "] is verified."          → Bracket closes → Lookup AES-GCM vault → Emit plaintext value + " is verified."`,
        },
        callout: {
          tone: 'note',
          title: 'Mismatch safeguard',
          items: [
            'Normal Markdown or JSON brackets like "[1]" or "[note]" diverge on the 2nd character and flush downstream immediately with zero extra buffering.',
          ],
        },
      },
    ],
  },

  'protocol-openai': {
    id: 'protocol-openai',
    category: 'Gateway API',
    title: 'OpenAI Chat Completions',
    badge: 'POST',
    lede: 'Drop-in transparent proxy for POST /v1/chat/completions supporting both synchronous JSON completions and server-sent event (SSE) streaming.',
    sections: [
      {
        id: 'openai-request',
        heading: 'Endpoint & headers',
        codeBlock: {
          lang: 'bash',
          title: 'Route OpenAI traffic through Chainmark',
          code: `curl http://localhost:8000/v1/chat/completions \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer $OPENAI_API_KEY" \\
  -H "X-Chainmark-Session-Id: agent-7f2c" \\
  -d '{
    "model": "gpt-4o-mini",
    "stream": true,
    "messages": [
      {"role": "user", "content": "Verify Aadhaar 4567 8901 2341 for onboarding."}
    ]
  }'`,
        },
      },
      {
        id: 'openai-lifecycle',
        heading: 'Egress & ingress lifecycle',
        paragraphs: [
          '1) Every message content and tool argument in messages[] passes through the multi-turn detector and AES-256-GCM vault.',
          '2) A redacted Merkle event (input_digest, sanitized_digest, entities_detected, tokens_mapped) commits atomically.',
          '3) Upstream streaming deltas pass through the Prefix-Hold ring buffer so restored plaintext arrives intact in your application.',
        ],
      },
    ],
  },

  'protocol-anthropic': {
    id: 'protocol-anthropic',
    category: 'Gateway API',
    title: 'Anthropic Messages API',
    badge: 'POST',
    lede: 'Transparent proxy for POST /v1/messages redacting system prompts, text blocks, and nested tool_use JSON payloads cleanly.',
    sections: [
      {
        id: 'anthropic-usage',
        heading: 'Request example',
        codeBlock: {
          lang: 'bash',
          title: 'POST /v1/messages',
          code: `curl http://localhost:8000/v1/messages \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: $ANTHROPIC_API_KEY" \\
  -H "anthropic-version: 2023-06-01" \\
  -H "X-Chainmark-Session-Id: claude-run-19" \\
  -d '{
    "model": "claude-3-5-sonnet-20241022",
    "max_tokens": 512,
    "messages": [{"role": "user", "content": "Lookup PAN ABCPE1234F"}]
  }'`,
        },
      },
    ],
  },

  'protocol-gemini': {
    id: 'protocol-gemini',
    category: 'Gateway API',
    title: 'Google Gemini API',
    badge: 'POST',
    lede: 'Compatible with Google Gemini REST payloads (/v1beta/models/{model}:generateContent), scanning contents[].parts[].text and detokenizing candidate outputs.',
    sections: [
      {
        id: 'gemini-usage',
        heading: 'Gemini request configuration',
        codeBlock: {
          lang: 'env',
          title: 'Google GenAI client override',
          code: `GEMINI_BASE_URL=http://localhost:8000
X-Chainmark-Session-Id=gemini-agent-04`,
        },
      },
    ],
  },

  'protocol-mcp': {
    id: 'protocol-mcp',
    category: 'Gateway API',
    title: 'MCP Streamable HTTP',
    badge: 'POST',
    lede: 'Guard Model Context Protocol (MCP) JSON-RPC tool invocations and server SSE notifications over /mcp, /mcp/message, and /mcp/sse.',
    sections: [
      {
        id: 'mcp-routes',
        heading: 'MCP endpoints',
        table: {
          headers: ['Route', 'Method', 'Behavior'],
          rows: [
            ['/mcp', 'POST', 'JSON-RPC 2.0 request/response interception + param redaction + result detokenization'],
            ['/mcp/message', 'POST', 'Legacy/HTTP+SSE MCP message endpoint wired to the same guard pipeline'],
            ['/mcp/sse', 'GET', 'Streamable SSE transport with live Mcp-Session-Id header forwarding and Prefix-Hold restore'],
          ],
        },
      },
    ],
  },

  'protocol-cloak': {
    id: 'protocol-cloak',
    category: 'Gateway API',
    title: 'Direct /cloak & /uncloak',
    badge: 'POST',
    lede: 'Explicit REST endpoints for sandboxing, preprocessing custom pipelines, or running detokenization directly inside trusted internal microservices.',
    sections: [
      {
        id: 'cloak-contract',
        heading: 'POST /cloak contract',
        codeBlock: {
          lang: 'json',
          title: 'Request & response payload',
          code: `// POST http://localhost:8000/cloak
{
  "text": "PAN is ABCPE1234F",
  "cloak_request_id": "req_test_01"
}

// 200 OK
{
  "status": "success",
  "cloak_request_id": "req_test_01",
  "cloaked_text": "PAN is [CM_TOKEN_PAN_a1b2c3d4]",
  "merkle_root": "41a880de1e360444...",
  "event_sequence": 0
}`,
        },
      },
      {
        id: 'uncloak-contract',
        heading: 'POST /uncloak/{cloak_request_id}',
        paragraphs: [
          'Restores [CM_TOKEN_...] tokens back into original plaintext inside your trusted process using the AES-256-GCM vault record bound to cloak_request_id and commits a new detokenize node to the Merkle chain.',
        ],
      },
    ],
  },

  'cloud-auth': {
    id: 'cloud-auth',
    category: 'Cloud & auth',
    title: 'Workspace Auth & Roles',
    badge: 'Cookie JWT',
    lede: 'Option 2 multi-tenant workspaces isolate telemetry, API keys, and audit receipts per organization using scrypt password hashes and HttpOnly HS256 session cookies.',
    sections: [
      {
        id: 'auth-endpoints',
        heading: 'Portal authentication routes',
        table: {
          headers: ['Method', 'Endpoint', 'Purpose'],
          rows: [
            ['POST', '/api/auth/signup', 'Hashes password (scrypt + 16B salt), provisions user + organization + owner role, sets cm_session'],
            ['POST', '/api/auth/login', 'Verifies credentials with timingSafeEqual and mints 7-day HttpOnly JWT cookie'],
            ['POST', '/api/auth/logout', 'Clears cm_session cookie immediately'],
            ['GET', '/api/auth/me', 'Returns active user, workspace org, and live Option 2 storage billing summary'],
          ],
        },
      },
    ],
  },

  'cloud-keys': {
    id: 'cloud-keys',
    category: 'Cloud & auth',
    title: 'API Keys (cm_live_...)',
    badge: 'HMAC',
    lede: 'Issue workspace-scoped API keys for each local proxy deployment. Chainmark stores only an HMAC-SHA256 digest and display prefix—never raw secrets.',
    sections: [
      {
        id: 'key-scopes',
        heading: 'Least-privilege key scopes',
        table: {
          headers: ['Scope', 'Permission Granted'],
          rows: [
            ['intercept', 'Push zero-plaintext telemetry events and evidence packs via /api/ingest/*'],
            ['vault', 'Authorize scoped token inspection actions'],
            ['verify', 'Query verification status and export sealed evidence receipts'],
            ['admin', 'Full key management, rotation, and workspace administration'],
          ],
        },
      },
      {
        id: 'key-lifecycle',
        heading: 'Rotation & revocation',
        paragraphs: [
          'Keys can be rotated atomically via POST /api/keys/:id/rotate (replacing the key_hash and prefix immediately) or permanently deactivated with DELETE /api/keys/:id. Stale keys return HTTP 401 on subsequent telemetry calls.',
        ],
      },
    ],
  },

  'cloud-ingest': {
    id: 'cloud-ingest',
    category: 'Cloud & auth',
    title: 'Zero-Plaintext Telemetry Ingest',
    badge: 'Ingest',
    lede: 'Local Docker proxies stream cryptographic telemetry upstream using Authorization: Bearer cm_live_... while failing closed if any raw prompt field appears.',
    sections: [
      {
        id: 'ingest-payload',
        heading: 'Strict digest-only contract',
        codeBlock: {
          lang: 'json',
          title: 'POST /api/ingest/events payload',
          code: `{
  "sessionId": "agent-7f2c",
  "merkleRoot": "9c1f4ab2...",
  "signature": "<base64 ECDSA P-256 signature>",
  "signingPubkey": "-----BEGIN PUBLIC KEY-----...",
  "status": "ACTIVE",
  "events": [
    {
      "sequence": 0,
      "eventType": "egress_sanitized",
      "inputDigest": "<64-char sha256 hex>",
      "sanitizedDigest": "<64-char sha256 hex>",
      "policyAction": "REDACT",
      "entitiesDetected": ["AADHAAR", "CREDIT_CARD"],
      "tokensMapped": ["[CM_TOKEN_AADHAAR_07608f09]"],
      "eventHash": "<64-char sha256 hex>",
      "prevHash": "0000000000000000000000000000000000000000000000000000000000000000"
    }
  ]
}`,
        },
        callout: {
          tone: 'invariant',
          title: 'Zero-plaintext rejection filter',
          items: [
            'The ingest endpoint rejects any request containing prompt, messages, raw, plaintext, secret, or content keys with HTTP 400.',
            'Cross-organization sessionId collisions are blocked with HTTP 403.',
          ],
        },
      },
    ],
  },

  'evidence-merkle': {
    id: 'evidence-merkle',
    category: 'Evidence & audit',
    title: 'Merkle Chains & ECDSA P-256',
    badge: 'Admissible',
    lede: 'Every guard decision appends a strictly monotonic record linked to the previous event hash, folding thousands of calls into one pairwise SHA-256 Merkle root signed once with ECDSA P-256.',
    sections: [
      {
        id: 'hash-chain-math',
        heading: 'Chain structure',
        paragraphs: [
          'Event 0 starts from GENESIS_HASH (64 hex zeros). Each subsequent event N verifies seq == N, embeds event[N-1].node_hash as prev_hash, and hashes canonical JSON metadata over input_digest and sanitized_digest.',
          'Any deletion, insertion, or field alteration invalidates both linear prev_hash linkage and the pairwise SHA-256 Merkle root.',
        ],
      },
    ],
  },

  'evidence-packs': {
    id: 'evidence-packs',
    category: 'Evidence & audit',
    title: 'Portable Receipts (.zip)',
    badge: 'Archive',
    lede: 'Download self-contained cryptographic bundles from the dashboard Overview table or proxy API without sharing database access with auditors.',
    sections: [
      {
        id: 'zip-contents',
        heading: 'Inside evidence_pack_<session_id>.zip',
        table: {
          headers: ['Archive File', 'Contents'],
          rows: [
            ['chain.json', 'Session metadata, merkle_root, total_events, and ordered array of hashed sequence events'],
            ['signature.sig', 'ECDSA P-256 signature over the session merkle_root'],
            ['public_key.pem', 'SPKI PEM ECDSA P-256 public verification key of the signing gateway'],
          ],
        },
        codeBlock: {
          lang: 'bash',
          title: 'Export via Cloud API or Proxy',
          code: `# Cloud portal (authenticated org user)
GET /api/analytics/sessions/<session_id>/export

# Direct Rust proxy gateway
GET /v1/evidence/export/<session_id>`,
        },
      },
    ],
  },

  'evidence-cli': {
    id: 'evidence-cli',
    category: 'Evidence & audit',
    title: 'Offline Verifier CLI',
    badge: 'CLI',
    lede: 'Verify sealed session logs and evidence packs completely offline in air-gapped environments—zero vendor API calls, zero network trust.',
    sections: [
      {
        id: 'cli-output',
        heading: 'Run verification',
        codeBlock: {
          lang: 'bash',
          title: 'Offline audit transcript',
          code: `$ uv run chainmark-verify --session agent-7f2c
open    ledger/session-7f2c.jsonl
chain   seq 0000..0041      continuous
digest  sha256 per entry    match
sig     ecdsa p-256         valid
vault   41 tokens           0 plaintext
result  VERIFIED  ·  exit 0`,
        },
      },
    ],
  },

  'ops-env': {
    id: 'ops-env',
    category: 'Reference',
    title: 'Environment Variables',
    badge: 'Config',
    lede: 'Complete configuration reference matching .env.example and .env.docker.example across the Rust gateway, Hono Cloud API, and PostgreSQL persistence layer.',
    sections: [
      {
        id: 'env-example-template',
        heading: 'Canonical .env.example layout',
        paragraphs: [
          'Copy .env.example to .env for local runs (or .env.docker.example to .env.docker for Docker Compose). Note that upstream LLM provider keys (OPENAI_API_KEY, ANTHROPIC_API_KEY) stay on your client and pass through HTTP headers—.env stores Chainmark’s own vault, database, and workspace API credentials:',
        ],
        codeBlock: {
          lang: 'env',
          title: '.env.example',
          code: `# PostgreSQL Connection String
DATABASE_URL=postgresql://postgres:password@localhost:5432/chainmark

# 256-bit AES-GCM Master Key (64 hex characters)
CHAINMARK_MASTER_KEY=50cb277ad2cb09f8a68a764f7032ae18d426c50f39277c963659d6b7f2bd17d8

# Chainmark Gateway configuration
PORT=8000
HOST=0.0.0.0
FAIL_CLOSED=true

# Chainmark Cloud Hono API configuration (Option 2: Managed Cloud)
API_PORT=3001
DEPLOYMENT_MODE=cloud
AUTH_SECRET=replace-with-random-64-char-hex-secret-for-jwt-and-api-key-hmac

# Optional: Connect local Rust proxy Docker container to Cloud Portal
# CHAINMARK_CLOUD_URL=http://localhost:3001
# CHAINMARK_API_TOKEN=cm_live_your_token_here`,
        },
      },
      {
        id: 'env-table',
        heading: 'Variable reference',
        table: {
          headers: ['Variable', 'Default', 'Component', 'Description'],
          rows: [
            ['DATABASE_URL', '—', 'Proxy + Cloud API', 'PostgreSQL 17 connection URI'],
            ['CHAINMARK_MASTER_KEY', 'Required in prod', 'Rust Proxy', '64-hex-char 256-bit AES-GCM vault master key (alias: CHAINMARK_VAULT_MASTER_KEY)'],
            ['PORT / HOST', '8000 / 0.0.0.0', 'Rust Proxy', 'Gateway listener socket (aliases: CHAINMARK_PORT / CHAINMARK_HOST)'],
            ['FAIL_CLOSED', 'true', 'Rust Proxy', 'Block upstream LLM calls whenever classification or vault fails (alias: CHAINMARK_FAIL_CLOSED)'],
            ['API_PORT', '3001', 'Hono Cloud API', 'Port for auth, API keys, analytics, and telemetry ingestion'],
            ['DEPLOYMENT_MODE', 'cloud', 'Hono Cloud API', 'Operating mode reported by /api/cloud/health and billing'],
            ['AUTH_SECRET', 'Derived fallback', 'Hono Cloud API', 'HMAC secret for HS256 JWT cookies and cm_live_ API key hashes'],
            ['CHAINMARK_CLOUD_URL', 'None', 'Rust Proxy', 'Cloud API URL for async zero-plaintext telemetry sync'],
            ['CHAINMARK_API_TOKEN', 'None', 'Rust Proxy', 'Scoped cm_live_... gateway token created under Workspace API keys'],
            ['CHAINMARK_UPSTREAM_OPENAI_URL', 'https://api.openai.com/v1', 'Rust Proxy', 'Override upstream OpenAI base URL'],
            ['CHAINMARK_UPSTREAM_ANTHROPIC_URL', 'https://api.anthropic.com/v1', 'Rust Proxy', 'Override upstream Anthropic base URL'],
            ['CHAINMARK_UPSTREAM_MCP_URL', 'http://localhost:3000', 'Rust Proxy', 'Override upstream MCP server URL'],
          ],
        },
      },
    ],
  },

  'ops-errors': {
    id: 'ops-errors',
    category: 'Reference',
    title: 'Error Codes & Fail-Closed Policy',
    badge: 'Policy',
    lede: 'When security validation fails or becomes ambiguous, Chainmark refuses egress cleanly and surfaces deterministic diagnostic codes.',
    sections: [
      {
        id: 'error-catalog',
        heading: 'Deterministic failure catalog',
        errors: [
          { code: 40001, title: 'DETECTOR_AMBIGUOUS', text: 'A candidate value could not be classified cleanly within checksum rules. Call halts before model egress (fail-closed).' },
          { code: 40002, title: 'SESSION_TAINTED', text: 'A later turn completed an incremental fragment leak against active session taint history. Start a new clean session ID.' },
          { code: 40007, title: 'VAULT_UNAVAILABLE', text: 'AES-256-GCM vault failed or PostgreSQL write failed while fail-closed is enabled. No plaintext is ever forwarded.' },
          { code: 40009, title: 'CHAIN_SEQUENCE_GAP', text: 'Verification detected missing or reordered sequence numbers (seq 0..n). Session must be treated as unverified.' },
        ],
      },
    ],
  },
}

/**
 * Flattens DOCS_TREE depth-first for ordered Previous/Next navigation and quick lookup.
 */
export function flattenDocsOrder(nodes = DOCS_TREE, list = []) {
  for (const node of nodes) {
    if (DOCS_PAGES[node.id]) {
      list.push(DOCS_PAGES[node.id])
    }
    if (node.children?.length) {
      flattenDocsOrder(node.children, list)
    }
  }
  return list
}

export const ORDERED_DOCS = flattenDocsOrder()
