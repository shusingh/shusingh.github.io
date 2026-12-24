import{j as e}from"./react-CczJLiP0.js";import{u as a}from"./index-CHRc1qsP.js";const o={title:"ComplianceIQ: an agentic AI platform for compliance",slug:"maverick-iq",eyebrow:"Amazon · Architect & Tech Lead",description:"I led three engineers building a compliance assistant for five teams. It cites the source of each answer and asks for approval before making a change.",date:"2026-09-27",tech:["Strands Agents SDK","AWS Bedrock","AgentCore","Bedrock Guardrails","MCP","A2A","OpenSearch","BM25 + kNN","Python"],stat:{number:"90% ↓",label:"Escalated tickets, ~50 to ~5 a month across 5 partner teams"},diagram:{nodes:["router","BM25 and/or kNN","grounding","answer"],caption:"hybrid retrieval with fail-closed grounding"},featured:!0,order:2};function s(n){const t={a:"a",blockquote:"blockquote",code:"code",h2:"h2",h3:"h3",li:"li",p:"p",pre:"pre",strong:"strong",ul:"ul",...a(),...n.components};return e.jsxs(e.Fragment,{children:[e.jsxs(t.blockquote,{children:[`
`,e.jsx(t.p,{children:"This public version keeps sensitive implementation details out of scope, but captures the shape of the system and the engineering decisions behind it."}),`
`]}),`
`,e.jsx(t.h2,{id:"the-problem",children:"The problem"}),`
`,`
`,e.jsx(t.p,{children:"Compliance teams at Amazon's scale are inherently bottlenecks, not because the people are slow, but because the knowledge is theirs."}),`
`,e.jsx(t.p,{children:'Every product team launching a feature, every engineer wiring up a new integration, every PM scoping a new region has the same kind of question: "Does control X apply here? What does this clause actually mean? How does GDPR Article 17 interact with our retention policy?"'}),`
`,e.jsx(t.p,{children:"Multiply that by hundreds of partner teams and you get a queue. The queue gets answered by the same handful of compliance experts. Those experts spend their week answering tickets instead of doing the work only they can do: control design, regulatory interpretation, and audit prep. Everyone loses."}),`
`,e.jsx(t.p,{children:'The naive fix is "build a chatbot." That fix has a perfect failure rate in regulated domains, and it is worth being precise about why.'}),`
`,e.jsx(t.h3,{id:"why-a-naive-llm-chatbot-fails-here",children:"Why a naive LLM chatbot fails here"}),`
`,e.jsx(t.p,{children:"Three failure modes show up immediately:"}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Hallucinated citations."})," A model can invent a provision or cite a real one that applies in another jurisdiction. A reviewer needs to see the passage that supports each claim and check that it applies to the question."]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"No provenance."})," Even when the model is right, a plain LLM response is unauditable. A user gets an answer, but nobody can show which paragraph of which regulation the answer is grounded in. For compliance work, an answer without provenance is worth very little. The user has to verify it manually anyway, which defeats the purpose."]}),`
`,`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"No separation between structured and unstructured knowledge."})," Compliance knowledge is bimodal. There is structured data: internal control taxonomies, applicability matrices, and region-by-region rule tables. It is clean, queryable, and authoritative."]}),`
`,e.jsx(t.p,{children:"There is also unstructured data: regulation text, legal interpretation memos, and policy guidance documents. It is verbose, overlapping, and full of context. A single retrieval strategy cannot serve both well."}),`
`,e.jsx(t.p,{children:"A working system has to give grounded answers with citations from the right kind of source for the question being asked. That is the design problem."}),`
`,e.jsx(t.h2,{id:"the-approach",children:"The approach"}),`
`,`
`,e.jsxs(t.p,{children:["ComplianceIQ started as an agentic Q&A system built with ",e.jsx(t.strong,{children:"Strands Agents SDK"})," on ",e.jsx(t.strong,{children:"AWS Bedrock AgentCore"}),", with ",e.jsx(t.strong,{children:"hybrid BM25 plus kNN retrieval"})," over structured control metadata and approved internal documentation."]}),`
`,e.jsx(t.p,{children:"Citation-grounded responses were a hard architectural constraint, not a prompt preference. I led the design and delivery for five partner teams, owned the backend and UI architecture, and directed three junior engineers through the build."}),`
`,e.jsx(t.pre,{children:e.jsx(t.code,{className:"language-text",children:`question  ->  router  ->  retrieve  ->  ground  ->  answer
                          ↓                       ↓
                    [BM25 + kNN]           [with citations]
`})}),`
`,e.jsx(t.p,{children:"The agent does not generate factual claims without retrieved evidence. The system is engineered to make that constraint enforceable, not just hopeful."}),`
`,e.jsx(t.h3,{id:"hybrid-retrieval-bm25-plus-knn",children:"Hybrid retrieval: BM25 plus kNN"}),`
`,e.jsx(t.p,{children:'The most common architectural shortcut in RAG systems is "embed everything, search with kNN." For compliance work, this is the wrong default. A lot of the most useful compliance knowledge is not prose. It is tables, taxonomies, and rules like "in marketplace X, control Y applies to seller category Z if and only if condition W."'}),`
`,e.jsx(t.p,{children:'That kind of knowledge is damaged by chunking and embedding. The semantic similarity of "does control Y apply in Germany" to a row in a 2,000-row applicability table is poor. You might retrieve adjacent rows that have nothing to do with Germany and miss the row that does.'}),`
`,e.jsx(t.p,{children:"The fix was hybrid retrieval, with each path tuned for the data shape it actually served:"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsxs(t.li,{children:[e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"BM25 over structured control metadata."})," Control IDs, marketplace filters, applicability matrices, deployment states, version history, and nested configuration details belong in lexical and filtered search."]}),e.jsxs(t.p,{children:["DynamoDB Streams feed a sync Lambda that joins source records into one denormalized OpenSearch document per control. The implementation exposes this path through a constrained ",e.jsx(t.code,{children:"SearchControls"})," tool, so the agent can ask precise questions without constructing arbitrary backend queries."]})]}),`
`,e.jsxs(t.li,{children:[e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"kNN over unstructured policy and workflow knowledge."})," Regulation text, interpretation memos, SOPs, and launch documentation belong in semantic retrieval."]}),e.jsxs(t.p,{children:["The implementation exposes this path through an ",e.jsx(t.code,{children:"ExplainConcept"}),' tool backed by a Bedrock Knowledge Base, where vector search is useful because users ask "what does this mean?" questions rather than exact key lookups.']})]}),`
`]}),`
`,e.jsx(t.p,{children:'A router decides which retrieval path, or both paths, to invoke based on the question shape. "Which controls target the US marketplace?" is BM25-heavy. "What does this launch state mean?" is kNN-heavy. "Why did this control fail launch in this region?" usually hits both.'}),`
`,e.jsx(t.p,{children:"The agent is constrained to ground every factual claim in verified retrieval output and surface source metadata directly in the answer. Control-data answers include deep links back into the internal control UI. Documentation answers include the source system and entity references needed for verification."}),`
`,e.jsx(t.h3,{id:"citation-grounding-as-an-architectural-constraint",children:"Citation grounding as an architectural constraint"}),`
`,e.jsx(t.p,{children:"The system enforces citation grounding at the schema layer, not the prompt layer."}),`
`,`
`,e.jsx(t.p,{children:"The agent does not produce a free-text answer. It produces a structured response: a sequence of claims, each tied to one or more retrieval results. The presentation layer assembles those claims into prose with inline citations."}),`
`,e.jsx(t.p,{children:'If a claim has no supporting retrieval, the system either reformulates the answer to drop the unsupported claim or returns an "I do not have evidence to answer that" response.'}),`
`,e.jsxs(t.p,{children:["The user-facing effect: every answer comes with ",e.jsx(t.strong,{children:"clickable citations"})," that link to the specific document and section the claim came from. The user can verify the answer in seconds instead of having to take it on faith."]}),`
`,e.jsx(t.p,{children:'The architectural effect: hallucinations are structurally inhibited, not merely discouraged. A claim with no citation cannot render. A wrong citation is verifiable. The system fails visibly by saying "I do not know" instead of invisibly returning wrong but confident prose.'}),`
`,e.jsx(t.h3,{id:"a-fail-closed-grounding-policy",children:"A fail-closed grounding policy"}),`
`,`
`,e.jsx(t.p,{children:"The schema requires a reference for each claim. A separate check tests whether the cited passage supports the claim."}),`
`,e.jsxs(t.p,{children:["Every answer passes through ",e.jsx(t.strong,{children:"Bedrock Guardrails"})," contextual grounding and ",e.jsx(t.strong,{children:"Automated Reasoning checks"})," before it reaches the user, and the policy is fail-closed: if a claim cannot be shown to follow from the retrieved evidence, the system declines rather than returning it."]}),`
`,e.jsxs(t.p,{children:["Measured against the same question set, the base model produced unsupported claims in roughly ",e.jsx(t.strong,{children:"45%"})," of answers. With the grounding policy in place, the suite detects ",e.jsx(t.strong,{children:"none"}),". The cost is a higher refusal rate on genuinely ambiguous questions, which is the right trade in a domain where a confident wrong answer is a liability."]}),`
`,e.jsx(t.h3,{id:"from-answering-to-acting",children:"From answering to acting"}),`
`,e.jsx(t.p,{children:"Answering questions removed the ticket queue. The next bottleneck was the work that followed the answer. Configuring a regulatory control launch meant a risk manager filling in long, interdependent forms by hand, usually by copying an existing control and changing a few fields."}),`
`,`
`,e.jsxs(t.p,{children:["So the agent learned to act. Alongside the read tools, ",e.jsx(t.code,{children:"SearchControls"})," for BM25-backed filtered search over the control index and ",e.jsx(t.code,{children:"ExplainConcept"})," for kNN-backed documentation retrieval, I built tools over the knowledge base and the data catalog systems and integrated downstream ",e.jsx(t.strong,{children:"MCP servers"})," through a gateway."]}),`
`,e.jsx(t.p,{children:'A risk manager can now state intent, "clone control X, but change Y", and the agent resolves the source control, drafts the new configuration, and proposes it. What took hours of form-filling takes minutes.'}),`
`,e.jsx(t.p,{children:"Acting raises the stakes, so every mutation sits behind two boundaries:"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Audited tool calls."})," Each call is structured and logged with its inputs, outputs, and the model and prompt versions that produced it, so it can be traced after the fact."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Human approval."})," The agent proposes; a person approves. No mutation reaches a downstream system without an explicit sign-off on the exact change."]}),`
`]}),`
`,e.jsx(t.p,{children:"Tool calls are gated by an explicit allow-list. The agent cannot invent tools, construct arbitrary backend calls, or reach data it does not have explicit permission for. The constraint is enforced at the SDK and gateway layer, not at the prompt layer. Relying on a prompt to keep an LLM out of trouble is not a strategy."}),`
`,e.jsx(t.h3,{id:"agent-to-agent-a2a",children:"Agent-to-agent (A2A)"}),`
`,`
`,e.jsxs(t.p,{children:["Other teams were starting to build their own agents, and several of them needed compliance answers mid-task. Rather than have each one reimplement retrieval and grounding, I stood up ",e.jsx(t.strong,{children:"agent-to-agent (A2A)"})," infrastructure so their agents can invoke the Strands agent as a reusable capability."]}),`
`,e.jsx(t.p,{children:"The grounding policy, permissions, and audit trail travel with it, so a downstream agent gets the same guarantees a human user does."}),`
`,e.jsx(t.h2,{id:"the-infrastructure-that-made-it-shippable",children:"The infrastructure that made it shippable"}),`
`,e.jsx(t.p,{children:"The parts of this system that determined whether it would actually be trusted in production:"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Audit logging on every query."})," Who asked, what they asked, which retrieval paths fired, what was retrieved, which claims were grounded in which sources, what the final answer was, which model version produced it, and which prompt template version was in effect."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Explicit latency budgets."})," Simple single-source lookups target p90 under 3 seconds; complex multi-source questions target p90 under 6 seconds. Each stage has its own budget: UI/network, agent routing, OpenSearch lookup, KB retrieval, generation, and citation assembly."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Idempotent query handling."})," The same question asked twice produces the same answer, given the same retrieval index state. This sounds obvious until you realize most LLM systems trivially fail this property."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Versioned retrieval indices."}),' When a regulation updates or a control taxonomy changes, the index is rebuilt as a new version, not mutated in place. Answers can be reproduced against the index state at the time they were given, which matters when someone asks, "the system told me X three weeks ago, was that correct?"']}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Near-real-time freshness."})," Source changes flow from DynamoDB Streams through a sync Lambda into OpenSearch, with a target of reflecting control configuration changes in the search index within 60 seconds."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Permission-aware retrieval."})," Different teams have access to different policy documents. The retrieval layer filters results by the requesting user's permissions before they reach the agent, so the agent cannot surface or reason over data the user is not entitled to see."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Guardrails for fail-closed behavior."})," If a tool returns no usable evidence, the system asks for a more specific control ID or refined query instead of fabricating an answer. Guardrails and schema checks make the refusal path an intended product behavior."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"An evaluation harness that gates every release."})," A suite of 500+ cases covers grounding, citation correctness, and refusal behavior, and a release that regresses on any of them does not ship. ",e.jsx(t.strong,{children:"99% of answers pass citation verification"}),", both in the suite and in production."]}),`
`]}),`
`,e.jsx(t.p,{children:"None of this is the interesting part of a demo. All of it is the part that determined whether compliance leadership would let the system near a real user."}),`
`,e.jsx(t.h2,{id:"the-results",children:"The results"}),`
`,e.jsxs(t.p,{children:["Across five partner teams, escalated engineering tickets fell from roughly ",e.jsx(t.strong,{children:"50 a month to about 5"}),". Teams stopped filing tickets for routine questions because the answers were already accessible: grounded, cited, and verifiable in seconds."]}),`
`,e.jsx(t.p,{children:"Specific patterns worth noting:"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Time-to-answer"})," for routine questions dropped from typical multi-day ticket turnaround to seconds."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Compliance team capacity"})," shifted toward high-judgment work: regulatory interpretation, audit prep, and control design."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Control launch configuration"})," dropped from hours to minutes once the agent could act on stated intent, with every change still passing human approval."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Unsupported answers"})," went from roughly 45% on the base model to none detected, and 99% of answers pass citation verification."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Citation engagement is high."})," Users actually click citations and verify against source documents. That is the strongest signal that the trust model is working. Users do not take answers on faith, but the system makes verification fast enough that they use it anyway."]}),`
`]}),`
`,`
`,e.jsx(t.p,{children:"The deflection is not because the LLM is smart. It is because retrieval is matched to the shape of the knowledge and the citations are real."}),`
`,e.jsx(t.p,{children:'The model is doing translation work: turning "show controls with deployment failures" into the right BM25-backed control-index query, or turning "what does this launch state mean?" into a kNN-grounded explanation from approved documentation. That is the right job for the LLM in this system.'}),`
`,e.jsx(t.h2,{id:"tradeoffs-and-limitations",children:"Tradeoffs and limitations"}),`
`,e.jsx(t.p,{children:"A few honest things."}),`
`,`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Retrieval recall is the ceiling."})," When ComplianceIQ fails, it is almost never because the agent reasoned badly. It is because the right control document, configuration row, or knowledge-base passage was not retrieved."]}),`
`,e.jsx(t.p,{children:"Improving the read model, query construction, chunking, embeddings, and reranking has a higher ceiling than improving the model. Most of the win is upstream of the LLM."}),`
`,`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"The system is conservative by design."}),' It is much more likely to say "I do not have evidence to answer that" than to answer wrongly. This is the right calibration for compliance. False negatives are recoverable, false positives are not.']}),`
`,e.jsx(t.p,{children:"It does mean users sometimes get refusals on questions a human expert would have answered confidently. Reducing the refusal rate without breaking the trust model is an ongoing tension."}),`
`,`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Ambiguous regulatory questions are hard."}),' "What does this regulation mean?" is often a question without a single right answer. It is a legal interpretation question that real compliance experts debate.']}),`
`,e.jsx(t.p,{children:"The system handles this by surfacing the relevant text and any internal interpretation memos that touch on it, but it deliberately does not synthesize an opinion. That is a feature, not a bug. The user applies judgment with the relevant context in front of them."}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Index freshness matters more than usual."})," A six-month-stale index is fine for many enterprise search use cases. It is not fine for compliance. Regulations change, internal policies update, and an answer based on a stale index can be confidently wrong. Continuous re-indexing on policy updates is non-negotiable."]}),`
`,e.jsx(t.h2,{id:"what-i-would-do-differently",children:"What I would do differently"}),`
`,`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Build the eval harness before building the agent."})," The first version shipped with subjective spot-checks for quality. The 500+ case harness that now gates every release came later."]}),`
`,e.jsx(t.p,{children:"Had it existed from day one, it would have caught a class of regressions earlier and given the team a more defensible way to talk about quality changes with stakeholders."}),`
`,`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Invest in query planning and re-ranking earlier."})," The router and retrieval tools work, but quality depends heavily on mapping the user's natural-language question to the right filters and source plane."]}),`
`,e.jsx(t.p,{children:"A learned re-ranker for documentation relevance and a stronger query planner for control-index filters would meaningfully improve recall@5. Recall is the actual bottleneck."}),`
`,`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Treat the citation UX as a product surface, not a footnote."})," Citation grounding is the trust mechanism that makes the whole system usable. Initially the citations were rendered as a list at the end of answers."]}),`
`,e.jsx(t.p,{children:"That was passable, but not engaging. Inline citation rendering with hover-preview of source text dramatically increased verification behavior. Trust is a UX problem as much as a retrieval problem."}),`
`,e.jsx(t.h2,{id:"what-this-work-taught-me",children:"What this work taught me"}),`
`,`
`,e.jsx(t.p,{children:"The interesting design problem in RAG-style systems is not the R or the AG. It is the boundary between them. Retrieval that is too aggressive surfaces noise, and the agent confidently reasons over irrelevant context."}),`
`,e.jsx(t.p,{children:"Retrieval that is too conservative misses the right document, and the agent has nothing useful to ground against. Most of the engineering work is in calibrating that boundary and making failure modes legible to users when it inevitably miscalibrates."}),`
`,`
`,e.jsxs(t.p,{children:["The other lesson: for high-stakes Q&A, ",e.jsx(t.strong,{children:"constraint is a feature"}),'. The system that says "I do not have evidence to answer that" is more trustworthy than the system that always has an answer.']}),`
`,e.jsx(t.p,{children:"Users adapt to a system they can trust faster than they adapt to a system that is brilliant but occasionally hallucinates. The first one becomes infrastructure. The second one stays a demo."}),`
`,e.jsxs(t.p,{children:["If you are building agentic retrieval systems in a regulated or high-stakes domain and want to compare notes, ",e.jsx(t.a,{href:"mailto:shubh.singh.dev@gmail.com",children:"get in touch"}),"."]})]})}function h(n={}){const{wrapper:t}={...a(),...n.components};return t?e.jsx(t,{...n,children:e.jsx(s,{...n})}):s(n)}export{h as default,o as frontmatter};
