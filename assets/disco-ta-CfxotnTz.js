import{j as e}from"./react-CczJLiP0.js";import{u as s}from"./index-CHRc1qsP.js";const o={title:"Pre-launch compliance testing orchestrator",slug:"disco-ta",eyebrow:"Amazon · Step Functions Architecture",description:"I built an orchestrator that checks each control against roughly ten systems before launch. A failed test in one marketplace leaves the others running.",date:"2025-03-01",tech:["Step Functions","Lambda","Java","DynamoDB","EventBridge","Test Executor"],stat:{number:"<1%",label:"Workflow failure rate, down from 8% after replacing chained Lambdas"},diagram:{nodes:["acquire data","run tests","release data","aggregate"],caption:"per-marketplace compensation"},featured:!0,order:4};function a(n){const t={blockquote:"blockquote",code:"code",h2:"h2",h3:"h3",li:"li",ol:"ol",p:"p",pre:"pre",strong:"strong",ul:"ul",...s(),...n.components};return e.jsxs(e.Fragment,{children:[e.jsxs(t.blockquote,{children:[`
`,e.jsx(t.p,{children:"This public version focuses on the orchestration model and failure-handling decisions, not internal APIs or data schemas."}),`
`]}),`
`,e.jsx(t.h2,{id:"the-problem",children:"The problem"}),`
`,`
`,e.jsx(t.p,{children:"Faulty control launches used to be caught after they shipped. Each one meant a post-launch investigation that chased 10+ teams to work out which downstream system had rejected the control and why."}),`
`,e.jsx(t.p,{children:"The fix was to test before launch: validate every control against the ~10 downstream systems it touches, and block the launch if any of them fails."}),`
`,`
`,e.jsx(t.p,{children:"The testing automation platform needed to orchestrate that end-to-end test execution for compliance controls. The existing orchestration was a chain of Lambdas, and it was brittle: one marketplace failing could stall the rest, and failures were hard to attribute."}),`
`,e.jsx(t.p,{children:"A single test run could span multiple test suites and marketplaces. Each combination needed test data, an asynchronous test execution, result processing, and cleanup."}),`
`,e.jsx(t.p,{children:"The tricky part was not starting tests. The tricky part was preserving isolation."}),`
`,`
`,e.jsx(t.p,{children:"If the UK execution failed, US results should still be preserved. If one marketplace could not acquire test data, other marketplaces should continue."}),`
`,e.jsx(t.p,{children:"If a workflow failed after locking test data, the system had to release only the data it owned. And if the test executor ran for hours, the orchestrator should not burn compute polling for completion."}),`
`,e.jsx(t.p,{children:"The design goal was clear: run combinations in parallel, tolerate partial failure, preserve detailed results, and guarantee test-data cleanup."}),`
`,e.jsx(t.h2,{id:"the-approach",children:"The approach"}),`
`,e.jsx(t.p,{children:"The orchestrator is a new Step Functions workflow inside an existing orchestration service. It reuses the shared account, pipeline, and infrastructure, but keeps test-automation Lambdas in separate packages from existing configuration Lambdas."}),`
`,e.jsx(t.p,{children:"That package split was deliberate:"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsx(t.li,{children:"A faulty test-automation deployment can be rolled back without affecting configuration deployment."}),`
`,e.jsx(t.li,{children:"Test-specific dependencies do not bloat unrelated Lambda packages."}),`
`,e.jsx(t.li,{children:"The blast radius of test execution stays separate from configuration orchestration."}),`
`]}),`
`,e.jsx(t.h3,{id:"map-state-over-test-suite-and-marketplace",children:"Map state over test suite and marketplace"}),`
`,e.jsxs(t.p,{children:["The core workflow uses a Step Functions Map state over the cartesian product of ",e.jsx(t.code,{children:"testSuiteId × marketplace"}),"."]}),`
`,e.jsx(t.pre,{children:e.jsx(t.code,{className:"language-text",children:`Fetch definitions
  → Map(testSuiteId × marketplace)
      → Acquire test data
      → Trigger test execution
      → Release test data
  → Aggregate results
`})}),`
`,e.jsxs(t.p,{children:["Each Map iteration receives a minimal payload: ",e.jsx(t.code,{children:"testRunId"}),", ",e.jsx(t.code,{children:"testSuiteId"}),", ",e.jsx(t.code,{children:"marketplace"}),", and retry count. Detailed test results live in DynamoDB, not in the workflow payload, so the state machine stays well under Step Functions payload limits."]}),`
`,e.jsx(t.p,{children:"The Map state tolerates individual iteration failures. Failed marketplace executions return standardized failure results to the collector. They do not terminate the whole workflow. This was the key product behavior: a UK timeout should not erase US and DE results."}),`
`,e.jsx(t.h3,{id:"test-data-locking",children:"Test-data locking"}),`
`,e.jsx(t.p,{children:"Test data is a shared, limited pool. A configuration represents a complete set of concrete bindings for one test suite and marketplace. Two concurrent executions cannot safely use the same data."}),`
`,e.jsx(t.p,{children:"The orchestrator locks test data with DynamoDB conditional writes:"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsxs(t.li,{children:["acquire only if the configuration is ",e.jsx(t.code,{children:"ACTIVE"}),";"]}),`
`,e.jsxs(t.li,{children:["mark it ",e.jsx(t.code,{children:"LOCKED"})," with ",e.jsx(t.code,{children:"lockedBy = testRunId"}),";"]}),`
`,e.jsxs(t.li,{children:["set a ",e.jsx(t.code,{children:"lockExpiresAt"})," safety timestamp;"]}),`
`,e.jsxs(t.li,{children:["release only when ",e.jsx(t.code,{children:"lockedBy"})," matches the current execution."]}),`
`]}),`
`,e.jsx(t.p,{children:"On retry, the acquisition Lambda first checks whether this execution already owns a lock for the same suite and marketplace. If it does, acquisition is idempotent and skips duplicate work."}),`
`,e.jsx(t.p,{children:"Lock contention does not fail immediately. The workflow waits 30 minutes and retries, up to 48 attempts. That gives long-running test executions up to 24 hours to release data before the waiting execution fails with a clear lock-timeout result."}),`
`,e.jsx(t.h3,{id:"callback-over-polling",children:"Callback over polling"}),`
`,e.jsxs(t.p,{children:["The orchestrator uses ",e.jsx(t.code,{children:"waitForTaskToken"})," to integrate with the test executor."]}),`
`,e.jsx(t.p,{children:"The flow:"}),`
`,e.jsxs(t.ol,{children:[`
`,e.jsxs(t.li,{children:["Step Functions enters ",e.jsx(t.code,{children:"TriggerTestExecution"})," and generates a task token."]}),`
`,e.jsx(t.li,{children:"The Lambda starts the Test Executor state machine and passes the task token."}),`
`,e.jsx(t.li,{children:"Step Functions pauses without consuming compute."}),`
`,e.jsxs(t.li,{children:["The test executor runs the underlying test infrastructure, writes detailed results to DynamoDB, and calls ",e.jsx(t.code,{children:"SendTaskSuccess"})," or ",e.jsx(t.code,{children:"SendTaskFailure"}),"."]}),`
`,e.jsx(t.li,{children:"The orchestrator resumes with a minimal completion payload."}),`
`]}),`
`,`
`,e.jsx(t.p,{children:"This avoids a polling loop. For a four-hour run with 60-second polling, one marketplace would require roughly 240 Lambda invocations and hundreds of state transitions."}),`
`,e.jsx(t.p,{children:"With three to five marketplaces running in parallel, polling cost and complexity multiply quickly. Callback keeps the orchestrator simple and lets DynamoDB remain the source of progress visibility."}),`
`,e.jsx(t.h2,{id:"failure-handling",children:"Failure handling"}),`
`,e.jsx(t.p,{children:"Every failure falls into one of three categories:"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Transient:"})," DynamoDB throttling, Lambda service errors, downstream 503s. Retry with bounded exponential backoff."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Deterministic:"})," invalid input, inactive suite, missing test data, missing artifact. Fail immediately with a descriptive result."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Catastrophic:"})," workflow infrastructure failure or unrecoverable release failure. Emit alarms and rely on defense-in-depth cleanup."]}),`
`]}),`
`,e.jsxs(t.p,{children:["The invariant is simple: ",e.jsx(t.strong,{children:"any test data acquired for a marketplace must be released before that marketplace iteration terminates."})]}),`
`,e.jsxs(t.p,{children:["Within each Map iteration, failures after acquisition route through ",e.jsx(t.code,{children:"ReleaseTestDataCompensation"}),". That Lambda queries DynamoDB for locks owned by this ",e.jsx(t.code,{children:"testRunId"}),", ",e.jsx(t.code,{children:"testSuiteId"}),", and ",e.jsx(t.code,{children:"marketplace"}),", then releases only those locks. Other marketplace iterations continue unaffected."]}),`
`,`
`,e.jsx(t.p,{children:"There is also a stale-lock cleanup Lambda outside the workflow, triggered by EventBridge. If a workflow is cancelled or compensation itself fails, the cleanup path releases expired locks without deleting the underlying test-data configuration."}),`
`,e.jsx(t.p,{children:"TTL was not appropriate because the data item must remain available. Only the lock fields should be removed."}),`
`,e.jsx(t.h2,{id:"the-results",children:"The results"}),`
`,e.jsx(t.p,{children:"The design produced a workflow with clear operational properties:"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Marketplace-level isolation."})," A failure in one marketplace does not block results from others."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Precise compensation."})," Failed iterations release only the test data they own."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Long-running execution support."})," Test Executor callbacks allow up to seven-day runs without polling compute."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Result durability."})," Detailed test counts and reports are persisted in DynamoDB during execution; aggregation reads from storage rather than relying on callback payloads."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Observable state transitions."})," Every state emits structured logs and metrics for debugging and alerting, and each marketplace's outcome is recorded for risk managers."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Failure rate from 8% to under 1%."})," Replacing the Lambda chain with explicit retries, isolation, and compensation removed most of the failures that had been orchestration artifacts rather than real test failures."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Faulty launches blocked before they ship."})," Each control is validated against ~10 downstream systems, replacing post-launch investigations that meant chasing 10+ teams."]}),`
`]}),`
`,e.jsx(t.p,{children:"The most important result is not that the workflow can run tests. It is that the workflow can fail without corrupting shared test data or losing unrelated marketplace results."}),`
`,e.jsx(t.h2,{id:"tradeoffs-and-limitations",children:"Tradeoffs and limitations"}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Map state adds ASL complexity."})," A single bundled test run would have been simpler on paper. The Map design introduces more states and more per-iteration error handling. I accepted that complexity because it buys isolation, compensation precision, and marketplace-level observability."]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Multiple test executions can increase orchestration overhead."})," The workflow may start one execution per test suite and marketplace. That is more orchestration than a single bundled run, but each execution is smaller and failures are scoped."]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Callback has weak heartbeat semantics."})," If the Test Executor crashes early and never calls back, Step Functions waits until the configured timeout. Progress visibility lives in DynamoDB, not in the callback. That is acceptable, but it means the UI and alarms must read execution progress from storage."]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Locking is deliberately simple."})," DynamoDB conditional writes are enough for the current concurrency profile. A dedicated locking service would add operational complexity without clear benefit."]}),`
`,e.jsx(t.h2,{id:"what-i-would-do-differently",children:"What I would do differently"}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Design the stale-lock path at the same time as the happy path."})," It is tempting to add cleanup later, but in orchestration systems cleanup is part of correctness. The stale-lock Lambda should be treated as a first-class component from day one."]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Make compensation visible in the UI."})," Operators should be able to see that a failed marketplace released its test data cleanly. That turns a scary failure into a known terminal state."]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Write failure-category docs before ASL."})," Once failure modes are categorized as transient, deterministic, or catastrophic, the state machine becomes easier to reason about."]}),`
`,e.jsx(t.h2,{id:"what-this-work-taught-me",children:"What this work taught me"}),`
`,e.jsx(t.p,{children:"Good orchestration is mostly about bounded failure. The happy path is usually straightforward. The design quality shows up when only one marketplace fails, when a callback never arrives, when test data is scarce, or when cleanup has to run after partial progress."}),`
`,e.jsx(t.p,{children:"Step Functions gave us the right primitives: Map state for isolation, callback tokens for long-running execution, retries for transient failures, and explicit compensation paths for cleanup. The engineering work was deciding where to spend that complexity so the workflow remained debuggable."})]})}function l(n={}){const{wrapper:t}={...s(),...n.components};return t?e.jsx(t,{...n,children:e.jsx(a,{...n})}):a(n)}export{l as default,o as frontmatter};
