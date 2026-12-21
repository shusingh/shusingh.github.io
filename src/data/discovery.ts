/*
 * Discovery data: search aliases, curated related work, topic collections.
 *
 * Inventory of every distinct tag and tech value across the 49 published entries
 * (4 work, 19 projects, 26 writing; none is a draft). Matching is case-insensitive, so
 * case variants are listed together. Each value maps to the topics it feeds, or to none.
 *
 *   A2A                          -> agentic-ai
 *   Actix Web                    -> none
 *   AgentCore                    -> agentic-ai
 *   Agents / agents              -> agentic-ai (one essay excluded, see below)
 *   AI / ai                      -> none (spans careers, product and side-project essays)
 *   ai-infrastructure            -> ai-infrastructure
 *   analytics                    -> none (visitor analytics for a website, not system observability)
 *   api-design                   -> system-design
 *   AppKit                       -> none
 *   architecture                 -> none (only on three agent essays, already in agentic-ai)
 *   Artifact APIs                -> none
 *   aws                          -> none
 *   AWS Bedrock                  -> none
 *   AWS Glue                     -> none
 *   Bedrock Guardrails           -> none
 *   BM25 + kNN                   -> retrieval-systems
 *   Canvas / canvas              -> none
 *   careers                      -> none
 *   CLI / cli                    -> none
 *   CodeMirror 6                 -> none
 *   cross-team                   -> system-design
 *   data-pipelines               -> none (its only entry is already in distributed-systems)
 *   design                       -> none (visual and product design of side projects)
 *   Design system                -> none
 *   design-docs                  -> system-design
 *   Distributed Systems / distributed-systems -> distributed-systems
 *   dnd-kit                      -> none
 *   Document AI                  -> none (MarkItDown joins retrieval-systems by include instead)
 *   DynamoDB                     -> none
 *   engineering                  -> none
 *   engineering-culture          -> none
 *   evaluation                   -> none
 *   EventBridge                  -> none
 *   FastAPI                      -> none
 *   Firecracker                  -> security-and-isolation
 *   frontend                     -> none
 *   Full-stack / full-stack      -> none
 *   Go                           -> none (a language, not a topic)
 *   Groq                         -> none
 *   hld                          -> system-design
 *   human-in-the-loop            -> agentic-ai
 *   inference                    -> ai-infrastructure
 *   infrastructure               -> none (on the idempotency essay, already in distributed-systems)
 *   internal-tools               -> none
 *   KVM                          -> security-and-isolation
 *   Lambda                       -> none
 *   Linux                        -> none
 *   llm                          -> none
 *   LLM Evaluation               -> developer-tooling
 *   LLM Inference                -> ai-infrastructure
 *   Local AI                     -> none
 *   Local-first / local-first    -> none (not a topic on this site)
 *   LocalStorage                 -> none
 *   macOS                        -> none
 *   MapLibre                     -> none
 *   MCP                          -> agentic-ai
 *   mentorship                   -> none
 *   migrations                   -> none
 *   Multi-agent Systems          -> agentic-ai
 *   Open Source                  -> none (marks contributions of every kind)
 *   OpenSearch / opensearch      -> retrieval-systems
 *   OpenTelemetry                -> observability
 *   Performance / performance    -> none
 *   personal-computing           -> none
 *   Postgres                     -> none
 *   privacy                      -> none (a product stance, not an isolation mechanism)
 *   product                      -> none
 *   product-engineering          -> none
 *   production                   -> none (too broad)
 *   PyPI                         -> none
 *   PySpark                      -> none
 *   Python                       -> none
 *   RAG / rag                    -> retrieval-systems
 *   React                        -> none
 *   Realtime                     -> none (Dify joins distributed-systems by include instead)
 *   Redis                        -> none (cache, queue, rate-limit store and pub/sub across unrelated entries)
 *   reliability                  -> distributed-systems
 *   REST APIs                    -> system-design
 *   Retrieval / retrieval        -> retrieval-systems
 *   RTK Query                    -> none
 *   Rust                         -> none
 *   search                       -> retrieval-systems
 *   Security                     -> security-and-isolation
 *   side-projects                -> none
 *   SQLite                       -> none
 *   Step Functions               -> distributed-systems (ZeroTouch excluded, see below)
 *   step-functions               -> distributed-systems
 *   Strands Agents               -> agentic-ai
 *   Strands Agents SDK           -> agentic-ai
 *   Swift                        -> none
 *   systems                      -> none (on the internal tools essay, which is about product quality)
 *   Tailwind / Tailwind CSS      -> none
 *   Terminal                     -> developer-tooling
 *   Test Executor                -> none
 *   Tool Calling                 -> agentic-ai
 *   trust                        -> none
 *   TypeScript / typescript      -> none
 *   ui                           -> none
 *   ux                           -> none
 *   validation                   -> none
 *   Vanilla JS                   -> none
 *   Vite                         -> none
 *   vLLM                         -> ai-infrastructure
 *   web                          -> none
 *   Web Workers / web-workers    -> none
 *   WKWebView                    -> none
 *   Zustand                      -> none
 */
import type { CuratedLink, EntryId, Topic } from './types';

export const topics: Topic[] = [
  {
    slug: 'agentic-ai',
    label: 'Agentic AI',
    scope: 'Systems where a model plans and calls tools: agent runtimes, tool contracts, memory, human feedback and the interfaces around them.',
    aliases: ['agents', 'AI agents', 'LLM agents', 'agentic systems', 'tool use'],
    tags: ['Agents', 'Strands Agents SDK', 'Strands Agents', 'AgentCore', 'MCP', 'A2A', 'Tool Calling', 'Multi-agent Systems', 'human-in-the-loop'],
    include: [
      // AgentOps RAG: "AgentOps RAG is a production-style retrieval platform for agentic applications."
      // Its agent plane is "planner, retriever tool, coverage critic, finalizer".
      'projects:agentops-rag',
      // Roundhouse: "A sandbox service for LLM agents in Go" (frontmatter);
      // "Roundhouse gives each agent session its own microVM behind a hardware virtualization boundary".
      'projects:roundhouse',
    ],
    exclude: [
      // Tagged agents, but the essay is about canvas rendering performance for a trace viewer:
      // "they generalize well past agent traces". It sits in developer-tooling instead.
      'writing:rendering-50k-agent-spans-at-60fps',
    ],
  },
  {
    slug: 'distributed-systems',
    label: 'Distributed systems',
    scope: 'Work that spans processes and machines: orchestration, partial failure, retries, idempotency, shared state and routing across replicas.',
    aliases: ['distributed', 'distributed computing', 'reliability', 'orchestration'],
    tags: ['Distributed Systems', 'distributed-systems', 'reliability', 'Step Functions', 'step-functions'],
    include: [
      // Dify: "Once the application runs across multiple workers or instances, that assumption breaks:
      // events emitted in one process are not automatically visible to clients connected through another process."
      'projects:dify',
    ],
    exclude: [
      // Tagged Step Functions, but the case study is a React and RTK Query UI over two backends,
      // not the design of the distributed workflow itself.
      'work:zero-touch',
    ],
  },
  {
    slug: 'ai-infrastructure',
    label: 'AI infrastructure',
    scope: 'The serving, routing, sandboxing, evaluation and retrieval layers that AI applications run on.',
    aliases: ['AI infra', 'LLM infrastructure', 'inference', 'LLM serving'],
    tags: ['ai-infrastructure', 'LLM Inference', 'vLLM', 'inference'],
    include: [
      // ComplianceIQ, section "The infrastructure that made it shippable": latency budgets, versioned retrieval
      // indices, permission-aware retrieval and "An evaluation harness that gates every release."
      'work:maverick-iq',
      // AgentOps RAG: "The point is to show the infrastructure an engineering team needs before trusting
      // retrieval in a multi-tenant product".
      'projects:agentops-rag',
      // RAG platform: "built to explore the infrastructure around citation-grounded AI systems" (frontmatter).
      'projects:rag-platform',
      // Roundhouse: "Agents write and run code ... Roundhouse gives each agent session its own microVM".
      'projects:roundhouse',
    ],
    exclude: [],
  },
  {
    slug: 'retrieval-systems',
    label: 'Retrieval systems',
    scope: 'Finding the right evidence for a model or a person: lexical and vector retrieval, ingestion, citations and grounded answers.',
    aliases: ['RAG', 'retrieval-augmented generation', 'search', 'information retrieval', 'vector search', 'hybrid search', 'semantic search'],
    // ComplianceIQ (work:maverick-iq) is mapped by its own tech values "BM25 + kNN" and "OpenSearch".
    // Source support: "hybrid BM25 plus kNN retrieval over structured control metadata and approved
    // internal documentation", with every factual claim grounded in retrieval output and cited.
    tags: ['RAG', 'Retrieval', 'BM25 + kNN', 'OpenSearch', 'search'],
    include: [
      // MarkItDown: "MarkItDown converts messy enterprise documents into Markdown for search, RAG, and agent
      // workflows" and "ignoring that format cuts retrieval systems off from a large part of the real corpus."
      'projects:markitdown',
    ],
    exclude: [],
  },
  {
    slug: 'developer-tooling',
    label: 'Developer tooling',
    scope: 'Tools engineers use to build, test and debug software, from a trace debugger to an editor terminal fix and an eval library check.',
    aliases: ['developer tools', 'dev tools', 'devtools', 'tooling', 'debugging'],
    tags: ['Terminal', 'LLM Evaluation'],
    include: [
      // Agent Replay: "A browser-based time-travel debugger for LLM agent runs" (frontmatter);
      // "It mirrors the internal tooling AI labs build - trace viewers, agent debuggers, eval surfaces".
      'projects:agent-replay',
      // "I built Agent Replay, a time-travel debugger for LLM agent runs" and the essay is how its viewer was built.
      'writing:rendering-50k-agent-spans-at-60fps',
    ],
    exclude: [],
  },
  {
    slug: 'system-design',
    label: 'System design',
    scope: 'Design documents, API and data contracts, and the decisions about where one component ends and the next begins.',
    aliases: ['architecture', 'software architecture', 'HLD', 'high-level design', 'design docs', 'API design'],
    tags: ['hld', 'design-docs', 'cross-team', 'api-design', 'REST APIs'],
    include: [
      // ZeroTouch: "I authored the high-level design for a complete RISC Central UI redesign" and
      // "The design gave three partner teams a shared implementation contract".
      'work:zero-touch',
    ],
    exclude: [],
  },
  {
    slug: 'security-and-isolation',
    label: 'Security and isolation',
    scope: 'Keeping workloads and data apart: microVM sandboxes, tenant boundaries, permission-aware retrieval and gated tool calls.',
    aliases: ['security', 'isolation', 'sandboxing', 'sandbox', 'tenant isolation', 'multi-tenancy', 'permissions'],
    tags: ['Security', 'Firecracker', 'KVM'],
    include: [
      // AgentOps RAG: "A tenant must never read another tenant's documents or replay another tenant's failed jobs."
      // and "Tenant ID comes from JWT claims, not request bodies."
      'projects:agentops-rag',
      // ComplianceIQ: "The retrieval layer filters results by the requesting user's permissions before they reach
      // the agent" and "Tool calls are gated by an explicit allow-list."
      'work:maverick-iq',
    ],
    exclude: [],
  },
  {
    slug: 'observability',
    label: 'Observability',
    scope: 'Making running systems inspectable: traces, audit trails, alarms and tools for replaying what happened.',
    aliases: ['tracing', 'traces', 'monitoring', 'telemetry', 'audit trail'],
    tags: ['OpenTelemetry'],
    include: [
      // Agent Replay: "If a run is slow or wrong, there is nothing to inspect. Agent Replay makes that work visible."
      'projects:agent-replay',
      // Section "Observability is the trust surface": "Without traces, every agent failure looks like model weirdness."
      'writing:what-production-agents-need',
      // EU DSA pipeline: "Alarms on the actual risk signals", "Audit logging per transformation", and
      // "Every transformation needs to be countable, comparable across runs, and explainable after the fact."
      'work:eu-dsa-pipeline',
    ],
    exclude: [],
  },
];

export const entryAliases: Partial<Record<EntryId, string[]>> = {
  // Retrieves evidence, then generates cited answers from it.
  'work:maverick-iq': ['RAG', 'retrieval-augmented generation', 'hybrid search', 'Model Context Protocol', 'Amazon Bedrock'],
  // Map state fans out over test suite and marketplace; test data is locked with DynamoDB conditional writes.
  'work:disco-ta': ['AWS Step Functions', 'distributed locking', 'fan-out'],
  // Ingest, validate, transform, aggregate and submit, in PySpark.
  'work:eu-dsa-pipeline': ['ETL', 'Apache Spark'],
  // "a config-driven DAG model"; Shubham owned "both HLD and LLD".
  'work:zero-touch': ['directed acyclic graph', 'design doc'],
  'projects:agentops-rag': ['retrieval-augmented generation', 'hybrid search', 'dead-letter queue'],
  'projects:rag-platform': ['retrieval-augmented generation', 'Golang'],
  // "ask grounded questions with citations" over saved memories, optionally through a local Ollama model.
  'projects:waymark': ['RAG'],
  'projects:roundhouse': ['virtual machine', 'code execution', 'Golang'],
  'projects:switchyard': ['LLM serving', 'Golang'],
  'projects:distributed-rate-limiter': ['Golang'],
  'projects:trip-planner': ['Golang'],
  'projects:chill-pixel': ['lo-fi'],
  'writing:hidden-engineering-behind-rag-citations': ['retrieval-augmented generation', 'source attribution'],
  // Retrieval for "a citation-grounded compliance Q&A system", feeding generated answers.
  'writing:hybrid-retrieval-bm25-knn-tradeoffs': ['RAG', 'hybrid search', 'keyword search'],
  'writing:from-chained-lambdas-to-step-functions': ['AWS Step Functions', 'serverless'],
  // One malformed record must not halt the batch; the old path sent the batch to a DLQ.
  'writing:error-isolation-batch-pipelines': ['dead-letter queue', 'poison message'],
  'writing:four-queues-one-gpu': ['TTFT', 'LLM serving', 'load balancing'],
  'writing:human-feedback-is-not-a-chat-message': ['HITL'],
  // "A 2026 laptop ships with a neural accelerator" and "local model handles the routine".
  'writing:local-first-ai-is-personal-computing-again': ['on-device AI'],
};

export const curatedRelated: Partial<Record<EntryId, CuratedLink[]>> = {
  /* ---------- Case studies ---------- */
  'work:maverick-iq': [
    { to: 'projects:agentops-rag', thread: 'Hybrid retrieval with refusal when citations do not hold up' },
    { to: 'writing:hidden-engineering-behind-rag-citations', thread: 'Citations as structured claims, not formatting' },
    { to: 'writing:hybrid-retrieval-bm25-knn-tradeoffs', thread: 'When BM25 beats kNN, from building ComplianceIQ' },
  ],
  'work:disco-ta': [
    { to: 'writing:from-chained-lambdas-to-step-functions', thread: 'Replacing chained Lambdas with Step Functions Map states' },
    { to: 'writing:error-isolation-batch-pipelines', thread: 'One failure should not stop the rest of the run' },
    { to: 'work:zero-touch', thread: 'Both built around compliance control launches' },
  ],
  'work:eu-dsa-pipeline': [
    { to: 'writing:error-isolation-batch-pipelines', thread: 'Isolate, classify and replay bad records instead of failing fast' },
    { to: 'writing:idempotency-the-underloved-primitive', thread: 'Reruns of a reporting window that produce the same output' },
    { to: 'projects:agentops-rag', thread: 'Failures kept with their context so they can be replayed' },
  ],
  'work:zero-touch': [
    { to: 'writing:hld-cross-team-review', thread: 'Writing the ZeroTouch HLD for three partner teams' },
    { to: 'writing:why-internal-tools-feel-worse', thread: 'Internal tools that show operators what is really happening' },
    { to: 'work:disco-ta', thread: 'Both built around compliance control launches' },
  ],

  /* ---------- Projects ---------- */
  'projects:agentops-rag': [
    { to: 'projects:rag-platform', thread: 'Its smaller Go sibling, focused on retrieval and citations' },
    { to: 'writing:hidden-engineering-behind-rag-citations', thread: 'Citation-grounded answers, or a refusal' },
    { to: 'writing:hybrid-retrieval-bm25-knn-tradeoffs', thread: 'Fusing BM25 and vector retrieval' },
  ],
  'projects:rag-platform': [
    { to: 'projects:agentops-rag', thread: 'The fuller sibling with auth, ingestion, evals and traces' },
    { to: 'writing:hidden-engineering-behind-rag-citations', thread: 'Citations as part of the response contract' },
  ],
  'projects:switchyard': [
    { to: 'writing:four-queues-one-gpu', thread: 'Why the estimated_ttft policy lost on a shared GPU' },
  ],
  'projects:agent-replay': [
    { to: 'writing:rendering-50k-agent-spans-at-60fps', thread: 'How the canvas waterfall holds 60fps at 50k spans' },
  ],
  'projects:waymark': [
    { to: 'writing:shipping-a-local-first-memory-cli', thread: 'What shipping Waymark taught about AI memory' },
    { to: 'writing:local-first-ai-is-personal-computing-again', thread: 'A local-first argument that draws on Waymark' },
  ],
  'projects:jotdown': [
    { to: 'writing:jotdown-live-markdown-sticky-notes', thread: 'How Jotdown is built, and the two decisions behind it' },
  ],
  'projects:kanban-board': [
    { to: 'writing:driftboard-a-local-first-kanban-board', thread: 'The drag library, flicker and undo decisions' },
  ],
  'projects:one-line': [
    { to: 'writing:one-line-a-day-building-a-journal', thread: 'Building a journal small enough to survive' },
  ],
  'projects:trip-planner': [
    { to: 'writing:building-michi-a-map-first-trip-planner', thread: 'How Michi is built, from request contract to photos' },
  ],
  'projects:giskard-oss': [
    { to: 'writing:schema-problem-llm-outputs', thread: 'Why JSON validity checks matter for LLM output' },
  ],
  'projects:strands-multi-agent': [
    { to: 'writing:human-feedback-is-not-a-chat-message', thread: 'Feedback as state, not chat history' },
  ],
  'projects:distributed-rate-limiter': [
    { to: 'projects:agentops-rag', thread: 'Rate limits that degrade when Redis is unavailable' },
  ],

  /* ---------- Writing ---------- */
  'writing:hidden-engineering-behind-rag-citations': [
    { to: 'work:maverick-iq', thread: 'Citation grounding enforced at the schema layer' },
    { to: 'writing:hybrid-retrieval-bm25-knn-tradeoffs', thread: 'The retrieval that feeds the citations' },
    { to: 'projects:agentops-rag', thread: 'Citation checks before an answer is finalized' },
  ],
  'writing:hybrid-retrieval-bm25-knn-tradeoffs': [
    { to: 'work:maverick-iq', thread: 'The compliance Q&A system these tradeoffs come from' },
    { to: 'writing:hidden-engineering-behind-rag-citations', thread: 'What happens after retrieval: claims and citations' },
  ],
  'writing:from-chained-lambdas-to-step-functions': [
    { to: 'work:disco-ta', thread: 'Another chained-Lambda system rebuilt on Step Functions Map states' },
    { to: 'writing:error-isolation-batch-pipelines', thread: 'The error-isolation layer it says to build earlier' },
  ],
  'writing:error-isolation-batch-pipelines': [
    { to: 'work:eu-dsa-pipeline', thread: 'Isolate-fast error handling in a regulatory pipeline' },
    { to: 'writing:from-chained-lambdas-to-step-functions', thread: 'Per-record isolation through Map states' },
    { to: 'writing:idempotency-the-underloved-primitive', thread: 'Replays that do not duplicate records' },
  ],
  'writing:idempotency-the-underloved-primitive': [
    { to: 'work:eu-dsa-pipeline', thread: 'Idempotent batch boundaries in a monthly pipeline' },
    { to: 'writing:error-isolation-batch-pipelines', thread: 'Replaying quarantined records safely' },
  ],
  'writing:four-queues-one-gpu': [
    { to: 'projects:switchyard', thread: 'The router behind these benchmarks' },
  ],
  'writing:rendering-50k-agent-spans-at-60fps': [
    { to: 'projects:agent-replay', thread: 'The debugger this rendering engine powers' },
    { to: 'writing:designing-interfaces-for-agentic-systems', thread: 'The event-streaming idea Agent Replay builds out' },
  ],
  'writing:designing-interfaces-for-agentic-systems': [
    { to: 'writing:human-feedback-is-not-a-chat-message', thread: 'Feedback that targets objects and updates state' },
    { to: 'writing:rendering-50k-agent-spans-at-60fps', thread: 'The event-streaming idea, built into a trace debugger' },
  ],
  'writing:human-feedback-is-not-a-chat-message': [
    { to: 'projects:strands-multi-agent', thread: 'A workbench where feedback updates explicit state' },
    { to: 'writing:designing-interfaces-for-agentic-systems', thread: 'Feedback controls attached to the artifact' },
  ],
  'writing:what-production-agents-need': [
    { to: 'writing:human-feedback-is-not-a-chat-message', thread: 'Human feedback as a state transition' },
  ],
  'writing:shipping-a-local-first-memory-cli': [
    { to: 'projects:waymark', thread: 'The memory CLI this essay is about' },
    { to: 'writing:local-first-ai-is-personal-computing-again', thread: 'Why personal AI context should stay local' },
  ],
  'writing:local-first-ai-is-personal-computing-again': [
    { to: 'projects:waymark', thread: 'The local-first memory CLI the essay draws on' },
    { to: 'writing:one-line-a-day-building-a-journal', thread: 'A journal as the clearest local-first case' },
  ],
  'writing:one-line-a-day-building-a-journal': [
    { to: 'projects:one-line', thread: 'The journal this essay builds' },
    { to: 'writing:local-first-ai-is-personal-computing-again', thread: 'The local-first argument this journal makes concrete' },
  ],
  'writing:jotdown-live-markdown-sticky-notes': [
    { to: 'projects:jotdown', thread: 'The app this build story covers' },
  ],
  'writing:driftboard-a-local-first-kanban-board': [
    { to: 'projects:kanban-board', thread: 'The board this rebuild produced' },
  ],
  'writing:building-michi-a-map-first-trip-planner': [
    { to: 'projects:trip-planner', thread: 'The trip planner this essay describes' },
  ],
  'writing:schema-problem-llm-outputs': [
    { to: 'projects:giskard-oss', thread: 'The JsonValid check this essay walks through' },
    { to: 'writing:typescript-at-the-api-boundary', thread: 'Checking data where it crosses a boundary' },
  ],
  'writing:typescript-at-the-api-boundary': [
    { to: 'writing:schema-problem-llm-outputs', thread: 'Checking data where it crosses a boundary' },
  ],
  'writing:hld-cross-team-review': [
    { to: 'work:zero-touch', thread: 'The platform whose HLD this essay draws on' },
  ],
  'writing:why-internal-tools-feel-worse': [
    { to: 'work:zero-touch', thread: 'An internal launch tool designed to show its state' },
  ],
  'writing:verification-is-the-new-bottleneck': [
    { to: 'work:maverick-iq', thread: 'Verification work in a citation-grounded Q&A system' },
  ],
};
