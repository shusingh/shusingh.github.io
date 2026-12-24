import{j as e}from"./react-CczJLiP0.js";import{F as r,a as s,L as o}from"./MdxDiagrams-D8OO3Qvi.js";import{u as a}from"./index-CHRc1qsP.js";import"./useScrollRegion-DMjCVM-Y.js";import"./index-CCRr-rLn.js";const u={title:"What production agents need that demos do not",date:"2026-05-15",slug:"what-production-agents-need",excerpt:"The gap between an impressive agent demo and a trustworthy production system is not model intelligence. It is state, tools, evals, permissions, observability, retries, and human feedback design.",readTime:"11 min read",tags:["agents","production","architecture"]};function i(t){const n={code:"code",h2:"h2",li:"li",p:"p",pre:"pre",strong:"strong",ul:"ul",...a(),...t.components};return e.jsxs(e.Fragment,{children:[e.jsx(n.p,{children:"Agent demos are easy to enjoy."}),`
`,e.jsx(n.p,{children:"The model reads a request, calls a tool, streams a confident answer, and the room nods. For five minutes, it feels like software has become fluid. The agent can search, plan, write, explain, maybe even update something on your behalf."}),`
`,e.jsx(n.p,{children:"Then someone asks the production questions:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Who is allowed to run that tool?"}),`
`,e.jsx(n.li,{children:"What happens if the tool call times out after mutating state?"}),`
`,e.jsx(n.li,{children:"Can we replay the decision?"}),`
`,e.jsx(n.li,{children:"Which prompt version produced this output?"}),`
`,e.jsx(n.li,{children:"Why did the agent choose that source?"}),`
`,e.jsx(n.li,{children:"What happens when retrieval returns nothing?"}),`
`,e.jsx(n.li,{children:"How do we know the next model version did not make quality worse?"}),`
`]}),`
`,e.jsx(n.p,{children:"That is where most demos end."}),`
`,e.jsx(n.p,{children:"The gap between an agent demo and a production agent is not usually model intelligence. It is the engineering around the model: state, tools, evals, permissions, observability, retries, and human feedback design."}),`
`,e.jsx(n.p,{children:"The model is the interesting part. The system is the important part."}),`
`,e.jsx(n.h2,{id:"the-demo-shape",children:"The demo shape"}),`
`,e.jsx(n.p,{children:"A demo agent usually has a shape like this:"}),`
`,e.jsx(r,{nodes:["User asks","Model reasons","Tool runs","Answer streams"],caption:"A good demo optimizes for visible intelligence."}),`
`,e.jsx(n.p,{children:"This is a useful prototype. It proves the model can follow the task, the tool can be called, and the user experience can feel interactive."}),`
`,e.jsx(n.p,{children:"But production is not a longer demo. It is a different contract."}),`
`,e.jsx(n.p,{children:"A production agent needs to survive repeat usage, bad inputs, partial outages, permission boundaries, ambiguous goals, audit requests, cost pressure, and model drift. It needs to be understandable to the team operating it after the original builder has moved on."}),`
`,e.jsx(n.p,{children:"That means the architecture has to answer questions the demo never had to face."}),`
`,e.jsx(n.h2,{id:"state-is-the-product-boundary",children:"State is the product boundary"}),`
`,e.jsx(n.p,{children:"The first production mistake is treating conversation history as state."}),`
`,e.jsx(n.p,{children:"Chat history is useful context. It is not a database. It is not a workflow record. It is not an audit trail. It is not the canonical version of a document, a ticket, a policy, an approval, or a business decision."}),`
`,e.jsx(n.p,{children:"Production agents need durable state owned by the application."}),`
`,e.jsx(s,{groups:[{title:"Context",items:["What the model sees","Temporary","Prompt-shaped"]},{title:"State",items:["What the app owns","Durable","Versioned when needed"]},{title:"Audit",items:["What happened","Who triggered it","Why it changed"]}]}),`
`,e.jsx(n.p,{children:"This distinction matters most during refinement."}),`
`,e.jsx(n.p,{children:'Suppose a reviewer says, "make section 3 stricter on retention exceptions." In a demo, that feedback becomes another chat message. The model sees the old draft, the user comment, and produces a new draft.'}),`
`,e.jsx(n.p,{children:"In production, that feedback should become a state transition:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Which section changed?"}),`
`,e.jsx(n.li,{children:"Who requested the change?"}),`
`,e.jsx(n.li,{children:"What was the intent?"}),`
`,e.jsx(n.li,{children:"What was the prior version?"}),`
`,e.jsx(n.li,{children:"What validation ran after the change?"}),`
`,e.jsx(n.li,{children:"Which output became canonical?"}),`
`]}),`
`,e.jsx(n.p,{children:'If the answer is "read the transcript and infer it," the system is not production-ready.'}),`
`,e.jsx(n.p,{children:"The clean pattern is simple: the model sees context, but the application owns state. Every meaningful change updates durable state with enough metadata to reconstruct what happened."}),`
`,e.jsx(n.h2,{id:"tools-are-backend-apis-not-magic",children:"Tools are backend APIs, not magic"}),`
`,e.jsx(n.p,{children:"Tool calling is where agents stop being chat and start being software."}),`
`,e.jsx(n.p,{children:"That is also where risk enters."}),`
`,e.jsx(n.p,{children:"A tool is not just a function the model can call. It is a capability exposed to an uncertain decision-maker. The model may choose the wrong tool, choose the right tool with wrong arguments, retry at the wrong time, or interpret a partial failure as success."}),`
`,e.jsx(n.p,{children:"Production tools need boring contracts:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Typed inputs"}),`
`,e.jsx(n.li,{children:"Permission checks"}),`
`,e.jsx(n.li,{children:"Idempotency keys"}),`
`,e.jsx(n.li,{children:"Timeouts"}),`
`,e.jsx(n.li,{children:"Retries"}),`
`,e.jsx(n.li,{children:"Safe failure modes"}),`
`,e.jsx(n.li,{children:"Structured outputs"}),`
`,e.jsx(n.li,{children:"Audit logs"}),`
`]}),`
`,e.jsx(n.p,{children:"The tool surface should be small and domain-specific."}),`
`,e.jsx(n.p,{children:"Bad tool:"}),`
`,e.jsx(n.pre,{children:e.jsx(n.code,{className:"language-text",children:`query_database(sql)
`})}),`
`,e.jsx(n.p,{children:"Better tool:"}),`
`,e.jsx(n.pre,{children:e.jsx(n.code,{className:"language-text",children:`find_applicable_controls(marketplace, product_type, launch_date)
`})}),`
`,e.jsx(n.p,{children:"The second tool has a business boundary. It can validate inputs, enforce permissions, log intent, and return a typed result. The model does not need arbitrary database access. It needs a safe way to ask a domain question."}),`
`,e.jsxs(n.p,{children:["This is the basic rule: ",e.jsx(n.strong,{children:"make tools match business actions, not infrastructure primitives."})]}),`
`,e.jsx(n.h2,{id:"human-feedback-is-not-a-chat-turn",children:"Human feedback is not a chat turn"}),`
`,e.jsx(n.p,{children:"Human-in-the-loop is one of those phrases that sounds safe until you inspect what it means."}),`
`,e.jsx(n.p,{children:"In many agent systems, human feedback is just appended to the conversation:"}),`
`,e.jsx(o,{steps:["Model produces output","Human gives feedback","Feedback joins chat history","Model revises from transcript"],decision:"Reliable enough?",yes:"maybe, for low-stakes work",no:"not for audit-heavy systems"}),`
`,e.jsx(n.p,{children:"That works for low-stakes drafting. It fails when the output needs provenance."}),`
`,e.jsx(n.p,{children:"Human feedback should be modeled as an operation against state. A reviewer is not merely chatting with the model. They are changing a document, approving a recommendation, rejecting a claim, narrowing scope, or adding evidence."}),`
`,e.jsx(n.p,{children:"Those are product events. Treat them that way."}),`
`,e.jsx(n.p,{children:"A better feedback record looks like:"}),`
`,e.jsx(n.pre,{children:e.jsx(n.code,{className:"language-text",children:`actor: reviewer id
target: section 3.2
operation: tighten exception language
reason: current wording allows unsupported retention case
source_version: draft v4
created_at: timestamp
`})}),`
`,e.jsx(n.p,{children:"Now the refiner agent can run against canonical state, not a growing transcript. The critic can validate the revised section. The audit log can explain why the change happened."}),`
`,e.jsx(n.p,{children:"The user experience can still feel conversational. The underlying system should not be."}),`
`,e.jsx(n.h2,{id:"retrieval-needs-failure-behavior",children:"Retrieval needs failure behavior"}),`
`,e.jsx(n.p,{children:'Retrieval-augmented generation is often described as "give the model relevant context."'}),`
`,e.jsx(n.p,{children:"That is true, but incomplete."}),`
`,e.jsx(n.p,{children:"Production retrieval needs to define what happens when context is missing, stale, conflicting, unauthorized, or too broad."}),`
`,e.jsx(n.p,{children:"The common failure mode is quiet overconfidence. Retrieval returns something adjacent to the question, the model reasons over it, and the answer sounds plausible. The user does not see the miss."}),`
`,e.jsx(n.p,{children:"For high-stakes systems, retrieval should fail visibly."}),`
`,e.jsx(n.p,{children:"Good retrieval systems answer:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"What corpus was searched?"}),`
`,e.jsx(n.li,{children:"Which filters were applied?"}),`
`,e.jsx(n.li,{children:"What was the index version?"}),`
`,e.jsx(n.li,{children:"Which sources were used?"}),`
`,e.jsx(n.li,{children:"Which claims cite which source?"}),`
`,e.jsx(n.li,{children:"What happens when no source supports a claim?"}),`
`]}),`
`,e.jsx(n.p,{children:'In regulated or operational domains, "I do not have evidence to answer that" is not a weak answer. It is a trust-preserving answer.'}),`
`,e.jsx(n.p,{children:"The retrieval layer should make unsupported claims hard to render, not merely discouraged by prompt text."}),`
`,e.jsx(n.h2,{id:"evals-are-the-release-gate",children:"Evals are the release gate"}),`
`,e.jsx(n.p,{children:"You cannot ship a serious agent by asking a few people whether it feels good."}),`
`,e.jsx(n.p,{children:"Agent quality needs evaluation sets."}),`
`,e.jsx(s,{groups:[{title:"Task quality",items:["Known-good answers","Rubrics","Human review"]},{title:"System behavior",items:["Tool-call expectations","Refusal paths","Retry behavior"]},{title:"Operational budgets",items:["Latency","Cost","Failure rate"]}]}),`
`,e.jsx(n.p,{children:"The eval should match the job."}),`
`,e.jsx(n.p,{children:"For a Q&A agent, citation correctness and retrieval recall matter more than eloquence. For a policy-generation agent, structured findings and traceable edits matter more than pretty prose. For an operational agent, safe failure behavior matters more than always having an answer."}),`
`,e.jsx(n.p,{children:'The best evals become a shared language with stakeholders. Instead of arguing whether the agent "seems better," you can say:'}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Recall@5 improved on policy questions."}),`
`,e.jsx(n.li,{children:"Unsupported claims dropped."}),`
`,e.jsx(n.li,{children:"Refusal rate went up, but false positives went down."}),`
`,e.jsx(n.li,{children:"p90 latency regressed after adding reranking."}),`
`,e.jsx(n.li,{children:"The new prompt version broke two approval-edge cases."}),`
`]}),`
`,e.jsx(n.p,{children:"That is how agent quality becomes an engineering conversation instead of a vibe."}),`
`,e.jsx(n.h2,{id:"observability-is-the-trust-surface",children:"Observability is the trust surface"}),`
`,e.jsx(n.p,{children:"In normal software, observability tells engineers what happened."}),`
`,e.jsx(n.p,{children:"In agentic systems, observability also tells users and reviewers why they should trust the output."}),`
`,e.jsx(n.p,{children:"At minimum, a production agent should record:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"User request"}),`
`,e.jsx(n.li,{children:"Session or task id"}),`
`,e.jsx(n.li,{children:"Prompt template version"}),`
`,e.jsx(n.li,{children:"Model and model version"}),`
`,e.jsx(n.li,{children:"Tool calls and arguments"}),`
`,e.jsx(n.li,{children:"Tool outputs or summaries"}),`
`,e.jsx(n.li,{children:"Retrieved source ids and index versions"}),`
`,e.jsx(n.li,{children:"State transitions"}),`
`,e.jsx(n.li,{children:"Validation results"}),`
`,e.jsx(n.li,{children:"Final output"}),`
`,e.jsx(n.li,{children:"Error and retry behavior"}),`
`]}),`
`,e.jsx(n.p,{children:"This is not only for debugging. It is for accountability."}),`
`,e.jsx(n.p,{children:'When an agent produces a wrong answer, "the model did it" is not an incident report. You need to know whether the failure came from retrieval, tool selection, permissions, state, prompt wording, model behavior, or UI presentation.'}),`
`,e.jsx(n.p,{children:"Without traces, every agent failure looks like model weirdness. With traces, many failures become ordinary software bugs."}),`
`,e.jsx(n.h2,{id:"runtime-matters-more-than-people-expect",children:"Runtime matters more than people expect"}),`
`,e.jsx(n.p,{children:"Agents are awkward workloads."}),`
`,e.jsx(n.p,{children:"They can run longer than a normal request. They may need session isolation. They may stream progress. They may call tools with different credentials. They may need cancellation. They may need human approval halfway through. They may need to resume after waiting."}),`
`,e.jsx(n.p,{children:"That is why runtime infrastructure matters."}),`
`,e.jsx(n.p,{children:"A useful production runtime gives you:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Session boundaries"}),`
`,e.jsx(n.li,{children:"Streaming events"}),`
`,e.jsx(n.li,{children:"Tool execution boundaries"}),`
`,e.jsx(n.li,{children:"Secrets handling"}),`
`,e.jsx(n.li,{children:"Concurrency controls"}),`
`,e.jsx(n.li,{children:"Timeouts"}),`
`,e.jsx(n.li,{children:"Cancellation"}),`
`,e.jsx(n.li,{children:"Logs and traces"}),`
`,e.jsx(n.li,{children:"Versioned deployment"}),`
`]}),`
`,e.jsx(n.p,{children:"The runtime does not make the agent intelligent. It makes the agent operable."}),`
`,e.jsx(n.p,{children:"That difference matters. A brilliant local notebook is not an enterprise system. A slightly less clever agent with clean runtime boundaries, evals, and observability is much closer to something a team can depend on."}),`
`,e.jsx(n.h2,{id:"the-production-shape",children:"The production shape"}),`
`,e.jsx(n.p,{children:"The production shape looks less magical and more like normal distributed systems:"}),`
`,e.jsx(s,{groups:[{title:"Decision loop",items:["Model","Planner","Router","Critic"]},{title:"Control plane",items:["Tools","Auth","State","Guardrails"]},{title:"Operations",items:["Runtime","Evals","Telemetry","Rollbacks"]}]}),`
`,e.jsx(n.p,{children:"That is the point."}),`
`,e.jsx(n.p,{children:"Production agents are mostly distributed systems with an LLM in the decision loop. The LLM changes the interaction model, but it does not remove the need for state management, type contracts, idempotency, retries, security, monitoring, and release discipline."}),`
`,e.jsx(n.p,{children:"If anything, it makes those things more important."}),`
`,e.jsx(n.h2,{id:"a-useful-checklist",children:"A useful checklist"}),`
`,e.jsx(n.p,{children:"When I look at an agent design, I want answers to these questions:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"What is the agent's job?"}),`
`,e.jsx(n.li,{children:"Why does this need agency instead of a fixed workflow?"}),`
`,e.jsx(n.li,{children:"What state does the application own?"}),`
`,e.jsx(n.li,{children:"Which tools can the model request?"}),`
`,e.jsx(n.li,{children:"Which tools mutate state?"}),`
`,e.jsx(n.li,{children:"What is the permission boundary?"}),`
`,e.jsx(n.li,{children:"What happens on timeout?"}),`
`,e.jsx(n.li,{children:"What happens on retry?"}),`
`,e.jsx(n.li,{children:"What happens when retrieval finds nothing?"}),`
`,e.jsx(n.li,{children:"Which claims require citations?"}),`
`,e.jsx(n.li,{children:"How does human feedback update state?"}),`
`,e.jsx(n.li,{children:"Can we replay the task?"}),`
`,e.jsx(n.li,{children:"What is the eval set?"}),`
`,e.jsx(n.li,{children:"What are the latency and cost budgets?"}),`
`,e.jsx(n.li,{children:"What would make us roll back a prompt or model change?"}),`
`]}),`
`,e.jsx(n.p,{children:"If those answers are crisp, the agent may be production-shaped."}),`
`,e.jsx(n.p,{children:'If the answers are "the model will figure it out," it is still a demo.'}),`
`,e.jsx(n.h2,{id:"the-real-lesson",children:"The real lesson"}),`
`,e.jsx(n.p,{children:"The agent demo asks: can the model do the task once?"}),`
`,e.jsx(n.p,{children:"The production system asks: can the team trust it repeatedly, operate it safely, explain its behavior, and improve it without breaking users?"}),`
`,e.jsx(n.p,{children:"That second question is the real work."}),`
`,e.jsx(n.p,{children:"The future of agents will not be won by the systems with the fanciest demos. It will be won by the systems that make intelligent behavior boring enough to operate."})]})}function m(t={}){const{wrapper:n}={...a(),...t.components};return n?e.jsx(n,{...t,children:e.jsx(i,{...t})}):i(t)}export{m as default,u as frontmatter};
