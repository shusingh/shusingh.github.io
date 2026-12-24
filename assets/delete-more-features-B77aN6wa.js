import{j as e}from"./react-CczJLiP0.js";import{C as o,F as i,a as r}from"./MdxDiagrams-D8OO3Qvi.js";import{u as a}from"./index-CHRc1qsP.js";import"./useScrollRegion-DMjCVM-Y.js";import"./index-CCRr-rLn.js";const u={title:"Delete more features",date:"2026-09-24",slug:"delete-more-features",excerpt:"Shipping a feature has never been cheaper. Keeping one alive costs exactly what it always did. As generation gets faster, the scarce skill on a product team stops being the ability to add things and becomes the discipline to take them away.",readTime:"7 min read",tags:["product","engineering","ai"]};function s(n){const t={em:"em",h2:"h2",li:"li",ol:"ol",p:"p",strong:"strong",ul:"ul",...a(),...n.components};return e.jsxs(e.Fragment,{children:[e.jsx(t.p,{children:"Every product I have worked on got worse in the same way. Nobody made a bad decision. Each feature was reasonable when it shipped: a customer asked, a competitor had it, it was a small change behind a flag."}),`
`,e.jsx(t.p,{children:"Two years later the settings page scrolls, the onboarding explains things nobody uses, and every new change has to tiptoe around code paths that three people understand and nobody owns."}),`
`,e.jsx(t.p,{children:"Products rarely die of one bad feature. They die of a hundred reasonable ones."}),`
`,e.jsxs(t.p,{children:["That was always true. What changed is the price of adding. An engineer with a coding agent can take a feature from ticket to pull request in an afternoon. A designer can generate five variants of a screen before lunch. The cost of ",e.jsx(t.em,{children:"adding"})," collapsed. The cost of ",e.jsx(t.em,{children:"having"})," did not move at all."]}),`
`,e.jsxs(t.p,{children:[e.jsx(t.strong,{children:"When adding is cheap, removing becomes the skill that matters."})," Teams that do not learn to delete will drown in their own output."]}),`
`,e.jsx(t.h2,{id:"shipping-is-a-purchase-not-a-gift",children:"Shipping is a purchase, not a gift"}),`
`,e.jsx(t.p,{children:"We talk about shipping a feature as if it were finished work. It is closer to signing a lease. The build is the deposit; the rent comes every month after."}),`
`,e.jsx(o,{left:{eyebrow:"Paid once",title:"The cost to build",items:["Design and implementation","Review and QA","Launch and announcement"]},right:{eyebrow:"Paid forever",title:"The cost to keep",items:["Every future change must respect it","Every new user must learn or ignore it","Every incident might involve it"]},caption:"AI shrank the left column. The right column is the same size it always was."}),`
`,`
`,e.jsx(t.p,{children:"The rent shows up in places no roadmap tracks. Test suites get slower. Migrations get riskier because some old path still reads the column you want to drop. Support learns a workaround, then trains the next hire on it."}),`
`,e.jsx(t.p,{children:"The product surface gets a little harder to explain, so the docs grow, so the onboarding grows, so activation drops a point and someone proposes a feature to fix activation."}),`
`,e.jsx(t.p,{children:"None of this lands on the person who shipped the feature. It lands on everyone else, spread thin across years. That is why it never shows up as a line item and why it compounds so quietly."}),`
`,e.jsx(t.h2,{id:"why-nobody-deletes-anything",children:"Why nobody deletes anything"}),`
`,e.jsx(t.p,{children:"If removal is so valuable, why is it so rare? Because every incentive points the other way."}),`
`,e.jsxs(t.ul,{children:[`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Shipping is visible; subtraction is not."})," A launch gets a demo, a changelog entry, and a line in a performance review. Removing a feature gets a thread of complaints from the four people who used it."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Usage data lies politely."})," A feature used by two percent of accounts looks small until someone notices one of those accounts is your largest customer. So nobody wants to be the one who checked."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Flags make it feel free."})," A feature behind a flag feels reversible, so it never feels urgent to decide. In practice, a flag that has been on for a year is not a flag. It is a second codebase."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Nobody owns the whole."}),' Each feature has an author. The product as a coherent thing often has no one whose job it is to say "this no longer belongs."']}),`
`]}),`
`,e.jsx(t.p,{children:'AI makes every one of these worse. When a feature takes an afternoon, the bar for "is this worth it" quietly drops to "does anyone want it," and someone always does.'}),`
`,e.jsx(t.h2,{id:"deletion-is-a-design-skill",children:"Deletion is a design skill"}),`
`,e.jsx(t.p,{children:"Good deletion is not a purge. It is editing, and editing is a craft with a method."}),`
`,e.jsx(i,{nodes:["measure real usage","find who depends on it","announce and offer a path","remove the UI","remove the code"],caption:"Most teams stop after step two. The value is in steps four and five."}),`
`,`
`,e.jsx(t.p,{children:"The last step is the one people skip. Hiding a feature from the UI while leaving its code, its tables, and its tests in place captures almost none of the benefit."}),`
`,e.jsx(t.p,{children:"The rent is mostly paid by the code, not the button. If the migration still has to handle it and the tests still exercise it, you have not deleted anything. You have just stopped admitting it exists."}),`
`,e.jsxs(t.p,{children:["The harder part is judgment: deciding what the product ",e.jsx(t.em,{children:"is"})," well enough to know what it is not. A product with a sharp point of view can say no to a feature request that is perfectly reasonable, because it does not fit. A product without one has to say yes to everything, and becomes the average of its customers' requests."]}),`
`,e.jsx(t.p,{children:"I notice this most in my own side projects, where no one else is asking for anything. The versions I am proudest of are almost never the ones with the most in them. They are the ones where I cut the thing I was excited about, because it made the core thing harder to reach."}),`
`,e.jsx(t.h2,{id:"what-cheap-generation-actually-changes",children:"What cheap generation actually changes"}),`
`,e.jsx(t.p,{children:"There is a hopeful version of this story. The same tools that made adding cheap can make removing cheap too."}),`
`,e.jsx(r,{groups:[{title:"Find it",items:["trace every caller of a code path","map flags to real traffic","list data that only one feature reads"]},{title:"Remove it",items:["strip dead branches and flags","write the data migration","update tests and docs together"]},{title:"Prove it",items:["diff behavior before and after","watch error rates for a week","keep a clean revert ready"]}],caption:"The unglamorous work that made deletion expensive is exactly the kind agents are good at."}),`
`,e.jsx(t.p,{children:"Removal used to be expensive mostly because of archaeology: finding every place a feature leaked into, understanding code whose author had left, being confident nothing else depended on it. That is tedious, mechanical, search-heavy work. It is also exactly the work coding agents are best at."}),`
`,e.jsx(t.p,{children:"So the bottleneck is not tooling anymore. It is willingness. A team can now afford to remove a feature as easily as it adds one. The only question is whether anyone is asking the agent to."}),`
`,e.jsx(t.h2,{id:"a-few-rules-i-would-adopt",children:"A few rules I would adopt"}),`
`,e.jsx(t.p,{children:"If I were setting norms for a team today, I would start small:"}),`
`,e.jsxs(t.ol,{children:[`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Every feature ships with an exit criterion."}),' Not a vague "we will revisit," but a number: if fewer than some share of active users touch this in ninety days, it goes.']}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Flags expire."})," A flag older than a quarter either becomes permanent code or gets removed. No third option."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Deletions get celebrated like launches."})," Same changelog, same demo slot, same credit in reviews. Teams do what gets noticed."]}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Someone owns the whole."}),' One person per product area whose explicit job includes saying "this no longer fits."']}),`
`,e.jsxs(t.li,{children:[e.jsx(t.strong,{children:"Net lines is a metric worth watching."})," Not a target, but a smell. A quarter where the codebase only grew is a quarter where nobody edited."]}),`
`]}),`
`,e.jsx(t.p,{children:"None of these are clever. They just move deletion from a heroic act to a routine one."}),`
`,e.jsx(t.h2,{id:"the-bet",children:"The bet"}),`
`,e.jsx(t.p,{children:"Here is where I think this goes. Over the next few years, the gap between product teams will not come from who can build fastest. Everyone will be able to build fast. It will come from who can keep their product small enough to stay coherent while the cost of adding approaches zero."}),`
`,e.jsx(t.p,{children:"The best products have always been edited. The difference now is that the author writes a thousand words a minute, and someone has to be the editor."}),`
`,e.jsx(t.p,{children:"Build less. Keep less. Delete more."})]})}function g(n={}){const{wrapper:t}={...a(),...n.components};return t?e.jsx(t,{...n,children:e.jsx(s,{...n})}):s(n)}export{g as default,u as frontmatter};
