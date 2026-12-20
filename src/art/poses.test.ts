import { describe, expect, it } from 'vitest';
import { COUNTER_WINDUP_SCALE } from '../logic/constants';
import { newFighter } from '../logic/fighter';
import { MOVES } from '../logic/moves';
import type { BlockId, MoveId } from '../logic/types';
import { BLOCKS } from '../logic/blocks';
import { BLOCK_POSES, MOVE_POSES, POSES, poseFor, type Pose } from './poses';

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
  for (const [k, v] of Object.entries(expected)) {
    const got = actual[k as keyof Pose];
    if (typeof v === 'number') expect(got, k).toBeCloseTo(v, 6);
    else expect(got, k).toEqual(v);
  }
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
    const fast = Math.ceil(MOVES.body.windup * COUNTER_WINDUP_SCALE);
    const f = attacking('body', fast);
    f.windup = fast;
    expectPose(poseFor(f, 0), POSES.body);
  });

  it('a fast kick starts from the raised knee, not from guard', () => {
    const f = attacking('body', 0);
    f.windup = Math.ceil(MOVES.body.windup * COUNTER_WINDUP_SCALE);
    expectPose(poseFor(f, 0), POSES.chamber);
    expect(poseFor(f, 0).faF).not.toBeCloseTo(POSES.guard.faF, 3);
    // A normal kick still starts from guard.
    expectPose(poseFor(attacking('body', 0), 0), POSES.guard);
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

describe('the back kick', () => {
  it('a fast back kick starts from the pose before it: guard, or the raised knee', () => {
    const f = attacking('backKick', 0);
    f.windup = 9;
    expectPose(poseFor(f, 0), POSES.guard);
    expectPose(poseFor(f, 0, POSES.legBlock), POSES.legBlock);
  });

  it('a fighter hit in the middle of the turn faces front at once', () => {
    const turning = attacking('backKick', 6);
    expect(poseFor(turning, 0).yaw).toBeGreaterThan(45);
    const p = poseFor({ ...turning, action: 'hit', move: null, stun: 20, stunTotal: 20 }, 0);
    expect(p.yaw ?? 0).toBe(0);
    expect(p.head).toBeUndefined();
  });
});

describe('block poses', () => {
  const blocking = (block: BlockId, frame: number) => {
    const f = newFighter('red');
    f.action = 'block';
    f.block = block;
    f.frame = frame;
    return f;
  };

  it('every block in BLOCKS has a pose', () => {
    for (const id of Object.keys(BLOCKS) as BlockId[]) expect(POSES[BLOCK_POSES[id]], id).toBeDefined();
  });

  it('a leg block shows the knee-up pose once raised', () => {
    expectPose(poseFor(blocking('leg', 6), 0), POSES.legBlock);
  });

  it('a leg block eases back to guard over its last steps', () => {
    expectPose(poseFor(blocking('leg', BLOCKS.leg.frames), 0), POSES.guard);
  });

  it('an arm block holds its pose however long it lasts', () => {
    expectPose(poseFor(blocking('arm', 200), 0), POSES.block);
  });

  it('the axe kick raises the leg high during its wind-up and comes down at the strike', () => {
    const m = MOVES.axe;
    // The raised-leg key is at 70% of the wind-up, which may fall between steps.
    expect(Math.abs(poseFor(attacking('axe', Math.round(m.windup * 0.7)), 0).nT - POSES.axeRaise.nT)).toBeLessThan(5);
    expectPose(poseFor(attacking('axe', m.windup), 0), POSES.axe);
  });
});

describe('the jumping side kick', () => {
  it('is in its strike pose while it strikes, and back in guard after its recovery', () => {
    expect(poseFor(attacking('jumpSide', 22), 0).open).toBe(1);
    expect(poseFor(attacking('jumpSide', 22), 0).fT).toBeCloseTo(POSES.jumpSide.fT, 6);
    expectPose(poseFor(attacking('jumpSide', 22 + 6 + 46), 0), POSES.guard);
  });

  it('a fast one goes on from the pose before it', () => {
    const f = attacking('jumpSide', 0);
    f.windup = 11;
    expectPose(poseFor(f, 0, POSES.legBlock), POSES.legBlock);
  });
});
