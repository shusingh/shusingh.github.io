import{j as e}from"./react-CczJLiP0.js";import{C as a,a as i,F as o}from"./MdxDiagrams-D8OO3Qvi.js";import{u as r}from"./index-CHRc1qsP.js";import"./useScrollRegion-DMjCVM-Y.js";import"./index-CCRr-rLn.js";const p={title:"TypeScript at the API boundary: contracts that do not lie",date:"2026-05-28",slug:"typescript-at-the-api-boundary",excerpt:"TypeScript types are erased at runtime. At the edges of your system, where data crosses a network or a process boundary, the type is a claim nobody is checking. Here is how to make those claims true instead of hopeful.",readTime:"11 min read",tags:["typescript","api-design","full-stack"]};function n(s){const t={a:"a",code:"code",em:"em",h2:"h2",li:"li",p:"p",pre:"pre",strong:"strong",ul:"ul",...r(),...s.components};return e.jsxs(e.Fragment,{children:[e.jsx(t.p,{children:"There is a moment in almost every TypeScript codebase where the type system stops describing reality and starts describing a wish."}),`
`,e.jsx(t.p,{children:"It usually looks like this:"}),`
`,e.jsx(t.pre,{children:e.jsx(t.code,{className:"language-ts",children:`const res = await fetch('/api/user/123');
const user = (await res.json()) as User;
`})}),`
`,e.jsxs(t.p,{children:["From that line forward, the compiler treats ",e.jsx(t.code,{children:"user"})," as a fully formed ",e.jsx(t.code,{children:"User"}),". Autocomplete works. ",e.jsx(t.code,{children:"user.email.toLowerCase()"})," compiles. Every downstream function that takes a ",e.jsx(t.code,{children:"User"})," accepts it without complaint. The code is type-safe in the sense the compiler cares about."]}),`
`,`
`,e.jsxs(t.p,{children:["It is also a lie. ",e.jsx(t.code,{children:"res.json()"})," returns ",e.jsx(t.code,{children:"any"}),". The ",e.jsx(t.code,{children:"as User"})," is not a check. It is an assertion that silences the compiler. Nothing on that line verified that the response has an ",e.jsx(t.code,{children:"email"}),", that ",e.jsx(t.code,{children:"email"})," is a string, or that the server even returned the shape you think it did."]}),`
`,e.jsx(t.p,{children:"The type is a label slapped on a value that arrived from outside your program, and the label was written by you, not by the data."}),`
`,`
`,e.jsx(t.p,{children:"This is the API boundary problem. TypeScript is a compile-time system. Types are erased before the code runs."}),`
`,e.jsx(t.p,{children:"At the boundary, where bytes cross from a network, a database driver, an environment variable, or another process into your program, there is no type. There is only the value that actually showed up, and your hope about what it is."}),`
`,e.jsx(t.p,{children:"This post is about closing that gap: where the boundaries are, why casts and typed wrappers do not protect you, and what a contract that does not lie actually looks like."}),`
`,e.jsx(t.h2,{id:"the-two-type-systems-you-are-actually-using",children:"The two type systems you are actually using"}),`
`,e.jsx(t.p,{children:"It helps to be precise about what TypeScript checks and what it does not."}),`
`,e.jsx(a,{left:{eyebrow:"compile time",title:"What TypeScript checks",items:["Code you wrote against types you wrote","Internal function calls and object shapes","Erased completely before runtime","Catches typos, wrong arity, shape drift in your code"]},right:{eyebrow:"run time",title:"What actually arrives",items:["JSON from a network you do not control","Rows from a database that schema-migrated","Env vars, message payloads, webhook bodies","Checked by nothing unless you check it"]},caption:"The compiler validates the left column. The right column is where bugs come from."}),`
`,e.jsxs(t.p,{children:["Inside your program, TypeScript is excellent. If you have a ",e.jsx(t.code,{children:"User"})," and you pass it to a function expecting a ",e.jsx(t.code,{children:"Post"}),", you find out instantly. That is real value and it is most of what people mean when they say a codebase is type-safe."]}),`
`,e.jsx(t.p,{children:"But every value your program reasons about originated somewhere. A lot of it originated outside the part of the world TypeScript can see. The compiler has no opinion about whether the JSON body of an HTTP response matches the interface you assigned to it, because by the time that JSON exists, the types are gone."}),`
`,e.jsx(t.p,{children:"So you are running two type systems at once. One is enforced by the compiler. The other is enforced by nothing, and it is the one that fails in production."}),`
`,e.jsx(t.h2,{id:"where-the-boundaries-actually-are",children:"Where the boundaries actually are"}),`
`,e.jsxs(t.p,{children:['People hear "API boundary" and think of ',e.jsx(t.code,{children:"fetch"}),". That is one boundary. It is not close to all of them. Anywhere a value enters your program from a place the compiler cannot statically verify, you have a boundary that lies by default:"]}),`
`,e.jsx(i,{groups:[{title:"Network edges",items:["HTTP responses from your own backend","Third-party API responses","Inbound webhook bodies","WebSocket and SSE messages"]},{title:"Storage edges",items:["Database rows (schema drifted since the type was written)","JSON / JSONB columns","Cache values (Redis returns strings)","Files and blobs you parse"]},{title:"Process and config edges",items:["process.env (every value is string | undefined)","CLI arguments","Message queue / event payloads","LLM and tool-call outputs"]}],caption:"Every item here is typed by you, not by the data, until you validate it."}),`
`,e.jsx(t.p,{children:"The pattern across all of these: a value crosses into your program, and at the crossing you have an opportunity to either check it or assert it. A cast asserts. A schema parse checks. The difference is invisible at compile time and decisive at runtime."}),`
`,`
`,e.jsxs(t.p,{children:[e.jsx(t.code,{children:"process.env"})," is the cleanest example because TypeScript already tells the truth there. ",e.jsx(t.code,{children:"process.env.PORT"})," is typed ",e.jsx(t.code,{children:"string | undefined"}),", not ",e.jsx(t.code,{children:"number"}),". The number you want does not exist yet."]}),`
`,e.jsxs(t.p,{children:["Most teams paper over this with ",e.jsx(t.code,{children:"Number(process.env.PORT)"})," or a cast and move on, which is exactly the boundary lie in miniature: the type now says ",e.jsx(t.code,{children:"number"})," but nothing guaranteed the env var was set or numeric."]}),`
`,e.jsx(t.h2,{id:"why-the-obvious-fixes-do-not-fix-it",children:"Why the obvious fixes do not fix it"}),`
`,e.jsx(t.p,{children:"Before the right answer, it is worth being clear about why the common ones fall short, because they all feel like they solve the problem."}),`
`,e.jsxs(t.p,{children:[e.jsxs(t.strong,{children:["Casting (",e.jsx(t.code,{children:"as User"}),")."]})," A cast is a message to the compiler, not a runtime operation. It generates no code. It cannot inspect the value. ",e.jsx(t.code,{children:"as"})," is you overriding the compiler's uncertainty with your certainty, and your certainty about external data is the thing that was never justified in the first place."]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"A typed fetch wrapper."})," Generics make this feel safe:"]}),`
`,e.jsx(t.pre,{children:e.jsx(t.code,{className:"language-ts",children:`async function getJSON<T>(url: string): Promise<T> {
  const res = await fetch(url);
  return res.json() as Promise<T>;
}

const user = await getJSON<User>('/api/user/123');
`})}),`
`,e.jsxs(t.p,{children:["This is worse than the inline cast, not better, because it launders the lie behind a reusable abstraction. ",e.jsx(t.code,{children:"T"})," is whatever the caller wrote. The function does nothing to make the value a ",e.jsx(t.code,{children:"T"}),". You have built a machine that stamps ",e.jsx(t.code,{children:"User"})," on arbitrary JSON and hands it to the rest of the app with full confidence."]}),`
`,`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Shared types between client and server."})," Genuinely useful, and you should do it. But sharing the ",e.jsx(t.code,{children:"interface User"})," only guarantees both sides agree on what the type is named and shaped in source. It does not guarantee the running server returns that shape."]}),`
`,e.jsxs(t.p,{children:["The server can serialize a ",e.jsx(t.code,{children:"Date"})," to a string, omit a nullable field, or be deployed a version behind the client. The shared type makes drift less likely at authoring time and does nothing at runtime."]}),`
`,e.jsx(t.p,{children:"The throughline: none of these produce a runtime check. They produce a more confident lie."}),`
`,e.jsx(t.h2,{id:"parse-dont-validate-dont-cast",children:"Parse, don't validate, don't cast"}),`
`,e.jsx(t.p,{children:`The principle that fixes this is "parse, don't validate," and the distinction is sharper than it sounds.`}),`
`,e.jsxs(t.p,{children:["A validator takes an ",e.jsx(t.code,{children:"unknown"})," and returns a boolean: is this a ",e.jsx(t.code,{children:"User"}),"? You are then trusted to use it as a ",e.jsx(t.code,{children:"User"}),", and the type system takes your word for it via a type guard. The knowledge that the check happened lives in your discipline, not in the type."]}),`
`,e.jsxs(t.p,{children:["A parser takes an ",e.jsx(t.code,{children:"unknown"})," and returns a ",e.jsx(t.code,{children:"User"})," or throws. After it returns, the value is a ",e.jsx(t.code,{children:"User"})," because it provably has that shape, and the type reflects a fact rather than an assertion. The check and the type are the same operation."]}),`
`,e.jsx(t.p,{children:"In practice this means a runtime schema library (zod, valibot, arktype, io-ts; I reach for zod most often) at every boundary, with the static type derived from the schema rather than written separately:"}),`
`,e.jsx(t.pre,{children:e.jsx(t.code,{className:"language-ts",children:`import { z } from 'zod';

const User = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  displayName: z.string().min(1),
  createdAt: z.coerce.date(),
  plan: z.enum(['free', 'pro', 'enterprise']),
});

type User = z.infer<typeof User>;

async function getUser(id: string): Promise<User> {
  const res = await fetch(\`/api/user/\${id}\`);
  if (!res.ok) throw new ApiError(res.status);
  return User.parse(await res.json());
}
`})}),`
`,e.jsx(t.p,{children:"Three things changed, and each one matters."}),`
`,`
`,e.jsxs(t.p,{children:["First, ",e.jsx(t.code,{children:"User.parse"})," runs at runtime. If the server returns an object missing ",e.jsx(t.code,{children:"email"}),", or with ",e.jsx(t.code,{children:'plan: "trial"'}),", the parse throws at the boundary with a precise path to the bad field."]}),`
`,e.jsxs(t.p,{children:["The error happens where the bad data entered, not three layers deep when ",e.jsx(t.code,{children:"user.email.toLowerCase()"})," blows up on ",e.jsx(t.code,{children:"undefined"})," and you are staring at a stack trace that points at your rendering code instead of your API."]}),`
`,e.jsxs(t.p,{children:["Second, ",e.jsx(t.code,{children:"type User = z.infer<typeof User>"})," derives the type from the schema. There is one source of truth. You cannot let the type and the validator drift apart, because the type ",e.jsx(t.em,{children:"is"})," the validator. Add a field to the schema and the type updates; the compiler then forces you to handle it everywhere."]}),`
`,`
`,e.jsxs(t.p,{children:["Third, ",e.jsx(t.code,{children:"z.coerce.date()"})," does the conversion the boundary always secretly needed. JSON has no date type. The server sent a string."]}),`
`,e.jsxs(t.p,{children:["The naive ",e.jsx(t.code,{children:"as User"})," left ",e.jsx(t.code,{children:"createdAt"})," typed as ",e.jsx(t.code,{children:"Date"})," while it was actually a string, a bug that hides until someone calls ",e.jsx(t.code,{children:".getTime()"})," on it. The parser turns it into a real ",e.jsx(t.code,{children:"Date"})," and the type is finally honest."]}),`
`,e.jsx(o,{nodes:["raw response (unknown)","schema.parse","typed value","typed core logic"],caption:"One parse step converts unknown into a value the rest of the app can trust."}),`
`,e.jsx(t.h2,{id:"put-the-boundary-in-one-place-keep-the-core-pure",children:"Put the boundary in one place, keep the core pure"}),`
`,e.jsx(t.p,{children:"The architectural move that makes this sustainable is to concentrate parsing at the edges and let everything inside assume validated data."}),`
`,e.jsx(t.p,{children:"The shape I aim for:"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Edge layer."})," Every inbound value (route handlers, API clients, queue consumers, config loaders) parses immediately. Nothing past this layer ever sees ",e.jsx(t.code,{children:"any"})," or ",e.jsx(t.code,{children:"unknown"})," from the outside world."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Core layer."})," Pure functions over already-validated domain types. These never call ",e.jsx(t.code,{children:"JSON.parse"}),", never touch ",e.jsx(t.code,{children:"process.env"}),", never re-check shapes. They are allowed to be confident because the edge already earned it."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Outbound edge."})," The same discipline in reverse: validate what you send and what you store, so your service is not the one corrupting someone else's boundary."]}),`
`]}),`
`,e.jsx(t.p,{children:'This is the same instinct as "validate at the perimeter, trust the interior" from network design, applied to types. The payoff is that the messy, defensive, branchy code lives in a thin shell, and the bulk of your logic is written against types that are true. When a parse fails, you know exactly which boundary failed and why.'}),`
`,e.jsx(t.p,{children:"A config module is the smallest complete example:"}),`
`,e.jsx(t.pre,{children:e.jsx(t.code,{className:"language-ts",children:`const Env = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().url(),
  STRIPE_KEY: z.string().startsWith('sk_'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
});

export const env = Env.parse(process.env);
`})}),`
`,`
`,e.jsxs(t.p,{children:["If a required variable is missing or malformed, the process fails on startup with a readable message naming the variable, instead of failing at 3 a.m. when some code path finally reads ",e.jsx(t.code,{children:"STRIPE_KEY"})," and sends ",e.jsx(t.code,{children:"undefined"})," to Stripe."]}),`
`,e.jsx(t.p,{children:'The boundary moved the failure from "deep in runtime, far from the cause" to "immediately, at the cause." That relocation is most of the value.'}),`
`,e.jsx(t.h2,{id:"model-errors-as-values-not-surprises",children:"Model errors as values, not surprises"}),`
`,e.jsxs(t.p,{children:["Once data is honest, the next lie to remove is the one about failure. A function typed ",e.jsx(t.code,{children:"Promise<User>"})," claims it returns a ",e.jsx(t.code,{children:"User"}),". It might also throw five different ways, none of which appear in the signature. The happy path is typed; the failure path is folklore."]}),`
`,e.jsx(t.p,{children:"For boundary operations that fail in expected, recoverable ways, I prefer to make failure part of the return type using a discriminated union:"}),`
`,e.jsx(t.pre,{children:e.jsx(t.code,{className:"language-ts",children:`type Result<T> =
  | { ok: true; value: T }
  | { ok: false; error: 'not_found' | 'unauthorized' | 'invalid_response' };

async function getUser(id: string): Promise<Result<User>> {
  const res = await fetch(\`/api/user/\${id}\`);
  if (res.status === 404) return { ok: false, error: 'not_found' };
  if (res.status === 401) return { ok: false, error: 'unauthorized' };

  const parsed = User.safeParse(await res.json());
  if (!parsed.success) return { ok: false, error: 'invalid_response' };

  return { ok: true, value: parsed.data };
}
`})}),`
`,e.jsxs(t.p,{children:["Now the caller cannot reach ",e.jsx(t.code,{children:".value"})," without first narrowing on ",e.jsx(t.code,{children:"ok"}),", and the compiler enforces that every failure mode is considered. The contract describes the whole function, not just the path where everything went right."]}),`
`,`
`,e.jsxs(t.p,{children:["This is not the right tool everywhere. Genuinely exceptional conditions (programmer errors, unrecoverable invariants) should still throw; wrapping everything in ",e.jsx(t.code,{children:"Result"})," turns into noise."]}),`
`,e.jsx(t.p,{children:"The rule I use: if a caller can reasonably do something different depending on the failure, it belongs in the type. If the only sane response is to crash or bubble up, an exception is fine."}),`
`,e.jsx(t.h2,{id:"contracts-evolve-so-evolve-them-additively",children:"Contracts evolve, so evolve them additively"}),`
`,e.jsx(t.p,{children:"A contract that does not lie today still lies the day the other side changes. The boundary discipline has to survive versioning."}),`
`,e.jsx(t.p,{children:"The practices that hold up:"}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Additive changes only on shared contracts."})," New fields are optional or defaulted. You never repurpose a field's meaning or tighten a type without a version bump, because old clients and in-flight messages still carry the old shape."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Parse leniently, produce strictly."})," When reading, accept unknown extra fields rather than rejecting them, so a newer producer does not break an older consumer. When writing, emit exactly the documented shape."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Version the schema, not just the endpoint."})," If a breaking change is unavoidable, the new schema lives alongside the old one and the boundary routes by version, the same way a well-behaved data pipeline keeps old transformation paths alive while adding new ones."]}),`
`]}),`
`,e.jsx(t.p,{children:"The mental model is that your schema is a contract with the past and the future, not just with the version of the other service currently deployed."}),`
`,e.jsx(t.h2,{id:"tradeoffs-and-limitations",children:"Tradeoffs and limitations"}),`
`,e.jsx(t.p,{children:"A few honest things, because the parse-everything gospel has real costs."}),`
`,`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Validation is not free."})," Parsing a large payload on a hot path costs CPU. For most web workloads it is noise next to the network round-trip, but for very large arrays or extremely high-throughput internal services it can matter."]}),`
`,e.jsx(t.p,{children:"The answer is to measure, then relax deliberately at specific hot boundaries, not to skip validation reflexively because it might be slow."}),`
`,`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Trusted internal boundaries can be lighter."})," A call between two services you own, in the same deploy, sharing generated types from a single proto or OpenAPI source, has a much lower drift risk than a third-party API or a browser client."]}),`
`,e.jsx(t.p,{children:"It is reasonable to validate hard at untrusted edges and lean on codegen for trusted ones. The mistake is treating an untrusted edge as if it were trusted because it was convenient."}),`
`,`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Codegen versus hand-written schemas is a real fork."})," If you control both sides, generating types and validators from one source (OpenAPI, protobuf, a shared zod package) beats hand-writing schemas that can drift from the server."]}),`
`,e.jsx(t.p,{children:"Hand-written schemas shine exactly where you do not control the other side and need to assert what you actually depend on, which is often a subset of what the API sends."}),`
`,`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Schemas duplicate the server's truth."})," Your client-side ",e.jsx(t.code,{children:"User"})," schema is your belief about the server's contract. If the server is the source of truth and you hand-maintain the client schema, you have two definitions that can disagree."]}),`
`,e.jsxs(t.p,{children:["This is the argument for shared or generated schemas, and the reason a hand-written boundary schema should encode what you ",e.jsx(t.em,{children:"depend on"}),", not a guess at the full payload."]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Validation cannot check semantics."})," A schema confirms ",e.jsx(t.code,{children:"email"})," is a string shaped like an email. It cannot confirm the email belongs to this user, or that ",e.jsx(t.code,{children:"balance"})," reflects reality. The boundary defends shape and basic invariants. Business correctness is a different layer and pretending otherwise gives false comfort."]}),`
`,e.jsx(t.h2,{id:"what-i-would-do-differently",children:"What I would do differently"}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Establish the boundary discipline on day one."})," Retrofitting parsing into a codebase that has thousands of ",e.jsx(t.code,{children:"as"})," casts and ",e.jsx(t.code,{children:"any"}),' leaks is genuinely painful, because you cannot tell which casts were load-bearing lies and which were harmless. Starting with "every edge parses" costs almost nothing up front and compounds.']}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"Turn on the compiler flags that expose the lie."})," ",e.jsx(t.code,{children:"noUncheckedIndexedAccess"}),", ",e.jsx(t.code,{children:"exactOptionalPropertyTypes"}),", and a lint rule banning ",e.jsx(t.code,{children:"as"})," outside of narrow, reviewed cases surface most of the places where the type system was being told what to think. They are annoying for a week and clarifying forever."]}),`
`,e.jsxs(t.p,{children:[e.jsxs(t.strong,{children:["Treat ",e.jsx(t.code,{children:"any"})," from a library as a boundary."]})," Untyped or loosely typed dependencies leak ",e.jsx(t.code,{children:"any"})," into otherwise strict code, and ",e.jsx(t.code,{children:"any"})," is contagious: it disables checking on everything it touches. Wrapping a sketchy library behind a small typed, parsed adapter contains the blast radius."]}),`
`,e.jsx(t.h2,{id:"what-this-work-taught-me",children:"What this work taught me"}),`
`,e.jsx(t.p,{children:"The slogan version: a TypeScript type is a promise about a value, and at the boundary, nobody is keeping the promise but you."}),`
`,`
`,e.jsx(t.p,{children:"The compiler is a fast, tireless reviewer of the code you wrote against the types you wrote. It is completely blind to whether the data that shows up at runtime matches those types, and the data that shows up at runtime is where production incidents live."}),`
`,e.jsx(t.p,{children:"Closing that gap is not exotic. It is one parse step at each edge, types derived from schemas instead of asserted next to them, and the discipline to keep the messy validation in a thin shell so the core can be honestly confident."}),`
`,e.jsx(t.p,{children:'Do that, and "type-safe" stops being a thing you say about your codebase and starts being a thing that is actually true at the places it was previously only hoped.'}),`
`,e.jsxs(t.p,{children:["If you are wrangling type safety across a client, a backend, and a few third-party APIs that all disagree about reality, ",e.jsx(t.a,{href:"mailto:shubh.singh.dev@gmail.com",children:"get in touch"}),"."]})]})}function y(s={}){const{wrapper:t}={...r(),...s.components};return t?e.jsx(t,{...s,children:e.jsx(n,{...s})}):n(s)}export{y as default,p as frontmatter};
