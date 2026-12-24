import{j as e}from"./react-CczJLiP0.js";import{F as s,L as r,H as o,S as d,a as i}from"./MdxDiagrams-D8OO3Qvi.js";import{u as l}from"./index-CHRc1qsP.js";import"./useScrollRegion-DMjCVM-Y.js";import"./index-CCRr-rLn.js";const x={title:"Agentic systems, explained from first principles",date:"2026-05-15",slug:"agentic-systems-basics",excerpt:"A plain-English map of agents, tools, MCP servers, streaming responses, agent frameworks, runtime infrastructure, memory, state, and the engineering choices that make agentic systems production-ready.",readTime:"13 min read",tags:["agents","architecture","production"]};function a(t){const n={a:"a",code:"code",h2:"h2",h3:"h3",li:"li",p:"p",pre:"pre",strong:"strong",table:"table",tbody:"tbody",td:"td",th:"th",thead:"thead",tr:"tr",ul:"ul",...l(),...t.components};return e.jsxs(e.Fragment,{children:[e.jsx(n.p,{children:'Most explanations of agentic systems start in the wrong place. They start with frameworks, model names, or diagrams full of boxes labeled "planner" and "executor."'}),`
`,e.jsx(n.p,{children:"The simpler starting point is this:"}),`
`,e.jsx(n.p,{children:e.jsx(n.strong,{children:"An agentic system is a software system where an LLM is allowed to choose the next step inside a controlled loop."})}),`
`,e.jsx(n.p,{children:"That is the whole idea. The rest is engineering."}),`
`,e.jsx(n.p,{children:"A normal LLM call looks like this:"}),`
`,e.jsx(s,{nodes:["Input","Model","Output"]}),`
`,e.jsx(n.p,{children:"An agentic system looks more like this:"}),`
`,e.jsx(r,{steps:["Observe context","Decide next step","Call a tool or model","Update durable state"],decision:"Enough evidence?",yes:"final answer",no:"loop with new state",caption:"The model decides inside a loop, but the application owns execution and state."}),`
`,e.jsx(n.p,{children:"The model is not just producing text. It is helping decide what to do next: search a document store, call an API, ask a clarifying question, draft a section, run a test, critique an answer, or stop because it has enough evidence."}),`
`,e.jsx(n.p,{children:"That extra freedom is what makes agents useful. It is also what makes them risky. A model that can choose actions needs boundaries, state, observability, and a clear runtime contract. Otherwise you have a demo that looks smart until it hits the first ambiguous request."}),`
`,e.jsx(n.p,{children:"This post is a plain-English map of the pieces."}),`
`,e.jsx(n.h2,{id:"agent-workflow-and-assistant",children:"Agent, workflow, and assistant"}),`
`,e.jsx(n.p,{children:'The word "agent" gets used loosely, so it helps to separate three related ideas.'}),`
`,e.jsx(n.h3,{id:"assistant",children:"Assistant"}),`
`,e.jsx(n.p,{children:"An assistant answers a user directly. It may have some context, but the basic shape is request and response."}),`
`,e.jsx(s,{nodes:["User asks a question","Model writes the answer","User reads the answer"],direction:"vertical"}),`
`,e.jsx(n.p,{children:"This is enough for summarization, rewriting, brainstorming, explanation, and many lightweight support flows."}),`
`,e.jsx(n.h3,{id:"workflow",children:"Workflow"}),`
`,e.jsx(n.p,{children:"A workflow is a fixed sequence of steps. The application decides the path, and the model performs narrow jobs inside that path."}),`
`,e.jsx(s,{nodes:["Classify","Retrieve","Generate","Validate","Send"],caption:"The application owns every transition, retry policy, and timeout."}),`
`,e.jsx(n.p,{children:"Workflows are underrated. If the path is known ahead of time, use a workflow. It is easier to test, cheaper to run, and easier to explain in an incident review."}),`
`,e.jsx(n.h3,{id:"agent",children:"Agent"}),`
`,e.jsx(n.p,{children:"An agent has some control over the path. It can choose tools, decide whether it needs more information, loop over intermediate results, and stop when the task is complete."}),`
`,e.jsx(o,{left:{title:"Loaded context",body:"User goal, state, docs, permissions"},center:"Model decision engine",right:[{title:"Answer user"},{title:"Search documents"},{title:"Call safe API"},{title:"Ask clarification"},{title:"Stop"}],caption:"The model chooses from a bounded action surface. The application validates and executes."}),`
`,e.jsx(n.p,{children:'That autonomy should be scoped. A production agent should not be "a model that can do anything." It should be "a model that can choose from a small set of safe actions to accomplish a specific job."'}),`
`,e.jsx(n.p,{children:"The smaller the job, the better the agent."}),`
`,e.jsx(n.h2,{id:"the-agent-loop",children:"The agent loop"}),`
`,e.jsx(n.p,{children:"Most agentic systems are variations of the same loop:"}),`
`,e.jsx(r,{steps:["Receive goal","Load context","Choose action","Execute action","Record result"],decision:"Done?",yes:"return final response",no:"load updated context"}),`
`,e.jsx(n.p,{children:"Each step has a different owner. That is the part many diagrams hide."}),`
`,e.jsxs(n.table,{children:[e.jsx(n.thead,{children:e.jsxs(n.tr,{children:[e.jsx(n.th,{children:"Step"}),e.jsx(n.th,{children:"Model owns"}),e.jsx(n.th,{children:"Application owns"})]})}),e.jsxs(n.tbody,{children:[e.jsxs(n.tr,{children:[e.jsx(n.td,{children:"Load context"}),e.jsx(n.td,{children:"Nothing directly"}),e.jsx(n.td,{children:"Fetch state, documents, permissions"})]}),e.jsxs(n.tr,{children:[e.jsx(n.td,{children:"Choose action"}),e.jsx(n.td,{children:"Pick from allowed actions"}),e.jsx(n.td,{children:"Define the allowed actions"})]}),e.jsxs(n.tr,{children:[e.jsx(n.td,{children:"Execute action"}),e.jsx(n.td,{children:"Request a tool call"}),e.jsx(n.td,{children:"Validate, authorize, run, retry"})]}),e.jsxs(n.tr,{children:[e.jsx(n.td,{children:"Record result"}),e.jsx(n.td,{children:"Interpret result"}),e.jsx(n.td,{children:"Persist logs and durable state"})]}),e.jsxs(n.tr,{children:[e.jsx(n.td,{children:"Stop or continue"}),e.jsx(n.td,{children:"Decide if enough evidence exists"}),e.jsx(n.td,{children:"Enforce budgets and loop limits"})]})]})]}),`
`,e.jsx(n.p,{children:'The important phrase is "the application executes." The model should decide from allowed options, but your software should own execution, permissions, retries, timeouts, and state transitions.'}),`
`,e.jsx(n.p,{children:"A good agent loop feels boring in code. That is a compliment."}),`
`,e.jsx(n.h2,{id:"tools",children:"Tools"}),`
`,e.jsx(n.p,{children:"Tools are how agents touch the outside world."}),`
`,e.jsx(n.p,{children:"A tool can be simple:"}),`
`,e.jsx(n.pre,{children:e.jsx(n.code,{className:"language-text",children:`search_documents(query)
`})}),`
`,e.jsx(n.p,{children:"Or operational:"}),`
`,e.jsx(n.pre,{children:e.jsx(n.code,{className:"language-text",children:`create_ticket(title, severity, owner)
`})}),`
`,e.jsx(n.p,{children:"Or highly domain-specific:"}),`
`,e.jsx(n.pre,{children:e.jsx(n.code,{className:"language-text",children:`get_control_applicability(controlId, marketplace)
`})}),`
`,e.jsx(n.p,{children:"The model does not call these functions directly. It asks to call them by producing structured arguments. Your application validates those arguments, checks permissions, executes the tool, and returns the result."}),`
`,e.jsx(n.p,{children:"This matters because tool calling is where agentic systems become real software. Without tools, an agent can only talk. With tools, it can inspect state and take action."}),`
`,e.jsx(n.p,{children:"That is useful. It is also dangerous."}),`
`,e.jsx(n.p,{children:"For production systems, every tool needs:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsxs(n.li,{children:[e.jsx(n.strong,{children:"A narrow purpose."})," One tool should do one job."]}),`
`,e.jsxs(n.li,{children:[e.jsx(n.strong,{children:"A typed input schema."})," The model should not invent request shapes."]}),`
`,e.jsxs(n.li,{children:[e.jsx(n.strong,{children:"Permission checks."})," The user may be allowed to read something but not mutate it."]}),`
`,e.jsxs(n.li,{children:[e.jsx(n.strong,{children:"Audit logs."})," You should know who triggered the tool, with what input, and what happened."]}),`
`,e.jsxs(n.li,{children:[e.jsx(n.strong,{children:"Idempotency."})," Retried tool calls should not create duplicate side effects."]}),`
`,e.jsxs(n.li,{children:[e.jsx(n.strong,{children:"Clear failure behavior."})," The agent should know whether to retry, ask for clarification, or stop."]}),`
`]}),`
`,e.jsx(n.p,{children:"If this sounds like normal backend engineering, that is the point. Agents do not remove backend discipline. They raise the cost of not having it."}),`
`,e.jsx(n.h2,{id:"mcp-servers",children:"MCP servers"}),`
`,e.jsxs(n.p,{children:["MCP stands for ",e.jsx(n.strong,{children:"Model Context Protocol"}),". The easiest way to think about it:"]}),`
`,e.jsx(n.p,{children:e.jsx(n.strong,{children:"MCP is a standard way for AI applications to connect to external tools and context."})}),`
`,e.jsx(n.p,{children:"Instead of every AI app inventing its own custom integration format, an MCP server exposes capabilities through a shared protocol. An AI client can connect to that server and discover what it provides."}),`
`,e.jsx(n.p,{children:"MCP servers commonly expose three kinds of things:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsxs(n.li,{children:[e.jsx(n.strong,{children:"Tools:"})," actions the model can ask to run, such as querying a database or calling an API."]}),`
`,e.jsxs(n.li,{children:[e.jsx(n.strong,{children:"Resources:"})," context the model can read, such as files, documents, database records, or generated reports."]}),`
`,e.jsxs(n.li,{children:[e.jsx(n.strong,{children:"Prompts:"}),' reusable task templates, such as "summarize this incident" or "prepare this code review."']}),`
`]}),`
`,e.jsx(n.p,{children:"The key idea is separation. The agent client handles the conversation and model calls. The MCP server owns access to a specific system."}),`
`,e.jsx(n.p,{children:"For example:"}),`
`,e.jsx(o,{left:{title:"Agent client",body:"Conversation and model calls"},center:"MCP protocol",right:[{title:"GitHub server",body:"PRs, issues, branches"},{title:"Docs server",body:"Runbooks, specs, internal docs"},{title:"Deploy server",body:"Rollout status and service health"}]}),`
`,e.jsx(n.p,{children:"Each server exposes a clean contract. The agent does not need hardcoded knowledge of every backend API."}),`
`,e.jsx(n.p,{children:"The mistake is treating MCP as magic. MCP does not make tools safe by itself. A dangerous tool exposed through MCP is still dangerous. You still need auth, allow-lists, confirmation flows, logging, rate limits, and output validation."}),`
`,e.jsx(n.p,{children:"MCP is the connector standard. It is not the safety model."}),`
`,e.jsx(n.h2,{id:"streaming-responses",children:"Streaming responses"}),`
`,e.jsx(n.p,{children:"Streaming means the system sends partial output while the agent is still working."}),`
`,e.jsx(n.p,{children:"For simple chat, streaming looks like text appearing word by word. In agentic systems, streaming is more useful than that. It can show the shape of the work as it happens."}),`
`,e.jsx(n.p,{children:"A good streamed agent response might include:"}),`
`,e.jsx(d,{leftTitle:"Client UI",rightTitle:"Agent runtime",events:[{side:"left",label:"submit question"},{side:"right",label:"status.reading"},{side:"right",label:"tool.started(search)"},{side:"right",label:"tool.completed(12 hits)"},{side:"right",label:"text.delta"},{side:"right",label:"citation.added"},{side:"right",label:"done"}]}),`
`,e.jsx(n.p,{children:"Streaming is not only a UX improvement. It is also an observability surface."}),`
`,e.jsx(n.p,{children:"Users trust a system more when they can see progress. Engineers debug a system faster when intermediate events are visible. Product teams can design better experiences when tool calls, retrieval steps, and completion events are explicit."}),`
`,e.jsx(n.p,{children:"The engineering rule: stream events, not just tokens."}),`
`,e.jsx(n.p,{children:"Token streaming says:"}),`
`,e.jsx(n.pre,{children:e.jsx(n.code,{className:"language-text",children:`"The answer is..."
`})}),`
`,e.jsx(n.p,{children:"Event streaming says:"}),`
`,e.jsx(n.pre,{children:e.jsx(n.code,{className:"language-text",children:`{ type: "tool.started", name: "searchControls" }
{ type: "tool.completed", resultCount: 12 }
{ type: "text.delta", text: "The answer is..." }
{ type: "citation.added", source: "policy-doc-17" }
`})}),`
`,e.jsx(n.p,{children:"That event stream can drive a UI, logs, traces, and analytics. It also lets you separate what the model is saying from what the system is doing."}),`
`,e.jsx(n.h2,{id:"agentic-libraries",children:"Agentic libraries"}),`
`,e.jsx(n.p,{children:"Agentic libraries are developer frameworks for building the loop."}),`
`,e.jsx(n.p,{children:"Examples include Strands Agents, LangGraph, CrewAI, LlamaIndex, Semantic Kernel, and the OpenAI Agents SDK. The names change quickly, but the jobs are similar."}),`
`,e.jsx(n.p,{children:"Most agentic libraries help with some combination of:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Defining tools"}),`
`,e.jsx(n.li,{children:"Calling models"}),`
`,e.jsx(n.li,{children:"Maintaining conversation or state"}),`
`,e.jsx(n.li,{children:"Routing between agents"}),`
`,e.jsx(n.li,{children:"Streaming events"}),`
`,e.jsx(n.li,{children:"Handling structured outputs"}),`
`,e.jsx(n.li,{children:"Building multi-step graphs"}),`
`,e.jsx(n.li,{children:"Integrating memory or retrieval"}),`
`]}),`
`,e.jsx(n.p,{children:"The important thing is to know what the library owns and what your application owns."}),`
`,e.jsx(n.p,{children:"A library can help you wire an agent. It should not own your product semantics."}),`
`,e.jsx(n.p,{children:"Your application should still own:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Authorization"}),`
`,e.jsx(n.li,{children:"Business rules"}),`
`,e.jsx(n.li,{children:"Durable state"}),`
`,e.jsx(n.li,{children:"Audit logs"}),`
`,e.jsx(n.li,{children:"Data contracts"}),`
`,e.jsx(n.li,{children:"Evaluation criteria"}),`
`,e.jsx(n.li,{children:"Deployment and rollback"}),`
`,e.jsx(n.li,{children:"User-visible failure behavior"}),`
`]}),`
`,e.jsx(n.p,{children:"The best agent frameworks make the loop easier to express without hiding the loop from you."}),`
`,e.jsx(n.p,{children:"If a framework makes it hard to see what happened, hard to test a step, or hard to bound tool access, it is probably optimizing for demos instead of production."}),`
`,e.jsx(n.h2,{id:"runtime-infrastructure",children:"Runtime infrastructure"}),`
`,e.jsx(n.p,{children:"Local agents are easy. Production agents are not."}),`
`,e.jsx(n.p,{children:"Once an agent leaves your laptop, you need runtime infrastructure:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Where does the agent code run?"}),`
`,e.jsx(n.li,{children:"How are sessions isolated?"}),`
`,e.jsx(n.li,{children:"How long can a task run?"}),`
`,e.jsx(n.li,{children:"How do you stream partial results?"}),`
`,e.jsx(n.li,{children:"How are tool credentials managed?"}),`
`,e.jsx(n.li,{children:"How do you observe tool calls and model calls?"}),`
`,e.jsx(n.li,{children:"How do you roll out a new version?"}),`
`,e.jsx(n.li,{children:"How do you stop one user's context from leaking into another user's session?"}),`
`]}),`
`,e.jsxs(n.p,{children:["That is the layer services like ",e.jsx(n.strong,{children:"Amazon Bedrock AgentCore Runtime"})," are trying to address."]}),`
`,e.jsx(n.p,{children:"In simple terms, AgentCore Runtime is a managed place to host agent or tool code. It handles concerns like session management, isolation, scaling, streaming, long-running work, protocol support, and observability so teams do not have to assemble all of that from scratch."}),`
`,e.jsx(n.p,{children:"The high-level contract is useful:"}),`
`,e.jsx(i,{groups:[{title:"Developer",items:["Writes agent code","Packages deployment"]},{title:"Runtime",items:["Session isolation","Streaming responses","Long-running tasks"]},{title:"Operations",items:["Observability","Versioned rollout","Rollback path"]}],caption:"A runtime gives the agent a managed place to execute. It does not make the agent good by itself."}),`
`,e.jsx(n.p,{children:"For enterprise agents, this runtime layer matters. Stateful agent workloads are not exactly like stateless HTTP handlers. They may need to preserve session context, perform multi-step work, call external tools, stream progress, and run longer than a typical request-response cycle."}),`
`,e.jsx(n.p,{children:"The runtime does not make the agent good. It gives the agent a safer place to run."}),`
`,e.jsx(n.h2,{id:"memory-context-and-state",children:"Memory, context, and state"}),`
`,e.jsx(n.p,{children:"People use these words interchangeably, but they are different."}),`
`,e.jsx(n.h3,{id:"context",children:"Context"}),`
`,e.jsx(n.p,{children:"Context is what the model sees right now. It includes the user request, system instructions, retrieved documents, tool outputs, and any prior messages included in the prompt."}),`
`,e.jsx(n.p,{children:"Context is temporary. It is the model's working set."}),`
`,e.jsx(n.h3,{id:"memory",children:"Memory"}),`
`,e.jsx(n.p,{children:"Memory is information saved across turns or sessions. It might include user preferences, facts the user asked the system to remember, or summaries of prior work."}),`
`,e.jsx(n.p,{children:"Memory should be intentional. Saving everything is not memory. It is clutter with privacy risk."}),`
`,e.jsx(n.h3,{id:"state",children:"State"}),`
`,e.jsx(n.p,{children:"State is the durable truth your application owns. A document draft, workflow status, ticket ID, approval decision, retrieved source version, or audit log entry is state."}),`
`,e.jsx(n.p,{children:"State should be queryable, versioned when needed, and controlled by your application."}),`
`,e.jsx(n.p,{children:"The best production pattern is:"}),`
`,e.jsx(i,{groups:[{title:"Context",items:["What the model sees now","Prompt","Retrieved docs","Tool outputs"]},{title:"State",items:["What survives the turn","Drafts","Workflow status","Audit logs"]},{title:"Memory",items:["What may be recalled later","Explicit","Scoped","Permissioned"]}]}),`
`,e.jsx(n.p,{children:"Many agent failures come from confusing these. A chat transcript is not a database. A model's hidden reasoning is not an audit trail. A summary of prior turns is not the same as durable state."}),`
`,e.jsx(n.h2,{id:"planning-and-multi-agent-systems",children:"Planning and multi-agent systems"}),`
`,e.jsx(n.p,{children:"Some agents plan before they act. Some systems split work across multiple agents."}),`
`,e.jsx(n.p,{children:"For example:"}),`
`,e.jsx(s,{nodes:["Planner","Researcher","Drafter","Critic","Refiner"],caption:"The value is separation of concerns, not simply having more agents."}),`
`,e.jsx(n.p,{children:"This can be useful when the job has separable responsibilities. A planner can create an outline. A researcher can gather evidence. A drafter can produce text. A critic can check the output against a rubric. A refiner can apply feedback."}),`
`,e.jsx(n.p,{children:'The benefit is not that "more agents equals more intelligence." The benefit is separation of concerns.'}),`
`,e.jsx(n.p,{children:"Each agent should have:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"A narrow role"}),`
`,e.jsx(n.li,{children:"A clear input schema"}),`
`,e.jsx(n.li,{children:"A clear output schema"}),`
`,e.jsx(n.li,{children:"A quality bar"}),`
`,e.jsx(n.li,{children:"A reason to exist"}),`
`]}),`
`,e.jsx(n.p,{children:"If two agents are both vague generalists, you probably do not need both. You need a better workflow."}),`
`,e.jsx(n.h2,{id:"guardrails",children:"Guardrails"}),`
`,e.jsx(n.p,{children:"Guardrails are constraints around what the system can do."}),`
`,e.jsx(n.p,{children:"Some guardrails are model-facing:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Instructions"}),`
`,e.jsx(n.li,{children:"Output schemas"}),`
`,e.jsx(n.li,{children:"Refusal rules"}),`
`,e.jsx(n.li,{children:"Citation requirements"}),`
`]}),`
`,e.jsx(n.p,{children:"Some guardrails are application-facing:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Tool allow-lists"}),`
`,e.jsx(n.li,{children:"Auth checks"}),`
`,e.jsx(n.li,{children:"Human approval steps"}),`
`,e.jsx(n.li,{children:"Rate limits"}),`
`,e.jsx(n.li,{children:"Transaction boundaries"}),`
`,e.jsx(n.li,{children:"Retry policies"}),`
`,e.jsx(n.li,{children:"Data-loss prevention checks"}),`
`]}),`
`,e.jsx(n.p,{children:"The application-facing guardrails are usually more important."}),`
`,e.jsx(n.p,{children:'A prompt that says "do not call dangerous tools" is weaker than an application that does not expose dangerous tools. A prompt that says "cite your sources" is weaker than a renderer that refuses to display uncited claims.'}),`
`,e.jsx(n.p,{children:"The strongest systems make the correct behavior the easiest behavior."}),`
`,e.jsx(n.h2,{id:"evaluation",children:"Evaluation"}),`
`,e.jsx(n.p,{children:"You cannot ship serious agents by clicking around the UI and seeing if they feel good."}),`
`,e.jsx(n.p,{children:"Agent evaluation needs test sets:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Known-good questions and answers"}),`
`,e.jsx(n.li,{children:"Tool-call expectations"}),`
`,e.jsx(n.li,{children:"Retrieval recall checks"}),`
`,e.jsx(n.li,{children:"Citation correctness checks"}),`
`,e.jsx(n.li,{children:"Regression tests for prompts"}),`
`,e.jsx(n.li,{children:"Latency and cost budgets"}),`
`,e.jsx(n.li,{children:"Human review for judgment-heavy cases"}),`
`]}),`
`,e.jsx(n.p,{children:"The eval should match the job."}),`
`,e.jsx(n.p,{children:"For a compliance Q&A agent, citation correctness matters more than charm. For a coding agent, patch correctness matters more than explanation quality. For a customer support agent, policy compliance and escalation behavior may matter more than answer length."}),`
`,e.jsx(n.p,{children:"Good evals turn agent quality from a vibe into an engineering conversation."}),`
`,e.jsx(n.h2,{id:"a-production-checklist",children:"A production checklist"}),`
`,e.jsx(n.p,{children:"If I were reviewing an agentic system design, I would ask these questions first:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"What job is the agent responsible for?"}),`
`,e.jsx(n.li,{children:"Why does this need agency instead of a fixed workflow?"}),`
`,e.jsx(n.li,{children:"What tools can it call?"}),`
`,e.jsx(n.li,{children:"Which tools can mutate state?"}),`
`,e.jsx(n.li,{children:"Where is durable state stored?"}),`
`,e.jsx(n.li,{children:"What is the session boundary?"}),`
`,e.jsx(n.li,{children:"What does the user see while the agent is working?"}),`
`,e.jsx(n.li,{children:"Can we replay what happened?"}),`
`,e.jsx(n.li,{children:"What happens when retrieval finds nothing?"}),`
`,e.jsx(n.li,{children:"What happens when the model produces invalid output?"}),`
`,e.jsx(n.li,{children:"What is the latency budget?"}),`
`,e.jsx(n.li,{children:"What is the cost budget?"}),`
`,e.jsx(n.li,{children:"What is the eval set?"}),`
`,e.jsx(n.li,{children:"Which failure modes require human approval?"}),`
`]}),`
`,e.jsx(n.p,{children:"If those answers are vague, the system is probably not ready."}),`
`,e.jsx(n.h2,{id:"the-simplest-mental-model",children:"The simplest mental model"}),`
`,e.jsx(n.p,{children:"Here is the model I keep coming back to:"}),`
`,e.jsx(i,{groups:[{title:"Reasoning",items:["Model","Loop"]},{title:"Action surface",items:["Tools","State","Guardrails"]},{title:"Operation",items:["Runtime","Evals","Telemetry"]}]}),`
`,e.jsx(n.p,{children:"Leave out the model and nothing reasons."}),`
`,e.jsx(n.p,{children:"Leave out the loop and nothing is agentic."}),`
`,e.jsx(n.p,{children:"Leave out tools and nothing happens outside the chat box."}),`
`,e.jsx(n.p,{children:"Leave out state and nothing is durable."}),`
`,e.jsx(n.p,{children:"Leave out guardrails and the system is unsafe."}),`
`,e.jsx(n.p,{children:"Leave out runtime and the system is hard to operate."}),`
`,e.jsx(n.p,{children:"Leave out evals and you do not know whether it works."}),`
`,e.jsx(n.p,{children:"The model is the exciting part. The rest is what makes it shippable."}),`
`,e.jsx(n.h2,{id:"further-reading",children:"Further reading"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:e.jsx(n.a,{href:"https://modelcontextprotocol.io/docs/getting-started/intro",children:"Model Context Protocol: introduction"})}),`
`,e.jsx(n.li,{children:e.jsx(n.a,{href:"https://modelcontextprotocol.io/docs/learn/server-concepts",children:"Model Context Protocol: server concepts"})}),`
`,e.jsx(n.li,{children:e.jsx(n.a,{href:"https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/agents-tools-runtime.html",children:"Amazon Bedrock AgentCore Runtime"})}),`
`,e.jsx(n.li,{children:e.jsx(n.a,{href:"https://strandsagents.com/docs/user-guide/sdk/streaming/events/",children:"Strands Agents SDK: streaming events"})}),`
`]})]})}function g(t={}){const{wrapper:n}={...l(),...t.components};return n?e.jsx(n,{...t,children:e.jsx(a,{...t})}):a(t)}export{g as default,x as frontmatter};
