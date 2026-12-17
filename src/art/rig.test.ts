import { describe, expect, it } from 'vitest';
import { MOVES } from '../logic/moves';
import type { MoveId } from '../logic/types';
import { MOVE_POSES, POSES, type Pose, type PoseName } from './poses';
import { RIG, footPoints, headToHip, lowestFootY, strikeGap, torsoToHip, type Rig } from './rig';

/** Today's skeleton, frozen: the art before the new fighter look. */
const TODAY_RIG: Rig = {
  thigh: 58, shin: 57, shoulder: { x: 2, y: -66 }, head: { x: 2, y: -100 }, upperArm: 40,
  sole: { heel: -12, toe: 31, y: 8 }, scale: 1,
};

const KICKS = ['body', 'head', 'push', 'front', 'sideKick', 'axe'] as const satisfies readonly MoveId[];
type Kick = (typeof KICKS)[number];

/**
 * Today's measurements (TODAY_RIG with today's POSES), rounded to 0.1. Written down once and never
 * recomputed: the new figure is held to them.
 * - ground: the lowest foot point in the guard pose, below the hip.
 * - lowest: the same for every pose.
 * - gap: how far each kick's strike pose leaves the near foot from the move's strike point.
 */
const BASELINE: { ground: number; lowest: Record<PoseName, number>; gap: Record<Kick, number> } = {
  ground: 121.9,
  lowest: {
    guard: 121.9, guardB: 125.2, block: 126, punch: 120.7, body: 117.9, head: 115.3, push: 119.9, step: 122.2,
    hit: 120.8, legBlock: 119, front: 119.9, sideKick: 120.6, axeRaise: 116.3, axe: 118.3, chamber: 120.4,
  },
  gap: { body: 7.2, head: 21.1, push: 6.7, front: 18.6, sideKick: 47, axe: 24.4 },
};

const r1 = (v: number): number => Math.round(v * 10) / 10;

const ZERO: Pose = { dx: 0, dy: 0, t: 0, h: 0, fT: 0, fS: 0, fF: 0, nT: 0, nS: 0, nF: 0, faU: 0, faF: 0, naU: 0, naF: 0 };

describe('rig joint sums', () => {
  it("today's rig is RIG until the new figure arrives", () => {
    expect(RIG).toEqual(TODAY_RIG);
  });

  it('a straight leg hangs the sole below the hip', () => {
    const { heel, toe } = footPoints(ZERO, 'near');
    expect(heel).toEqual({ x: -12, y: 123 });
    expect(toe).toEqual({ x: 31, y: 123 });
  });

  it('a thigh at -90 points the leg forward', () => {
    const { toe } = footPoints({ ...ZERO, nT: -90 }, 'near');
    expect(toe.x).toBeCloseTo(123, 1);
    expect(toe.y).toBeCloseTo(-31, 1);
  });

  it('the far leg follows its own angles, and dx/dy and scale apply', () => {
    const p = { ...ZERO, dx: 5, dy: -3, fT: -90 };
    expect(footPoints(p, 'far').toe.x).toBeCloseTo(5 + 123, 1);
    expect(footPoints(p, 'near').toe).toEqual({ x: 36, y: 120 });
    const half = footPoints(ZERO, 'near', { ...TODAY_RIG, scale: 0.5 });
    expect(half.heel).toEqual({ x: -6, y: 61.5 });
  });

  it('the instep sits between heel and toe, above the sole', () => {
    expect(footPoints(ZERO, 'near').instep).toEqual({ x: 9.5, y: 107 });
  });

  it('torso and head points turn with the torso and head', () => {
    const tip = torsoToHip({ ...ZERO, t: 90 }, { x: 0, y: -10 });
    expect(tip.x).toBeCloseTo(10, 6);
    expect(tip.y).toBeCloseTo(0, 6);
    expect(headToHip(ZERO, { x: 0, y: 0 })).toEqual({ x: 2, y: -100 });
    const turned = headToHip({ ...ZERO, h: 90 }, { x: 0, y: -10 });
    expect(turned.x).toBeCloseTo(12, 6);
    expect(turned.y).toBeCloseTo(-100, 6);
  });

  it('strikeGap is the nearest of heel, toe and instep to the strike point', () => {
    const p = { ...ZERO, nT: -90 };
    const move = { ...MOVES.body, reach: 123, strikeY: -31 };
    expect(strikeGap(p, move)).toBeCloseTo(0, 6);
  });
});

describe("today's measurements", () => {
  it('the guard pose stands at the frozen ground height', () => {
    expect(r1(lowestFootY(POSES.guard))).toBe(BASELINE.ground);
  });

  it.each(Object.keys(POSES) as PoseName[])('%s keeps its lowest foot point', (name) => {
    expect(r1(lowestFootY(POSES[name]))).toBe(BASELINE.lowest[name]);
  });

  it.each(KICKS)('%s keeps its strike gap', (id) => {
    expect(r1(strikeGap(POSES[MOVE_POSES[id].strike], MOVES[id]))).toBe(BASELINE.gap[id]);
  });
});
