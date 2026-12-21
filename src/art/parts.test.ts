import { describe, expect, it } from 'vitest';
import { ALL_PART_KEYS, PART_BOXES, TEX_SCALE, circlePath, partSvg, pathBounds, shapeOf } from './parts';

describe('partSvg', () => {
  it('builds a full SVG document with the part box as viewBox', () => {
    const svg = partSvg('torso-red');
    expect(svg.startsWith('<svg')).toBe(true);
    const [x, y, w, h] = PART_BOXES.torso;
    expect(svg).toContain(`viewBox="${x} ${y} ${w} ${h}"`);
    expect(svg).toContain(`width="${w * TEX_SCALE}"`);
  });

  it('uses the team colors', () => {
    expect(partSvg('torso-red')).toContain('#e8322f');
    expect(partSvg('torso-blue')).toContain('#2f62d9');
    expect(partSvg('torso-back-red')).toContain('#e8322f');
    expect(partSvg('torso-back-blue')).toContain('#2f62d9');
    for (const view of ['half', 'chest'] as const) {
      expect(partSvg(`torso-${view}-red`)).toContain('#e8322f');
      expect(partSvg(`torso-${view}-blue`)).toContain('#2f62d9');
    }
    expect(partSvg('head-blue')).toContain('#2f62d9');
    expect(partSvg('fore-near-red')).toContain('#e8322f');
  });

  it('builds all 32 parts', () => {
    expect(ALL_PART_KEYS).toHaveLength(32);
    for (const k of ALL_PART_KEYS) expect(partSvg(k)).toMatch(/^<svg[\s\S]*<\/svg>$/);
  });
});

describe('part shapes', () => {
  it('draws every path with absolute M, L, C and Z only, inside its texture box', () => {
    for (const k of ALL_PART_KEYS) {
      const [x, y, w, h] = PART_BOXES[shapeOf(k)];
      const paths = [...partSvg(k).matchAll(/ d="([^"]*)"/g)].map((m) => m[1]);
      expect(paths.length, k).toBeGreaterThan(0);
      for (const d of paths) {
        expect(d, k).toMatch(/^[MLCZ0-9.,\s-]+$/);
        const b = pathBounds(d);
        expect(b.x0 - 1.5, `${k} left: ${d}`).toBeGreaterThanOrEqual(x);
        expect(b.y0 - 1.5, `${k} top: ${d}`).toBeGreaterThanOrEqual(y);
        expect(b.x1 + 1.5, `${k} right: ${d}`).toBeLessThanOrEqual(x + w);
        expect(b.y1 + 1.5, `${k} bottom: ${d}`).toBeLessThanOrEqual(y + h);
      }
    }
  });

  it('pathBounds covers every coordinate pair, control points included', () => {
    expect(pathBounds('M-3,4 C10,-8 2,2 5,6 L1.5,20 Z')).toEqual({ x0: -3, y0: -8, x1: 10, y1: 20 });
  });

  it('circlePath is a closed circle of four curves', () => {
    const d = circlePath(8, -46, 8);
    expect(d.match(/C/g)).toHaveLength(4);
    expect(d.trim().endsWith('Z')).toBe(true);
    const b = pathBounds(d);
    expect(b.x0).toBeCloseTo(0, 6);
    expect(b.x1).toBeCloseTo(16, 6);
    expect(b.y0).toBeCloseTo(-54, 6);
    expect(b.y1).toBeCloseTo(-38, 6);
  });
});
