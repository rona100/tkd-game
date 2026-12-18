// The back kick's turn (stage 4 design, "a real turn"): the whole body goes round, nothing jumps.
import { describe, expect, it } from 'vitest';
import { newFighter, stepFighter } from '../logic/fighter';
import { MOVES, totalFrames } from '../logic/moves';
import { NO_INPUT } from '../logic/types';
import { FighterPoses, POSES, poseFor, type Pose } from './poses';
import { footPoints, handPoint, headToHip, lowestFootY, type Vec } from './rig';
import { turnBackPath, turnPath } from './turn';
import { viewAt } from './view';

const GROUND = lowestFootY(POSES.guard);
const YAWS = Array.from({ length: 181 }, (_, i) => i);

/** Every pose of a whole back kick, step by step, with the guard pose after it. */
function kick(windup: number, recovery: number): Pose[] {
  const f = { ...newFighter('red'), action: 'attack' as const, move: 'backKick' as const, windup, recovery };
  const steps = windup + MOVES.backKick.active + recovery;
  return [...Array.from({ length: steps }, (_, frame) => poseFor({ ...f, frame }, 0)), POSES.guard];
}

/** Where the fighter's own limbs are on the screen. `front` is the leg in front (and its arm) at the start: near, then far once turned. */
function limbs(p: Pose): Record<string, Vec> {
  const turned = (p.yaw ?? 0) >= 90;
  const [front, rear] = turned ? (['far', 'near'] as const) : (['near', 'far'] as const);
  return {
    frontFoot: footPoints(p, front).ankle, rearFoot: footPoints(p, rear).ankle,
    frontHand: handPoint(p, front), rearHand: handPoint(p, rear),
    head: headToHip(p, { x: 0, y: 0 }), hip: { x: p.dx, y: p.dy },
  };
}

const expectSamePose = (actual: Pose, expected: Pose) => {
  const [a, b] = [limbs(actual), limbs(expected)];
  for (const k of Object.keys(b)) {
    expect(a[k].x, `${k} x`).toBeCloseTo(b[k].x, 1);
    expect(a[k].y, `${k} y`).toBeCloseTo(b[k].y, 1);
  }
};

describe('the turn', () => {
  it('goes from guard to the approved strike, and back to guard', () => {
    const there = turnPath(POSES.guard, POSES.backKick);
    const back = turnBackPath(POSES.guard, POSES.backKick);
    expectSamePose(there(0), POSES.guard);
    expectSamePose(there(1), POSES.backKick);
    expectSamePose(back(0), POSES.backKick);
    expectSamePose(back(1), POSES.guard);
  });

  // The fastest limb is the kicking foot; the body kick's own foot moves up to 47 in a step.
  it.each([['normal', 24, 38], ['missed', 24, 58]])('%s: no hand, foot or head jumps between steps', (_name, windup, recovery) => {
    const limits: Record<string, number> = { frontFoot: 3, rearFoot: 35, frontHand: 16, rearHand: 16, head: 7, hip: 4 };
    const all = kick(windup, recovery).map(limbs);
    for (let i = 1; i < all.length; i++) {
      for (const [k, most] of Object.entries(limits)) {
        const d = Math.hypot(all[i][k].x - all[i - 1][k].x, all[i][k].y - all[i - 1][k].y);
        expect(d, `${k} at step ${i}`).toBeLessThanOrEqual(most);
      }
    }
  });

  it('the fighter turns on the front foot: it stays in place, on the mat', () => {
    const all = kick(24, 38).map(limbs);
    for (const [i, { frontFoot }] of all.entries()) {
      expect(Math.abs(frontFoot.x - all[0].frontFoot.x), `step ${i}`).toBeLessThanOrEqual(12);
      expect(Math.abs(frontFoot.y - all[0].frontFoot.y), `step ${i}`).toBeLessThanOrEqual(3);
      if (i > 0) expect(Math.abs(frontFoot.x - all[i - 1].frontFoot.x), `step ${i}`).toBeLessThanOrEqual(1.5);
    }
  });

  it('a foot is always on the mat', () => {
    for (const [i, p] of kick(24, 38).entries()) expect(Math.abs(lowestFootY(p) - GROUND), `step ${i}`).toBeLessThanOrEqual(1);
    // The raised-knee pose the fast kick may start from stands 3 higher.
    for (const [i, p] of fastKick(12).entries()) expect(Math.abs(lowestFootY(p) - GROUND), `fast, ${i} poses in`).toBeLessThanOrEqual(4);
  });

  it('keeps turning the same way, all the way round', () => {
    const there = kick(24, 38).slice(0, 25).map((p) => p.yaw ?? 0);
    for (let i = 1; i < there.length; i++) expect(there[i], `step ${i}`).toBeGreaterThanOrEqual(there[i - 1]);
    expect(there[0]).toBe(0);
    expect(there[24]).toBe(180);
  });
});

/**
 * A leg block that stops an attack, then the fast back kick `after` steps into it, played with the real
 * rules: every pose drawn, from the last one before the kick on.
 */
function fastKick(after: number): Pose[] {
  const f = newFighter('red');
  const poses = new FighterPoses();
  let last = poses.next(f, 0);
  stepFighter(f, { ...NO_INPUT, block: 'leg' });
  for (let i = 0; i < after; i++) {
    last = poses.next(f, 0);
    f.counter = 10; // earned, and still open
    stepFighter(f, NO_INPUT);
  }
  f.counter = 10;
  stepFighter(f, { ...NO_INPUT, attack: 'backKick', block: null });
  expect(f.move).toBe('backKick');
  expect(f.windup).toBe(12);
  const drawn = [last];
  for (let i = 0; i < totalFrames(MOVES.backKick); i++) {
    drawn.push(poses.next(f, 0));
    stepFighter(f, NO_INPUT);
  }
  return drawn;
}

describe('the fast back kick after a knee block', () => {
  // Pressed while the knee is up, as it comes down, and from guard: the fast kick stays open for a while.
  it.each([4, 12, 20, 21, 22, 23, 26, 34])('pressed %i steps after the knee went up, it goes on from the pose on the screen', (after) => {
    const all = fastKick(after).map(limbs);
    // Twice the normal kick's speed, so about twice its limits; the front foot also has to come down.
    const limits: Record<string, number> = { frontFoot: 32, rearFoot: 61, frontHand: 30, rearHand: 30, head: 12, hip: 8 };
    for (let i = 1; i < all.length; i++) {
      for (const [k, most] of Object.entries(limits)) {
        const d = Math.hypot(all[i][k].x - all[i - 1][k].x, all[i][k].y - all[i - 1][k].y);
        expect(d, `${k}, ${i} poses in`).toBeLessThanOrEqual(most);
      }
    }
  });

  it('from guard, the front foot never leaves its place', () => {
    const all = fastKick(30).map(limbs);
    for (const [i, { frontFoot }] of all.entries()) {
      expect(Math.abs(frontFoot.x - all[0].frontFoot.x), `${i} poses in`).toBeLessThanOrEqual(12);
      expect(Math.abs(frontFoot.y - all[0].frontFoot.y), `${i} poses in`).toBeLessThanOrEqual(5);
    }
  });
});

describe('viewAt', () => {
  it('shows every side of the body in turn', () => {
    const order = (key: 'torso' | 'head' | 'foot') => YAWS.map((y) => viewAt(y)[key]).filter((v, i, a) => v !== a[i - 1]);
    expect(order('torso')).toEqual(['front', 'side', 'quarter', 'back']);
    expect(order('head')).toEqual(['side', 'quarter', 'back', 'quarter', 'side']);
    expect(order('foot')).toEqual(['side', 'heel', 'side']);
  });

  it('never squeezes the figure thin', () => {
    for (const y of YAWS) {
      const v = viewAt(y);
      expect(v.torsoWidth, `body at ${y}`).toBeGreaterThanOrEqual(0.8);
      expect(v.headWidth, `head at ${y}`).toBeGreaterThanOrEqual(0.8);
      expect(v.footWidth, `foot at ${y}`).toBeGreaterThanOrEqual(0.6);
    }
  });

  it('facing the opponent or straight away, nothing is offset or shortened', () => {
    for (const y of [0, 180]) {
      const v = viewAt(y);
      expect([v.torsoWidth, v.headWidth, v.footWidth, v.upper, v.fore]).toEqual([1, 1, 1, 1, 1].map((n) => expect.closeTo(n, 6)));
      expect(v.hip).toBeCloseTo(0, 6);
      expect(v.shoulder.near).toBeCloseTo(2, 6);
      expect(v.shoulder.far).toBeCloseTo(2, 6);
      expect(v.mirrored).toBe(y === 180);
    }
  });
});
