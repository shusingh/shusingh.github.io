import { StrictMode } from 'react';
import { prerender } from 'react-dom/static';
import { StaticRouter } from 'react-router-dom';

import { App } from './App';

/** Wait for the route and its MDX before emitting HTML. Never publish a Suspense fallback. */
export async function render(path: string) {
  const errors: unknown[] = [];
  const { prelude } = await prerender(
    <StrictMode>
      <StaticRouter location={path}>
        <App />
      </StaticRouter>
    </StrictMode>,
    {
      onError: (error) => {
        errors.push(error);
      },
    }
  );
  const html = await new Response(prelude).text();
  if (errors.length) throw errors[0];
  return html;
}
