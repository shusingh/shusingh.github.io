import { createContext, type ReactNode } from 'react';

/**
 * A figure handed to the viewer: a raster or SVG image, or a rendered diagram drawn again at its own size.
 * `name` says which figure it is when there is no caption: an image's alt text, a diagram's own labels.
 */
export type ViewerFigure =
  | { kind: 'image'; src: string; alt: string; caption: string; name: string; width?: number; height?: number }
  | { kind: 'node'; node: ReactNode; caption: string; name: string; width: number; frameClass?: string };

export type OpenFigure = (figure: ViewerFigure, opener: HTMLElement) => void;

/** Provided by the article body (src/components/Prose); figures outside an article have no viewer. */
export const FigureViewerContext = createContext<OpenFigure | null>(null);
