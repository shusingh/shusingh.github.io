import{j as e}from"./react-CczJLiP0.js";import{F as a}from"./MdxDiagrams-D1n1UZ-D.js";import{u as d}from"./index-CHRc1qsP.js";import"./useScrollRegion-DPhD0Wwo.js";const g={title:"PostHog/code: fix terminal special character rendering",slug:"posthog-code",description:"Fixed special-character rendering in the embedded terminal: decoded PTY output as UTF-8 before rendering and switched the terminal font stack to the app's code font instead of browser defaults.",kind:"contribution",link:"https://github.com/PostHog/code/pull/2152",upstream:"PostHog/code",prUrl:"https://github.com/PostHog/code/pull/2152",prNumber:2152,tags:["TypeScript","Terminal","Open Source"],year:2026,status:"merged",featured:!1,order:11};function i(t){const n={code:"code",h2:"h2",li:"li",p:"p",strong:"strong",ul:"ul",...d(),...t.components},{MdxA:s,MdxImg:r}=n;return s||o("MdxA"),r||o("MdxImg"),e.jsxs(e.Fragment,{children:[e.jsx(n.h2,{id:"change-intent",children:"Change intent"}),`
`,e.jsx(n.p,{children:"The embedded terminal in PostHog/code was rendering special characters incorrectly. That usually points to an encoding boundary problem: bytes from a PTY are not the same thing as display-ready strings."}),`
`,e.jsx(n.p,{children:"The PR fixes the rendering path by decoding PTY output as UTF-8 before it reaches the terminal renderer, and by aligning the terminal font stack with the app's code font."}),`
`,e.jsx(a,{nodes:["PTY bytes","UTF-8 decode","terminal renderer","code font","readable output"],caption:"The fix moves decoding to the service boundary so the renderer receives valid text."}),`
`,e.jsx(n.h2,{id:"requirements",children:"Requirements"}),`
`,e.jsxs(n.ul,{children:[`
`,e.jsx(n.li,{children:"Preserve existing terminal behavior for ASCII output."}),`
`,e.jsx(n.li,{children:"Decode multibyte UTF-8 sequences correctly."}),`
`,e.jsx(n.li,{children:"Keep the renderer from handling raw byte buffers."}),`
`,e.jsx(n.li,{children:"Use the app's code font stack for visual consistency."}),`
`,e.jsx(n.li,{children:"Add tests around the shell service behavior."}),`
`]}),`
`,e.jsx(n.h2,{id:"high-level-design",children:"High-level design"}),`
`,e.jsxs("figure",{"data-wide":!0,children:[e.jsx(s,{href:"/diagrams/posthog-terminal.webp",target:"_blank",rel:"noopener",children:e.jsx(r,{src:"/diagrams/posthog-terminal.webp",width:"1120",height:"670",loading:"lazy",decoding:"async",alt:"The PostHog Code terminal fix. PTY bytes flow into the shell service, where UTF-8 decoding, marked as this PR, happens once at the boundary; the terminal surface in the renderer receives strings and draws them with the app's code font stack, also marked as this PR. Shell service tests were updated."})}),e.jsx("figcaption",{children:"Fig. 1. The service boundary owns byte decoding. The UI owns rendering."})]}),`
`,e.jsx(n.p,{children:"The code change is small, but the boundary is important. Terminal rendering should not depend on downstream components guessing how to decode raw process output. Once the service returns valid strings, the renderer can stay focused on display."}),`
`,e.jsx(n.h2,{id:"design-decisions",children:"Design decisions"}),`
`,e.jsxs(n.p,{children:[e.jsx(n.strong,{children:"Decode once at the boundary."})," This avoids duplicated decoding logic and keeps malformed output easier to test."]}),`
`,e.jsxs(n.p,{children:[e.jsx(n.strong,{children:"Do not treat fonts as cosmetic only."})," Terminal readability depends on glyph support and spacing. Using the app's code font makes the terminal feel like part of the editor."]}),`
`,e.jsxs(n.p,{children:[e.jsx(n.strong,{children:"Cover the service with tests."})," Encoding bugs regress easily because ASCII happy paths keep passing."]}),`
`,e.jsx(n.h2,{id:"status",children:"Status"}),`
`,e.jsxs(n.p,{children:["Merged on May 18, 2026. The PR closes issue ",e.jsx(n.code,{children:"#1789"})," and includes updated shell service tests."]})]})}function u(t={}){const{wrapper:n}={...d(),...t.components};return n?e.jsx(n,{...t,children:e.jsx(i,{...t})}):i(t)}function o(t,n){throw new Error("Expected component `"+t+"` to be defined: you likely forgot to import, pass, or provide it.")}export{u as default,g as frontmatter};
