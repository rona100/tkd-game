import { describe, expect, it } from 'vitest';
import { COUNTER_WINDUP_SCALE } from '../logic/constants';
import { newFighter } from '../logic/fighter';
import { MOVES } from '../logic/moves';
import type { BlockId, MoveId } from '../logic/types';
import { BLOCKS } from '../logic/blocks';
import { BLOCK_POSES, MOVE_POSES, POSES, lerpPose, poseFor, type Pose } from './poses';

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

describe('turning', () => {
  it('between a front and a back pose, the view swaps halfway, at the thinnest point', () => {
    const at = (u: number) => lerpPose(POSES.guard, POSES.backTurn, u);
    expect(at(0.49).back).toBeUndefined();
    expect(at(0.51).back).toEqual(POSES.backTurn.back);
    expect(at(0.49).sq).toBeLessThanOrEqual(0.15);
    expect(at(0.51).sq).toBeLessThanOrEqual(0.15);
    // Each half keeps its own pose's angles: the two views' angles can't be mixed.
    expect(at(0.49).nT).toBe(POSES.guard.nT);
    expect(at(0.51).nT).toBe(POSES.backTurn.nT);
    expectPose(at(0), POSES.guard);
    expect(at(1)).toEqual(POSES.backTurn);
  });

  it('between two back poses, the head joint and the width move smoothly', () => {
    const p = lerpPose(POSES.backTurn, POSES.backTuck, 0.5);
    expect(p.back!.hx).toBeCloseTo(-6.5, 6);
    expect(p.sq).toBeCloseTo(0.9, 6);
  });
});

describe('the back kick', () => {
  it.each([[24, 38], [12, 38], [24, 58], [12, 58]])('only swaps its view while thin (wind-up %i, recovery %i)', (windup, recovery) => {
    const f = { ...attacking('backKick', 0), windup, recovery };
    const poses = Array.from({ length: windup + MOVES.backKick.active + recovery }, (_, frame) => poseFor({ ...f, frame }, 0));
    const swaps = poses.map((_, i) => i).filter((i) => i > 0 && !poses[i].back !== !poses[i - 1].back);
    expect(swaps).toHaveLength(2); // turning there, and turning back
    for (const i of swaps) for (const p of [poses[i - 1], poses[i]]) expect(p.sq, `step ${i}`).toBeLessThanOrEqual(0.6);
    expectPose(poses[windup], POSES.backKick);
  });

  it('a round that ends in the middle of the turn leaves a full-width fighter, not a sliver', () => {
    for (let frame = 0; frame < 68; frame++) {
      const f = attacking('backKick', frame);
      const still = poseFor(f, 0, true);
      expect(still.sq ?? 1, `step ${frame}`).toBe(1);
      expect(still.back, `step ${frame}`).toEqual(poseFor(f, 0).back);
      expect(still.nT, `step ${frame}`).toBe(poseFor(f, 0).nT);
    }
  });

  it('the fast back kick starts from the raised knee; a normal one starts from guard', () => {
    const f = attacking('backKick', 0);
    expectPose(poseFor(f, 0), POSES.guard);
    f.windup = 12;
    expectPose(poseFor(f, 0), POSES.legBlock);
  });

  it('a fighter hit in the middle of the turn faces front at full width', () => {
    const turning = attacking('backKick', 5);
    expect(poseFor(turning, 0).sq).toBeLessThan(1);
    const p = poseFor({ ...turning, action: 'hit', move: null, stun: 20, stunTotal: 20 }, 0);
    expect(p.back).toBeUndefined();
    expect(p.sq ?? 1).toBe(1);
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
