import{j as e}from"./react-CczJLiP0.js";import{C as s,F as o,a as t,S as c}from"./MdxDiagrams-D8OO3Qvi.js";import{u as a}from"./index-CHRc1qsP.js";import"./useScrollRegion-DMjCVM-Y.js";import"./index-CCRr-rLn.js";const m={title:"The hidden engineering behind citations in RAG systems",date:"2026-05-23",slug:"hidden-engineering-behind-rag-citations",excerpt:"Citations in RAG systems are not a formatting detail. They are an engineering contract between retrieval, generation, rendering, auditability, and user trust.",readTime:"11 min read",tags:["rag","retrieval","production","ai-infrastructure"]};function r(i){const n={code:"code",h2:"h2",li:"li",p:"p",pre:"pre",strong:"strong",ul:"ul",...a(),...i.components};return e.jsxs(e.Fragment,{children:[e.jsx(n.p,{children:"Most RAG demos treat citations like a UI feature."}),`
`,e.jsx(n.p,{children:"Retrieve a few chunks, ask the model to answer, append sources at the bottom, and call the output grounded. It looks convincing in a notebook. It fails quickly in a production system where users need to know which claim came from which source, whether that source was current, and whether the answer should have been given at all."}),`
`,e.jsx(n.p,{children:"The hard part is not showing a superscript."}),`
`,e.jsx(n.p,{children:"The hard part is building a chain of custody from source document to retrieved evidence to generated claim to rendered answer."}),`
`,e.jsx(n.p,{children:"That chain has to survive ambiguity, bad retrieval, stale indexes, prompt drift, document updates, user permissions, and product UI constraints. If it does not, citations become decoration. Worse, they become fake confidence."}),`
`,e.jsx(n.h2,{id:"a-citation-is-a-contract",children:"A citation is a contract"}),`
`,e.jsx(n.p,{children:'A useful citation says more than "this answer used this document."'}),`
`,e.jsx(n.p,{children:"It says:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Which exact source supported the claim"}),`
`,e.jsx(n.li,{children:"Which version of that source was used"}),`
`,e.jsx(n.li,{children:"Which passage or structured row was retrieved"}),`
`,e.jsx(n.li,{children:"Which generated claim depends on it"}),`
`,e.jsx(n.li,{children:"Whether the claim is directly stated or inferred"}),`
`,e.jsx(n.li,{children:"Whether the user is allowed to see the source"}),`
`,e.jsx(n.li,{children:"Whether the system should answer if support is missing"}),`
`]}),`
`,e.jsx(n.p,{children:"That is a much stronger contract than a source list."}),`
`,e.jsx(s,{left:{eyebrow:"Weak citation",title:"Source list",items:["Sources are appended at the bottom","Claims are not mapped to evidence","Source versions are hidden","Unsupported claims can slip through"]},right:{eyebrow:"Production citation",title:"Claim contract",items:["Each claim has supporting evidence","Source identity and version are stored","Renderer can refuse unsupported claims","Audit trail can reconstruct the answer"]},caption:"The useful unit is not answer to document. It is claim to evidence."}),`
`,e.jsx(n.p,{children:"The claim-to-evidence boundary is where most of the engineering lives."}),`
`,e.jsx(n.h2,{id:"the-shape-of-the-pipeline",children:"The shape of the pipeline"}),`
`,e.jsx(n.p,{children:'A citation-grounded answer has more stages than "retrieve and generate."'}),`
`,e.jsx(o,{nodes:["ingest source","index evidence","retrieve candidates","generate claims","attach citations","render answer","log trace"],caption:"Citations require a pipeline, not a prompt instruction."}),`
`,e.jsx(n.p,{children:"Each stage needs a clear data contract."}),`
`,`
`,e.jsx(n.p,{children:"The ingestion stage needs stable source identifiers. The index needs chunk metadata and source versions. Retrieval needs scores and offsets. Generation needs to know which evidence it may use."}),`
`,e.jsx(n.p,{children:"Citation assembly needs to map claims back to evidence. Rendering needs to make unsupported claims impossible or visibly unsafe. Logging needs to preserve enough context to explain the answer later."}),`
`,e.jsx(n.p,{children:"If any stage treats citation data as optional text, the system loses its grounding story."}),`
`,e.jsx(n.h2,{id:"source-identity-is-not-optional",children:"Source identity is not optional"}),`
`,e.jsx(n.p,{children:"The first mistake is treating a document as a blob."}),`
`,e.jsx(n.p,{children:"In a real system, a source has identity:"}),`
`,e.jsx(n.pre,{children:e.jsx(n.code,{className:"language-text",children:`source_id: policy-retention-2026
source_type: policy_document
version: 17
section_id: 3.2
effective_date: 2026-04-01
permissions: compliance.read
index_version: regulations-v42
`})}),`
`,e.jsx(n.p,{children:"That metadata matters. A citation without source identity cannot answer basic questions:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Was this the current policy when the answer was generated?"}),`
`,e.jsx(n.li,{children:"Did the user have permission to see it?"}),`
`,e.jsx(n.li,{children:"Did the answer use the pre-update or post-update version?"}),`
`,e.jsx(n.li,{children:"Which section should the user inspect?"}),`
`,e.jsx(n.li,{children:"Can we reproduce the answer later?"}),`
`]}),`
`,e.jsx(n.p,{children:"For high-stakes systems, the source metadata is part of the product. It is not indexing garnish."}),`
`,e.jsx(t,{groups:[{title:"Document identity",items:["source id","title","owner","permissions"]},{title:"Version identity",items:["revision","effective date","index version"]},{title:"Passage identity",items:["section id","chunk id","offsets","retrieval score"]}],caption:"A citation should point to a stable evidence object, not just a filename."}),`
`,e.jsx(n.p,{children:"The design goal is boring but powerful: a citation should be dereferenceable."}),`
`,e.jsx(n.p,{children:"If a user clicks it, the system should be able to load the exact source passage the answer depended on, subject to permissions. If an auditor asks about it later, the system should be able to reconstruct what the model saw at the time."}),`
`,e.jsx(n.h2,{id:"chunking-affects-citation-quality",children:"Chunking affects citation quality"}),`
`,e.jsx(n.p,{children:"Chunking is usually discussed as a retrieval problem. It is also a citation problem."}),`
`,e.jsx(n.p,{children:"Bad chunking creates bad citations."}),`
`,e.jsx(n.p,{children:"If chunks are too large, the citation points to a wall of text. The answer may be grounded somewhere inside the chunk, but the user still has to hunt for the relevant sentence. If chunks are too small, the retrieved passage may lose the surrounding condition that changes the meaning."}),`
`,e.jsx(n.p,{children:"For example:"}),`
`,e.jsx(n.pre,{children:e.jsx(n.code,{className:"language-text",children:`Chunk A:
Control 4.2 applies to seller onboarding.

Chunk B:
This requirement excludes sellers operating only in marketplace X.
`})}),`
`,e.jsx(n.p,{children:"If the answer cites only Chunk A, it can be technically grounded and still wrong for the user's case. If it cites both chunks without explaining the condition, the user gets a vague source pile."}),`
`,e.jsx(n.p,{children:"Good citation-oriented chunking preserves enough context to make the cited claim understandable."}),`
`,e.jsx(n.p,{children:"That may mean:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Section-aware chunks instead of fixed token windows"}),`
`,e.jsx(n.li,{children:"Parent document references for neighboring context"}),`
`,e.jsx(n.li,{children:"Stable section IDs that survive document edits"}),`
`,e.jsx(n.li,{children:"Table-row citations for structured data"}),`
`,e.jsx(n.li,{children:"Jurisdiction, product, or policy metadata on every chunk"}),`
`]}),`
`,e.jsx(n.p,{children:"The citation experience is downstream of indexing decisions. You cannot fix every citation problem in the UI."}),`
`,e.jsx(n.h2,{id:"retrieval-score-is-not-evidence",children:"Retrieval score is not evidence"}),`
`,e.jsx(n.p,{children:"A high retrieval score does not mean a passage supports the answer."}),`
`,e.jsx(n.p,{children:"It means the passage was likely relevant to the query according to the retrieval strategy. That is a weaker claim."}),`
`,e.jsx(n.p,{children:"The system still needs to answer a second question:"}),`
`,e.jsx(n.p,{children:e.jsx(n.strong,{children:"Does this evidence support this generated claim?"})}),`
`,e.jsx(n.p,{children:"Those are different checks."}),`
`,e.jsx(s,{left:{eyebrow:"Retrieval relevance",title:"Could be useful",items:["Query and passage are similar","Keyword or vector score is high","Passage belongs to the right domain","May still not support the final claim"]},right:{eyebrow:"Claim support",title:"Actually grounds claim",items:["Claim is entailed by the passage","Conditions and exclusions are preserved","Source version is valid","Unsupported claims are removed or refused"]}}),`
`,e.jsx(n.p,{children:"This is why citation systems often need a grounding step after generation."}),`
`,e.jsx(n.p,{children:"The grounding step can be implemented in different ways:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Ask the model to produce structured claims with evidence IDs"}),`
`,e.jsx(n.li,{children:"Run a verifier that checks claim support against cited passages"}),`
`,e.jsx(n.li,{children:"Require the answer renderer to drop claims without evidence"}),`
`,e.jsx(n.li,{children:"Use an LLM-as-judge rubric for citation correctness"}),`
`,e.jsx(n.li,{children:"Add deterministic checks for source permissions and version freshness"}),`
`]}),`
`,e.jsx(n.p,{children:"The mechanism matters less than the contract: a generated claim should not render as grounded unless the system can point to supporting evidence."}),`
`,e.jsx(n.h2,{id:"claims-should-be-structured-before-they-become-prose",children:"Claims should be structured before they become prose"}),`
`,e.jsx(n.p,{children:"Free-form prose is a difficult place to attach citations."}),`
`,e.jsx(n.p,{children:"The model may write a paragraph with four factual claims, one inference, and one recommendation. If the system only gets back text, it has to reverse-engineer where citations belong."}),`
`,e.jsx(n.p,{children:"A better pattern is to generate structured claims first:"}),`
`,e.jsx(n.pre,{children:e.jsx(n.code,{className:"language-text",children:`claim_id: c-17
text: Control 4.2 applies to seller onboarding in Germany.
supporting_evidence:
  - source_id: applicability-matrix
    version: 12
    row_id: marketplace-DE-control-4.2
support_type: direct
confidence: supported
`})}),`
`,e.jsx(n.p,{children:"Then render prose from those claims."}),`
`,e.jsx(n.p,{children:'This flips the citation problem around. Instead of asking, "where should citations go in this answer?", the system asks, "which supported claims are safe to render?"'}),`
`,e.jsx(n.p,{children:"That gives the application more control:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Unsupported claims can be omitted"}),`
`,e.jsx(n.li,{children:"Low-support claims can be caveated"}),`
`,e.jsx(n.li,{children:"Inferences can be labeled differently from direct facts"}),`
`,e.jsx(n.li,{children:"User-visible citations can link to the right source object"}),`
`,e.jsx(n.li,{children:"Logs can store the claim graph instead of an opaque paragraph"}),`
`]}),`
`,e.jsx(n.p,{children:"The prose becomes a presentation layer over structured evidence."}),`
`,e.jsx(n.h2,{id:"inline-citations-are-product-design",children:"Inline citations are product design"}),`
`,e.jsx(n.p,{children:"A source list at the bottom is better than nothing, but it is not enough for serious workflows."}),`
`,e.jsx(n.p,{children:"Users should not have to map each sentence back to a source manually. If the claim matters, the evidence should be near the claim."}),`
`,e.jsx(t,{groups:[{title:"Answer",items:["claim text","inline citation","confidence language"]},{title:"Citation preview",items:["source title","section","quoted passage summary"]},{title:"Source detail",items:["full passage","version metadata","permissions"]}],caption:"Citation UX should move from claim to preview to source detail without losing context."}),`
`,e.jsx(n.p,{children:"The UI has a trust job:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Show which claim is supported"}),`
`,e.jsx(n.li,{children:"Let the user inspect the evidence quickly"}),`
`,e.jsx(n.li,{children:"Avoid making the source feel like homework"}),`
`,e.jsx(n.li,{children:"Distinguish direct support from weak or inferential support"}),`
`,e.jsx(n.li,{children:"Make refusal and uncertainty legible"}),`
`]}),`
`,e.jsx(n.p,{children:"Citation UX is not a footnote. It is the user's verification path."}),`
`,e.jsx(n.h2,{id:"permission-aware-citations",children:"Permission-aware citations"}),`
`,e.jsx(n.p,{children:"Retrieval must respect permissions before evidence reaches the model."}),`
`,e.jsx(n.p,{children:"Filtering after generation is too late. If the model reasons over a document the user cannot access, the system may leak information even if the final citation is hidden."}),`
`,e.jsx(n.p,{children:"The safer shape:"}),`
`,e.jsx(c,{leftTitle:"Request",rightTitle:"Retrieval system",events:[{side:"left",label:"user asks question"},{side:"right",label:"load user permissions"},{side:"right",label:"filter searchable corpus"},{side:"right",label:"retrieve permitted evidence"},{side:"right",label:"generate from permitted evidence only"},{side:"right",label:"render permitted citations"}],caption:"The model should only see evidence the user is allowed to use."}),`
`,e.jsx(n.p,{children:"This matters especially in enterprise search and compliance systems. Two users may ask the same question and receive different answers because they are allowed to see different documents."}),`
`,e.jsx(n.p,{children:"That is not inconsistency. That is the security model working."}),`
`,e.jsx(n.p,{children:"The trace should capture the permission context used during retrieval. Otherwise, a future debugging session cannot explain why one answer cited a source and another did not."}),`
`,e.jsx(n.h2,{id:"refusal-is-part-of-citation-design",children:"Refusal is part of citation design"}),`
`,e.jsx(n.p,{children:'A citation-grounded system needs a good answer to "what if there is no evidence?"'}),`
`,e.jsx(n.p,{children:"Bad systems answer anyway."}),`
`,e.jsx(n.p,{children:"Better systems say:"}),`
`,e.jsx(n.pre,{children:e.jsx(n.code,{className:"language-text",children:`I do not have enough current evidence to answer that.
`})}),`
`,e.jsx(n.p,{children:"The best systems make the refusal useful:"}),`
`,e.jsx(n.pre,{children:e.jsx(n.code,{className:"language-text",children:`I could not find evidence that supports this claim.

Searched:
- control taxonomy v18
- marketplace applicability tables
- policy memos through 2026-05

Next steps:
- broaden source scope
- attach a policy memo
- route to compliance review
`})}),`
`,e.jsx(n.p,{children:"This is not a UX nicety. It is part of the trust model."}),`
`,e.jsx(n.p,{children:"If an answer requires evidence and the system has none, the correct behavior is not to sound cautious while guessing. The correct behavior is to refuse, show what was searched, and give the user a path forward."}),`
`,e.jsx(n.p,{children:"In production RAG, refusal quality matters as much as answer quality."}),`
`,e.jsx(n.h2,{id:"citation-evals-are-different-from-answer-evals",children:"Citation evals are different from answer evals"}),`
`,e.jsx(n.p,{children:"It is possible for an answer to be useful and poorly cited."}),`
`,e.jsx(n.p,{children:"It is also possible for an answer to be well cited and wrong because the cited source does not actually support the claim."}),`
`,e.jsx(n.p,{children:"That means citation quality needs its own evaluation."}),`
`,e.jsx(n.p,{children:"Useful citation evals ask:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Does every factual claim have evidence?"}),`
`,e.jsx(n.li,{children:"Does the cited evidence support the claim?"}),`
`,e.jsx(n.li,{children:"Are conditions and exclusions preserved?"}),`
`,e.jsx(n.li,{children:"Are source versions current enough for the question?"}),`
`,e.jsx(n.li,{children:"Are citations attached at the right granularity?"}),`
`,e.jsx(n.li,{children:"Does the system refuse when retrieval is empty or weak?"}),`
`,e.jsx(n.li,{children:"Does the UI render citations close to the claims they support?"}),`
`]}),`
`,e.jsx(n.p,{children:"The eval set should include hard negatives:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Similar but wrong documents"}),`
`,e.jsx(n.li,{children:"Stale source versions"}),`
`,e.jsx(n.li,{children:"Missing jurisdiction filters"}),`
`,e.jsx(n.li,{children:"Tables where only one row applies"}),`
`,e.jsx(n.li,{children:"Policies with exceptions buried near the bottom"}),`
`,e.jsx(n.li,{children:"Questions that should be refused"}),`
`]}),`
`,e.jsx(n.p,{children:"If the eval set only contains easy questions with obvious source matches, it will overstate system quality."}),`
`,e.jsx(n.h2,{id:"the-trace-is-the-audit-story",children:"The trace is the audit story"}),`
`,e.jsx(n.p,{children:"When someone challenges an answer, the system should be able to explain itself without hand-waving."}),`
`,e.jsx(n.p,{children:"The trace should include:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"User question"}),`
`,e.jsx(n.li,{children:"User permission scope"}),`
`,e.jsx(n.li,{children:"Retrieval query or queries"}),`
`,e.jsx(n.li,{children:"Retrieval strategy used"}),`
`,e.jsx(n.li,{children:"Retrieved evidence IDs and versions"}),`
`,e.jsx(n.li,{children:"Prompt template version"}),`
`,e.jsx(n.li,{children:"Model version"}),`
`,e.jsx(n.li,{children:"Generated structured claims"}),`
`,e.jsx(n.li,{children:"Claim-to-evidence mappings"}),`
`,e.jsx(n.li,{children:"Refusal or unsupported-claim decisions"}),`
`,e.jsx(n.li,{children:"Rendered answer"}),`
`]}),`
`,e.jsx(n.p,{children:"This does not mean every user needs to see the whole trace. Most users should not. But the system should have it."}),`
`,e.jsx(n.p,{children:"The trace turns citation grounding from a UI promise into an operational fact."}),`
`,e.jsx(n.h2,{id:"a-practical-checklist",children:"A practical checklist"}),`
`,e.jsx(n.p,{children:"When I review a citation-grounded RAG design, I ask:"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Are source IDs stable?"}),`
`,e.jsx(n.li,{children:"Are source versions stored?"}),`
`,e.jsx(n.li,{children:"Can citations point to a section, row, or passage?"}),`
`,e.jsx(n.li,{children:"Does retrieval filter by user permissions before generation?"}),`
`,e.jsx(n.li,{children:"Are generated claims mapped to evidence?"}),`
`,e.jsx(n.li,{children:"Can the renderer refuse unsupported claims?"}),`
`,e.jsx(n.li,{children:"Can we reproduce an answer against the index version used at the time?"}),`
`,e.jsx(n.li,{children:"Are citations close to the claims they support?"}),`
`,e.jsx(n.li,{children:"Are stale sources visible to the system?"}),`
`,e.jsx(n.li,{children:"Is citation correctness evaluated separately from answer quality?"}),`
`]}),`
`,e.jsx(n.p,{children:"If the answer to these questions is vague, the system is probably not citation-grounded yet. It is source-decorated."}),`
`,e.jsx(n.h2,{id:"the-main-idea",children:"The main idea"}),`
`,e.jsx(n.p,{children:"Citations are not proof by themselves."}),`
`,e.jsx(n.p,{children:"They are pointers into an evidence system. The quality of that system depends on source identity, chunking, retrieval, permissions, claim structure, rendering, refusal behavior, evals, and traces."}),`
`,e.jsx(n.p,{children:"The visible citation is the last inch of the work."}),`
`,e.jsx(n.p,{children:"The hidden engineering is everything that makes the citation mean something."})]})}function x(i={}){const{wrapper:n}={...a(),...i.components};return n?e.jsx(n,{...i,children:e.jsx(r,{...i})}):r(i)}export{x as default,m as frontmatter};
