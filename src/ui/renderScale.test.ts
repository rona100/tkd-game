import { describe, expect, it } from 'vitest';
import { renderScale } from './renderScale';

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
