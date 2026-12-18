import { GAME_H, GAME_W } from '../logic/constants';

/** Above this the canvas costs too much fill rate for little visible gain. */
const MAX_RENDER_SCALE = 3;

/**
 * How many device pixels to draw per game unit, so the browser never stretches the canvas
 * (a stretched canvas blurs text and outlines). The game keeps its 1280x720 layout units.
 */
export function renderScale(dpr: number, viewW: number, viewH: number): number {
  const fit = Math.min(viewW / GAME_W, viewH / GAME_H);
  return Math.min(MAX_RENDER_SCALE, Math.max(1, Math.round(dpr * fit * 1000) / 1000));
}

/** The scale for this page, chosen once at load (1 outside a browser, e.g. in tests). */
export const RENDER_SCALE =
  typeof window === 'undefined' ? 1 : renderScale(window.devicePixelRatio || 1, window.innerWidth, window.innerHeight);

/**
 * The layout position nearest to `u` that is drawn on a whole canvas pixel. `size` is the layout's
 * width or height: the camera (fitView) zooms around its middle, onto a canvas rounded to whole pixels.
 */
export function snapToPixel(u: number, size: number, scale: number): number {
  const middle = Math.round(size * scale) / 2;
  return (Math.round((u - size / 2) * scale + middle) - middle) / scale + size / 2;
}
