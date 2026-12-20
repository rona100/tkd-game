// The jumping side kick's poses (stage 5 design): smooth from step to step, never below the mat.
import { describe, expect, it } from 'vitest';
import { takeoff } from '../logic/moves';
import { LANDS_AFTER, jumpPath } from './jump';
import { POSES, type Pose } from './poses';
import { footPoints, handPoint, headToHip, lowestFootY, type Vec } from './rig';

const GROUND = lowestFootY(POSES.guard);
const ACTIVE = 6;
const jumpPose = jumpPath(POSES.guard, POSES.jumpSide);

interface Case { name: string; windup: number; recovery: number; start: Pose }
const NORMAL: Case = { name: 'normal', windup: 22, recovery: 46, start: POSES.guard };
const MISSED: Case = { name: 'missed', windup: 22, recovery: 66, start: POSES.guard };
const FAST: Case = { name: 'fast, from guard', windup: 11, recovery: 46, start: POSES.guard };
const FAST_KNEE: Case = { name: 'fast, from the raised knee', windup: 11, recovery: 46, start: POSES.legBlock };
const CASES = [NORMAL, MISSED, FAST, FAST_KNEE];

const at = (c: Case, frame: number): Pose => jumpPose({ frame, windup: c.windup, active: ACTIVE, recovery: c.recovery }, c.start);
/** The whole kick, with the guard pose after it. */
const all = (c: Case): Pose[] => Array.from({ length: c.windup + ACTIVE + c.recovery + 1 }, (_, i) => at(c, i));
const lands = (c: Case) => c.windup + ACTIVE + LANDS_AFTER;

function limbs(p: Pose): Record<string, Vec> {
  return {
    nearFoot: footPoints(p, 'near').ankle, farFoot: footPoints(p, 'far').ankle,
    nearHand: handPoint(p, 'near'), farHand: handPoint(p, 'far'),
    head: headToHip(p, { x: 0, y: 0 }), hip: { x: p.dx, y: p.dy },
  };
}
const expectSame = (actual: Pose, expected: Pose, within: number) => {
  const [a, b] = [limbs(actual), limbs(expected)];
  for (const k of Object.keys(b)) expect(Math.hypot(a[k].x - b[k].x, a[k].y - b[k].y), k).toBeLessThanOrEqual(within);
};

describe('the jumping side kick', () => {
  it.each(CASES)('$name: goes from its start, through the strike, to guard', (c) => {
    expectSame(at(c, 0), c.start, 0.1);
    // The fast kick strikes a little earlier in the jump, so a little lower.
    expectSame(at(c, c.windup), POSES.jumpSide, c.windup < 22 ? 3.5 : 1);
    expectSame(at(c, c.windup + ACTIVE + c.recovery), POSES.guard, 0.1);
  });

  // The limits are the approved sample's own speeds; a fast kick moves twice as fast.
  it.each(CASES)('$name: no foot, hand or head jumps between steps', (c) => {
    const fast = c.windup < 22 ? 2 : 1;
    const limits: Record<string, number> = { nearFoot: 43, farFoot: 43, nearHand: 23, farHand: 23, head: 15, hip: 14 };
    const steps = all(c).map(limbs);
    for (let i = 1; i < steps.length; i++) {
      for (const [k, most] of Object.entries(limits)) {
        const d = Math.hypot(steps[i][k].x - steps[i - 1][k].x, steps[i][k].y - steps[i - 1][k].y);
        expect(d, `${k} at step ${i}`).toBeLessThanOrEqual(most * fast);
      }
    }
  });

  it.each(CASES)('$name: stands on the mat before take-off and after landing, and is off it in between', (c) => {
    for (const [i, p] of all(c).entries()) {
      const low = lowestFootY(p) - GROUND;
      expect(low, `step ${i}`).toBeLessThanOrEqual(1);
      if (i <= takeoff(c.windup) || i >= lands(c)) expect(Math.abs(low), `step ${i}`).toBeLessThanOrEqual(c === FAST_KNEE ? 4 : 1);
      else expect(low, `step ${i}`).toBeLessThan(-1);
    }
  });

  it('a miss lands as soon as a hit does, and only recovers longer', () => {
    for (let i = 0; i <= lands(NORMAL); i++) expectSame(at(MISSED, i), at(NORMAL, i), 0.1);
  });

  it('the chest faces us only in the air', () => {
    expect(at(NORMAL, 0).open).toBe(0);
    expect(at(NORMAL, 22).open).toBe(1);
    expect(at(NORMAL, 27).open).toBe(1);
    expect(at(NORMAL, 74).open).toBe(0);
  });
});
