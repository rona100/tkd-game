import { describe, expect, it } from 'vitest';
import { renderScale, snapToPixel } from './renderScale';

describe('renderScale', () => {
  it('draws at the real screen pixels the 1280x720 game fills', () => {
    expect(renderScale(1, 1280, 720)).toBe(1);
    expect(renderScale(1.5, 1600, 900)).toBe(1.875); // 2400 device pixels wide
    expect(renderScale(2, 1280, 720)).toBe(2);
  });

  it('fits the limiting side of the window', () => {
    expect(renderScale(1, 1920, 720)).toBe(1); // height limits
    expect(renderScale(1, 2560, 1080)).toBe(1.5);
  });

  it('never draws below the game size, and caps the cost on huge screens', () => {
    expect(renderScale(1, 800, 450)).toBe(1);
    expect(renderScale(3, 3840, 2160)).toBe(3);
  });
});

describe('snapToPixel', () => {
  /** Where a layout position is drawn: the camera zooms around the middle of the canvas. */
  const drawnAt = (u: number, size: number, scale: number) => (u - size / 2) * scale + Math.round(size * scale) / 2;

  it('moves a position to the nearest whole screen pixel', () => {
    for (const scale of [1, 1.25, 1.267, 1.313, 1.5, 2]) {
      for (const size of [1280, 720]) {
        for (const u of [0, 24, 23.5, 206.5, 694.5]) {
          const px = drawnAt(snapToPixel(u, size, scale), size, scale);
          expect(px, `${u} of ${size} at ${scale}`).toBeCloseTo(Math.round(px), 6);
          expect(Math.abs(px - drawnAt(u, size, scale)), `${u} of ${size} at ${scale}`).toBeLessThanOrEqual(0.5 + 1e-9);
        }
      }
    }
  });

  it('leaves a position that is already on a pixel', () => {
    expect(snapToPixel(24, 1280, 1)).toBe(24);
    expect(snapToPixel(24, 1280, 1.5)).toBeCloseTo(24, 9);
  });
});
