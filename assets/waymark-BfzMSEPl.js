import{j as e}from"./react-CczJLiP0.js";import{F as l,L as d}from"./MdxDiagrams-B3ZFwd8l.js";import{u as o}from"./index-CHRc1qsP.js";import"./useScrollRegion-Ck8UyjR3.js";import"./index-B_FOJjU3.js";const g={title:"Waymark",slug:"waymark",description:"A local-first AI memory CLI for personal agents: capture notes, import documents, track decisions, ask grounded questions with citations, and publish as a real Python tool on PyPI.",kind:"personal",link:"https://github.com/shusingh/waymark",repo:"https://github.com/shusingh/waymark",liveUrl:"https://shusingh.github.io/waymark/",pypiUrl:"https://pypi.org/project/waymark-memory/",tags:["AI","Agents","Python","CLI","SQLite","Retrieval","Local AI","PyPI"],year:2026,status:"released",featured:!0,order:0,stat:{number:"AI memory",label:"published on PyPI"},diagram:{nodes:["capture","local AI memory","agent-ready context"],caption:"Manual capture and explicit imports write to local SQLite; retrieval gives AI agents grounded context with citations."}};function r(n){const t={code:"code",h2:"h2",li:"li",p:"p",pre:"pre",strong:"strong",ul:"ul",...o(),...n.components},{MdxA:s,MdxImg:a}=t;return s||i("MdxA"),a||i("MdxImg"),e.jsxs(e.Fragment,{children:[e.jsx(t.h2,{id:"system-intent",children:"System intent"}),`
`,e.jsx(t.p,{children:`Waymark is a local-first AI memory CLI for personal agents. It captures messy
thoughts, imports explicit files, tracks decisions, saves reflections, and
answers questions over the user's own context with visible sources.`}),`
`,`
`,e.jsx(t.p,{children:`The product constraint is privacy. Personal memory is not a casual data stream.
Waymark stores data locally in SQLite, makes AI optional, and avoids background
folder scans or hidden indexing jobs.`}),`
`,e.jsxs(t.p,{children:[`It is designed as an agentic memory layer:
useful to a human in the terminal today, and structured enough to become
grounded context for local AI agents later. The CLI can be installed from PyPI
as `,e.jsx(t.code,{children:"waymark-memory"}),", while the command users run stays simple:"]}),`
`,e.jsx(t.pre,{children:e.jsx(t.code,{className:"language-bash",children:`waymark
`})}),`
`,e.jsx(l,{nodes:["capture","timeline","ask with sources","reflect","review decisions"],caption:"The core loop is intentionally small: save the memory, find it again, ask grounded questions, and review what changed over time."}),`
`,e.jsx(t.h2,{id:"requirements",children:"Requirements"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsx(t.li,{children:"Work offline for manual capture, timeline review, decisions, and backups."}),`
`,e.jsx(t.li,{children:"Store user data in a local SQLite database, not a hosted service."}),`
`,e.jsx(t.li,{children:"Make file imports explicit and preview-first."}),`
`,e.jsx(t.li,{children:"Answer questions only from saved memories and imported sources."}),`
`,e.jsx(t.li,{children:"Keep AI optional through local Ollama integration."}),`
`,e.jsx(t.li,{children:"Shape memory into retrieval-ready context for future AI agent workflows."}),`
`,e.jsx(t.li,{children:`Package the tool like real software: docs, tests, releases, GitHub artifacts,
and PyPI publishing.`}),`
`]}),`
`,e.jsx(t.h2,{id:"high-level-design",children:"High-level design"}),`
`,e.jsxs("figure",{"data-wide":!0,children:[e.jsx(s,{href:"/diagrams/waymark-architecture.webp",target:"_blank",rel:"noopener",children:e.jsx(a,{src:"/diagrams/waymark-architecture.webp",width:"1120",height:"824",loading:"lazy",decoding:"async",alt:"Waymark architecture on your machine. The Typer CLI and Textual TUI write through one memory model into local SQLite; explicit imports write after a preview; Ask with sources retrieves from SQLite and optionally asks a local Ollama model; SQLite exports backup bundles; local AI agents are a planned consumer of grounded context."})}),e.jsx("figcaption",{children:"Fig. 1. The CLI and TUI are thin surfaces over the same local memory model, so interactive and scripted workflows stay consistent."})]}),`
`,e.jsx(t.p,{children:`The project is a Python CLI/TUI built around a local data model. Typer owns the
command surface, Textual provides the guided terminal app, and SQLite is the
source of truth for entries, tags, sources, reflections, decisions, and backup
metadata.`}),`
`,e.jsx(t.p,{children:`The important boundary is between memory and generation. Waymark can draft a
structured card or use local embeddings, but the durable record is still the
user-owned memory entry. Generated summaries and agent answers are not allowed
to become ungrounded narrative. They need saved sources.`}),`
`,e.jsx(t.h2,{id:"design-decisions",children:"Design decisions"}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Local-first by default."}),` The default storage model is a local Waymark home
directory. The tool does not require a hosted account to be useful.`]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Explicit import over ambient indexing."}),` Files and folders are never scanned
automatically. Folder import is preview-first, bounded, resumable, and visible
about duplicates or skipped files.`]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"SQLite as the product spine."}),` The database is not an implementation detail.
It is what makes the memory trail inspectable, portable, and testable.`]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Citations before fluency."})," ",e.jsx(t.code,{children:"waymark ask"}),` is designed to retrieve relevant
saved memories and show sources. If nothing matches, the correct behavior is to
say so rather than fill the gap.`]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Agent-ready memory, not agent hype."}),` The tool does not pretend to be an
autonomous assistant. It builds the substrate an AI agent needs first: durable
state, explicit sources, retrieval, citations, and user-owned context.`]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Release discipline matters."}),` The project ships with strict typing, test
coverage, package smoke tests, docs builds, GitHub Releases, and Trusted
Publishing to PyPI. That release machinery is part of the product quality, not
an afterthought.`]}),`
`,e.jsx(t.h2,{id:"publishing-path",children:"Publishing path"}),`
`,e.jsxs(t.p,{children:[`The public release exposed a surprisingly useful packaging lesson: the PyPI
package name and the command name do not have to match. The `,e.jsx(t.code,{children:"waymark"}),` name was
already taken on PyPI, so the distribution publishes as `,e.jsx(t.code,{children:"waymark-memory"}),` while
the installed command remains `,e.jsx(t.code,{children:"waymark"}),"."]}),`
`,e.jsx(d,{steps:["build wheel and sdist","check metadata","install in a fresh env","publish from trusted GitHub tag"],decision:"Smoke test passes?",yes:"ship to GitHub Releases and PyPI",no:"fix before users see it",caption:"The release workflow tests the artifact users actually install, not only the source checkout."}),`
`,e.jsx(t.p,{children:`The final publish used PyPI Trusted Publishing instead of a long-lived token.
That keeps credentials out of the repository and ties the upload to a specific
GitHub workflow, repository, tag, and environment.`}),`
`,e.jsx(t.h2,{id:"what-i-would-improve",children:"What I would improve"}),`
`,`
`,e.jsx(t.p,{children:`The next phase is a better retrieval layer for personal AI agents: tighter
semantic search, clearer source ranking, and stronger review flows for memories
that came from imported documents.`}),`
`,e.jsx(t.p,{children:`I would also like the TUI to become the main
daily surface rather than a wrapper around commands, with richer keyboard-first
workflows for capture, decision review, and weekly reflection.`})]})}function y(n={}){const{wrapper:t}={...o(),...n.components};return t?e.jsx(t,{...n,children:e.jsx(r,{...n})}):r(n)}function i(n,t){throw new Error("Expected component `"+n+"` to be defined: you likely forgot to import, pass, or provide it.")}export{y as default,g as frontmatter};
