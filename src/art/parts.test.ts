import { describe, expect, it } from 'vitest';
import { ALL_PART_KEYS, PART_BOXES, TEX_SCALE, partSvg } from './parts';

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
    expect(partSvg('head-blue')).toContain('#2f62d9');
    expect(partSvg('fore-near-red')).toContain('#e8322f');
  });

  it('builds all 16 parts', () => {
    expect(ALL_PART_KEYS).toHaveLength(16);
    for (const k of ALL_PART_KEYS) expect(partSvg(k)).toMatch(/^<svg[\s\S]*<\/svg>$/);
  });
});
