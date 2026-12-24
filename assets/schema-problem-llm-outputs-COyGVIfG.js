import{j as e}from"./react-CczJLiP0.js";import{F as i,a as o}from"./MdxDiagrams-D8OO3Qvi.js";import{u as n}from"./index-CHRc1qsP.js";import"./useScrollRegion-DMjCVM-Y.js";import"./index-CCRr-rLn.js";const u={title:"The schema problem in LLM outputs",date:"2026-05-16",slug:"schema-problem-llm-outputs",excerpt:"Structured output from LLMs is treated as a solved problem. It is not. The JSON looks right, but the contract underneath is fragile in ways that only show up under volume. Here is what actually has to be true at the boundary.",readTime:"10 min read",tags:["llm","validation","api-design"]};function a(s){const t={a:"a",code:"code",h2:"h2",h3:"h3",li:"li",p:"p",strong:"strong",ul:"ul",...n(),...s.components};return e.jsxs(e.Fragment,{children:[e.jsx(t.p,{children:"The pitch for structured output from LLMs is clean: tell the model the schema, get JSON back, parse it, use it. The provider APIs make this look easy. OpenAI's response format, Anthropic's tool use, the various OSS shims around them. The demos work. The first 1,000 calls in production work."}),`
`,e.jsx(t.p,{children:"The trouble starts later."}),`
`,e.jsx(t.p,{children:"A field that is supposed to be a string comes back as a string-shaped JSON value. An enum that has five allowed values returns a sixth one that the model invented. An array of objects has one object missing a required field. The JSON parses successfully but the contract is wrong in a way that only shows up downstream."}),`
`,e.jsx(t.p,{children:"This is the schema problem. It is not solved. It is one of the layers where production AI systems leak."}),`
`,e.jsx(t.p,{children:"This post is about the schema problem at the boundary between an LLM and the rest of your application. What actually fails, what defenses help, and where the right boundary actually sits."}),`
`,e.jsx(t.h2,{id:"what-structured-output-actually-does",children:'What "structured output" actually does'}),`
`,e.jsx(t.p,{children:"When you ask an LLM for structured output, three things happen."}),`
`,e.jsx(t.p,{children:"First, the model is conditioned by the schema. The system prompt or tool definition tells the model what shape is expected. The model's output distribution is shifted toward outputs that match that shape."}),`
`,e.jsx(t.p,{children:"Second, the decoding may be constrained. Some providers enforce the schema during sampling: the model can only emit tokens that keep the output on a path that ends in a valid schema-conforming string. This is real schema enforcement, not prompting."}),`
`,e.jsx(t.p,{children:"Third, the provider parses the result and may surface failures. If the model produced something that does not parse, the API may return an error rather than the raw text."}),`
`,e.jsx(t.p,{children:"This sounds airtight. It is not."}),`
`,e.jsx(i,{nodes:["Prompt + schema","Constrained decoding","JSON parse","Your application"],caption:"Each step reduces the failure surface but does not eliminate it."}),`
`,e.jsx(t.p,{children:"The constrained decoding only enforces structural validity. The JSON parse only catches syntax errors. Everything past the JSON parse is your problem, and the failure modes that matter most are semantic, not syntactic."}),`
`,e.jsx(t.h2,{id:"the-failure-modes",children:"The failure modes"}),`
`,e.jsx(t.p,{children:"Five failure modes are worth naming separately because the mitigation for each is different."}),`
`,e.jsx(t.h3,{id:"structural-failure",children:"Structural failure"}),`
`,e.jsx(t.p,{children:"The output is not valid JSON. Brackets do not match. A string is not closed. With constrained decoding, this is rare. Without it, it is common, especially with smaller or older models."}),`
`,e.jsx(t.p,{children:'The defense is straightforward: parse and catch. If parsing fails, retry the call with an explicit "your previous output was not valid JSON" message, possibly with the failed output included. Cap the retries.'}),`
`,e.jsx(t.p,{children:"This is the failure mode that gets the most attention because it is the most visible. It is also the easiest to fix."}),`
`,e.jsx(t.h3,{id:"type-drift",children:"Type drift"}),`
`,e.jsxs(t.p,{children:["The output is valid JSON, but a field that should be a number comes back as a string. ",e.jsx(t.code,{children:'"price": "12.99"'})," instead of ",e.jsx(t.code,{children:'"price": 12.99'}),". An array that should be of integers contains a string. An object that should be ",e.jsx(t.code,{children:"{ name: string }"})," is just ",e.jsx(t.code,{children:'"name"'}),"."]}),`
`,e.jsx(t.p,{children:"Type drift slips past JSON parsing because the JSON itself is fine. It is caught by schema validation in the next stage."}),`
`,e.jsx(t.p,{children:"The defense is a real validator: Pydantic on the Python side, Zod on the TypeScript side, JSON Schema if you want a language-agnostic contract. The validator runs after the parse and rejects the output if the types do not match. Then either retry or escalate."}),`
`,e.jsx(t.h3,{id:"missing-required-fields",children:"Missing required fields"}),`
`,e.jsxs(t.p,{children:["The schema says a field is required. The output omits it. Sometimes the model includes it as ",e.jsx(t.code,{children:"null"})," instead. Sometimes it just leaves it out."]}),`
`,e.jsx(t.p,{children:'This is annoyingly common when the field is optional in spirit but required by the schema for downstream consumers. The model "decides" the field does not apply and skips it. Schema validation catches this. The retry has to be explicit: "you must include field X even if you do not have a value for it; use null if so."'}),`
`,e.jsx(t.h3,{id:"extra-fields",children:"Extra fields"}),`
`,e.jsx(t.p,{children:"The model invents fields that are not in the schema. This is mostly harmless for the consumer if your validator is strict about ignoring unknown fields. It becomes a real problem if you forward the output to another system that does not expect those fields, or if you store the output without normalization."}),`
`,e.jsx(t.p,{children:`The defense is a validator that strips unknown fields explicitly, or that fails closed when unknown fields appear. Choose based on whether unknown fields are "data we didn't ask for" (strip) or "evidence the model is going off-script" (fail).`}),`
`,e.jsx(t.h3,{id:"enum-hallucination",children:"Enum hallucination"}),`
`,e.jsx(t.p,{children:"This is the worst one because it looks like success."}),`
`,e.jsxs(t.p,{children:["The schema says a field is one of ",e.jsx(t.code,{children:'["LOW", "MEDIUM", "HIGH"]'}),". The model returns ",e.jsx(t.code,{children:'"CRITICAL"'}),". JSON parses fine. The field is a string. If your validator only checks types, it passes. The downstream system gets a value it does not know how to handle."]}),`
`,`
`,e.jsx(t.p,{children:"Constrained decoding can prevent this if the provider supports JSON Schema with enum constraints during sampling. Many do not, or do not for all schema features."}),`
`,e.jsx(t.p,{children:"If you are relying on this defense, verify it actually works against the API you are calling. The way you verify is to construct a prompt that pressures the model to invent an enum value and check whether the constrained decoding actually rejects it."}),`
`,e.jsx(t.p,{children:"If constrained decoding does not enforce enums, your validator has to. Treat enum membership as a first-class validation step, not a string check."}),`
`,e.jsx(t.h2,{id:"the-layers-that-should-exist",children:"The layers that should exist"}),`
`,e.jsx(t.p,{children:"A production boundary between an LLM and the rest of your system has more layers than people initially write."}),`
`,e.jsx(o,{groups:[{title:"Model boundary",items:["Prompt with schema","Constrained decoding (if available)","Raw output"]},{title:"Parse boundary",items:["JSON parse","Retry on syntactic failure"]},{title:"Validation boundary",items:["Schema validation","Enum membership","Required fields","Type coercion rules"]},{title:"Application boundary",items:["Domain validation","Business rules","Permission checks"]}]}),`
`,e.jsxs(t.p,{children:['The temptation is to collapse these. Validators get treated as "the same thing as parsing." Domain rules get checked inside the JSON-shaped Pydantic model. Enum checks get done in ',e.jsx(t.code,{children:"if"})," statements scattered through the application code."]}),`
`,e.jsx(t.p,{children:"This collapses badly. When a failure happens, you cannot tell at which layer it failed. Did the model produce wrong types? Did the validator accept something it should have rejected? Did the domain logic miss a case?"}),`
`,e.jsx(t.p,{children:"Each layer has a different failure response. The parse layer retries with a clarifying message. The validation layer rejects and either retries or escalates. The domain layer is your application logic and a failure here is a real bug, not a model issue."}),`
`,e.jsx(t.p,{children:"Keeping the layers distinct is what lets you build operational visibility into which one is failing."}),`
`,e.jsx(t.h2,{id:"a-concrete-example-json-validity-in-giskard",children:"A concrete example: JSON validity in Giskard"}),`
`,e.jsxs(t.p,{children:["I recently contributed a ",e.jsx(t.code,{children:"JsonValid"})," check to ",e.jsx(t.a,{href:"/projects/giskard-oss",children:"Giskard"}),", an open-source library for testing AI systems. The check validates whether a value is a valid JSON string or a JSON-compatible object, with optional JSON Schema validation."]}),`
`,e.jsxs(t.p,{children:["The interesting design decision was distinguishing ",e.jsx(t.strong,{children:"schema configuration errors"})," from ",e.jsx(t.strong,{children:"validation failures"}),"."]}),`
`,e.jsx(t.p,{children:"A schema configuration error means the schema itself is malformed. The author wrote a schema that does not parse as JSON Schema, or has an internal contradiction. The check cannot validate anything until that is fixed. This is a setup bug."}),`
`,e.jsx(t.p,{children:"A validation failure means the schema is fine but the value does not conform. This is a data bug, and the actionable response is different (look at the input, not the schema)."}),`
`,e.jsx(t.p,{children:"Most libraries conflate these. They throw the same exception type for both, with a message that does not distinguish them. The operator sees a failure and does not know whether to look at their schema or their data."}),`
`,e.jsx(t.p,{children:"The Giskard implementation surfaces them as separate failure types. The operator gets:"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsx(t.li,{children:e.jsx(t.code,{children:"SchemaConfigurationError: jsonschema rejected the schema definition"})}),`
`,e.jsx(t.li,{children:e.jsx(t.code,{children:"JsonValidationError: value does not conform to schema, field X failed at Y"})}),`
`]}),`
`,e.jsx(t.p,{children:"That distinction matters at scale. When you are validating thousands of LLM outputs against a set of schemas, you need to know whether the schema is broken (rare, fix once) or whether the model is producing bad outputs (common, ongoing tuning work)."}),`
`,e.jsx(t.p,{children:"This is the kind of design detail that does not show up in the README but determines whether the validation layer is operationally useful."}),`
`,e.jsx(t.h2,{id:"pydantic-zod-json-schema-where-each-shines",children:"Pydantic, Zod, JSON Schema: where each shines"}),`
`,e.jsx(t.p,{children:"There is no universal answer for which validator to use. They have different strengths."}),`
`,`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Pydantic (Python)."})," Strong on data shaping. Coerces types when it can, rejects when it cannot. Excellent error messages. The natural choice when the LLM output flows into Python code."]}),`
`,e.jsx(t.p,{children:"Pairs well with FastAPI for API boundaries. Costs: schemas are Python classes, which means they are not portable to other languages without code generation."}),`
`,`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Zod (TypeScript)."})," Strong on runtime types that match TypeScript types. Schemas double as type definitions, so the inferred types flow through the rest of the codebase."]}),`
`,e.jsx(t.p,{children:"Excellent for frontend or Node backend code that needs to validate LLM output before using it. Costs: TypeScript-only. JSON Schema export is a separate compile step."}),`
`,`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"JSON Schema."})," Language-agnostic. Portable. The lingua franca for cross-team contracts. If two services (one Python, one Node) both need to validate the same LLM output shape, JSON Schema is what they share."]}),`
`,e.jsx(t.p,{children:"Costs: the developer experience is worse than either Pydantic or Zod. The error messages are technical. Tooling varies in quality across languages."}),`
`,e.jsx(t.p,{children:"The common pattern in production: write the schema in one of these and use codegen or compile-time conversion to produce the others. Pydantic models that compile to JSON Schema. Zod schemas that derive from JSON Schema. The validator at each language boundary is generated from the canonical contract."}),`
`,e.jsx(t.h2,{id:"when-schemas-are-the-wrong-tool",children:"When schemas are the wrong tool"}),`
`,e.jsx(t.p,{children:"Schemas are not always the right answer."}),`
`,e.jsx(t.p,{children:"If the LLM output is feeding into another LLM call, structured output may actively hurt. The downstream model needs context, not constrained shape. Forcing the upstream output into a JSON shape can strip nuance that the downstream model would have used."}),`
`,e.jsx(t.p,{children:"If the output is going directly to a user, free-form text with optional structured metadata is often better than pure structured output. The user reads the text. The metadata flows into the analytics or the rendering layer."}),`
`,e.jsx(t.p,{children:"If the output is one of many fan-out paths and the schemas would differ per path, sometimes the right boundary is upstream of the schema: route first, then constrain the output for the routed path."}),`
`,e.jsx(t.p,{children:"The principle is that schemas live at boundaries where the next consumer needs structured input. Inside LLM-to-LLM flows, structure is sometimes loss of information."}),`
`,e.jsx(t.h2,{id:"the-boundary-more-carefully",children:"The boundary, more carefully"}),`
`,e.jsx(t.p,{children:'The deepest design decision is not "should we use structured output." It is "where does structure enter, and how is it enforced."'}),`
`,e.jsx(t.p,{children:"The naive shape is structure-at-the-model: ask the model to produce JSON, validate it, pass to the application. This is the default and is fine for many cases."}),`
`,e.jsx(t.p,{children:"The more robust shape is structure-at-the-seam: the model produces something close to structured, and a dedicated normalization step produces the canonical structured form. The normalization step can do retries, coercions, smart defaults, and explicit rejection."}),`
`,e.jsx(i,{nodes:["Model output","Normalize","Validate","Application"],caption:"The normalize step is where messy model behavior gets shaped into a clean contract."}),`
`,e.jsx(t.p,{children:"Why split normalize and validate?"}),`
`,e.jsxs(t.p,{children:["The normalize step is allowed to be lenient. It can coerce ",e.jsx(t.code,{children:'"12.99"'})," to ",e.jsx(t.code,{children:"12.99"}),". It can map ",e.jsx(t.code,{children:'"critical"'})," to ",e.jsx(t.code,{children:'"HIGH"'})," if there is an obvious mapping. It can fill missing fields with explicit ",e.jsx(t.code,{children:"null"}),". It is application-aware."]}),`
`,e.jsx(t.p,{children:"The validate step is strict. After normalization, the contract is what the rest of the application expects. Any failure here is escalated, not retried."}),`
`,e.jsx(t.p,{children:'This split prevents the worst pattern, which is validators that quietly coerce things in ways the application did not intend. If your validator is "fixing" model outputs invisibly, you have lost the signal about where the model is unreliable.'}),`
`,e.jsx(t.h2,{id:"what-this-means-in-practice",children:"What this means in practice"}),`
`,e.jsx(t.p,{children:"The practical takeaways:"}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Treat structured output as a first-class production interface."}),' Not as "JSON the model gave us." It is the contract between an unreliable producer and the rest of your system. Design accordingly.']}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Layer your validation."})," Parse, validate types, validate enums, validate domain. Keep the layers distinct so you can tell which one is failing."]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Distinguish schema bugs from data bugs."})," Different remediation paths, different operational responses."]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Watch for enum hallucination specifically."})," It is the most invisible failure mode and the one that produces the worst downstream effects."]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Pick the validator that matches the language at the seam."})," Pydantic for Python, Zod for TS, JSON Schema for cross-language contracts."]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Consider the normalize-then-validate split."})," It is more work upfront and pays off when the model's behavior drifts."]}),`
`,e.jsx(t.p,{children:"The schema problem is not solved. It is managed. The teams that take it seriously build systems that age well as the underlying models change. The teams that treat it as a checkbox build systems that work in the first quarter and break in the second."}),`
`,`
`,e.jsx(t.p,{children:"The good news is the engineering is not exotic. It is the same kind of boundary-design work that has always made the difference between code that works on a happy path and code that works in production."}),`
`,e.jsx(t.p,{children:"The fact that an LLM sits on one side of the boundary does not change the principles. It just makes the boundary more important."})]})}function p(s={}){const{wrapper:t}={...n(),...s.components};return t?e.jsx(t,{...s,children:e.jsx(a,{...s})}):a(s)}export{p as default,u as frontmatter};
