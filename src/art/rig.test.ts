import { describe, expect, it } from 'vitest';
import { MOVES } from '../logic/moves';
import type { MoveId } from '../logic/types';
import { HURT_BOXES } from '../logic/hits';
import { SHAPES, pathBounds } from './parts';
import { MOVE_POSES, POSES, type Pose, type PoseName } from './poses';
import { RIG, footPoints, handPoint, headToHip, liftOf, lowestFootY, MAT_Y, shadowScale, strikeGap, torsoToHip, type Rig, type Vec } from './rig';

/** Today's skeleton, frozen: the art before the new fighter look. */
const TODAY_RIG: Rig = {
  thigh: 58, shin: 57, shoulder: { x: 2, y: -66 }, head: { x: 2, y: -100 }, upperArm: 40,
  sole: { heel: -12, toe: 31, y: 8 }, scale: 1,
};

const KICKS = ['body', 'head', 'push', 'axe'] as const satisfies readonly MoveId[];
type Kick = (typeof KICKS)[number];

/** Drawn after the old figure was replaced, so there are no old numbers for them. */
const BACK_POSES = ['backKick'] as const satisfies readonly PoseName[];
/** Drawn in the air: their feet are not on the mat. */
const AIR_POSES = ['jumpSide'] as const satisfies readonly PoseName[];
type OldPose = Exclude<PoseName, (typeof BACK_POSES)[number] | (typeof AIR_POSES)[number]>;

/**
 * Today's measurements (TODAY_RIG with today's POSES), rounded to 0.1. Written down once and never
 * recomputed: the new figure is held to them.
 * - ground: the lowest foot point in the guard pose, below the hip.
 * - lowest: the same for every pose the old figure had.
 * - gap: how far each kick's strike pose leaves the near foot from the move's strike point.
 */
const BASELINE: { ground: number; lowest: Record<OldPose, number>; gap: Record<Kick, number> } = {
  ground: 121.9,
  lowest: {
    guard: 121.9, guardB: 125.2, block: 126, punch: 120.7, body: 117.9, head: 115.3, push: 119.9, step: 122.2,
    hit: 120.8, legBlock: 119, axeRaise: 116.3, axe: 118.3, chamber: 120.4,
  },
  gap: { body: 7.2, head: 21.1, push: 6.7, axe: 24.4 },
};

const ZERO: Pose = { dx: 0, dy: 0, t: 0, h: 0, fT: 0, fS: 0, fF: 0, nT: 0, nS: 0, nF: 0, faU: 0, faF: 0, naU: 0, naF: 0 };

describe('rig joint sums', () => {
  it('a straight leg hangs the sole below the hip', () => {
    const { heel, toe } = footPoints(ZERO, 'near', TODAY_RIG);
    expect(heel).toEqual({ x: -12, y: 123 });
    expect(toe).toEqual({ x: 31, y: 123 });
  });

  it('a thigh at -90 points the leg forward', () => {
    const { toe } = footPoints({ ...ZERO, nT: -90 }, 'near', TODAY_RIG);
    expect(toe.x).toBeCloseTo(123, 1);
    expect(toe.y).toBeCloseTo(-31, 1);
  });

  it('the far leg follows its own angles, and dx/dy and scale apply', () => {
    const p = { ...ZERO, dx: 5, dy: -3, fT: -90 };
    expect(footPoints(p, 'far', TODAY_RIG).toe.x).toBeCloseTo(5 + 123, 1);
    expect(footPoints(p, 'near', TODAY_RIG).toe).toEqual({ x: 36, y: 120 });
    const half = footPoints(ZERO, 'near', { ...TODAY_RIG, scale: 0.5 });
    expect(half.heel).toEqual({ x: -6, y: 61.5 });
  });

  it('the instep sits between heel and toe, above the sole', () => {
    expect(footPoints(ZERO, 'near', TODAY_RIG).instep).toEqual({ x: 9.5, y: 107 });
  });

  it('torso and head points turn with the torso and head', () => {
    const tip = torsoToHip({ ...ZERO, t: 90 }, { x: 0, y: -10 }, TODAY_RIG);
    expect(tip.x).toBeCloseTo(10, 6);
    expect(tip.y).toBeCloseTo(0, 6);
    expect(headToHip(ZERO, { x: 0, y: 0 }, TODAY_RIG)).toEqual({ x: 2, y: -100 });
    const turned = headToHip({ ...ZERO, h: 90 }, { x: 0, y: -10 }, TODAY_RIG);
    expect(turned.x).toBeCloseTo(12, 6);
    expect(turned.y).toBeCloseTo(-100, 6);
  });

  it('a pose seen from behind is mirrored, but dx still moves it forward', () => {
    const p: Pose = { ...ZERO, dx: 5, yaw: 180, head: { x: -9, y: -110 } };
    expect(footPoints(p, 'near', TODAY_RIG).toe.x).toBeCloseTo(5 - 31, 6);
    expect(headToHip(p, { x: 0, y: 0 }, TODAY_RIG).x).toBeCloseTo(5 + 9, 6);
    expect(headToHip(p, { x: 0, y: 0 }, TODAY_RIG).y).toBeCloseTo(-110, 6);
  });

  it('the ankle is above the sole, and the hand at the end of the arm', () => {
    expect(footPoints(ZERO, 'near', TODAY_RIG).ankle).toEqual({ x: 0, y: 115 });
    expect(handPoint(ZERO, 'near', TODAY_RIG)).toEqual({ x: 2, y: -66 + 40 + 43 });
  });

  it('strikeGap is the nearest of heel, toe and instep to the strike point', () => {
    const p = { ...ZERO, nT: -90 };
    const move = { ...MOVES.body, reach: 123, strikeY: -31 };
    expect(strikeGap(p, move, TODAY_RIG)).toBeCloseTo(0, 6);
  });
});

/** The four corners of a path's bounds. */
const corners = (d: string): Vec[] => {
  const b = pathBounds(d);
  return [{ x: b.x0, y: b.y0 }, { x: b.x1, y: b.y0 }, { x: b.x0, y: b.y1 }, { x: b.x1, y: b.y1 }];
};
const expectInside = (v: Vec, box: { x0: number; x1: number; y0: number; y1: number }, slack: number) => {
  expect(v.x, `x of (${v.x.toFixed(1)}, ${v.y.toFixed(1)})`).toBeGreaterThanOrEqual(box.x0 - slack);
  expect(v.x, `x of (${v.x.toFixed(1)}, ${v.y.toFixed(1)})`).toBeLessThanOrEqual(box.x1 + slack);
  expect(v.y, `y of (${v.x.toFixed(1)}, ${v.y.toFixed(1)})`).toBeGreaterThanOrEqual(box.y0 - slack);
  expect(v.y, `y of (${v.x.toFixed(1)}, ${v.y.toFixed(1)})`).toBeLessThanOrEqual(box.y1 + slack);
};

describe('the new figure', () => {
  it('stands on the mat at today\'s height in the guard pose', () => {
    expect(Math.abs(lowestFootY(POSES.guard) - BASELINE.ground)).toBeLessThanOrEqual(2);
  });

  it('measures the sole the foot is drawn with', () => {
    const foot = pathBounds(SHAPES.foot.o);
    expect(RIG.sole.y, 'the sole is the bottom of the drawn foot').toBe(foot.y1);
    expect(RIG.sole.heel).toBeGreaterThanOrEqual(foot.x0);
    expect(RIG.sole.heel).toBeLessThanOrEqual(foot.x0 + 3);
    expect(RIG.sole.toe).toBeLessThanOrEqual(foot.x1);
    expect(RIG.sole.toe).toBeGreaterThanOrEqual(foot.x1 - 3);
  });

  it('wears the trunk protector inside the body hit area', () => {
    for (const v of corners(SHAPES.hogu.o)) expectInside(torsoToHip(POSES.guard, v), HURT_BOXES.body, 3);
  });

  it('wears the head guard inside the head hit area', () => {
    for (const v of corners(SHAPES.guard.o)) expectInside(headToHip(POSES.guard, v), HURT_BOXES.head, 3);
  });
});

describe('the new figure in every pose', () => {
  it.each(KICKS)('%s ends at least as close to its strike point as the old figure did', (id) => {
    const gap = strikeGap(POSES[MOVE_POSES[id].strike], MOVES[id]);
    expect(gap, `gap ${gap.toFixed(1)}`).toBeLessThanOrEqual(BASELINE.gap[id] + 0.5);
  });

  // Each pose against its own old foot height, so a foot can't move above or below the mat
  // unnoticed (the new figure is within 0.4 of the old one in every pose).
  it.each(Object.keys(BASELINE.lowest) as OldPose[])('%s keeps its feet where the old figure had them', (name) => {
    const low = lowestFootY(POSES[name]);
    expect(Math.abs(low - BASELINE.lowest[name]), `lowest foot ${low.toFixed(1)}`).toBeLessThanOrEqual(1);
  });

  it.each(BACK_POSES)('%s stands on the mat', (name) => {
    const low = lowestFootY(POSES[name]);
    expect(Math.abs(low - BASELINE.ground), `lowest foot ${low.toFixed(1)}`).toBeLessThanOrEqual(1);
  });

  it('the back kick puts the heel forward, above the belt', () => {
    const { heel } = footPoints(POSES.backKick, 'near');
    expect(heel.x).toBeCloseTo(146.8, 0);
    expect(heel.y).toBeCloseTo(-16.1, 0);
    expect(strikeGap(POSES.backKick, MOVES.backKick)).toBeLessThanOrEqual(7);
  });

  // Stage 5: the rear (far) leg kicks, the heel on the protector.
  it('the jumping side kick puts the far heel on the protector, 140 forward', () => {
    const { heel } = footPoints(POSES.jumpSide, 'far');
    expect(Math.abs(heel.x - 140), `heel x ${heel.x.toFixed(1)}`).toBeLessThanOrEqual(12);
    expect(Math.abs(heel.y + 50), `heel y ${heel.y.toFixed(1)}`).toBeLessThanOrEqual(15);
    expect(heel.y).toBeGreaterThanOrEqual(HURT_BOXES.body.y0);
    expect(heel.y).toBeLessThanOrEqual(HURT_BOXES.body.y1);
  });

  it('only a fighter in the air is off the mat, with a smaller shadow', () => {
    expect(lowestFootY(POSES.guard)).toBeCloseTo(MAT_Y, 1);
    for (const name of Object.keys(BASELINE.lowest) as OldPose[]) expect(shadowScale(POSES[name]), name).toBe(1);
    expect(shadowScale(POSES.backKick)).toBe(1);
    expect(liftOf(POSES.jumpSide)).toBeGreaterThan(40);
    expect(shadowScale(POSES.jumpSide)).toBeLessThan(0.75);
  });

  it('with the chest turned towards us the near thigh is shorter and the joints move apart', () => {
    const side = footPoints(ZERO, 'near').ankle;
    const open = footPoints({ ...ZERO, open: 1 }, 'near').ankle;
    expect(open.x - side.x).toBeCloseTo(-7 * RIG.scale, 6);
    expect(side.y - open.y).toBeCloseTo(0.14 * RIG.thigh * RIG.scale, 6);
    expect(footPoints({ ...ZERO, open: 1 }, 'far').ankle.x).toBeCloseTo(7 * RIG.scale, 6);
    expect(handPoint({ ...ZERO, open: 1 }, 'near').x - handPoint(ZERO, 'near').x).toBeCloseTo(-17 * RIG.scale, 6);
    expect(handPoint({ ...ZERO, open: 1 }, 'far').y - handPoint(ZERO, 'far').y).toBeCloseTo(4 * RIG.scale, 6);
  });
});
