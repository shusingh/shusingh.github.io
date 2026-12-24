# Shubham Singh

Personal portfolio for [shusingh.github.io](https://shusingh.github.io): case studies, projects and essays in the Grain design, a night pond drawn with fine symbols. The hero cycles through a trefoil knot, a nautilus, a Lorenz attractor and a Penrose triangle. In full screen, Erosion and Decode can be switched independently. React 19, React Router 7, Vite 6, MDX, TypeScript, CSS Modules and Canvas 2D, deployed to GitHub Pages.

## Commands

```bash
npm install
npm run dev        # http://127.0.0.1:46320
npm run build      # type-check, build to dist/, then the postbuild outputs below
npm run preview    # serves dist/ at http://127.0.0.1:46321
npm run lint
npm test           # Vitest: data, catalogue and feature logic
npm run test:e2e   # Playwright journeys in Chromium and Firefox against the preview
npm run diagrams   # re-render the diagrams in both themes from diagrams/*.ts
npm run deploy     # publish dist/ to the gh-pages branch
```

Servers bind to 127.0.0.1 only. `npm run test:e2e` expects a fresh `npm run build`; it starts the preview on 46321 if nothing is listening there (`PORTFOLIO_PORT` picks another port). Microsoft Clarity loads in production builds when `VITE_CLARITY_PROJECT_ID` is set (`.env.production`); build with `VITE_CLARITY_PROJECT_ID=` to leave it out.

## Content

Every case study, project and essay is an MDX file with typed frontmatter, validated by `src/content/types.ts`:

- `content/work/`: case studies (`title`, `slug`, `eyebrow`, `description`, `date`, `tech`, optional `stat` and `diagram`).
- `content/projects/`: personal projects and open source contributions (`kind`, `year`, `tags`, `status`, links).
- `content/writing/`: essays (`date`, `excerpt`, `readTime`, `tags`).

Set `draft: true` to keep an entry out of the site, the search index and the feed. Long paragraphs are broken at sentence boundaries when the site is built (`src/lib/rehype-short-paragraphs.ts`); no words change. The home, About, Now and Resume pages keep their words in `src/content/pages/`, and site-wide facts are in `src/content/site.ts`.

### Adding an entry

1. Write the MDX file. Its route is `/<section>/<slug>`, and its headings get ids from their text, which section links and search use.
2. Add the slug to the motif that suits it in `src/particles/motifs.js`, then run `npx tsx scripts/build-stills.ts` to render its pond still in both themes (`public/grain/<slug>.webp`, recorded in `src/particles/stills.json`, and `public/day/grain/<slug>.webp`). Pass `--all` to refresh all stills and the footer shoreline. Until then the entry's miniature still animates and the still is simply not shown.
3. Optionally place it in topics, aliases or curated related links in `src/data/discovery.ts` (see Datasets).
4. Run `npm test`: the data tests fail if any curated id, topic or section reference no longer points at real content.

## How the site is put together

| Path | What it holds |
|---|---|
| `src/pages/` | One folder per page. UI copy for each component sits beside it in `constants.ts`. |
| `src/components/` | Shared pieces: header, footer, article layout, prose, rows, the hero field. |
| `src/features/` | The discovery and reading features, one folder each (see below). |
| `src/catalog/` | The content catalogue: one record per published entry with a stable id (`work:maverick-iq`, `projects:roundhouse`, `writing:four-queues-one-gpu`), built from the frontmatter, the build-time heading and text index, and `src/data`. |
| `src/data/` | Reviewable datasets keyed by entry id (see Datasets). |
| `src/particles/` | The hero field (`engine.ts`, forms in `forms/`), the entry miniatures, the shoreline under the footer and the motif painter. |
| `src/effects/` | The Angles pointer, the symbols a click pops out of it (`pop.ts`), the name gathering on the home page and the full-screen hero. |
| `src/styles/` | Tokens (`tokens.css`, the one source of colour, type and spacing), the page grid and print rules (`base.css`). |
| `scripts/` | Build steps: postbuild outputs, OG images, diagrams, stills, theme sync. |
| `tests/e2e/` | Playwright journeys and the all-routes sweep. |

### Themes

The site is dark until a visitor presses the sun or moon in the header. The choice is stored as `grain:v1:theme`; an inline script in `index.html` puts it on `<html data-mode>` before the first paint, and `src/lib/theme.ts` keeps it from then on. Colours come from the two blocks in `src/styles/tokens.css`. Canvases read the mode through `src/lib/mode.ts` and redraw when it changes. Stills, diagrams and the shoreline have a light version at the same path under `public/day/`; `npm run diagrams` and `scripts/build-stills.ts` render both. `public/banks.webp` and `public/day/banks.webp` are source images. Print always uses ink on white.

Vite builds the catalogue from MDX frontmatter and heading ids. Article components load by route. Search and the filterable indexes import the plain-text corpus through `src/catalog/bodyText.ts`.

`npm run build` then writes, through `scripts/postbuild.ts`:

- `dist/sitemap.xml`, covering every page, topic collection and entry;
- `dist/rss.xml`, the essays feed (see RSS);
- `dist/og/*.png`, one Open Graph image per entry and a default, drawn with Satori and resvg in the site's palette;
- a static `index.html` per route with the page body, title, description, canonical URL and social tags. React hydrates the default views. Filtered URLs, alternate views and the private `/saved` page (marked `noindex`) render on the client. Input made while the page loads is replayed when its controls are ready.

`public/404.html` sends any other path back into the app, which restores it, so deep links work on GitHub Pages.

## Datasets

All in `src/data/`, typed by `src/data/types.ts` and checked by `src/data/__tests__/data.test.ts` against the MDX on disk. Each fact cites the heading of the article it comes from.

- `discovery.ts`: the topics (label, scope, the frontmatter tags that place an entry in each, explicit includes and excludes), search aliases per entry, and curated related links with the thread they share. The site fills related links beyond the curated ones from shared topics and technologies (`relatedFor` in `src/catalog/catalog.ts`).
- `overviews.ts`: the quick-read overview of each case study (problem, responsibility, decision, trade-off, outcome) and its jumps into the full article.
- `walkthroughs-work.ts`, `walkthroughs-projects.ts`: the architecture walkthroughs, with nodes on a 6 by 4 grid, directed edges, ordered scenarios, each step marked as described in the article or a simplified explanation, and what the article does not cover.
- `timeline.ts`: roles and education for the About timeline, at the precision the résumé gives. Essay, case study, project and contribution events are derived from the frontmatter.

## Features

- **Search.** The header's Search button, or Command+K (macOS) and Control+K. Searches titles, topics, technologies, aliases, summaries, headings and the full text of every entry, and finds the Resume, Profile, About and Now pages and the email address (`src/features/search/pages.ts`), with typo tolerance on longer words; short terms such as Go, AI and RAG match whole words only. Results are grouped by type; a heading match opens that section. With an empty field it offers Saved, Topics, recent searches and articles to continue.
- **Related work.** "Continue exploring" at the end of each entry: editorial links first, then entries that share a topic or technology, plus links to the entry's topics.
- **Topics.** `/topics` and `/topics/<slug>` (for example `/topics/retrieval-systems`), filterable by type with `?type=work|projects|writing`. The optional map at `/topics?view=map` links related entries and keeps the selected topic and entry in the URL.
- **Work filters.** `/work` has search, domain and technology filters and order (`/work?tech=Python&sort=oldest`). Projects and Writing keep their search and filters; all list state lives in the URL, and an entry's back link returns to the filtered list and its scroll position.
- **Profile.** `/overview` collects four work outcomes, three projects, contact details and the résumé links.
- **Case study overviews.** Each case study offers Overview and Full case study (`/work/maverick-iq?view=overview`).
- **Reading tools.** On every entry: a reading progress line, "Continue reading" on a later visit, a Copy button on code blocks, a link mark on each heading (`?section=<heading-id>` links land on that heading), an expandable figure viewer, Copy link for the whole piece in the view being read, focus mode, and Print or save as PDF.
- **Saved items.** Save from any entry header; `/saved` lists saved items and, if turned on, recently read entries.
- **RSS.** `/rss.xml`, linked from Writing, the footer and the page head.
- **Architecture walkthroughs.** "How it works" above the four case studies and five projects: a schematic of selectable parts and a step-by-step walkthrough of the normal path and any documented failure paths.
- **Timeline.** On About (`/about#timeline`), grouped by year with filters (`/about?timeline=essays`).

### Keyboard

| Keys | Where | Does |
|---|---|---|
| Command+K, Control+K | anywhere | Open search |
| Up, Down, Enter, Escape | search | Move through results, open one, close |
| Escape | figure viewer, walkthrough focused view, focus mode, full-screen hero | Close or leave |
| Arrow keys, plus, minus, 0 | figure viewer | Pan, zoom in and out, reset |

## Visitor storage

Saved items, history and positions stay in the visitor's browser and are never sent anywhere or written into URLs, the build or the feed. Keys are versioned (`grain:v1:`); see `src/lib/storage.ts` and `src/lib/visitor.ts`.

| Key | Holds | Cleared from |
|---|---|---|
| `grain:v1:saved` | saved entries | Remove on `/saved` (with undo) |
| `grain:v1:history-on`, `grain:v1:history` | the opt-in switch and up to 12 recently read entries | `/saved` |
| `grain:v1:searches` | up to 6 searches whose result was opened | search panel, `/saved` |
| `grain:v1:positions` | reading positions (section and offset) | `/saved`; finishing an article clears its own |
| `grain:v1:theme` | the chosen theme, light or dark | browser site data |
| `grain:v1:list-return` (session storage) | the list and scroll position an entry's back link returns to in this tab | closing the tab |
| `grain:v1:last-list` | the last list address per section, so a later tab's back link can return to a filtered list that holds the entry (records older than 30 days are ignored) | browser site data |
| `grain:v1:scroll` (session storage) | scroll positions per history entry, so a reload or Back returns to the same place | closing the tab |
| `grain:name`, `grain:sound` (session storage) | the name gathered once this session; whether sound was turned on | closing the tab |

When local storage is blocked the stores fall back to session storage, then to memory, and `/saved` says which applies. Different browsers, devices and origins never share this data.

## RSS

The feed links start with `SITE_ORIGIN` in `src/lib/site.ts`. `SITE_URL=https://example.test/sub npm run build` gives it another base, including a subpath. The output is deterministic: the same content builds a byte-identical feed. A feed reader subscribes to the hosted address, `https://shusingh.github.io/rss.xml`. There is no project releases feed, because no project records a release date.

## Tests

- `npm test` runs the Vitest suites in each `__tests__/` folder: the datasets against the MDX, the catalogue and related links for all 49 entries, and each feature's pure logic (search ranking, filters, storage, timeline events, the feed, walkthrough layout).
- `npm run test:e2e` runs every journey in Chromium and Firefox: one spec per feature, a check that each rendered heading id matches the index, and `sweep.spec.ts`, which loads every route at 320, 390, 720, 1024 and 1440 px and fails on console errors, failed requests, horizontal overflow, or serious accessibility violations (axe, at 390 and 1440 px). `theme.spec.ts` runs the same accessibility check on the pages in the light theme.

WebKit is not part of the suite: it does not start on the Linux host the suite was written on. Safari, real phones and screen readers need checking by hand.

## Known limitations

- Headless Firefox on the development host has no WebGL, so its runs exercise the hero's 2D renderer; Chromium runs use software WebGL.
- The architecture walkthroughs cover nine entries; other projects keep their static diagrams.
