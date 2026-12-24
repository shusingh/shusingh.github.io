import type { ReactNode } from 'react';

import { asset } from '@/lib/asset';
import { artwork } from '@/lib/mode';
import { useMode } from '@/lib/theme';
import { mountMiniature } from '@/particles/miniature';

/** Pause and play for a pond scene. src/particles/scene.js swaps the label and the icon. */
export function SceneControl({ label }: { label: string }) {
  return (
    <button type="button" aria-label={`Pause ${label}`}>
      <svg viewBox="0 0 20 20" width={16} height={16} aria-hidden="true">
        <path d="M7 5V15M13 5V15" stroke="currentColor" strokeWidth={2} />
        <path d="M6 4L16 10L6 16Z" fill="currentColor" />
      </svg>
    </button>
  );
}

/** The static pond still for an entry, rendered from its seeded scene by tools/grain-stills.mjs. Decorative. */
export function PondPrint({ slug, kind = 'row' }: { slug: string; kind?: 'row' | 'detail' | 'essay' | 'contribution' }) {
  const now = useMode();
  return (
    <img
      className={`pond-print pond-${kind}`}
      src={asset(artwork(`/grain/${slug}.webp`, now))}
      alt=""
      width={1440}
      height={560}
      loading="lazy"
      decoding="async"
      // A new entry has no still until scripts/build-stills.ts renders one; hide the gap instead of a broken image.
      onError={(event) => {
        event.currentTarget.hidden = true;
      }}
    />
  );
}

/** The animated miniature beside an entry's heading; the still stands in until the scene starts, and for reduced motion. */
export function Miniature({ slug }: { slug: string }) {
  return (
    <div className="miniature" data-slug={slug} ref={mountMiniature}>
      <PondPrint slug={slug} kind="detail" />
      <canvas aria-hidden="true" />
      <SceneControl label="illustration" />
    </div>
  );
}

/** An entry's eyebrow, title and lede beside its animated miniature; on narrow screens the art follows the introduction. */
export function EntryIntro({ slug, children }: { slug: string; children: ReactNode }) {
  return (
    <div className="entry-intro">
      <div className="entry-copy">{children}</div>
      <Miniature slug={slug} />
    </div>
  );
}
