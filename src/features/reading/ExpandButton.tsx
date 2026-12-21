import { useContext } from 'react';

import { shortName } from './articleText';
import { READING_STRINGS as S } from './constants';
import { FigureViewerContext, type ViewerFigure } from './figureContext';
import { ExpandIcon } from './icons';
import styles from './ArticleTools.module.css';

/**
 * Opens a figure in the viewer. `describe` is called on click, with the button, so it can read the figure as it
 * is rendered (its caption, its size). Renders nothing outside an article, where there is no viewer.
 */
export function ExpandButton({
  name,
  describe,
  placement = 'corner',
}: {
  name: string;
  describe: (button: HTMLButtonElement) => ViewerFigure | null;
  /** Over the image's top corner, or at the right of the caption line (before the figcaption) for a diagram. */
  placement?: 'corner' | 'caption';
}) {
  const open = useContext(FigureViewerContext);
  if (!open) return null;
  return (
    <button
      type="button"
      className={`${styles.expand} ${placement === 'caption' ? styles.expandCaption : ''}`}
      aria-label={name ? S.figure.expandLabel(shortName(name)) : S.figure.expand}
      title={S.figure.expand}
      onClick={(e) => {
        const figure = describe(e.currentTarget);
        if (figure) open(figure, e.currentTarget);
      }}
    >
      <ExpandIcon />
    </button>
  );
}
