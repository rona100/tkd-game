import { describe, expect, it } from 'vitest';
import { newFighter } from '../logic/fighter';
import { MOVES } from '../logic/moves';
import type { MoveId } from '../logic/types';
import { MOVE_POSES, POSES, poseFor, type Pose } from './poses';

const attacking = (move: MoveId, frame: number) => {
  const f = newFighter('red');
  f.action = 'attack';
  f.move = move;
  f.frame = frame;
  f.windup = MOVES[move].windup;
  f.recovery = MOVES[move].recovery;
  return f;
};

const expectPose = (actual: Pose, expected: Pose) => {
  for (const k of Object.keys(expected) as (keyof Pose)[]) expect(actual[k], k).toBeCloseTo(expected[k], 6);
};

describe('poseFor', () => {
  it('missed recovery stretches the recovery pose', () => {
    const m = MOVES.body;
    const start = m.windup + m.active;
    const normal = attacking('body', start + m.recovery / 2);
    const missed = attacking('body', start + m.recovery);
    missed.recovery = m.recovery * 2;
    expectPose(poseFor(missed, 0), poseFor(normal, 0));
    missed.frame = start + missed.recovery;
    expectPose(poseFor(missed, 0), POSES.guard);
  });

  it('idle red at time 0 is the guard pose', () => {
    expectPose(poseFor(newFighter('red'), 0), POSES.guard);
  });

  it('a body kick starts from guard and is fully extended when active', () => {
    expectPose(poseFor(attacking('body', 0), 0), POSES.guard);
    expectPose(poseFor(attacking('body', MOVES.body.windup), 0), POSES.body);
  });

  it('a fast kick is fully extended when its shorter wind-up ends', () => {
    const f = attacking('body', 6);
    f.windup = 6;
    expectPose(poseFor(f, 0), POSES.body);
  });

  it('halfway through a punch recovery is between punch and guard', () => {
    const m = MOVES.punch;
    const p = poseFor(attacking('punch', m.windup + m.active + m.recovery / 2), 0);
    expect(p.naU).toBeGreaterThan(POSES.punch.naU);
    expect(p.naU).toBeLessThan(POSES.guard.naU);
  });

  it('a fighter just hit shows the hit pose', () => {
    const f = newFighter('blue');
    f.action = 'hit';
    f.stun = f.stunTotal = 20;
    expectPose(poseFor(f, 0), POSES.hit);
  });

  it('every move in the moves table has poses', () => {
    for (const id of Object.keys(MOVES) as MoveId[]) {
      expect(MOVE_POSES[id], id).toBeDefined();
      expect(POSES[MOVE_POSES[id].strike]).toBeDefined();
    }
  });
});
