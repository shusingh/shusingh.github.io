import '@fontsource/zen-old-mincho/latin-400.css';
import '@fontsource/zen-old-mincho/latin-500.css';
import '@fontsource/zen-old-mincho/latin-600.css';
import './styles/fonts.css';
import '@fontsource/m-plus-1-code/latin-400.css';
import '@fontsource/m-plus-1-code/latin-500.css';
import './styles/tokens.css';
import './styles/base.css';

import { StrictMode } from 'react';
import '@/effects/fireflies';
import '@/effects/pop';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import { App } from './App';
import { openTimelineYears } from './features/timeline/openYears';
import { keepHistoryState } from './lib/keepHistoryState';
import { initClarity } from './lib/clarity';
import { installGrainTexture } from './lib/grain-texture';
import { startTheme } from './lib/theme';

const root = document.getElementById('root');
if (!root) throw new Error('Root element #root was not found.');

keepHistoryState();
startTheme();
installGrainTexture();
initClarity();

const app = (overStatic = false) => (
  <StrictMode>
    <BrowserRouter>
      <App overStatic={overStatic} />
    </BrowserRouter>
  </StrictMode>
);

// Shareable section links still use the full article. Filters and alternate views change its markup.
const route = location.pathname.replace(/\/$/, '') || '/';
// GitHub Pages serves directory URLs with a trailing slash. Match the canonical path before hydration.
if (root.dataset.route === route && route !== location.pathname) {
  history.replaceState(history.state, '', route + location.search + location.hash);
}
const params = new URLSearchParams(location.search);
const personalised = ['q', 'tag', 'type', 'kind', 'domain', 'tech', 'sort', 'timeline', 'view'].some((key) => params.has(key));
// The static timeline has all years collapsed. A restored history entry may have expanded years.
const expanded = route === '/about' && openTimelineYears(history.state?.usr).length > 0;
if (root.dataset.route === route && !personalised && !expanded && route !== '/saved') {
  hydrateRoot(root, app());
} else {
  createRoot(root).render(app(root.dataset.route === route));
}
