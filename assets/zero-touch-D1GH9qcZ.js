import{j as e}from"./react-CczJLiP0.js";import{u as a}from"./index-CHRc1qsP.js";const i={title:"ZeroTouch / RISC Central UI",slug:"zero-touch",eyebrow:"Amazon · Sole HLD Author",description:"I designed the interface that lets risk managers launch regulatory controls, review changes and track approvals across teams.",date:"2025-08-01",tech:["React","TypeScript","RTK Query","Step Functions","Artifact APIs"],stat:{number:"2,000+",label:"Launches a year, each cut from 20+ weeks to under 2 days"},diagram:{nodes:["Workflow API","Content API","Agent platform"],separator:"+",caption:"one operator surface"},featured:!0,order:3};function s(n){const t={blockquote:"blockquote",code:"code",h2:"h2",h3:"h3",li:"li",ol:"ol",p:"p",strong:"strong",ul:"ul",...a(),...n.components};return e.jsxs(e.Fragment,{children:[e.jsxs(t.blockquote,{children:[`
`,e.jsx(t.p,{children:"This public version generalizes internal names and integration details, but preserves the architecture and product decisions I owned."}),`
`]}),`
`,e.jsx(t.h2,{id:"the-problem",children:"The problem"}),`
`,e.jsxs(t.p,{children:["ZeroTouch is the regulatory control launch platform: it runs ",e.jsx(t.strong,{children:"2,000+ control launches a year"}),", replacing a manual, multi-team process that used to take ",e.jsx(t.strong,{children:"20+ weeks per launch"}),". I owned the UI design, both HLD and LLD, and its delivery."]}),`
`,e.jsx(t.p,{children:"The platform was moving from a rigid linear workflow to a config-driven DAG model for launching safety and compliance controls. The old RISC Central UI had been built around the old assumption: a fixed wizard, hardcoded sub-steps, limited visibility into in-flight work, and no clean way to reuse or bring user-provided artifacts."}),`
`,`
`,e.jsx(t.p,{children:"That model broke down as soon as the backend became dynamic. Controls could now have different graph shapes, skippable steps, rewind behavior, generated artifacts, user-uploaded artifacts, and approval paths that varied by control type."}),`
`,e.jsx(t.p,{children:"At the same time, artifact storage was moving out of the workflow service into a separate multi-tenant content service."}),`
`,e.jsx(t.p,{children:"The UI had to become the operator surface across two backends:"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"The workflow service"})," owned workflow state: which steps exist, how they depend on each other, what state each step is in, and which action is currently legal."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"The content service"})," owned content state: artifact versions, comments, refinement, upload/download, approval status, and artifact locks."]}),`
`]}),`
`,e.jsx(t.p,{children:"The hard part was not drawing a workflow tree. The hard part was preventing users from taking the wrong action while two backend planes evolved asynchronously."}),`
`,e.jsx(t.h2,{id:"the-approach",children:"The approach"}),`
`,e.jsx(t.p,{children:"I authored the high-level design for a complete RISC Central UI redesign and drove the product architecture with three constraints:"}),`
`,e.jsxs(t.ol,{children:[`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Render workflows dynamically from backend configuration."})," The UI cannot assume a fixed sequence or a known set of steps. It consumes ",e.jsx(t.code,{children:"ListSteps"})," and renders the backend-authored group hierarchy, per-step metadata, dependencies, and available actions."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Treat workflow and content as separate sources of truth."})," The UI does not pretend there is one backend. It orchestrates reads and writes across both, and it makes the handoff between workflow state and artifact state visible to users."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Make every mutation lock-aware and role-gated."})," The interface must remain readable while work is in flight, but it must not offer stale or illegal actions."]}),`
`]}),`
`,e.jsx(t.h3,{id:"dynamic-dag-workflows",children:"Dynamic DAG workflows"}),`
`,e.jsx(t.p,{children:"The new workflow model is a DAG, not a wizard. A user can select any available step, review generated artifacts, provide feedback, approve, reject, upload a replacement artifact, or rewind a step when content needs correction."}),`
`,`
`,e.jsx(t.p,{children:"The UI renders this as a grouped workflow tree rather than a generic graph. That was a deliberate product tradeoff. A full node-link DAG looked impressive but made routine work harder to scan."}),`
`,e.jsx(t.p,{children:"A nested indentation view gave operators the information they needed: group, step, current state, waiting-on labels, and action affordances."}),`
`,e.jsx(t.p,{children:"The important rule: the UI does not infer the workflow graph. It reads backend-authored visualization metadata. If a step depends on another step, or if a step is skipped, locked, waiting, generating, in review, pending approval, archived, or complete, the UI renders from server state rather than local reasoning."}),`
`,e.jsx(t.h3,{id:"two-backends-one-interaction-model",children:"Two backends, one interaction model"}),`
`,e.jsx(t.p,{children:"Almost every meaningful action touches both the workflow service and the content service, but not in the same way."}),`
`,`
`,e.jsx(t.p,{children:"Before a step starts, the UI may write user input to the workflow service. Once a step has started and artifacts exist, artifact mutations go through the content service."}),`
`,e.jsx(t.p,{children:"Refinement, comments, inline edits, uploads, version selection, and approval status changes are content-owned. The workflow service learns about those changes through backend notifications and reflects the new workflow state on the next poll."}),`
`,e.jsx(t.p,{children:"This separation created a class of UX edge cases:"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsx(t.li,{children:"The content service may mark an artifact approved while the workflow service is still processing downstream routing."}),`
`,e.jsx(t.li,{children:"A step may be in user review while an artifact is temporarily locked by the content service."}),`
`,e.jsx(t.li,{children:"A control may be globally locked while another user's mutation is propagating."}),`
`,e.jsx(t.li,{children:"A user may rewind a step and need to understand which artifacts are preserved versus regenerated."}),`
`]}),`
`,e.jsx(t.p,{children:"The design handles those cases with explicit gates rather than scattered conditionals."}),`
`,e.jsx(t.h2,{id:"the-gating-model",children:"The gating model"}),`
`,e.jsx(t.p,{children:"The core UX design is a five-part gating model:"}),`
`,e.jsxs(t.ol,{children:[`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Step state gate."})," ",e.jsx(t.code,{children:"stepStatus"}),", ",e.jsx(t.code,{children:"currentPhase"}),", and ",e.jsx(t.code,{children:"userActionList"})," determine the base screen and available actions."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Control-level lock."})," The entire control becomes read-only while a global mutation is processing."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Step-level lock."})," One step can become inert while other steps remain interactive."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Artifact-level lock."})," The content service can lock a specific artifact while edit or refinement is in flight."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Cross-plane pending gate."})," If the content and workflow services disagree temporarily during downstream routing, the UI disables terminal actions and explains the pending state."]}),`
`]}),`
`,e.jsx(t.p,{children:"These gates are UX safety rails, not security boundaries. Both backends still revalidate every mutation server-side. The point of the UI gates is to prevent users from walking into known-bad states and to explain why an action is not available."}),`
`,e.jsx(t.h3,{id:"lock-aware-ui",children:"Lock-aware UI"}),`
`,e.jsx(t.p,{children:"Locks exist at three scopes:"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Control lock:"})," all mutating actions across the control are disabled, but users can still navigate and read."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Step lock:"})," a single step is locked independently of the rest of the workflow."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Artifact lock:"})," edit/refine actions on one artifact are paused while the content service processes a transition."]}),`
`]}),`
`,e.jsx(t.p,{children:"The UI composes those scopes into one decision model. Components do not manually check every field. They consume a derived lock view and render banners, disabled actions, or read-only surfaces accordingly."}),`
`,e.jsx(t.p,{children:'That sounds small. It is not. Lock clarity is the difference between "the system is broken" and "the system is processing a change from another user."'}),`
`,e.jsx(t.h2,{id:"state-management",children:"State management"}),`
`,e.jsx(t.p,{children:"The low-level design split UI state across clear owners:"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"URL state"})," owns where the user is: route, control ID, selected step."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"RTK Query"})," owns server state: controls, steps, artifacts, comments, locks, versions."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Redux session state"})," owns authenticated user and active program selection."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Local component state"})," owns form drafts, modal state, editor buffers, and optimistic flags."]}),`
`]}),`
`,e.jsx(t.p,{children:"The critical decision was to keep backend-authored state in RTK Query, not duplicate it in custom Redux slices. Locks, artifact versions, step phases, and workflow status are all server state. Duplicating them creates a second source of truth and almost guarantees stale UI."}),`
`,e.jsx(t.p,{children:"Polling is also deliberate. Control state, step state, and artifact state each have their own cadence. Polling continues while locks are active because polling is how the UI detects that a lock has cleared. Background fetches are deduped to avoid no-op rerenders."}),`
`,e.jsx(t.h2,{id:"what-made-the-design-hard",children:"What made the design hard"}),`
`,e.jsx(t.p,{children:"The hard parts were all at the edges:"}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Rewind preview."})," Rewinding a step can regenerate downstream artifacts. The user needs a preview of what will be preserved, what will be regenerated, and what work may be invalidated before they commit."]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"BYOA."})," Bring Your Own Artifact sounds simple until you decide where the artifact reference lives before a step starts, where versions live after a step starts, and which backend owns completion."]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"External approval exception."})," Most approval flows move through the content service. Some control types require an external approval workflow initiated by the workflow service. The UI needs to surface the difference without making users learn backend topology."]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Cross-tab correctness."})," Users can open the same control in two tabs. Lock state and polling need to keep both tabs honest so a stale page does not imply access that no longer exists."]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Role-gated navigation."})," System Admins, Program Admins, Risk Managers, and Ops users have different capabilities. The UI hides or disables actions based on role context, while backends remain the source of enforcement."]}),`
`,e.jsx(t.h2,{id:"the-results",children:"The results"}),`
`,e.jsx(t.p,{children:"The design gave three partner teams a shared implementation contract:"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsx(t.li,{children:"One user journey from dashboard to dynamic workflow detail to step-level review."}),`
`,e.jsx(t.li,{children:"One gate model for locks, pending states, artifacts, and role constraints."}),`
`,e.jsx(t.li,{children:"One state-management model for workflow state, content state, and local UI state."}),`
`,e.jsx(t.li,{children:"One set of API sequences for generate, refine, edit, approve, reject, upload, rewind, and approval workflows."}),`
`]}),`
`,e.jsxs(t.p,{children:["The platform now runs 2,000+ regulatory control launches a year, and a launch that once took 20+ weeks of manual, multi-team coordination completes in ",e.jsx(t.strong,{children:"under 2 days"}),"."]}),`
`,e.jsx(t.p,{children:"The value was not only the final UI. The value was removing ambiguity across teams. Backend owners, content-service owners, and frontend implementers could reason from the same document about who owned which state, when the UI should poll, which backend receives which mutation, and what the user sees during every in-flight transition."}),`
`,e.jsx(t.h2,{id:"what-i-would-do-differently",children:"What I would do differently"}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Prototype the workflow tree earlier."})," The biggest product risk was not API wiring. It was whether operators could understand a DAG workflow without a full graph visualization. A clickable prototype would have exposed the scanability tradeoff earlier."]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Write the gate matrix before the page specs."})," Most complexity in this system came from action availability. Writing the step-state and lock-state matrix first would have simplified the later page design."]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Name the two-plane ownership model sooner."}),' Once we had the sentence "workflow owns step state; content owns artifact state," many debates got easier. That phrase should have been on page one.']}),`
`,e.jsx(t.h2,{id:"what-this-work-taught-me",children:"What this work taught me"}),`
`,e.jsx(t.p,{children:"Complex internal tools fail when they hide state. Operators can tolerate waiting, locks, pending transitions, and backend constraints if the UI tells the truth about what is happening."}),`
`,e.jsx(t.p,{children:"The best design work here was not visual polish. It was making distributed state legible: which backend owns the truth, which actions are legal right now, what is still processing, and what the user can do next."})]})}function l(n={}){const{wrapper:t}={...a(),...n.components};return t?e.jsx(t,{...n,children:e.jsx(s,{...n})}):s(n)}export{l as default,i as frontmatter};
