import{j as e}from"./react-CczJLiP0.js";import{L as i,a as s,F as o}from"./MdxDiagrams-B3ZFwd8l.js";import{u as a}from"./index-CHRc1qsP.js";import"./useScrollRegion-Ck8UyjR3.js";import"./index-B_FOJjU3.js";const p={title:"Human feedback is not a chat message",date:"2026-05-15",slug:"human-feedback-is-not-a-chat-message",excerpt:"In production agent systems, human feedback should be modeled as a structured state transition, not appended to a conversation transcript.",readTime:"10 min read",tags:["agents","human-in-the-loop","architecture"]};function r(t){const n={blockquote:"blockquote",code:"code",h2:"h2",h3:"h3",li:"li",p:"p",pre:"pre",strong:"strong",ul:"ul",...a(),...t.components};return e.jsxs(e.Fragment,{children:[e.jsx(n.p,{children:"The easiest way to add human feedback to an agent is to append it to the chat."}),`
`,e.jsx(n.p,{children:'The model produces a draft. The user says, "make section 3 stricter on data retention." The system adds that sentence to the conversation history. The model reads the prior draft plus the new message and writes another version.'}),`
`,e.jsx(n.p,{children:"For a demo, this feels natural. It is fast, flexible, and impressive."}),`
`,e.jsx(n.p,{children:"For production systems, it is usually the wrong abstraction."}),`
`,e.jsx(n.p,{children:"If human feedback changes the artifact, approval, recommendation, or workflow state, it should not live only as a chat message. It should become a structured operation against durable state."}),`
`,e.jsx(n.p,{children:"That is the whole argument:"}),`
`,e.jsx(n.p,{children:e.jsx(n.strong,{children:"Human feedback is a state transition, not a transcript append."})}),`
`,e.jsx(n.h2,{id:"the-common-pattern",children:"The common pattern"}),`
`,e.jsx(n.p,{children:"Most chat-based refinement loops look like this:"}),`
`,e.jsx(i,{steps:["Model produces artifact","User writes feedback","Feedback joins chat history","Model rewrites from transcript"],decision:"User satisfied?",yes:"ship the latest answer",no:"append another message"}),`
`,e.jsx(n.p,{children:"This works when the stakes are low. If you are rewriting a paragraph, polishing an email, or brainstorming names, there is nothing wrong with this loop. The transcript is the product surface, and the output can be judged by the user in the moment."}),`
`,e.jsx(n.p,{children:"The problem starts when the artifact matters after the conversation ends."}),`
`,e.jsx(n.p,{children:"Examples:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"A policy document that needs review history"}),`
`,e.jsx(n.li,{children:"A compliance answer that needs citations"}),`
`,e.jsx(n.li,{children:"A support recommendation that affects a customer"}),`
`,e.jsx(n.li,{children:"A workflow step that requires approval"}),`
`,e.jsx(n.li,{children:"A generated config that will be deployed"}),`
`,e.jsx(n.li,{children:"A risk decision that needs an owner"}),`
`]}),`
`,e.jsx(n.p,{children:"In those cases, the artifact has a life outside the chat. The system needs to know what changed, why it changed, who changed it, and which version is canonical."}),`
`,e.jsx(n.p,{children:"Conversation history is a poor place to store that."}),`
`,e.jsx(n.h2,{id:"why-chat-feedback-breaks",children:"Why chat feedback breaks"}),`
`,e.jsx(n.p,{children:"There are five failure modes I see over and over."}),`
`,e.jsx(n.h3,{id:"no-target",children:"No target"}),`
`,e.jsx(n.p,{children:'"Make this stricter" is meaningful to a human reading the screen. It is ambiguous to a system.'}),`
`,e.jsx(n.p,{children:"Which section? Which clause? Which evidence? Which recommendation? Which approval step?"}),`
`,e.jsx(n.p,{children:"When feedback is stored as plain text in a transcript, the target has to be inferred later. That may work for one revision. It gets brittle after ten."}),`
`,e.jsx(n.h3,{id:"no-ownership",children:"No ownership"}),`
`,e.jsx(n.p,{children:"Production systems need to know who requested a change."}),`
`,e.jsx(n.p,{children:'Not just "the user." Which reviewer? Acting in which role? With what permission? Was the person approving, commenting, overriding, or asking for a draft suggestion?'}),`
`,e.jsx(n.p,{children:"The difference matters."}),`
`,e.jsx(n.h3,{id:"no-durable-audit-trail",children:"No durable audit trail"}),`
`,e.jsx(n.p,{children:"A transcript can show that someone typed something. It usually cannot answer the audit question cleanly:"}),`
`,e.jsxs(n.blockquote,{children:[`
`,e.jsx(n.p,{children:"Which specific change to which artifact version did this feedback produce?"}),`
`]}),`
`,e.jsx(n.p,{children:"If the answer requires reading a conversation and reconstructing intent manually, the system is not audit-ready."}),`
`,e.jsx(n.h3,{id:"compounding-drift",children:"Compounding drift"}),`
`,e.jsx(n.p,{children:"Long conversations accumulate model outputs, user corrections, partial rewrites, abandoned directions, and stale assumptions."}),`
`,e.jsx(n.p,{children:"By turn fifteen, the model is often reasoning over its own earlier mistakes. Each new revision is influenced by the full mess, not just the current canonical artifact and the specific operation requested."}),`
`,e.jsx(n.h3,{id:"hard-evaluation",children:"Hard evaluation"}),`
`,e.jsx(n.p,{children:"If feedback is unstructured, evaluation becomes fuzzy."}),`
`,e.jsx(n.p,{children:"Did the agent apply the feedback? Did it touch the right section? Did it preserve citations? Did it change unrelated content? Did it introduce unsupported claims?"}),`
`,e.jsx(n.p,{children:"Those questions are much easier to test when feedback is a structured operation."}),`
`,e.jsx(n.h2,{id:"the-better-model",children:"The better model"}),`
`,e.jsx(n.p,{children:"The better model separates three things:"}),`
`,e.jsx(s,{groups:[{title:"Conversation",items:["Natural user input","Clarifying questions","UI affordance"]},{title:"Operation",items:["Target","Intent","Actor","Justification"]},{title:"State",items:["Canonical artifact","Version history","Audit log"]}]}),`
`,e.jsx(n.p,{children:"The user can still type naturally. The system should parse that feedback into a structured operation before it changes the artifact."}),`
`,e.jsx(n.p,{children:"For example:"}),`
`,e.jsx(n.pre,{children:e.jsx(n.code,{className:"language-json",children:`{
  "actor": "reviewer_123",
  "role": "policy_reviewer",
  "target": {
    "artifactId": "policy_456",
    "version": 4,
    "section": "3.2"
  },
  "intent": "tighten_retention_exception_language",
  "instruction": "Make the exception language stricter for unsupported retention cases.",
  "justification": "Current wording allows an exception without evidence.",
  "createdAt": "2026-05-15T10:30:00Z"
}
`})}),`
`,e.jsx(n.p,{children:"That record is not the final answer. It is the operation the system will apply."}),`
`,e.jsx(n.p,{children:"Now the refiner agent has a clean job:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Read the canonical artifact version"}),`
`,e.jsx(n.li,{children:"Read the structured feedback operation"}),`
`,e.jsx(n.li,{children:"Apply the smallest valid change"}),`
`,e.jsx(n.li,{children:"Produce a diff"}),`
`,e.jsx(n.li,{children:"Preserve or update citations"}),`
`,e.jsx(n.li,{children:"Run validation"}),`
`,e.jsx(n.li,{children:"Write a new artifact version"}),`
`]}),`
`,e.jsx(n.p,{children:"The loop becomes:"}),`
`,e.jsx(o,{nodes:["Natural feedback","Parse operation","Apply to state","Validate diff","Commit new version"]}),`
`,e.jsx(n.p,{children:"This is a much better production boundary. The chat is still useful, but it is not the source of truth."}),`
`,e.jsx(n.h2,{id:"what-the-refiner-agent-should-do",children:"What the refiner agent should do"}),`
`,e.jsx(n.p,{children:"A refiner agent should not be a general-purpose rewriter."}),`
`,e.jsx(n.p,{children:"It should be a narrow worker that applies one structured operation to one canonical artifact version."}),`
`,e.jsx(n.p,{children:"Good refiner inputs:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Current artifact version"}),`
`,e.jsx(n.li,{children:"Target section or object"}),`
`,e.jsx(n.li,{children:"Feedback operation"}),`
`,e.jsx(n.li,{children:"Relevant source evidence"}),`
`,e.jsx(n.li,{children:"Output schema"}),`
`,e.jsx(n.li,{children:"Validation rubric"}),`
`]}),`
`,e.jsx(n.p,{children:"Good refiner outputs:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Proposed patch or diff"}),`
`,e.jsx(n.li,{children:"Updated section text"}),`
`,e.jsx(n.li,{children:"Preserved citations"}),`
`,e.jsx(n.li,{children:"New citations if needed"}),`
`,e.jsx(n.li,{children:"Explanation of changes"}),`
`,e.jsx(n.li,{children:"Validation status"}),`
`,e.jsx(n.li,{children:"Reasons if it refused"}),`
`]}),`
`,e.jsx(n.p,{children:"The key is locality. A request to tighten section 3.2 should not casually rewrite section 7. The refiner needs permission to change the target and a high bar for touching anything else."}),`
`,e.jsx(n.p,{children:"This makes the system easier to trust and easier to evaluate."}),`
`,e.jsx(n.h2,{id:"the-critic-becomes-more-useful",children:"The critic becomes more useful"}),`
`,e.jsx(n.p,{children:"Structured feedback also makes the critic agent more useful."}),`
`,e.jsx(n.p,{children:"If the critic only sees a rewritten document, it can judge the document. That is helpful, but broad."}),`
`,e.jsx(n.p,{children:"If the critic sees the operation plus the diff, it can ask sharper questions:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Did the patch address the stated intent?"}),`
`,e.jsx(n.li,{children:"Did it modify the requested target?"}),`
`,e.jsx(n.li,{children:"Did it preserve unrelated sections?"}),`
`,e.jsx(n.li,{children:"Did it preserve required citations?"}),`
`,e.jsx(n.li,{children:"Did it introduce unsupported claims?"}),`
`,e.jsx(n.li,{children:"Did it violate tone or policy rules?"}),`
`]}),`
`,e.jsx(n.p,{children:"That is a better validation surface."}),`
`,e.jsx(i,{steps:["Feedback operation","Refiner proposes diff","Critic validates diff","Application commits version"],decision:"Patch valid?",yes:"new canonical version",no:"return findings"}),`
`,e.jsx(n.p,{children:"The critic is no longer giving vague writing feedback. It is validating a state transition."}),`
`,e.jsx(n.h2,{id:"the-ux-can-still-feel-conversational",children:"The UX can still feel conversational"}),`
`,e.jsx(n.p,{children:"None of this means the user experience has to become a form."}),`
`,e.jsx(n.p,{children:"The user can still type:"}),`
`,e.jsxs(n.blockquote,{children:[`
`,e.jsx(n.p,{children:"Make the data-retention exception stricter. It should require evidence from the regional policy owner."}),`
`]}),`
`,e.jsx(n.p,{children:"The interface can still feel like chat."}),`
`,e.jsx(n.p,{children:"Underneath, the system should do the structured work:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Identify the target section"}),`
`,e.jsx(n.li,{children:"Ask a clarifying question if the target is ambiguous"}),`
`,e.jsx(n.li,{children:"Convert the request into an operation"}),`
`,e.jsx(n.li,{children:"Apply the operation to canonical state"}),`
`,e.jsx(n.li,{children:"Show the diff"}),`
`,e.jsx(n.li,{children:"Let the reviewer accept, reject, or revise"}),`
`]}),`
`,e.jsx(n.p,{children:"The point is not to make humans speak JSON. The point is to avoid pretending that natural language feedback is enough of a system record."}),`
`,e.jsx(n.p,{children:"Good product design hides structure from the user. Good system design preserves it underneath."}),`
`,e.jsx(n.h2,{id:"when-chat-feedback-is-fine",children:"When chat feedback is fine"}),`
`,e.jsx(n.p,{children:"There are cases where transcript feedback is fine."}),`
`,e.jsx(n.p,{children:"If feedback only affects the next response, keep it in context."}),`
`,e.jsx(n.p,{children:"Examples:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:'"Explain that more simply."'}),`
`,e.jsx(n.li,{children:'"Use a shorter answer."'}),`
`,e.jsx(n.li,{children:'"Give me another example."'}),`
`,e.jsx(n.li,{children:'"Switch to bullet points."'}),`
`]}),`
`,e.jsx(n.p,{children:"Those instructions do not necessarily change durable state. They shape the interaction."}),`
`,e.jsx(n.p,{children:"If feedback changes an artifact, a workflow, an approval, a recommendation, or a durable decision, it belongs in state."}),`
`,e.jsx(n.p,{children:"That is the rule of thumb:"}),`
`,e.jsx(s,{groups:[{title:"Context feedback",items:["Tone","Length","Format","Clarification"]},{title:"State feedback",items:["Artifact edits","Approvals","Risk decisions","Workflow changes"]},{title:"System response",items:["Keep context light","Commit state deliberately","Log transitions"]}]}),`
`,e.jsx(n.h2,{id:"what-this-unlocks",children:"What this unlocks"}),`
`,e.jsx(n.p,{children:"Once feedback is structured, a lot of useful things become possible."}),`
`,e.jsx(n.p,{children:"You can show clean diffs. You can replay a refinement step. You can measure whether feedback was applied correctly. You can analyze which sections get the most reviewer edits. You can route different feedback types to different agents. You can ask humans to approve exactly the changed lines, not reread the whole artifact."}),`
`,e.jsx(n.p,{children:"Most importantly, you can explain the system."}),`
`,e.jsx(n.p,{children:"When someone asks why a document says what it says, you can show:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"The source version"}),`
`,e.jsx(n.li,{children:"The feedback operation"}),`
`,e.jsx(n.li,{children:"The actor"}),`
`,e.jsx(n.li,{children:"The refiner output"}),`
`,e.jsx(n.li,{children:"The critic findings"}),`
`,e.jsx(n.li,{children:"The final committed version"}),`
`]}),`
`,e.jsx(n.p,{children:'That is a real production story. "The user told the chatbot to change it" is not.'}),`
`,e.jsx(n.h2,{id:"the-production-lesson",children:"The production lesson"}),`
`,e.jsx(n.p,{children:"Human feedback is not dangerous because humans are unclear. Humans are allowed to be natural, partial, and imprecise. That is the whole reason the interface is useful."}),`
`,e.jsx(n.p,{children:"The danger is letting that imprecision become the system of record."}),`
`,e.jsx(n.p,{children:"Production agents need a boundary where natural language becomes structured intent. For human feedback, that boundary is the difference between a helpful demo and a system people can review, audit, and trust."}),`
`,e.jsx(n.p,{children:"Let the user speak naturally."}),`
`,e.jsx(n.p,{children:"Make the system commit deliberately."})]})}function f(t={}){const{wrapper:n}={...a(),...t.components};return n?e.jsx(n,{...t,children:e.jsx(r,{...t})}):r(t)}export{f as default,p as frontmatter};
