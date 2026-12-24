import{j as e}from"./react-CczJLiP0.js";import{a as n,C as r}from"./MdxDiagrams-B3ZFwd8l.js";import{u as o}from"./index-CHRc1qsP.js";import"./useScrollRegion-Ck8UyjR3.js";import"./index-B_FOJjU3.js";const p={title:"Choosing analytics for a personal portfolio",date:"2026-05-19",slug:"choosing-analytics-for-a-personal-portfolio",excerpt:"A small engineering decision note on picking analytics for a portfolio site: what to measure, what not to overbuild, and why Microsoft Clarity is a practical fit when the goal is understanding visitor behavior.",readTime:"8 min read",tags:["analytics","frontend","product-engineering","privacy"]};function s(t){const i={a:"a",code:"code",h2:"h2",h3:"h3",li:"li",ol:"ol",p:"p",pre:"pre",strong:"strong",ul:"ul",...o(),...t.components};return e.jsxs(e.Fragment,{children:[e.jsx(i.p,{children:"Most personal websites do not need product analytics."}),`
`,e.jsx(i.p,{children:"That sounds obvious, but it is easy to forget once you start wiring tools into a site. A portfolio can quickly become a tiny enterprise dashboard in disguise: page views, funnels, feature flags, replay, attribution, custom events, dashboards nobody checks, and a pile of scripts that make the site heavier than the thing they are supposed to measure."}),`
`,e.jsx(i.p,{children:"The better question is simpler:"}),`
`,e.jsx(i.p,{children:e.jsx(i.strong,{children:"What decision will this data help me make?"})}),`
`,e.jsx(i.p,{children:"For a portfolio, the decisions are not complicated. I want to know whether the site is doing its job for the people I care about: senior engineering managers, AI infrastructure teams, and engineers who might want to compare notes."}),`
`,e.jsx(i.p,{children:"That means the analytics layer should answer questions like:"}),`
`,e.jsxs(i.ul,{children:[`
`,e.jsx(i.li,{children:"Are visitors reading the case studies or bouncing from the homepage?"}),`
`,e.jsx(i.li,{children:"Do people click the resume link?"}),`
`,e.jsx(i.li,{children:"Which projects or writing pieces get attention?"}),`
`,e.jsx(i.li,{children:"Are important calls to action visible enough?"}),`
`,e.jsx(i.li,{children:"Are visitors getting stuck, rage-clicking, or missing obvious navigation?"}),`
`,e.jsx(i.li,{children:"Is the site fast enough that analytics is not hurting the thing being measured?"}),`
`]}),`
`,e.jsx(i.p,{children:"That is the whole job."}),`
`,e.jsx(i.h2,{id:"the-constraints",children:"The constraints"}),`
`,e.jsx(i.p,{children:"For this site, the constraints are:"}),`
`,e.jsx(n,{groups:[{title:"Useful",items:["Page traffic","Referrers","Scroll depth","Click behavior"]},{title:"Lightweight",items:["No backend to operate","No paid plan to justify","Small script surface"]},{title:"Respectful",items:["Avoid collecting sensitive input","Mask content where needed","Do not turn a portfolio into surveillance"]}],caption:"A portfolio analytics setup should be useful enough to guide design changes and quiet enough to stay out of the way."}),`
`,e.jsx(i.p,{children:"The important one is the last constraint. A portfolio is not a SaaS product. I do not need to identify users, track them across a funnel, or stitch sessions to a CRM."}),`
`,e.jsx(i.p,{children:"I need enough signal to improve the site."}),`
`,e.jsx(i.p,{children:"That changes the tool choice."}),`
`,e.jsx(i.h2,{id:"the-obvious-options",children:"The obvious options"}),`
`,e.jsx(i.p,{children:"There are a few common choices for this kind of site."}),`
`,e.jsx(i.h3,{id:"google-analytics",children:"Google Analytics"}),`
`,e.jsx(i.p,{children:"Google Analytics is the default option because it is everywhere. It gives good traffic reporting, acquisition channels, geography, device data, events, and ecosystem integration."}),`
`,e.jsx(i.p,{children:"For this portfolio, it is too much."}),`
`,e.jsx(i.p,{children:"The downside is not that Google Analytics is bad. The downside is that it solves a broader problem than I have. It is designed for serious marketing analytics. A portfolio does not need attribution modeling, conversion events, audience reports, or a dashboard that encourages over-reading tiny traffic samples."}),`
`,e.jsx(i.p,{children:"When traffic volume is small, precision can become fake confidence. Seeing that one article had 11 visitors and another had 7 does not mean the first idea is better. It may only mean one person clicked twice."}),`
`,e.jsx(i.h3,{id:"plausible-fathom-and-goatcounter",children:"Plausible, Fathom, and GoatCounter"}),`
`,e.jsx(i.p,{children:"Privacy-friendly analytics tools are probably the cleanest answer if the main need is traffic reporting."}),`
`,e.jsx(i.p,{children:"They tend to be simple, lightweight, and focused:"}),`
`,e.jsxs(i.ul,{children:[`
`,e.jsx(i.li,{children:"Page views"}),`
`,e.jsx(i.li,{children:"Referrers"}),`
`,e.jsx(i.li,{children:"Top pages"}),`
`,e.jsx(i.li,{children:"Device and country-level summaries"}),`
`,e.jsx(i.li,{children:"Minimal or no cookie usage, depending on the tool"}),`
`,e.jsx(i.li,{children:"Dashboards that do not pretend the site is a growth machine"}),`
`]}),`
`,e.jsx(i.p,{children:'This is attractive. If my only question were "how many people visited each page," I would probably choose one of these.'}),`
`,e.jsx(i.p,{children:"The missing piece is behavioral debugging. A portfolio is a designed object. The interesting failures are often visual and interaction-based:"}),`
`,e.jsxs(i.ul,{children:[`
`,e.jsx(i.li,{children:"People never scroll far enough to see the projects."}),`
`,e.jsx(i.li,{children:"The resume button looks secondary when it should be primary."}),`
`,e.jsx(i.li,{children:"A tag looks clickable but is missed."}),`
`,e.jsx(i.li,{children:"A case study page has a strong title but weak internal flow."}),`
`,e.jsx(i.li,{children:"A mobile user taps around the nav because the hit targets are unclear."}),`
`]}),`
`,e.jsx(i.p,{children:"Simple traffic analytics can tell me which pages were visited. They usually cannot show me where the interface is failing."}),`
`,e.jsx(i.h3,{id:"posthog",children:"PostHog"}),`
`,e.jsx(i.p,{children:"PostHog is powerful. Product analytics, funnels, feature flags, session replay, event capture, experiments, surveys, and more. If I were building a product, this would be a serious option."}),`
`,e.jsx(i.p,{children:"For a personal portfolio, it is overpowered."}),`
`,e.jsx(i.p,{children:"The issue is not only bundle weight or setup. It is operating posture. PostHog invites the right questions for a product team: activation, retention, funnels, cohorts, feature adoption. Those are not the main questions here."}),`
`,e.jsx(i.p,{children:"A portfolio has a simpler feedback loop:"}),`
`,e.jsxs(i.ol,{children:[`
`,e.jsx(i.li,{children:"See whether people are reading and clicking."}),`
`,e.jsx(i.li,{children:"Notice where the design causes friction."}),`
`,e.jsx(i.li,{children:"Improve the page."}),`
`,e.jsx(i.li,{children:"Re-check behavior."}),`
`]}),`
`,e.jsx(i.p,{children:"I do not need a full product analytics stack to do that well."}),`
`,e.jsx(i.h3,{id:"microsoft-clarity",children:"Microsoft Clarity"}),`
`,e.jsx(i.p,{children:"Microsoft Clarity sits in an interesting middle ground."}),`
`,e.jsx(i.p,{children:"It gives basic traffic visibility, but its real value is behavioral:"}),`
`,e.jsxs(i.ul,{children:[`
`,e.jsx(i.li,{children:"Session recordings"}),`
`,e.jsx(i.li,{children:"Heatmaps"}),`
`,e.jsx(i.li,{children:"Click maps"}),`
`,e.jsx(i.li,{children:"Scroll maps"}),`
`,e.jsx(i.li,{children:"Dead clicks"}),`
`,e.jsx(i.li,{children:"Rage clicks"}),`
`,e.jsx(i.li,{children:"JavaScript error visibility"}),`
`,e.jsx(i.li,{children:"Basic acquisition and page insights"}),`
`]}),`
`,e.jsx(i.p,{children:"That lines up well with a portfolio because the hard part is not counting visitors. The hard part is understanding how visitors actually move through the page."}),`
`,e.jsx(r,{left:{eyebrow:"Traffic analytics",title:"What happened?",items:["Which page was visited","Where the visitor came from","What device they used","How many visits the page received"]},right:{eyebrow:"Behavior analytics",title:"How did it feel?",items:["Where people clicked","How far they scrolled","Which UI elements were ignored","Where the page created friction"]},caption:"For a portfolio, behavior often matters more than aggregate traffic."}),`
`,e.jsx(i.p,{children:"The other practical advantage: it is free. That matters for a personal site. The tool should not create a recurring cost unless it clearly changes the quality of the decisions being made."}),`
`,e.jsx(i.h2,{id:"the-tradeoff",children:"The tradeoff"}),`
`,e.jsx(i.p,{children:"Clarity is not automatically the best analytics tool."}),`
`,`
`,e.jsx(i.p,{children:"If I wanted the cleanest privacy-first pageview analytics, I would reach for Plausible, Fathom, or GoatCounter."}),`
`,e.jsx(i.p,{children:"If I were building a product and needed funnels, feature flags, cohorts, and event analysis, I would consider PostHog. If I were running paid acquisition or SEO-heavy growth work, Google Analytics would be easier to justify."}),`
`,e.jsx(i.p,{children:"For this site, Clarity is the practical fit because the questions are behavioral:"}),`
`,e.jsxs(i.ul,{children:[`
`,e.jsx(i.li,{children:"Is the homepage hierarchy working?"}),`
`,e.jsx(i.li,{children:"Are visitors noticing the strongest case studies?"}),`
`,e.jsx(i.li,{children:"Does the writing section get inspected or skipped?"}),`
`,e.jsx(i.li,{children:"Does the cursor and background polish help or distract?"}),`
`,e.jsx(i.li,{children:"Are people opening the resume?"}),`
`,e.jsx(i.li,{children:"Are people interacting with tags and navigation the way I expect?"}),`
`]}),`
`,e.jsx(i.p,{children:"Those questions are easier to answer with recordings and heatmaps than with a pageview table."}),`
`,`
`,e.jsx(i.p,{children:"The privacy caveat matters. Session replay tools deserve more caution than simple aggregate analytics. Even on a portfolio, the implementation should avoid collecting sensitive input, keep forms minimal, and rely on masking where appropriate."}),`
`,e.jsx(i.p,{children:"The site should not have private user workflows anyway, which lowers the risk, but it does not remove the responsibility."}),`
`,e.jsx(i.p,{children:"This is the decision:"}),`
`,e.jsx(n,{groups:[{title:"Do not need",items:["User identity","CRM attribution","Deep funnels","Experiment platform"]},{title:"Do need",items:["Scroll behavior","Click behavior","Friction signals","Referrers"]},{title:"Choice",items:["Microsoft Clarity","Production-only script","No custom identity tracking"]}]}),`
`,e.jsx(i.h2,{id:"the-implementation-shape",children:"The implementation shape"}),`
`,e.jsx(i.p,{children:"The implementation should be boring."}),`
`,e.jsx(i.p,{children:"For a Vite site, the tracking ID can live in an environment variable:"}),`
`,e.jsx(i.pre,{children:e.jsx(i.code,{className:"language-text",children:`VITE_CLARITY_PROJECT_ID=...
`})}),`
`,e.jsx(i.p,{children:"The app loads Clarity only in production. Local development should not create noise in analytics, and developers should not have to remember to disable a script while testing."}),`
`,e.jsx(i.p,{children:"The script loader should also be idempotent. If React Strict Mode or a route transition causes initialization code to run more than once, the script should not be appended twice."}),`
`,e.jsx(i.p,{children:"The setup looks like this conceptually:"}),`
`,e.jsx(i.pre,{children:e.jsx(i.code,{className:"language-text",children:`read project id
if not production, return
if script already exists, return
create script element
append to document head
`})}),`
`,e.jsx(i.p,{children:"That is enough. No framework change. No backend. No analytics abstraction layer. No premature custom event taxonomy."}),`
`,e.jsx(i.p,{children:"The first useful events are the ones Clarity gives by default. If a future version of the site needs custom events, they should be added only when they answer a specific design question."}),`
`,e.jsx(i.h2,{id:"what-i-will-watch",children:"What I will watch"}),`
`,e.jsx(i.p,{children:"The first dashboard I care about is not a dashboard."}),`
`,e.jsx(i.p,{children:"It is a short review loop:"}),`
`,e.jsxs(i.ul,{children:[`
`,e.jsx(i.li,{children:"Watch a few recordings from real visits."}),`
`,e.jsx(i.li,{children:"Check whether users reach the work, projects, and writing sections."}),`
`,e.jsx(i.li,{children:"Look for dead clicks on decorative or ambiguous elements."}),`
`,e.jsx(i.li,{children:"Check scroll depth on long case studies."}),`
`,e.jsx(i.li,{children:"Check whether resume and email actions are discoverable."}),`
`,e.jsx(i.li,{children:"Make one design change at a time."}),`
`]}),`
`,e.jsx(i.p,{children:"The last point matters. Analytics becomes noise if every observation turns into five simultaneous changes. A small site benefits from slower interpretation."}),`
`,e.jsx(i.p,{children:"I want the data to improve judgment, not replace it."}),`
`,e.jsx(i.h2,{id:"why-this-belongs-on-a-portfolio",children:"Why this belongs on a portfolio"}),`
`,e.jsx(i.p,{children:"This is a small decision, but small decisions reveal engineering taste."}),`
`,e.jsx(i.p,{children:'The point is not "Clarity is better." The point is fit.'}),`
`,e.jsx(i.p,{children:"Good engineering is often choosing the smallest tool that gives you the signal you need without pulling the system into a different operating model. For this site, Clarity gives enough visibility into visitor behavior without turning a portfolio into a product analytics project."}),`
`,e.jsx(i.p,{children:"That is the general lesson:"}),`
`,e.jsx(i.p,{children:e.jsx(i.strong,{children:"Measure the behavior that can change your design. Ignore the rest until it earns its place."})}),`
`,e.jsx(i.h2,{id:"further-reading",children:"Further reading"}),`
`,e.jsxs(i.ul,{children:[`
`,e.jsx(i.li,{children:e.jsx(i.a,{href:"https://learn.microsoft.com/en-ca/clarity/setup-and-installation/clarity-setup",children:"Microsoft Clarity setup"})}),`
`,e.jsx(i.li,{children:e.jsx(i.a,{href:"https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-masking",children:"Microsoft Clarity masking"})}),`
`,e.jsx(i.li,{children:e.jsx(i.a,{href:"https://plausible.io/docs/",children:"Plausible Analytics docs"})}),`
`,e.jsx(i.li,{children:e.jsx(i.a,{href:"https://posthog.com/product-analytics",children:"PostHog product analytics"})}),`
`,e.jsx(i.li,{children:e.jsx(i.a,{href:"https://www.goatcounter.com/",children:"GoatCounter"})}),`
`]})]})}function u(t={}){const{wrapper:i}={...o(),...t.components};return i?e.jsx(i,{...t,children:e.jsx(s,{...t})}):s(t)}export{u as default,p as frontmatter};
