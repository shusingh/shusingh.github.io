import{j as t}from"./react-CczJLiP0.js";import{u as s}from"./index-CHRc1qsP.js";const h={title:"Chill Pixel",slug:"chill-pixel",description:"A lofi music player wrapped in a pixel-art world. Relaxing beats, a nostalgic retro aesthetic, and nothing else competing for your attention.",kind:"personal",link:"https://github.com/shusingh/chill-pixel",repo:"https://github.com/shusingh/chill-pixel",liveUrl:"https://chill-pixel.onrender.com/",tags:["React","TypeScript","Tailwind CSS","Vite"],year:2025,status:"released",featured:!1,order:8};function a(i){const e={h2:"h2",li:"li",p:"p",ul:"ul",...s(),...i.components},{MdxImg:n}=e;return n||l("MdxImg"),t.jsxs(t.Fragment,{children:[t.jsx(n,{src:"/chill-pixel.jpg",alt:"Chill Pixel: a pixel-art forest scene at dusk with a small robot, a NOW PLAYING lofi track card with playback controls, and CHILLPIXEL branding in the corner."}),`
`,t.jsx(e.h2,{id:"system-intent",children:"System intent"}),`
`,`
`,t.jsx(e.p,{children:"Chill Pixel is a lofi music player with a pixel-art theme: relaxing beats inside a nostalgic scene, built to be left open in a corner tab while you work."}),`
`,t.jsx(e.p,{children:"It is intentionally a mood piece rather than a feature-rich audio product; the design goal is that the whole page feels like one cohesive place, and the player controls dissolve into it."}),`
`,t.jsx(e.h2,{id:"requirements",children:"Requirements"}),`
`,t.jsxs(e.ul,{children:[`
`,t.jsx(e.li,{children:"Streams a curated rotation of lofi tracks with simple, reliable playback controls."}),`
`,t.jsx(e.li,{children:"The pixel-art scene carries the atmosphere; UI chrome stays minimal and in-theme."}),`
`,t.jsx(e.li,{children:"Loads fast and runs quietly for hours as a background tab."}),`
`,t.jsx(e.li,{children:"Works at desktop and mobile widths without breaking the scene's composition."}),`
`]}),`
`,t.jsx(e.h2,{id:"high-level-design",children:"High-level design"}),`
`,t.jsx(e.p,{children:"A small React and TypeScript app built with Vite and styled with Tailwind CSS. Playback state lives in a single player store; the scene and controls render from it. There is no backend of its own: the app is a static bundle deployed on Render, which keeps hosting as low-maintenance as the product's ambitions."}),`
`,t.jsx(e.h2,{id:"what-i-would-improve",children:"What I would improve"}),`
`,t.jsx(e.p,{children:"A richer scene that reacts to the time of day, user-selectable stations, and a tiny visualizer that stays within the pixel-art language rather than fighting it."})]})}function c(i={}){const{wrapper:e}={...s(),...i.components};return e?t.jsx(e,{...i,children:t.jsx(a,{...i})}):a(i)}function l(i,e){throw new Error("Expected component `"+i+"` to be defined: you likely forgot to import, pass, or provide it.")}export{c as default,h as frontmatter};
