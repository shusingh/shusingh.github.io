import hljs from "highlight.js/lib/core";
import typescript from "highlight.js/lib/languages/typescript";
import python from "highlight.js/lib/languages/python";
import json from "highlight.js/lib/languages/json";
import bash from "highlight.js/lib/languages/bash";

for (const [id, grammar] of Object.entries({ typescript, python, json, bash }))
  hljs.registerLanguage(id, grammar);

export function syntax(source: string, language: string) {
  if (!hljs.getLanguage(language)) return;
  return hljs.highlight(source, { language, ignoreIllegals: true }).value;
}

// Short excerpts serve as anchors. The MDX text itself is always the source.
export const emphasis: Record<string, string> = {
  "four-queues-one-gpu": "four lines and one cashier",
  "delete-more-features": "a hundred reasonable ones",
  "driftboard-a-local-first-kanban-board": "same idea, taken seriously",
  "jotdown-live-markdown-sticky-notes": "the first ten seconds of a note",
  "building-michi-a-map-first-trip-planner":
    "proximity is the first real question",
  "one-line-a-day-building-a-journal": "The failure is scope.",
  "local-first-ai-is-personal-computing-again": "the personal machine you own",
  "the-disappearing-junior-engineer": "a large volume of unglamorous work",
  "the-web-is-being-rebuilt-for-agents": "does not have eyes",
  "verification-is-the-new-bottleneck": "knowing whether any of it is right",
  "shipping-a-local-first-memory-cli":
    "trust is not a feature you bolt on later",
  "rendering-50k-agent-spans-at-60fps":
    "a time-travel debugger for LLM agent runs",
  "idempotency-the-underloved-primitive": "did the work happen, or not?",
  "typescript-at-the-api-boundary": "starts describing a wish",
  "why-internal-tools-feel-worse":
    "the tool technically works, but nobody likes using it",
  "hidden-engineering-behind-rag-citations": "a chain of custody",
  "choosing-analytics-for-a-personal-portfolio":
    "What decision will this data help me make?",
  "designing-interfaces-for-agentic-systems": "chat is a weak default",
  "hld-cross-team-review": "The few HLDs that survive are different.",
  "error-isolation-batch-pipelines":
    "That second category is bigger than people expect.",
  "schema-problem-llm-outputs": "The trouble starts later.",
  "agentic-systems-basics": "The rest is engineering.",
  "human-feedback-is-not-a-chat-message": "the wrong abstraction",
  "what-production-agents-need": "the production questions",
  "hybrid-retrieval-bm25-knn-tradeoffs": "A retrieval system has one job",
  "from-chained-lambdas-to-step-functions": "Then the fan-out grows.",
};
