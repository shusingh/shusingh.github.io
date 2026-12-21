import type { CaseOverview } from './types';

/*
 * Quick-read overviews of the four case studies.
 * Each point's `source` is the heading id (github-slugger of the heading text) in
 * content/work/<slug>.mdx that supports it. Subsections count as part of their parent heading.
 * No point repeats the frontmatter stat: the page header shows it beside the overview.
 */
export const caseOverviews: CaseOverview[] = [
  {
    id: 'work:maverick-iq',
    points: [
      {
        aspect: 'problem',
        text: 'Compliance questions from hundreds of partner teams queued for the same handful of experts, who spent their week answering tickets instead of the work only they can do. The naive fix, a chatbot, fails in regulated domains.',
        source: 'the-problem',
      },
      {
        aspect: 'responsibility',
        text: 'As architect and tech lead, I led the design and delivery for five partner teams, owned the backend and UI architecture, and directed three junior engineers through the build.',
        source: 'the-approach',
      },
      {
        aspect: 'decision',
        text: 'The schema makes an unsupported claim impossible to render. Every answer also passes Bedrock Guardrails contextual grounding and Automated Reasoning checks, and the policy is fail-closed: a claim that cannot be shown to follow from the retrieved evidence is declined.',
        source: 'a-fail-closed-grounding-policy',
      },
      {
        aspect: 'tradeoff',
        text: 'The cost is a higher refusal rate on genuinely ambiguous questions, the right trade in a domain where a confident wrong answer is a liability.',
        source: 'a-fail-closed-grounding-policy',
      },
      {
        aspect: 'outcome',
        text: 'Unsupported answers went from roughly 45% on the base model to none detected, and 99% of answers pass citation verification.',
        source: 'the-results',
      },
    ],
    jumps: [
      { section: 'a-fail-closed-grounding-policy', label: 'How grounding fails closed' },
      { section: 'hybrid-retrieval-bm25-plus-knn', label: 'Hybrid BM25 plus kNN retrieval' },
      { section: 'from-answering-to-acting', label: 'From answering to acting' },
      { section: 'tradeoffs-and-limitations', label: 'Tradeoffs and limitations' },
    ],
  },
  {
    id: 'work:eu-dsa-pipeline',
    points: [
      {
        aspect: 'problem',
        text: 'The EU Digital Services Act requires detailed transparency reports on content-moderation decisions on a fixed cadence. At 30M+ records a month, scale was not the hard part; survivability was. A malformed record cannot halt the reporting window, and it cannot disappear.',
        source: 'the-problem',
      },
      {
        aspect: 'responsibility',
        text: 'I led the design of the pipeline, which turns moderation events from multiple internal sources into structured monthly reporting outputs.',
        source: 'the-problem',
      },
      {
        aspect: 'decision',
        text: 'Validation splits each batch. Compliant records continue through transformation, aggregation and submission; errored records go to a persisted store with structured failure reasons, where they can be corrected and replayed as a separate run without blocking the clean records.',
        source: 'error-isolation-with-replay',
      },
      {
        aspect: 'tradeoff',
        text: 'Error isolation can hide systemic upstream problems: a pipeline that isolates errors gracefully can also normalize them if alerting is weak, so error-rate alarms need careful calibration.',
        source: 'tradeoffs-and-limitations',
      },
      {
        aspect: 'outcome',
        text: 'I led a regulatory schema migration across 27 data streams in a single week, coordinating roughly 30 upstream and downstream teams, and it landed with no compliance gap.',
        source: 'the-results',
      },
    ],
    jumps: [
      { section: 'error-isolation-with-replay', label: 'How errors are isolated and replayed' },
      { section: 'per-record-schema-versioning', label: 'Per-record schema versioning' },
      { section: 'tradeoffs-and-limitations', label: 'Tradeoffs and limitations' },
    ],
  },
  {
    id: 'work:zero-touch',
    points: [
      {
        aspect: 'problem',
        text: 'The control launch platform was moving from a rigid linear workflow to a config-driven DAG, while artifact storage moved to a separate multi-tenant content service. The old RISC Central UI, a fixed wizard with hardcoded sub-steps, broke down once controls could have different graph shapes, skippable steps and rewinds.',
        source: 'the-problem',
      },
      {
        aspect: 'responsibility',
        text: 'As the sole HLD author, I owned the UI design, both the high-level and low-level designs, and its delivery.',
        source: 'the-problem',
      },
      {
        aspect: 'decision',
        text: 'The UI does not infer the workflow graph. It renders backend-authored visualization metadata from server state, as a grouped workflow tree rather than a generic graph.',
        source: 'dynamic-dag-workflows',
      },
      {
        aspect: 'tradeoff',
        text: 'That was a deliberate product tradeoff. A full node-link DAG looked impressive but made routine work harder to scan; the nested view gives operators the group, step, current state, waiting-on labels and actions they need.',
        source: 'dynamic-dag-workflows',
      },
      {
        aspect: 'outcome',
        text: 'The design gave three partner teams a shared implementation contract: one user journey, one gate model, one state-management model and one set of API sequences, so backend, content-service and frontend owners reasoned from the same document.',
        source: 'the-results',
      },
    ],
    jumps: [
      { section: 'dynamic-dag-workflows', label: 'Why a tree, not a graph' },
      { section: 'the-gating-model', label: 'The five-part gating model' },
      { section: 'two-backends-one-interaction-model', label: 'Two backends, one interaction model' },
      { section: 'state-management', label: 'Who owns which state' },
    ],
  },
  {
    id: 'work:disco-ta',
    points: [
      {
        aspect: 'problem',
        text: 'Faulty control launches used to be caught after they shipped, through post-launch investigations chasing 10+ teams. The fix: test every control before launch against the ~10 downstream systems it touches. The existing orchestration, a chain of Lambdas, was brittle.',
        source: 'the-problem',
      },
      {
        aspect: 'responsibility',
        text: 'I worked on the Step Functions architecture: the orchestrator is a new workflow inside an existing orchestration service.',
        source: 'the-approach',
      },
      {
        aspect: 'decision',
        text: 'A Map state runs each test suite and marketplace pair as its own iteration. A failed iteration returns a standardized failure result instead of ending the workflow, so a UK timeout does not erase US and DE results.',
        source: 'map-state-over-test-suite-and-marketplace',
      },
      {
        aspect: 'tradeoff',
        text: 'The Map state adds ASL complexity: more states and more per-iteration error handling than a single bundled run. I accepted that because it buys isolation, compensation precision and marketplace-level observability.',
        source: 'tradeoffs-and-limitations',
      },
      {
        aspect: 'outcome',
        text: 'Failed iterations release only the test data they own, Test Executor callbacks allow runs of up to seven days without polling compute, and faulty launches are blocked before they ship.',
        source: 'the-results',
      },
    ],
    jumps: [
      { section: 'map-state-over-test-suite-and-marketplace', label: 'Map state over suite and marketplace' },
      { section: 'test-data-locking', label: 'How test data is locked' },
      { section: 'failure-handling', label: 'How failures are compensated' },
      { section: 'callback-over-polling', label: 'Callback over polling' },
    ],
  },
];
