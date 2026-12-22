import{j as e}from"./react-CczJLiP0.js";import{u as i}from"./index-CHRc1qsP.js";const o={title:"EU DSA compliance pipeline",slug:"eu-dsa-pipeline",eyebrow:"Amazon · Regulatory Data",description:"I built a pipeline for EU transparency reports that processes over 30 million records a month. It isolates faulty records so the rest of the batch can finish.",date:"2026-05-15",tech:["PySpark","AWS Glue","Python","Distributed Systems"],stat:{number:"70% ↓",label:"Incident resolution time"},diagram:{nodes:["ingest","validate","transform","aggregate","submit"],caption:"isolate errors, preserve audit state"},featured:!1,order:5};function n(t){const r={a:"a",blockquote:"blockquote",code:"code",h2:"h2",h3:"h3",li:"li",ol:"ol",p:"p",pre:"pre",strong:"strong",ul:"ul",...i(),...t.components};return e.jsxs(e.Fragment,{children:[e.jsxs(r.blockquote,{children:[`
`,e.jsx(r.p,{children:"This public version keeps sensitive implementation details out of scope, but captures the shape of the system and the engineering decisions behind it."}),`
`]}),`
`,e.jsx(r.h2,{id:"the-problem",children:"The problem"}),`
`,`
`,e.jsx(r.p,{children:"The EU Digital Services Act requires large online platforms to submit detailed transparency reports about content-moderation decisions on a fixed cadence."}),`
`,e.jsx(r.p,{children:"The reports are not optional, and the requirements are precise: each reported item needs territorial scope, policy reason codes, decision type, report source, and enough structure for downstream regulatory review."}),`
`,e.jsx(r.p,{children:"The pipeline I led the design for processes moderation events from multiple internal sources, applies DSA-mandated transformations, validates against an evolving rule set, and produces structured monthly reporting outputs."}),`
`,`
`,e.jsxs(r.p,{children:["The scale was meaningful, but not the hard part: ",e.jsx(r.strong,{children:"30M+ records per month"})," is well within what a properly tuned PySpark job can process. The harder problem was survivability. A regulatory pipeline has different failure economics than an analytics pipeline."]}),`
`,e.jsx(r.p,{children:"Dropped records are a compliance risk. Silent corruption is worse. A single malformed record cannot be allowed to halt the entire reporting window, but it also cannot disappear."}),`
`,e.jsx(r.p,{children:"The core tensions:"}),`
`,e.jsxs(r.ol,{children:[`
`,e.jsxs(r.li,{children:[e.jsx(r.strong,{children:"Schema evolution is regulated."})," As requirements change, product categories expand, and territorial rules shift, the schema changes. The pipeline needs to process current and historical formats without breaking reconstructability."]}),`
`,e.jsxs(r.li,{children:[e.jsx(r.strong,{children:"Error isolation is mandatory."})," A malformed record cannot halt the batch and cannot be silently discarded. Both fail-fast and drop-and-continue are wrong."]}),`
`,e.jsxs(r.li,{children:[e.jsx(r.strong,{children:"The audit trail is part of the deliverable."})," When someone asks why a specific event was reported a specific way, the system needs to show which schema version, mapping version, validation rules, and transformation path produced that output."]}),`
`]}),`
`,e.jsx(r.h3,{id:"why-naive-data-pipelines-fail-here",children:"Why naive data pipelines fail here"}),`
`,e.jsx(r.p,{children:"Three patterns that are acceptable in ordinary batch pipelines become liabilities in regulated data systems."}),`
`,`
`,e.jsxs(r.p,{children:[e.jsx(r.strong,{children:"Fail fast is wrong."})," Standard data engineering advice says to validate strictly, fail loudly, fix the source, and replay. That is reasonable when the cost of a failed run is internal delay."]}),`
`,e.jsx(r.p,{children:"For regulatory reporting, one malformed class of records can block the entire monthly submission. The better pattern is: isolate fast, continue, escalate."}),`
`,e.jsxs(r.p,{children:[e.jsx(r.strong,{children:"Schema-as-code without versioning is wrong."})," Many pipelines define the current schema in code and migrate when the shape changes. That breaks down when historical reports may need to be reconstructed months later. The system needs to understand every schema version it has produced, not just the one currently deployed."]}),`
`,e.jsxs(r.p,{children:[e.jsx(r.strong,{children:"Implicit aggregation is wrong."})," DSA reporting outputs include counts by policy category, geography, decision type, and reporting window. Those aggregations are not incidental implementation details. They are part of the regulatory output. Treating them casually makes audits and amendments painful."]}),`
`,e.jsx(r.h2,{id:"the-approach",children:"The approach"}),`
`,e.jsx(r.p,{children:"The pipeline is a PySpark batch system structured around three architectural commitments: per-record schema versioning, replayable error isolation, and composable validation."}),`
`,e.jsx(r.pre,{children:e.jsx(r.code,{className:"language-text",children:`ingest -> validate -> transform -> aggregate -> submit
             ↓            ↓             ↓
       error store   schema route   audit trail
         + replay    per record     per transform
`})}),`
`,e.jsx(r.h3,{id:"per-record-schema-versioning",children:"Per-record schema versioning"}),`
`,e.jsx(r.p,{children:"Every record carries an explicit schema version. Transformation logic is selected by lookup:"}),`
`,e.jsx(r.pre,{children:e.jsx(r.code,{className:"language-text",children:`schema version -> transformation path
`})}),`
`,e.jsx(r.p,{children:"When a new reporting requirement lands, the system adds a new schema version and transformation path. Older transformations remain valid. Older data continues to process under the rules that were active when it was produced."}),`
`,e.jsxs(r.p,{children:["That design has an important consequence: ",e.jsx(r.strong,{children:"the pipeline can run multiple transformation versions in the same monthly batch."})," Records route by version, transform in parallel, and unify at the aggregation layer."]}),`
`,e.jsx(r.p,{children:"This turned schema migration from a breaking cutover into an additive change. A new field gets a new version. The new transformation reads it. The old transformation does not. Nobody needs to coordinate a brittle all-at-once migration across every upstream producer."}),`
`,e.jsx(r.p,{children:"It is the sort of design decision that looks optional until the first regulatory schema change arrives. After that, it becomes the thing that keeps the pipeline alive."}),`
`,e.jsx(r.h3,{id:"error-isolation-with-replay",children:"Error isolation with replay"}),`
`,e.jsx(r.p,{children:"Validation splits the batch into two streams:"}),`
`,e.jsxs(r.ul,{children:[`
`,e.jsxs(r.li,{children:[e.jsx(r.strong,{children:"Compliant records"})," continue through transformation, aggregation, and submission."]}),`
`,e.jsxs(r.li,{children:[e.jsx(r.strong,{children:"Errored records"})," route to a separate persisted store with structured failure reasons, such as missing mandatory fields, invalid territorial scope, or dependent attribute violations."]}),`
`]}),`
`,e.jsxs(r.p,{children:["The critical property is that errored records are ",e.jsx(r.strong,{children:"persisted, classified, and replayable"}),". They are not dropped, and they do not block the clean portion of the batch."]}),`
`,e.jsx(r.p,{children:"An operations surface tracks error counts, error classes, affected sources, and schema versions. When the root cause is fixed, usually an upstream data-quality issue, the errored records can be corrected and replayed as a separate run. The replay output can merge with the original run without losing traceability."}),`
`,`
`,e.jsxs(r.p,{children:["This pattern drove most of the ",e.jsx(r.strong,{children:"70% reduction in incident resolution time"}),". Before this design, a bad record class could halt the run, force a debugging cycle, require a code or mapping fix, and trigger a full rerun."]}),`
`,e.jsx(r.p,{children:'Afterward, compliant records continued downstream while the bad records were isolated with precise failure reasons. The operator path changed from "stop the world" to "triage, fix, replay."'}),`
`,e.jsx(r.h3,{id:"composable-validation",children:"Composable validation"}),`
`,e.jsx(r.p,{children:"Validation is implemented as composable rule classes, each with one responsibility:"}),`
`,e.jsxs(r.ul,{children:[`
`,e.jsxs(r.li,{children:[e.jsx(r.code,{children:"MandatoryFieldCheck"})," verifies required fields are present and non-empty."]}),`
`,e.jsxs(r.li,{children:[e.jsx(r.code,{children:"UniqueAttributeValidation"})," enforces uniqueness where the schema requires it."]}),`
`,e.jsxs(r.li,{children:[e.jsx(r.code,{children:"DependentAttributesValidation"}),' handles "at least one of this group must be present" constraints.']}),`
`,e.jsxs(r.li,{children:[e.jsx(r.code,{children:"TerritorialScopeValidation"})," restricts territorial scope to the DSA-supported market set."]}),`
`]}),`
`,e.jsx(r.p,{children:"Each validator returns an annotated result, not a boolean. Errors accumulate instead of short-circuiting. A record can fail multiple validations, and operators see the full failure set rather than the first error encountered."}),`
`,e.jsx(r.p,{children:"New requirements typically add a validator. They do not require rewriting the validation layer. That matters because regulatory systems age by accumulating rules. If every new rule requires editing the core pipeline, the design will eventually collapse under its own change rate."}),`
`,e.jsx(r.h2,{id:"the-infrastructure-that-made-it-shippable",children:"The infrastructure that made it shippable"}),`
`,e.jsx(r.p,{children:"The production value came from the less glamorous parts:"}),`
`,e.jsxs(r.ul,{children:[`
`,e.jsxs(r.li,{children:[e.jsx(r.strong,{children:"Partitioning by marketplace and region."})," Natural skew across larger markets is handled deliberately instead of letting Spark hide it behind larger clusters."]}),`
`,e.jsxs(r.li,{children:[e.jsx(r.strong,{children:"Salting on heavy partitions."})," The highest-volume regions get additional distribution so a few hot keys do not dominate job time."]}),`
`,e.jsxs(r.li,{children:[e.jsx(r.strong,{children:"Broadcast joins for small lookup tables."})," Policy reason mappings and territorial reference data move to executors cheaply, cutting shuffle cost."]}),`
`,e.jsxs(r.li,{children:[e.jsx(r.strong,{children:"Caching at expensive boundaries."})," Intermediate outputs are cached where multiple downstream aggregations reuse the same transformed data."]}),`
`,e.jsxs(r.li,{children:[e.jsx(r.strong,{children:"Executor right-sizing."})," Spark will happily spend whatever cluster you give it. Cost is monitored at executor and stage level, not just at job level."]}),`
`,e.jsxs(r.li,{children:[e.jsx(r.strong,{children:"Idempotent batch boundaries."})," A rerun of a given reporting window produces the same output, aside from explicitly replayed error records."]}),`
`,e.jsxs(r.li,{children:[e.jsx(r.strong,{children:"Alarms on the actual risk signals."})," Validation failure rate, output volume drift, schema-version mismatch, partition skew, and submission acknowledgment latency all matter more than a generic job-failed alarm."]}),`
`,e.jsxs(r.li,{children:[e.jsx(r.strong,{children:"Audit logging per transformation."})," The pipeline records which schema version applied, which mapping table version was active, which validators ran, which records were isolated, and when."]}),`
`]}),`
`,e.jsx(r.p,{children:"None of that is flashy. All of it determines whether a monthly regulatory pipeline survives contact with real data."}),`
`,e.jsx(r.h2,{id:"the-results",children:"The results"}),`
`,e.jsxs(r.p,{children:["The pipeline sustained ",e.jsx(r.strong,{children:"30M+ records processed monthly"})," against evolving reporting requirements, schema versions, and validation rules."]}),`
`,e.jsxs(r.p,{children:["Schema versioning was tested hardest by a regulatory schema migration I led across ",e.jsx(r.strong,{children:"27 data streams in a single week"}),", coordinating roughly 30 upstream and downstream teams. Because new versions were additive, no stream had to cut over in lockstep, and the migration landed with no compliance gap."]}),`
`,e.jsxs(r.p,{children:["The headline result was a ",e.jsx(r.strong,{children:"70% reduction in incident resolution time"}),". The reduction came from three sources:"]}),`
`,e.jsxs(r.ul,{children:[`
`,e.jsxs(r.li,{children:[e.jsx(r.strong,{children:"Error isolation."})," Clean records continued downstream while malformed records were isolated for triage and replay."]}),`
`,e.jsxs(r.li,{children:[e.jsx(r.strong,{children:"Schema versioning."})," Changes that previously risked emergency code patches became additive transformation paths."]}),`
`,e.jsxs(r.li,{children:[e.jsx(r.strong,{children:"Queryable audit state."})," Debugging no longer required reconstructing a run from scattered logs. The trace was explicit."]}),`
`]}),`
`,e.jsx(r.p,{children:"The broader win was operational. Monthly reporting stopped behaving like a recurring fire drill and started behaving like infrastructure. The team could spend more time improving the system and less time recovering from the reporting window."}),`
`,e.jsx(r.h2,{id:"tradeoffs-and-limitations",children:"Tradeoffs and limitations"}),`
`,e.jsxs(r.p,{children:[e.jsx(r.strong,{children:"The system optimizes for correctness over latency."})," This is a batch architecture, not a streaming decisioning system. For monthly DSA reporting, that is the right tradeoff. For use cases where decisions need to happen in seconds, the architecture would need to change."]}),`
`,e.jsxs(r.p,{children:[e.jsx(r.strong,{children:"Schema versioning has carrying cost."})," Every retained transformation path is code that must keep working. The escape valve is deliberate version retirement: backfill or reconcile the affected historical data, then sunset old transformations. That needs planning. It is not free."]}),`
`,e.jsxs(r.p,{children:[e.jsx(r.strong,{children:"Error isolation can hide systemic upstream problems."})," A pipeline that gracefully isolates errors can also normalize them if alerting is weak. Error-rate alarms need careful calibration. Too sensitive and on-call gets noise. Too loose and a real upstream regression reaches reporting time."]}),`
`,e.jsxs(r.p,{children:[e.jsx(r.strong,{children:"Skew can turn into cost quickly."})," Spark can mask skew by throwing compute at it. That keeps the job green while the bill climbs. Partition-size monitoring matters as much as runtime monitoring."]}),`
`,e.jsx(r.h2,{id:"what-i-would-do-differently",children:"What I would do differently"}),`
`,e.jsxs(r.p,{children:[e.jsx(r.strong,{children:"Build the error-handling path before the happy path."})," The system's resilience comes from malformed records, late-arriving data, schema mismatches, and replay. Those are exactly the parts teams are tempted to defer in a prototype. They should not be deferred in regulated systems."]}),`
`,e.jsxs(r.p,{children:[e.jsx(r.strong,{children:"Treat audit traceability as an output, not telemetry."})," For regulatory pipelines, the audit trail is not only for debugging. It is part of what the system produces. Every transformation should emit traceable facts from the beginning."]}),`
`,e.jsxs(r.p,{children:[e.jsx(r.strong,{children:"Invest in synthetic data earlier."})," Real regulatory data carries access restrictions, audit overhead, and reproducibility constraints. A synthetic corpus that preserves structure, skew, schema versions, and error classes makes iteration dramatically faster."]}),`
`,e.jsx(r.h2,{id:"what-this-work-taught-me",children:"What this work taught me"}),`
`,e.jsx(r.p,{children:"Regulatory data engineering inverts several familiar instincts. Fail fast becomes isolate fast. Schema migration becomes schema versioning. Aggregations become deliverables. Audit trails become outputs."}),`
`,e.jsx(r.p,{children:"The engineering is not necessarily harder than ordinary data engineering. The cost of being wrong is different. In most domains, bad data creates operational pain. In regulated domains, bad data can create regulatory liability."}),`
`,e.jsx(r.p,{children:'The other lesson: a 30M-record monthly run that "succeeds" without instrumentation is not trustworthy. Every transformation needs to be countable, comparable across runs, and explainable after the fact. The boring parts are the product.'}),`
`,e.jsxs(r.p,{children:["If you are building data infrastructure for regulated domains or want to compare notes on schema evolution at scale, ",e.jsx(r.a,{href:"mailto:shubh.singh.dev@gmail.com",children:"get in touch"}),"."]})]})}function l(t={}){const{wrapper:r}={...i(),...t.components};return r?e.jsx(r,{...t,children:e.jsx(n,{...t})}):n(t)}export{l as default,o as frontmatter};
