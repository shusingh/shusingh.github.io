/* Zoom and pan for the figure viewer: a scale about the stage's centre plus an offset in screen px. */

export const ZOOM_LIMITS = { min: 0.2, max: 6, step: 1.4, pan: 48 } as const;

export interface Size {
  width: number;
  height: number;
}

export interface View {
  scale: number;
  x: number;
  y: number;
}

/** The scale at which the whole figure fits the stage. */
export function fitScale(content: Size, stage: Size): number {
  if (content.width <= 0 || content.height <= 0 || stage.width <= 0 || stage.height <= 0) return 1;
  return Math.min(stage.width / content.width, stage.height / content.height);
}

export function clampScale(scale: number): number {
  return Math.min(ZOOM_LIMITS.max, Math.max(ZOOM_LIMITS.min, scale));
}

/** Keeps the figure on the stage: it can be panned only as far as its scaled size overhangs the stage. */
export function clampPan(view: View, content: Size, stage: Size): View {
  const limitX = Math.max(0, (content.width * view.scale - stage.width) / 2);
  const limitY = Math.max(0, (content.height * view.scale - stage.height) / 2);
  return {
    scale: view.scale,
    // `|| 0` turns -0 into 0.
    x: Math.min(limitX, Math.max(-limitX, view.x)) || 0,
    y: Math.min(limitY, Math.max(-limitY, view.y)) || 0,
  };
}

/** Whether the figure overhangs the stage at this scale, so it can be panned. */
export function canPan(scale: number, content: Size, stage: Size): boolean {
  return content.width * scale > stage.width + 1 || content.height * scale > stage.height + 1;
}

/** Zooms by `factor` about a point given relative to the stage's centre, keeping that point still. */
export function zoomAbout(view: View, factor: number, point: { x: number; y: number }): View {
  const scale = clampScale(view.scale * factor);
  const ratio = scale / view.scale;
  return { scale, x: point.x - (point.x - view.x) * ratio, y: point.y - (point.y - view.y) * ratio };
}
