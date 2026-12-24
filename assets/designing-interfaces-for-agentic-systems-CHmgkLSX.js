import{j as e}from"./react-CczJLiP0.js";import{C as s,a as i,I as o,T as l}from"./MdxDiagrams-B3ZFwd8l.js";import{u as r}from"./index-CHRc1qsP.js";import"./useScrollRegion-Ck8UyjR3.js";import"./index-B_FOJjU3.js";const m={title:"Designing interfaces for agentic systems",date:"2026-05-17",slug:"designing-interfaces-for-agentic-systems",excerpt:"Agentic products need interfaces for supervision, correction, evidence, and safe control. A practical guide to designing UI surfaces for systems that plan, call tools, revise artifacts, and sometimes need to stop.",readTime:"12 min read",tags:["ui","agents","product-engineering","ux"]};function a(n){const t={code:"code",h2:"h2",li:"li",ol:"ol",p:"p",pre:"pre",strong:"strong",ul:"ul",...r(),...n.components};return e.jsxs(e.Fragment,{children:[e.jsx(t.p,{children:"Most agent interfaces start as chat boxes."}),`
`,e.jsx(t.p,{children:"That is understandable. Chat is the fastest way to prove the model can understand a user, ask a follow-up question, and produce a useful answer. It is also a familiar shape: input at the bottom, answer in the middle, history above."}),`
`,e.jsx(t.p,{children:"But chat is a weak default for production agentic systems."}),`
`,e.jsx(t.p,{children:"An agent is not only answering. It may be searching, planning, calling tools, editing an artifact, waiting on a human decision, retrying a failed step, or refusing because it does not have enough evidence. A single transcript hides most of that work."}),`
`,e.jsx(t.p,{children:"The UI job changes. The interface is not a wrapper around the model. It is the control surface for uncertain automation."}),`
`,e.jsx(s,{left:{eyebrow:"Weak default",title:"Chat skin",items:["One transcript carries every decision","Intermediate work is hidden","Feedback is free text","Trust depends on model confidence"]},right:{eyebrow:"Production shape",title:"Supervision surface",items:["Status, artifact, evidence, and controls are separated","Tool calls and waiting states are visible","Feedback targets a specific object","Trust comes from inspectable sources and history"]},caption:"Agent UI should make supervision easier than scrolling through a transcript."}),`
`,e.jsx(t.p,{children:"The best agent UI does not feel like magic. It feels calm, inspectable, and correctable."}),`
`,e.jsx(t.h2,{id:"the-interface-has-four-jobs",children:"The interface has four jobs"}),`
`,e.jsx(t.p,{children:"An agentic interface needs to answer four questions at all times:"}),`
`,e.jsxs(t.ol,{children:[`
`,e.jsx(t.li,{children:"What is the system doing?"}),`
`,e.jsx(t.li,{children:"What has it produced?"}),`
`,e.jsx(t.li,{children:"Why should I trust it?"}),`
`,e.jsx(t.li,{children:"How do I correct it?"}),`
`]}),`
`,e.jsx(t.p,{children:"Those questions map to four UI surfaces."}),`
`,e.jsx(i,{groups:[{title:"Status",items:["Current step","Tool calls","Retries","Waiting states"]},{title:"Artifact",items:["Draft","Answer","Plan","Recommendation"]},{title:"Evidence",items:["Citations","Tool outputs","Diffs","Confidence signals"]}],caption:"A production agent UI separates what is happening, what changed, and why it is believable."}),`
`,e.jsx(t.p,{children:"The fourth surface is control: approve, reject, edit, retry, rollback, ask for more evidence, escalate to a human, or stop the run."}),`
`,e.jsx(t.p,{children:'If those controls are buried inside chat, the user has to translate intent into prose. That creates ambiguity. A button that says "revise this section" is more precise than a message that says "can you make this better?"'}),`
`,e.jsx(t.h2,{id:"supervision-beats-conversation",children:"Supervision beats conversation"}),`
`,e.jsx(t.p,{children:"The core design shift is this:"}),`
`,e.jsx(t.p,{children:e.jsx(t.strong,{children:"The user is not having a conversation with the agent. The user is supervising work."})}),`
`,e.jsx(t.p,{children:"That does not mean the UI should be cold or mechanical. It means the interface should expose the shape of the work."}),`
`,e.jsx(t.p,{children:"For a document review agent, the user needs to see the plan, the draft, the critic findings, and the source material. For a support agent, the user needs to see what account data was read and what action is about to be taken. For a coding agent, the user needs a diff, test output, and a rollback path."}),`
`,e.jsx(t.p,{children:"A useful product surface might look like this:"}),`
`,e.jsx(o,{title:"Policy draft review",statusItems:["Plan approved","Drafting section 3","Citation check running","Waiting on reviewer"],workspaceTitle:"Artifact",workspaceItems:["Section 3.2: retention exceptions tightened for marketplace launch scope.","Section 3.4: pending reviewer decision on jurisdiction-specific wording.","Critic finding: source coverage missing for deletion request edge case."],evidenceItems:["DSA mapping table v12","Retention policy memo 2026-04","Reviewer note from legal"],actions:["Approve section","Request revision","Add evidence","Rollback"],caption:"The transcript is not the product surface. The artifact, evidence, status, and controls are."}),`
`,e.jsx(t.p,{children:"Notice what is missing: there is no giant chat log asking the user to infer system state."}),`
`,e.jsx(t.p,{children:"The UI gives each object a place. Status lives in the rail. The artifact is central. Evidence is beside the claim it supports. Controls are attached to the thing they change."}),`
`,e.jsx(t.p,{children:"That structure is more important than visual polish. It lets users act without reverse-engineering what the agent thinks happened."}),`
`,e.jsx(t.h2,{id:"streaming-should-explain-progress",children:"Streaming should explain progress"}),`
`,e.jsx(t.p,{children:"Most products treat streaming as a typing effect."}),`
`,e.jsx(t.p,{children:"That is the least interesting version of streaming."}),`
`,e.jsx(t.p,{children:"For agentic systems, streaming should reveal progress and state transitions. The user should see when the agent is searching, when a tool starts, when the tool returns, when a source is attached, when the system hits a retry, and when the agent is waiting for input."}),`
`,e.jsx(l,{steps:[{title:"Task accepted",body:"The system confirms the user goal and shows the starting state."},{title:"Context loaded",body:"Permissions, prior artifact state, and relevant documents are loaded before model work begins."},{title:"Tool running",body:"The UI names the tool, shows the reason for calling it, and distinguishes reading from mutation."},{title:"Evidence attached",body:"Sources are visible before the final prose asks for trust."},{title:"Decision needed",body:"The system stops when human judgment is required instead of pretending certainty."}],caption:"Stream events, not just tokens. The UI should show what the system is doing, not only what it is saying."}),`
`,e.jsx(t.p,{children:"Token streaming is pleasant. Event streaming is useful."}),`
`,e.jsx(t.p,{children:"The difference is product leverage. Token streaming makes the system feel fast. Event streaming makes the system feel understandable."}),`
`,e.jsx(t.p,{children:"Good event streams can power:"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsx(t.li,{children:"Progress indicators"}),`
`,e.jsx(t.li,{children:"Tool-call inspection"}),`
`,e.jsx(t.li,{children:"Debug traces"}),`
`,e.jsx(t.li,{children:"Audit logs"}),`
`,e.jsx(t.li,{children:"Latency breakdowns"}),`
`,e.jsx(t.li,{children:"Cancel and resume behavior"}),`
`]}),`
`,e.jsx(t.p,{children:"The same event model can serve both the user interface and the engineering team. That is a good sign. The product surface and the operational surface are describing the same system."}),`
`,e.jsx(t.h2,{id:"trust-is-a-layout-problem",children:"Trust is a layout problem"}),`
`,e.jsx(t.p,{children:"Trust is often discussed as a model problem: better model, better prompt, better guardrails."}),`
`,e.jsx(t.p,{children:"In practice, trust is also a layout problem."}),`
`,e.jsx(t.p,{children:"Where do citations appear? Can the user preview the source without losing context? Is the evidence attached to the claim or dumped at the bottom? Can the user tell whether a claim came from retrieval, a tool call, or model inference?"}),`
`,e.jsx(t.p,{children:"A weak answer UI looks like this:"}),`
`,e.jsx(t.pre,{children:e.jsx(t.code,{className:"language-text",children:`Here is the answer.

Sources:
1. policy-doc-17
2. regulation-note-4
3. internal-memo-9
`})}),`
`,e.jsx(t.p,{children:"That is technically cited, but operationally weak. The user still has to map each sentence back to a source."}),`
`,e.jsx(t.p,{children:"A stronger interface attaches evidence to claims:"}),`
`,e.jsx(t.pre,{children:e.jsx(t.code,{className:"language-text",children:`Claim: Control 4.2 applies to seller onboarding in DE.
Evidence: applicability matrix row 214, marketplace scope table v7
Status: verified against current index
Action: accept, ask for more evidence, flag as disputed
`})}),`
`,e.jsx(t.p,{children:"The citation is not a footnote. It is part of the object."}),`
`,e.jsx(t.p,{children:"That is especially important in regulated or high-stakes systems. The user should not have to trust the agent's tone. They should be able to inspect the support behind the claim."}),`
`,e.jsx(t.h2,{id:"feedback-should-target-objects",children:"Feedback should target objects"}),`
`,e.jsx(t.p,{children:"Free-text feedback is flexible, but it is imprecise."}),`
`,e.jsx(t.p,{children:'"Make this stricter" might mean:'}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsx(t.li,{children:"Change the tone"}),`
`,e.jsx(t.li,{children:"Narrow the scope"}),`
`,e.jsx(t.li,{children:"Add a citation"}),`
`,e.jsx(t.li,{children:"Remove an exception"}),`
`,e.jsx(t.li,{children:"Escalate to legal"}),`
`,e.jsx(t.li,{children:"Rewrite one section"}),`
`,e.jsx(t.li,{children:"Reject the whole draft"}),`
`]}),`
`,e.jsx(t.p,{children:"When the UI has no structure, the model has to guess."}),`
`,e.jsx(t.p,{children:"Structured feedback reduces that ambiguity. Instead of one big chat box, give the user controls attached to the artifact:"}),`
`,e.jsx(s,{left:{eyebrow:"Ambiguous",title:"Text feedback only",items:["User says make this stricter","Model guesses target and intent","Revision is hard to audit","Rollback depends on transcript history"]},right:{eyebrow:"Operational",title:"Object-level feedback",items:["User selects section 3.2","Intent is revise exception language","Reason is stored with reviewer identity","Diff and rollback are available"]}}),`
`,e.jsx(t.p,{children:"This is not about removing natural language. It is about giving natural language a target."}),`
`,e.jsx(t.p,{children:"A better feedback record looks like:"}),`
`,e.jsx(t.pre,{children:e.jsx(t.code,{className:"language-text",children:`target: section 3.2
operation: revise
intent: tighten retention exception
reason: current language allows unsupported marketplace case
actor: reviewer id
source_version: draft v5
`})}),`
`,e.jsx(t.p,{children:"The user may still type a note. The product should store that note as part of a structured operation."}),`
`,e.jsx(t.p,{children:"That distinction matters later, when someone asks why the artifact changed."}),`
`,e.jsx(t.h2,{id:"design-for-interruptibility",children:"Design for interruptibility"}),`
`,e.jsx(t.p,{children:"Agentic systems run longer than ordinary UI actions."}),`
`,e.jsx(t.p,{children:"They search, call tools, validate outputs, retry failures, and sometimes wait for human approval. A user who starts a task may need to pause it, inspect a partial result, cancel it, resume later, or hand it to another reviewer."}),`
`,e.jsx(t.p,{children:"That means the UI needs a task model, not just a loading spinner."}),`
`,e.jsx(t.p,{children:"A task model includes:"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsx(t.li,{children:"Current step"}),`
`,e.jsx(t.li,{children:"Started time"}),`
`,e.jsx(t.li,{children:"Owner"}),`
`,e.jsx(t.li,{children:"Inputs"}),`
`,e.jsx(t.li,{children:"Outputs so far"}),`
`,e.jsx(t.li,{children:"Cancellation state"}),`
`,e.jsx(t.li,{children:"Resume state"}),`
`,e.jsx(t.li,{children:"Error state"}),`
`,e.jsx(t.li,{children:"Next required action"}),`
`]}),`
`,e.jsx(t.p,{children:"The worst possible agent UI is a spinner that lasts 45 seconds and then either prints a wall of text or fails."}),`
`,e.jsx(t.p,{children:"The better UI gives users confidence that the system is alive, bounded, and interruptible."}),`
`,e.jsx(t.h2,{id:"use-progressive-control",children:"Use progressive control"}),`
`,e.jsx(t.p,{children:"Different users want different levels of control."}),`
`,e.jsx(t.p,{children:"An executive reading a summary may only need the final answer plus citations. A compliance reviewer needs claim-level evidence and revision history. An engineer operating the system needs tool traces, model versions, and failure reasons."}),`
`,e.jsx(t.p,{children:"The mistake is showing everyone the most detailed view by default."}),`
`,e.jsx(t.p,{children:"Progressive control works better:"}),`
`,e.jsx(i,{groups:[{title:"Default",items:["Final artifact","Primary status","Top citations"]},{title:"Inspect",items:["Claim evidence","Tool calls","Diffs"]},{title:"Operate",items:["Traces","Prompt version","Index version"]}],caption:"The interface should reveal depth when the user needs it, not drown every user in internals."}),`
`,e.jsx(t.p,{children:"This is how you keep the product usable without hiding the system."}),`
`,e.jsx(t.p,{children:"The default view should be calm. The inspection view should be precise. The operations view should be complete."}),`
`,e.jsx(t.h2,{id:"make-refusal-useful",children:"Make refusal useful"}),`
`,e.jsx(t.p,{children:"Refusal is part of the interface."}),`
`,e.jsx(t.p,{children:'If an agent says "I cannot answer that," the UI should explain what is missing and what the user can do next.'}),`
`,e.jsx(t.p,{children:"Bad refusal:"}),`
`,e.jsx(t.pre,{children:e.jsx(t.code,{className:"language-text",children:`I do not have enough information to answer.
`})}),`
`,e.jsx(t.p,{children:"Better refusal:"}),`
`,e.jsx(t.pre,{children:e.jsx(t.code,{className:"language-text",children:`I could not find current evidence for this claim.

Searched:
- control taxonomy v18
- policy memos through 2026-05
- marketplace applicability tables

Next actions:
- broaden search scope
- attach a source
- ask compliance reviewer
`})}),`
`,e.jsx(t.p,{children:"That turns a dead end into a workflow."}),`
`,e.jsx(t.p,{children:"For high-stakes systems, this is critical. A trustworthy agent is not one that always answers. A trustworthy agent knows when the evidence is insufficient and makes the next step clear."}),`
`,e.jsx(t.h2,{id:"the-ui-should-encode-the-safety-model",children:"The UI should encode the safety model"}),`
`,e.jsx(t.p,{children:"If a tool mutates state, the UI should treat it differently from a read-only tool."}),`
`,e.jsx(t.p,{children:"Reading a document can stream quietly. Updating a ticket, submitting a report, changing a policy draft, or sending an email needs stronger affordances:"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsx(t.li,{children:"Preview before mutation"}),`
`,e.jsx(t.li,{children:"Explicit confirmation"}),`
`,e.jsx(t.li,{children:"Visible target"}),`
`,e.jsx(t.li,{children:"Permission boundary"}),`
`,e.jsx(t.li,{children:"Idempotency or duplicate warning"}),`
`,e.jsx(t.li,{children:"Post-action receipt"}),`
`,e.jsx(t.li,{children:"Undo or compensating action where possible"}),`
`]}),`
`,e.jsx(t.p,{children:"The interface should make dangerous actions feel different."}),`
`,e.jsx(t.p,{children:"This is not only about user protection. It is about system honesty. The UI should teach the user what kind of action is happening."}),`
`,e.jsx(t.p,{children:"If every agent action looks like a chat message, the product hides risk. If the UI distinguishes read, draft, validate, submit, and rollback, the product exposes control."}),`
`,e.jsx(t.h2,{id:"a-practical-checklist",children:"A practical checklist"}),`
`,e.jsx(t.p,{children:"When I review an agentic UI, I ask:"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsx(t.li,{children:"Can the user tell what the agent is doing right now?"}),`
`,e.jsx(t.li,{children:"Can the user distinguish model output from retrieved evidence?"}),`
`,e.jsx(t.li,{children:"Are tool calls visible at the right level of detail?"}),`
`,e.jsx(t.li,{children:"Is mutation handled differently from reading?"}),`
`,e.jsx(t.li,{children:"Can the user stop, retry, resume, or rollback?"}),`
`,e.jsx(t.li,{children:"Is feedback attached to an object, not just appended to chat?"}),`
`,e.jsx(t.li,{children:"Can a reviewer reconstruct why something changed?"}),`
`,e.jsx(t.li,{children:"Does the UI show refusal as a useful state?"}),`
`,e.jsx(t.li,{children:"Are citations close to the claims they support?"}),`
`,e.jsx(t.li,{children:"Does the default view stay calm while deeper inspection remains available?"}),`
`]}),`
`,e.jsx(t.p,{children:"If the answer is no, the interface is probably still demo-shaped."}),`
`,e.jsx(t.h2,{id:"the-main-idea",children:"The main idea"}),`
`,e.jsx(t.p,{children:"Agentic UI is not about making the model look smart."}),`
`,e.jsx(t.p,{children:"It is about helping the user supervise work that is partly automated, partly uncertain, and sometimes consequential."}),`
`,e.jsx(t.p,{children:"The best interfaces for agents make three things visible:"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Progress:"})," what the system is doing"]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Grounding:"})," why the output is believable"]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Control:"})," how the user can correct or stop it"]}),`
`]}),`
`,e.jsx(t.p,{children:"That is the difference between a chat demo and a product surface."}),`
`,e.jsx(t.p,{children:"The chat box is a useful input. It should not be the whole interface."})]})}function g(n={}){const{wrapper:t}={...r(),...n.components};return t?e.jsx(t,{...n,children:e.jsx(a,{...n})}):a(n)}export{g as default,m as frontmatter};
