import{j as e}from"./react-CczJLiP0.js";import{F as s,L as n,a as o}from"./MdxDiagrams-B3ZFwd8l.js";import{u as i}from"./index-CHRc1qsP.js";import"./useScrollRegion-Ck8UyjR3.js";import"./index-B_FOJjU3.js";const u={title:"Error isolation for batch pipelines: when fail-fast is wrong",date:"2026-05-16",slug:"error-isolation-batch-pipelines",excerpt:"Standard data-engineering advice says validate strictly, fail loudly, and replay. That advice is wrong for any pipeline where one bad record cannot be allowed to block the run. Here is the pattern that replaces it.",readTime:"9 min read",tags:["distributed-systems","data-pipelines","production"]};function a(r){const t={code:"code",h2:"h2",li:"li",p:"p",pre:"pre",strong:"strong",ul:"ul",...i(),...r.components};return e.jsxs(e.Fragment,{children:[e.jsx(t.p,{children:"The standard advice for batch pipelines is fail-fast."}),`
`,e.jsx(t.p,{children:"Validate strictly. If a record does not match the schema, throw. The principle is that bad data should not silently corrupt downstream systems, and the cheapest place to catch the problem is at the boundary. Fix the source, replay the batch, move on."}),`
`,e.jsx(t.p,{children:"This advice is correct for analytics pipelines, internal dashboards, and most data engineering work. It is wrong for any pipeline where one malformed record cannot be allowed to halt the entire run."}),`
`,e.jsx(t.p,{children:"That second category is bigger than people expect. Regulated reporting, compliance systems, payment processing, customer-facing event ingestion, fraud detection, audit logging: in all of these, a single bad record stopping the batch is a worse outcome than processing the rest while quarantining the bad one. Fail-fast in those domains is not engineering rigor. It is engineering negligence."}),`
`,e.jsxs(t.p,{children:["This post is about the pattern that replaces fail-fast: ",e.jsx(t.strong,{children:"isolate-fast, persist-and-classify, replay-separately"}),". It is the design decision that drove most of the operational improvement on a regulatory data pipeline at Amazon, and the pattern generalizes far beyond compliance."]}),`
`,e.jsx(t.h2,{id:"why-fail-fast-breaks-in-these-systems",children:"Why fail-fast breaks in these systems"}),`
`,e.jsx(t.p,{children:"The fail-fast philosophy assumes three things that often are not true."}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Assumption 1: failed batches can be replayed cheaply."})," In an analytics pipeline, this is mostly fine. The dashboard is one day out of date, the team fixes the source data, the batch replays, the world moves on. In regulatory reporting, the batch has a submission deadline. Missing the deadline is the failure, not the bad record."]}),`
`,`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Assumption 2: the source of bad data can be fixed quickly."}),' This is true when "the source" is a single upstream producer that you control.']}),`
`,e.jsx(t.p,{children:"It is false when the source is fifty upstream producers, each with their own schema evolution path, each owned by a different team, each with their own deployment cadence. The bad record may be a six-month-old data quality issue that nobody is going to fix this quarter."}),`
`,`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Assumption 3: it is acceptable to drop the batch and start over."})," This is the deepest assumption, and the one that breaks first. Many regulated and operational pipelines have to demonstrate that every record was either processed, classified as errored, or explicitly excluded."]}),`
`,e.jsx(t.p,{children:"Silently dropping the batch and replaying it leaves no audit trail for the failed run. The fact that the second run succeeded does not erase the fact that the first run ended in an unknown state."}),`
`,e.jsx(t.p,{children:"In domains where audit trail is part of the deliverable, fail-fast is incompatible with the contract."}),`
`,e.jsx(t.h2,{id:"the-isolate-fast-pattern",children:"The isolate-fast pattern"}),`
`,e.jsx(t.p,{children:"The replacement pattern has three commitments."}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Isolate fast."})," When validation fails for a record, the rest of the batch keeps moving. The failure is recorded against that specific record, not the run."]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Persist and classify."})," The errored record goes to a durable store with a structured failure reason. Not a log line. A row in a table with the failure category, the offending value, the schema version, and a correlation ID."]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Replay separately."})," Once the root cause is fixed (or the bad record is exempted), the persisted errors are replayed as a separate run. The replay output is reconcilable with the original run so the audit trail is intact."]}),`
`,e.jsx(s,{nodes:["Batch","Validate","Split","Process clean stream","Persist error stream"],caption:"The validation step splits into two streams. The clean stream continues. The error stream lands in durable storage."}),`
`,e.jsx(t.p,{children:"This sounds simple. The implementation details are where the design earns its keep."}),`
`,e.jsx(t.h2,{id:"the-error-store",children:"The error store"}),`
`,e.jsx(t.p,{children:'The most important piece is the error store. It is what turns a "failed record" from an exception to a row.'}),`
`,e.jsx(t.p,{children:"The schema is opinionated. Each errored record carries:"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsx(t.li,{children:"The original record (raw payload, however it arrived)"}),`
`,e.jsx(t.li,{children:"The schema version it was validated against"}),`
`,e.jsx(t.li,{children:"The validator class that rejected it"}),`
`,e.jsx(t.li,{children:"A structured failure reason (an enum, not a free-form string)"}),`
`,e.jsx(t.li,{children:"The execution ID it came from"}),`
`,e.jsx(t.li,{children:"The timestamp"}),`
`,e.jsxs(t.li,{children:["A replay state (",e.jsx(t.code,{children:"pending"}),", ",e.jsx(t.code,{children:"replayed"}),", ",e.jsx(t.code,{children:"exempted"}),", ",e.jsx(t.code,{children:"manually_fixed"}),")"]}),`
`]}),`
`,e.jsx(t.pre,{children:e.jsx(t.code,{className:"language-json",children:`{
  "original_payload": { },
  "schema_version": "v17",
  "validator": "TerritorialScopeValidation",
  "failure_reason": "UNSUPPORTED_MARKETPLACE",
  "execution_id": "exec_2026_05_15_run_001",
  "timestamp": "2026-05-15T03:14:22Z",
  "replay_state": "pending"
}
`})}),`
`,e.jsx(t.p,{children:'That structure is the difference between "we failed on something" and "we failed on this specific class of issue, here are the 247 records that hit it, here is the validator that rejected them, here is the replay path."'}),`
`,`
`,e.jsxs(t.p,{children:["The structured failure reason is the part that gets cut from most implementations. A string like ",e.jsx(t.code,{children:'"validation failed: missing field"'})," is not actionable at scale."]}),`
`,e.jsxs(t.p,{children:["An enum value like ",e.jsx(t.code,{children:"MANDATORY_FIELD_MISSING"})," plus the field name in a separate column lets you query for the distribution: 90% of today's errors are missing ",e.jsx(t.code,{children:"policy_category"})," for marketplace X. That tells you where to fix the source."]}),`
`,e.jsx(t.h2,{id:"composable-validation",children:"Composable validation"}),`
`,e.jsx(t.p,{children:"The validators themselves are worth being deliberate about."}),`
`,e.jsx(t.p,{children:"The naive shape is one big validation function that throws on the first error. The better shape is composable validators, each with one responsibility, that accumulate errors rather than short-circuit."}),`
`,e.jsx(t.pre,{children:e.jsx(t.code,{className:"language-python",children:`class MandatoryFieldCheck:
    def validate(self, record): ...

class TerritorialScopeValidation:
    def validate(self, record): ...

class DependentAttributesValidation:
    def validate(self, record): ...
`})}),`
`,e.jsx(t.p,{children:"Each validator returns a list of findings (possibly empty). The pipeline runs every validator on every record. A record can fail multiple validations and the failure record captures all of them."}),`
`,e.jsxs(t.p,{children:["The benefit shows up during triage. If ",e.jsx(t.code,{children:"MANDATORY_FIELD_MISSING"})," and ",e.jsx(t.code,{children:"INVALID_TERRITORIAL_SCOPE"})," always co-occur for marketplace X, that is a different upstream problem than if they appear independently. You cannot see that pattern if validation short-circuits on the first failure."]}),`
`,e.jsx(t.p,{children:"New requirements add a validator. They do not require editing the central validation function. Regulatory systems age by accumulating rules, and the validation layer has to age with them. Composable validators make that aging cheap."}),`
`,e.jsx(t.h2,{id:"the-replay-loop",children:"The replay loop"}),`
`,e.jsx(t.p,{children:"The replay path is what makes the error store useful."}),`
`,e.jsx(n,{steps:["Operator inspects error store","Diagnoses root cause","Fixes source or marks exempted","Triggers replay execution","Replay run processes only errored records"],decision:"Replay successful?",yes:"merge with original run",no:"record new failure reasons"}),`
`,e.jsx(t.p,{children:"Three properties matter."}),`
`,`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"The replay is its own execution."})," It has its own execution ID. The relationship to the original run is recorded (the replay's metadata points back to the original), but the replay is a first-class run with its own audit trail."]}),`
`,e.jsx(t.p,{children:"Two reasons: regulators can see both attempts cleanly, and the system can replay the same errored records against an updated rule set without confusing the audit log."}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"The replay can only touch records flagged for replay."}),' It is not a "rerun everything" path. The clean records from the original run are already downstream. A second pass over them risks double-counting. The replay path is scoped to the errored set.']}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Partial replay is normal."})," If 100 records errored and 87 of them are now fixed, the replay processes those 87. The remaining 13 update their failure reasons. The system does not assume that all failures will eventually clear, because some of them will not."]}),`
`,e.jsx(t.h2,{id:"the-operator-surface",children:"The operator surface"}),`
`,e.jsx(t.p,{children:"The operator surface for error isolation is usually undersold."}),`
`,e.jsx(t.p,{children:"A pipeline that produces structured errors but has no UI for inspecting them is barely better than one that throws. The errors might as well be in CloudWatch."}),`
`,e.jsx(t.p,{children:"The minimal operator surface is:"}),`
`,e.jsx(o,{groups:[{title:"Aggregates",items:["Errors per failure_reason","Errors per source","Errors per schema version"]},{title:"Drill-down",items:["Recent error records","Original payload","Validator findings"]},{title:"Actions",items:["Mark exempted","Trigger replay","Add note for auditor"]}]}),`
`,e.jsx(t.p,{children:"Aggregates tell the operator what is wrong. Drill-down lets them confirm. Actions let them resolve. This is not magic. It is the same shape as a good incident-response console for any operational system."}),`
`,e.jsx(t.p,{children:"The mistake is treating the error store as a write-only sink that someone might query later with SQL. By the time someone is querying it with SQL, the deadline has already moved."}),`
`,e.jsx(t.h2,{id:"the-metric-that-improved",children:"The metric that improved"}),`
`,e.jsx(t.p,{children:"On the regulatory data pipeline I helped lead, the isolate-fast pattern drove a 70% reduction in incident resolution time over the year following the migration."}),`
`,`
`,e.jsx(t.p,{children:"The before-and-after is not subtle. Before: a malformed record class causes the validation Lambda to throw. The batch DLQs."}),`
`,e.jsx(t.p,{children:"The on-call engineer pages, triages from CloudWatch logs, identifies the bad records, writes a one-off fix or exemption, redeploys the validation Lambda, replays the batch, and stays on call until it clears. Median resolution time: several hours."}),`
`,`
`,e.jsx(t.p,{children:"After: a malformed record class causes those specific records to land in the error store with a structured failure reason. The clean records continue downstream and the batch completes on time. The operations dashboard shows the new error class."}),`
`,e.jsx(t.p,{children:"The on-call engineer triages from the dashboard, either fixes the upstream source or marks the records exempted with a justification, and triggers a replay. Median resolution time: tens of minutes."}),`
`,e.jsx(t.p,{children:"The 70% reduction is not from a magic primitive. It is from moving error handling out of the on-call's head and into the system."}),`
`,e.jsx(t.h2,{id:"when-fail-fast-is-still-right",children:"When fail-fast is still right"}),`
`,e.jsx(t.p,{children:"Fail-fast is the right pattern in real cases. Three to keep in mind:"}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Internal analytics where freshness is not the contract."})," If the dashboard can be a day late while the source gets fixed, fail-fast is operationally simpler."]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Schema migrations."})," When you are intentionally rejecting old-shape records to force upstream producers to update, fail-fast is the mechanism. Quarantining the old records is the wrong message."]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Development environments."})," The whole point of the dev pipeline is to surface issues loudly so they get fixed before production."]}),`
`,e.jsx(t.p,{children:'The principle is "fail-fast when failures are signal you want to amplify; isolate-fast when failures are inevitable noise the system has to absorb without losing them."'}),`
`,e.jsx(t.p,{children:"For production pipelines in regulated, operational, or customer-facing domains, the failure mode is the second one. The design decision is whether the team admits that to itself early or learns it during the first major incident."}),`
`,e.jsx(t.h2,{id:"the-takeaway",children:"The takeaway"}),`
`,e.jsx(t.p,{children:"The most underrated thing about a batch pipeline is not its throughput. It is what happens when things go wrong."}),`
`,e.jsx(t.p,{children:"Fail-fast says: things will not go wrong, and if they do, we will catch it cleanly at the boundary. That is a beautiful story."}),`
`,e.jsx(t.p,{children:"Isolate-fast says: things will go wrong, often, in ways we cannot fully predict, and the system has to keep working anyway. That is the production story."}),`
`,e.jsx(t.p,{children:"The shift from one to the other is mostly mechanical. It is an error store, a set of structured failure reasons, a replay path, and an operator surface. None of these are hard to build. The hard part is admitting they are necessary before the first incident proves they are."}),`
`,e.jsx(t.p,{children:'The teams that admit it early ship pipelines that age well. The teams that wait write a four-page runbook and call it "operational maturity."'}),`
`,e.jsx(t.p,{children:"For systems that have to demonstrate they processed every record, classified every failure, and preserved the audit trail of both, fail-fast is not engineering rigor. It is engineering nostalgia for a simpler world that the production version does not inhabit."})]})}function m(r={}){const{wrapper:t}={...i(),...r.components};return t?e.jsx(t,{...r,children:e.jsx(a,{...r})}):a(r)}export{m as default,u as frontmatter};
