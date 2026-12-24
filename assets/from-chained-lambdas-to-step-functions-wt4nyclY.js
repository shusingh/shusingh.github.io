import{j as e}from"./react-CczJLiP0.js";import{F as n,L as r}from"./MdxDiagrams-B3ZFwd8l.js";import{u as o}from"./index-CHRc1qsP.js";import"./useScrollRegion-Ck8UyjR3.js";import"./index-B_FOJjU3.js";const p={title:"From chained Lambdas to Step Functions",date:"2026-03-09",slug:"from-chained-lambdas-to-step-functions",excerpt:"A migration retrospective: why brittle orchestration patterns fail at scale, how Map states unlocked per-marketplace parallelism, and what we would do differently.",readTime:"12 min read",tags:["aws","step-functions","migrations"]};function i(a){const t={code:"code",h2:"h2",h3:"h3",p:"p",pre:"pre",strong:"strong",...o(),...a.components};return e.jsxs(e.Fragment,{children:[e.jsx(t.p,{children:"Most AWS orchestration starts as chained Lambdas."}),`
`,`
`,e.jsx(t.p,{children:"The first version of the pipeline has one Lambda that does the work. The second version has two Lambdas, glued together by an SNS topic."}),`
`,e.jsx(t.p,{children:"The third version has four Lambdas, glued together by two SNS topics, an SQS queue, and a DynamoDB table that nobody is quite sure who owns. It works. It is in production. It would be embarrassing to migrate it because the team has bigger problems."}),`
`,`
`,e.jsx(t.p,{children:"Then the fan-out grows. The pipeline that used to process hundreds of items now processes tens of thousands. The retries that nobody noticed start to show up as cost."}),`
`,e.jsx(t.p,{children:'The "transient" errors start to show up as data quality issues. The on-call playbook for "rerun the third Lambda for marketplace X between 9pm and midnight" gets longer.'}),`
`,e.jsx(t.p,{children:"That is when you migrate to Step Functions."}),`
`,e.jsx(t.p,{children:"This is a retrospective on doing that migration for a regulatory data pipeline at Amazon. The shape of the system shifted from chained Lambdas with SNS hops to a Step Functions state machine with Map states and explicit retry policies. The lessons generalize beyond AWS."}),`
`,e.jsx(t.h2,{id:"what-the-original-architecture-looked-like",children:"What the original architecture looked like"}),`
`,e.jsx(t.p,{children:"The old system had grown organically. Each Lambda did one logical thing. SNS topics connected them. An external scheduler kicked off the first Lambda on a cron."}),`
`,e.jsx(n,{nodes:["Cron","Ingest","Validate","Transform","Aggregate","Submit"],caption:"Each box is a Lambda. The transitions are SNS publish-and-subscribe hops."}),`
`,e.jsx(t.p,{children:"This shape is common. It looks reasonable on a whiteboard. It has real problems in production."}),`
`,e.jsx(t.h3,{id:"failure-recovery-is-implicit",children:"Failure recovery is implicit"}),`
`,`
`,e.jsx(t.p,{children:'When the Validate Lambda fails halfway through processing a batch, the SNS hop to Transform never happens for the unprocessed records. There is no record of "we got partway through and stopped."'}),`
`,e.jsx(t.p,{children:"Recovery means looking at CloudWatch, figuring out where the run died, and manually triggering the downstream Lambda with the right payload."}),`
`,e.jsx(t.p,{children:`The team's runbook for this was four pages long. Most of it was "look at the logs and figure out what stopped."`}),`
`,e.jsx(t.h3,{id:"retries-are-global-not-per-record",children:"Retries are global, not per-record"}),`
`,e.jsx(t.p,{children:"The Lambda's retry policy applies to the whole invocation. If one record in a batch of 500 throws, the whole batch retries. The 499 records that were fine get processed twice on the retry. The 1 record that was broken throws again, and now the whole batch is in DLQ with no signal about which record caused it."}),`
`,e.jsx(t.h3,{id:"payload-size-is-a-recurring-crisis",children:"Payload size is a recurring crisis"}),`
`,e.jsx(t.p,{children:"SNS messages are limited to 256KB. The pipeline's natural payload was a list of record IDs and metadata. Once the list got long enough, SNS started rejecting publishes. The team worked around this by chunking, but the chunking logic lived in each producer Lambda, with its own bugs."}),`
`,e.jsx(t.h3,{id:"execution-history-is-fragmented",children:"Execution history is fragmented"}),`
`,e.jsx(t.p,{children:"To understand a single end-to-end run, you had to correlate logs across five Lambdas, two SNS topics, one SQS queue, and a DynamoDB table. The correlation ID was a UUID that someone added in version 2. Logs older than 14 days were gone because nobody had budgeted for log retention."}),`
`,e.jsx(t.h3,{id:"concurrency-is-uncontrolled",children:"Concurrency is uncontrolled"}),`
`,e.jsx(t.p,{children:'The pipeline naturally fanned out by marketplace. Each marketplace produced its own batch of records. The Lambdas processed them in parallel because SNS fanout is parallel by default. There was no central place to say "do not exceed 200 concurrent invocations against the downstream API" because there was no central anything.'}),`
`,e.jsx(t.p,{children:"When the downstream API rate-limited us, every Lambda saw the same 429s at roughly the same time. The error rate spiked, the team got paged, and the fix was to scale down the pipeline by hand."}),`
`,e.jsx(t.h2,{id:"what-step-functions-changed",children:"What Step Functions changed"}),`
`,e.jsx(t.p,{children:"The migration moved the pipeline to a Step Functions state machine. The Lambdas remained, mostly with the same internal logic. What changed was the connective tissue."}),`
`,e.jsx(n,{nodes:["State machine","Map state","Per-record tasks","Result aggregation"],caption:"The Map state runs a sub-workflow per record, with bounded concurrency and explicit failure handling."}),`
`,e.jsx(t.p,{children:"Four things became cleaner."}),`
`,e.jsx(t.h3,{id:"per-record-execution-with-the-map-state",children:"Per-record execution with the Map state"}),`
`,e.jsx(t.p,{children:"Map is the feature that made the migration worth doing."}),`
`,e.jsx(t.p,{children:"A Map state takes a list and runs a sub-workflow for each item, in parallel, with a configurable concurrency limit. Critically, each item's execution is tracked independently. If item 247 fails, item 248 keeps running. The failure is recorded against item 247 specifically, not against the whole batch."}),`
`,e.jsx(t.pre,{children:e.jsx(t.code,{className:"language-json",children:`{
  "Type": "Map",
  "ItemsPath": "$.records",
  "MaxConcurrency": 200,
  "Iterator": {
    "StartAt": "Validate",
    "States": {
      "Validate": { },
      "Transform": { },
      "Aggregate": { }
    }
  }
}
`})}),`
`,e.jsx(t.p,{children:"The marketplace fan-out turned into a Map over marketplaces. Within each marketplace's iteration, a nested Map iterated over the records for that marketplace. Concurrency was bounded at both levels. The downstream API rate limiting stopped being a paging event because the state machine controlled the parallelism."}),`
`,e.jsx(t.h3,{id:"retry-and-catch-as-first-class-concepts",children:"Retry and catch as first-class concepts"}),`
`,e.jsx(t.p,{children:"Step Functions has built-in retry and catch. You write them as state-machine config, not as Lambda code."}),`
`,e.jsx(t.pre,{children:e.jsx(t.code,{className:"language-json",children:`"Retry": [
  {
    "ErrorEquals": ["RateLimitExceeded"],
    "IntervalSeconds": 5,
    "MaxAttempts": 6,
    "BackoffRate": 2.0
  }
],
"Catch": [
  {
    "ErrorEquals": ["ValidationError"],
    "ResultPath": "$.error",
    "Next": "QuarantineRecord"
  }
]
`})}),`
`,e.jsx(t.p,{children:"The retry is on the specific error class. Rate-limit errors back off exponentially. Validation errors go to a quarantine state where the record is persisted with its failure reason. The Lambda itself no longer has to know anything about retry semantics. It throws the right exception class and the state machine handles the rest."}),`
`,e.jsx(t.p,{children:'This moved retry policy from "implicit in Lambda configuration, with a six-month-old default" to "explicit in version-controlled state machine definition."'}),`
`,e.jsx(t.h3,{id:"execution-history-is-one-record",children:"Execution history is one record"}),`
`,e.jsx(t.p,{children:"Every state machine execution has an execution ID. Every transition between states is recorded against that execution. Looking at one execution shows the whole run: which inputs went into which states, which retries happened, where the failure was, and which output came out."}),`
`,e.jsx(t.p,{children:"CloudWatch logs are still there if you need them, but you rarely need them for the orchestration. The state machine UI is the operational surface. When the on-call engineer gets paged, they open the failed execution, see the state that errored, see the input that produced the error, and decide what to do."}),`
`,e.jsx(t.p,{children:"The four-page runbook became a half-page runbook."}),`
`,e.jsx(t.h3,{id:"payload-references-not-payloads",children:"Payload references, not payloads"}),`
`,e.jsxs(t.p,{children:["For large data, Step Functions integrates with S3. The state machine passes references (",e.jsx(t.code,{children:"s3://bucket/key"}),") instead of inlining the data. The Map state can iterate over an S3-backed list, processing tens of thousands of items without hitting the 256KB inline limit."]}),`
`,e.jsx(t.p,{children:"The chunking-by-hand logic disappeared. The new pattern is: write the data to S3, pass the key, fetch the data inside the Lambda. It is more boring. It also works."}),`
`,e.jsx(t.h2,{id:"the-migration-mechanics",children:"The migration mechanics"}),`
`,e.jsx(t.p,{children:"The migration was incremental. We did not rewrite the pipeline in one cutover."}),`
`,e.jsx(r,{steps:["Pick one stage of the old pipeline","Build a Step Functions equivalent","Run both in shadow for one cycle","Compare outputs","Cut over when matched"],decision:"Match rate at 100%?",yes:"cut over",no:"diagnose and adjust"}),`
`,e.jsx(t.p,{children:"Three things made this work."}),`
`,`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Per-stage shadow runs."})," We migrated the Validate stage first, running the new Step Functions version in shadow alongside the old Lambda chain. Both produced output."]}),`
`,e.jsx(t.p,{children:"We compared outputs for one full reporting cycle. The matches were 99.7%. The 0.3% delta was a Lambda timeout issue in the old version that the new version did not hit, which counts as a quiet win."}),`
`,`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"An adapter at the SNS boundary."})," The old pipeline's downstream stages expected to be triggered by SNS messages. The new state machine could publish those messages, or it could call the downstream Lambda directly."]}),`
`,e.jsx(t.p,{children:"We kept the SNS interface during the transition so the unmigrated downstream stages did not need to change. This is the kind of decision that feels ugly during the migration and looks correct in retrospect."}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Feature flags on stage selection."})," Each stage had a flag that selected the old or new implementation. Cutover was a flag flip, not a code deploy. Rollback was a flag flip back. We never had to do a code deploy under pressure to fix a migration issue."]}),`
`,e.jsx(t.p,{children:"The total migration took about six weeks of part-time work. The first two stages took four of those weeks. The remaining stages took two weeks combined, because the patterns repeated and the team had built confidence."}),`
`,e.jsx(t.h2,{id:"what-we-would-do-differently",children:"What we would do differently"}),`
`,e.jsx(t.p,{children:"Hindsight is the only honest framing for migrations."}),`
`,e.jsx(t.h3,{id:"type-the-boundaries-first",children:"Type the boundaries first"}),`
`,`
`,e.jsx(t.p,{children:"The biggest source of subtle bugs during the migration was implicit assumptions about payload shape. The old Lambdas had grown up with informal contracts. Each producer knew what each consumer expected, but the contract was not written down anywhere."}),`
`,e.jsx(t.p,{children:"When we rebuilt the orchestration, we discovered that several Lambdas were tolerating malformed inputs because they had been getting malformed inputs for years."}),`
`,e.jsx(t.p,{children:'We should have written explicit JSON Schema contracts for every stage boundary before starting the migration. Then the migration would have been "make the new implementation conform to the schema" instead of "match the undocumented behavior of the old implementation."'}),`
`,e.jsx(t.h3,{id:"build-the-error-isolation-layer-earlier",children:"Build the error-isolation layer earlier"}),`
`,`
`,e.jsx(t.p,{children:"The migration unlocked per-record error isolation through the Map state. We did not actually use it well until several months later, when we built out the proper error-store and replay mechanism."}),`
`,e.jsx(t.p,{children:"The Map state can route errored items to a dedicated stage, persist them with structured failure reasons, and allow replay as a separate execution. We treated this as a follow-up. It should have been part of the migration scope."}),`
`,e.jsx(t.h3,{id:"observability-from-day-one",children:"Observability from day one"}),`
`,e.jsx(t.p,{children:"The first version of the new state machine emitted enough metrics for the team to operate it. It did not emit enough metrics for downstream consumers to know which records had been processed. We added that observability later, after a regulatory review asked questions we could not answer crisply."}),`
`,e.jsx(t.p,{children:"If you are migrating a pipeline that other systems depend on, treat the observability surface as part of the migration scope. Counts in, counts out, error counts, latency per stage, last-successful-run timestamp. All of it."}),`
`,e.jsx(t.h3,{id:"resist-the-urge-to-combine-stages",children:"Resist the urge to combine stages"}),`
`,e.jsx(t.p,{children:'There was a moment during the migration when consolidating two stages looked attractive. Step Functions makes it cheap to call multiple Lambdas in one state, and the two stages were "always" run together.'}),`
`,`
`,e.jsx(t.p,{children:"We did not consolidate them. That turned out to be correct. The two stages had different failure modes, different retry policies, and different observability requirements."}),`
`,e.jsx(t.p,{children:"Keeping them separate gave us per-stage retry and per-stage error classification. When one of them started failing six months later, the diagnosis was instant because the failure was localized."}),`
`,e.jsx(t.p,{children:"Migrations are when the temptation to refactor is highest and the cost of getting it wrong is also highest. Resisting that temptation is part of doing the migration well."}),`
`,e.jsx(t.h2,{id:"the-bigger-lesson",children:"The bigger lesson"}),`
`,e.jsx(t.p,{children:"The migration was not really about Lambda or Step Functions."}),`
`,e.jsx(t.p,{children:"The migration was about moving orchestration from implicit (logs, retries-by-configuration, ad-hoc DynamoDB tables) to explicit (state machine definitions, declarative retry policies, execution history as a first-class object)."}),`
`,e.jsx(t.p,{children:"Implicit orchestration is fast to write and slow to operate. Explicit orchestration is slower to write and fast to operate. For a pipeline that is going to run for years and be touched by people who did not build it, that tradeoff is the right one."}),`
`,`
`,e.jsx(t.p,{children:'The same lesson applies to most "we will migrate to a real orchestrator someday" decisions. The right time to migrate is when the implicit orchestration has gotten complex enough that nobody on the team can confidently say what happens when a specific stage fails on a specific record.'}),`
`,e.jsx(t.p,{children:"Once that point arrives, the migration pays for itself in the first major incident the new system handles cleanly."}),`
`,e.jsx(t.p,{children:"In our case, it paid for itself in the first month."})]})}function u(a={}){const{wrapper:t}={...o(),...a.components};return t?e.jsx(t,{...a,children:e.jsx(i,{...a})}):i(a)}export{u as default,p as frontmatter};
