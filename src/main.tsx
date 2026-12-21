import '@fontsource/zen-old-mincho/latin-400.css';
import '@fontsource/zen-old-mincho/latin-500.css';
import '@fontsource/zen-old-mincho/latin-600.css';
import './styles/fonts.css';
import '@fontsource/m-plus-1-code/latin-400.css';
import '@fontsource/m-plus-1-code/latin-500.css';
import './styles/tokens.css';
import './styles/base.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import { App } from './App';
import { initClarity } from './lib/clarity';
import { installGrainTexture } from './lib/grain-texture';

const root = document.getElementById('root');
if (!root) throw new Error('Root element #root was not found.');

installGrainTexture();
initClarity();

createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
