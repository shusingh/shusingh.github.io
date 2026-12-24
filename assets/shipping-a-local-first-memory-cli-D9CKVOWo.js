import{j as e}from"./react-CczJLiP0.js";import{F as r,a,C as o,L as l}from"./MdxDiagrams-B3ZFwd8l.js";import{u as i}from"./index-CHRc1qsP.js";import"./useScrollRegion-Ck8UyjR3.js";import"./index-B_FOJjU3.js";const u={title:"Shipping a local-first AI memory CLI",date:"2026-06-01",slug:"shipping-a-local-first-memory-cli",excerpt:"What Waymark taught me about building AI memory for personal agents: privacy is an architecture constraint, memory needs a data model, citations beat fluency, and release engineering is part of product trust.",readTime:"9 min read",liveUrl:"https://shusingh.github.io/waymark/",pypiUrl:"https://pypi.org/project/waymark-memory/",repo:"https://github.com/shusingh/waymark",tags:["local-first","cli","ai","agents","retrieval","product-engineering"]};function s(n){const t={code:"code",h2:"h2",li:"li",p:"p",pre:"pre",ul:"ul",...i(),...n.components};return e.jsxs(e.Fragment,{children:[e.jsx(t.p,{children:"Personal AI tools are easy to over-imagine."}),`
`,e.jsx(t.p,{children:`The tempting version is ambient and magical. It watches everything, remembers
everything, summarizes everything, and promises that nothing important will ever
be forgotten again.`}),`
`,e.jsx(t.p,{children:"I do not think that is the right starting point."}),`
`,e.jsx(t.p,{children:`For a personal memory tool, trust is not a feature you bolt on later. It is the
architecture. The system has to be boring in the places where the user's life is
sensitive: where data is stored, when files are read, which sources support an
answer, and whether model output is treated as fact.`}),`
`,e.jsxs(t.p,{children:[`That is the design lesson behind Waymark, a local-first AI memory CLI I shipped
as a Python package and published to PyPI as `,e.jsx(t.code,{children:"waymark-memory"}),"."]}),`
`,e.jsx(t.h2,{id:"the-product-shape",children:"The product shape"}),`
`,e.jsx(t.p,{children:"Waymark's AI memory loop is small on purpose:"}),`
`,e.jsx(r,{nodes:["capture","timeline","ask with sources","reflect","review decisions"],caption:"The loop is not ambient surveillance. It is explicit capture, grounded recall, and periodic review."}),`
`,e.jsx(t.p,{children:`The user captures a memory, imports an explicit file, records a decision, or
runs a reflection. Later, they can ask a question over that saved context. The
answer has to cite saved memories or imported sources.`}),`
`,e.jsx(t.p,{children:"That sounds modest. It is also the point."}),`
`,e.jsx(t.p,{children:`A memory tool does not become trustworthy by sounding human. It becomes
trustworthy when the user understands what it saw, what it saved, where it
stored the data, and why it answered the way it did.`}),`
`,e.jsx(t.p,{children:`That also makes it useful for agentic systems. Before an AI agent can act
reliably on a person's behalf, it needs durable memory, source boundaries,
retrieval behavior, and a clear refusal path when evidence is missing.`}),`
`,e.jsx(t.h2,{id:"privacy-as-an-architecture-constraint",children:"Privacy as an architecture constraint"}),`
`,e.jsx(t.p,{children:"The first design decision was local storage."}),`
`,e.jsx(t.p,{children:`Waymark uses a local SQLite database under a user-owned Waymark home directory.
Manual capture, timeline review, decisions, reflections, backups, and restore
work without a hosted service.`}),`
`,e.jsx(a,{groups:[{title:"Local state",items:["SQLite database","entries","sources","decisions"]},{title:"Explicit actions",items:["capture","import file","preview folder","backup"]},{title:"Optional AI",items:["Ollama detection","local embeddings","drafts only"]}],caption:"The local database is the product boundary; AI can help structure or retrieve, but it does not own the memory."}),`
`,e.jsx(t.p,{children:`That changes the product posture. There is no default cloud account. There is
no silent upload path. There is no background folder scan. If a folder import
exists, it has to be explicit, preview-first, bounded, and honest about skipped
or duplicate files.`}),`
`,e.jsx(t.p,{children:'This is slower than "just index everything."'}),`
`,e.jsx(t.p,{children:"It is also more respectful."}),`
`,e.jsx(t.h2,{id:"memory-needs-a-data-model",children:"Memory needs a data model"}),`
`,e.jsx(t.p,{children:"One mistake in AI products is treating chat history as memory."}),`
`,e.jsx(t.p,{children:`Chat history is context. It is not a durable model of a life, a project, a
decision, or a source. If the only way to understand the past is to reread a
transcript and hope the model infers the right thing, the system is fragile.`}),`
`,e.jsx(t.p,{children:"Waymark uses a more ordinary shape:"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsx(t.li,{children:"entries for saved memories"}),`
`,e.jsx(t.li,{children:"tags for lightweight organization"}),`
`,e.jsx(t.li,{children:"sources for imported documents"}),`
`,e.jsx(t.li,{children:"reflections for periodic summaries"}),`
`,e.jsx(t.li,{children:"decisions for choices and later outcomes"}),`
`,e.jsx(t.li,{children:"backup bundles for portability"}),`
`]}),`
`,e.jsx(t.p,{children:"This is not glamorous. It is load-bearing."}),`
`,e.jsx(t.p,{children:"The schema gives the product stable questions to answer:"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsx(t.li,{children:"What was captured?"}),`
`,e.jsx(t.li,{children:"Where did it come from?"}),`
`,e.jsx(t.li,{children:"Which memories informed this decision?"}),`
`,e.jsx(t.li,{children:"Which imported file supports this answer?"}),`
`,e.jsx(t.li,{children:"What changed since the last reflection?"}),`
`]}),`
`,e.jsx(t.p,{children:`Those questions are hard to answer cleanly if "memory" is only a pile of prompt
text.`}),`
`,e.jsx(t.h2,{id:"agents-need-grounded-memory",children:"Agents need grounded memory"}),`
`,e.jsx(t.p,{children:`The current agent conversation is full of tools, planners, MCP servers, and
automation loops. Those pieces matter, but memory is often treated as a vague
feature: the agent remembers things because the chat is long, or because a
vector store has some chunks in it.`}),`
`,e.jsx(t.p,{children:"That is not enough."}),`
`,e.jsx(t.p,{children:"An agentic memory layer should answer product questions before model questions:"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsx(t.li,{children:"What did the user explicitly save?"}),`
`,e.jsx(t.li,{children:"Which source supports this claim?"}),`
`,e.jsx(t.li,{children:"Was this imported from a document or captured manually?"}),`
`,e.jsx(t.li,{children:"Which decision did this memory influence?"}),`
`,e.jsx(t.li,{children:"Can the user delete, export, or back up the record?"}),`
`]}),`
`,e.jsx(t.p,{children:`Waymark is intentionally not an autonomous agent yet. It is the grounded memory
substrate an agent would need: local state, explicit import, retrieval, citations,
and user-owned context.`}),`
`,e.jsx(t.h2,{id:"citations-beat-fluency",children:"Citations beat fluency"}),`
`,e.jsxs(t.p,{children:["The most important behavior in ",e.jsx(t.code,{children:"waymark ask"}),` is not the phrasing of the answer.
It is the refusal to invent context.`]}),`
`,e.jsx(o,{left:{eyebrow:"Weak memory tool",title:"Sounds right",items:["Searches vaguely","Answers fluently","Hides uncertainty"]},right:{eyebrow:"Trustworthy memory tool",title:"Shows its work",items:["Retrieves saved entries","Cites sources","Says when nothing matches"]},caption:"For personal memory, unsupported confidence is worse than a quiet miss."}),`
`,e.jsx(t.p,{children:`This is where a local AI memory product differs from a general chatbot. The
user is not asking for generic knowledge. They are asking about their own saved
context. If the system cannot find support, the honest answer is: I do not have
enough saved evidence for that.`}),`
`,e.jsx(t.p,{children:"That constraint makes the product less flashy. It also makes it more useful."}),`
`,e.jsx(t.h2,{id:"the-terminal-is-a-good-first-surface",children:"The terminal is a good first surface"}),`
`,e.jsx(t.p,{children:"Waymark started as a terminal tool because the terminal forces product clarity."}),`
`,e.jsx(t.p,{children:"A command has to have a contract:"}),`
`,e.jsx(t.pre,{children:e.jsx(t.code,{className:"language-bash",children:`waymark capture --type project "Shipped the first import flow today."
waymark timeline
waymark ask "import flow"
waymark reflect --period week
`})}),`
`,e.jsx(t.p,{children:`There is not much room to hide fuzzy behavior behind UI animation. Inputs,
outputs, errors, previews, and confirmation points have to be explicit.`}),`
`,e.jsx(t.p,{children:`The guided Textual interface builds on the same commands and storage model, but
the CLI came first because it made the workflows testable. That mattered when
the project moved from "local AI experiment" to "installable tool."`}),`
`,e.jsx(t.h2,{id:"shipping-changes-the-engineering-bar",children:"Shipping changes the engineering bar"}),`
`,e.jsx(t.p,{children:"Publishing to PyPI was not just distribution work. It changed the quality bar."}),`
`,`
`,e.jsx(t.p,{children:`Before publishing, a project can pass tests and still be awkward to install.
After publishing, the artifact is the product. The wheel has to install cleanly
in a fresh environment.`}),`
`,e.jsx(t.p,{children:`The command has to resolve. The package metadata has to
pass validation. The docs have to show platform-specific commands. Release tags
have to match versions.`}),`
`,e.jsx(l,{steps:["run tests","build package","install fresh wheel","publish from tag"],decision:"Can a new user install it?",yes:"release",no:"fix packaging",caption:"A release workflow should test what users install, not only what developers run from source."}),`
`,e.jsxs(t.p,{children:["One concrete packaging wrinkle: the PyPI name ",e.jsx(t.code,{children:"waymark"}),` was already taken. The
fix was to publish the distribution as `,e.jsx(t.code,{children:"waymark-memory"}),` while keeping the Python
package and console command as `,e.jsx(t.code,{children:"waymark"}),"."]}),`
`,e.jsxs(t.p,{children:[`That required explicit build configuration so the wheel still shipped the
`,e.jsx(t.code,{children:"src/waymark"})," package. Small detail, real release blocker."]}),`
`,e.jsx(t.h2,{id:"what-i-would-do-next",children:"What I would do next"}),`
`,e.jsx(t.p,{children:"The next version should make retrieval better without making privacy worse."}),`
`,`
`,e.jsx(t.p,{children:`That means stronger local embeddings, clearer source ranking, better import
review flows, and a richer TUI for daily use.`}),`
`,e.jsx(t.p,{children:`I want capture, decision review,
and weekly reflection to feel like one coherent workspace instead of a set of
commands the user has to remember. After that, the natural next step is an
agent mode that can reason over the memory store without owning it.`}),`
`,e.jsx(t.p,{children:"The larger lesson is the same one I keep finding in production AI systems:"}),`
`,e.jsx(t.p,{children:"the model is interesting, but the boundaries are the product."}),`
`,e.jsx(t.p,{children:`For Waymark, those boundaries are local storage, explicit import, grounded
answers, portable backups, and release discipline. The result is less magical
than an ambient memory assistant.`}),`
`,e.jsx(t.p,{children:"That is why I trust it more."})]})}function g(n={}){const{wrapper:t}={...i(),...n.components};return t?e.jsx(t,{...n,children:e.jsx(s,{...n})}):s(n)}export{g as default,u as frontmatter};
