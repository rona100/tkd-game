import { MOVES } from '../logic/moves';
import { BLOCKS } from '../logic/blocks';
import type { BlockId, FighterState, MoveId } from '../logic/types';
import type { Vec } from './rig';
import { inAir, jumpPath, type KickTime } from './jump';
import { turnBackPath, turnPath } from './turn';

/** Joint angles in degrees, plus a small body offset (dx forward, dy down). */
export interface Angles {
  dx: number; dy: number; t: number; h: number;
  fT: number; fS: number; fF: number; nT: number; nS: number; nF: number;
  faU: number; faF: number; naU: number; naF: number;
}

export interface Pose extends Angles {
  /**
   * How far the body has turned: 0 (when absent) faces the opponent, 180 faces away. From 90 on, the
   * figure is drawn mirrored, so its angles are mirrored too (dx is still forward). See viewAt.
   */
  yaw?: number;
  /** How far the chest is turned towards us: 0 (when absent) is the side view, 1 fully. Never with a yaw. See viewOf. */
  open?: number;
  /** The head joint in torso space, when it isn't the rig's. */
  head?: Vec;
}

export type PoseName = 'guard' | 'guardB' | 'block' | 'punch' | 'body' | 'head' | 'push' | 'step' | 'hit' | 'chamber' | 'legBlock' | 'axe' | 'axeRaise' | 'backKick' | 'jumpSide';

export const POSES: Record<PoseName, Pose> = {
  guard: { dx: 0, dy: 0, t: 5, h: -5, fT: 25, fS: -10, fF: -3, nT: -20, nS: 18, nF: 2, faU: -20, faF: -120, naU: -40, naF: -100 },
  guardB: { dx: 0, dy: 3, t: 6, h: -6, fT: 27, fS: -15, fF: 1, nT: -23, nS: 23, nF: 0, faU: -22, faF: -118, naU: -42, naF: -98 },
  block: { dx: 0, dy: 4, t: 0, h: 0, fT: 27, fS: -14, fF: 0, nT: -22, nS: 22, nF: 0, faU: -8, faF: -150, naU: -20, naF: -150 },
  punch: { dx: 6, dy: 0, t: 12, h: -10, fT: 30, fS: -8, fF: -3, nT: -25, nS: 20, nF: 2, faU: -20, faF: -120, naU: -95, naF: 5 },
  body: { dx: 10, dy: -4, t: -25, h: 20, fT: 8, fS: 0, fF: -8, nT: -100, nS: -5, nF: 90, faU: 15, faF: -130, naU: 55, naF: -60 },
  head: { dx: 10, dy: -6, t: -38, h: 30, fT: 10, fS: 0, fF: -10, nT: -125, nS: -8, nF: 90, faU: 20, faF: -130, naU: 65, naF: -55 },
  push: { dx: 6, dy: -2, t: -15, h: 12, fT: 8, fS: 0, fF: -8, nT: -90, nS: 0, nF: 0, faU: 15, faF: -130, naU: 30, naF: -80 },
  step: { dx: 0, dy: -2, t: 8, h: -8, fT: 15, fS: -4, fF: -3, nT: -30, nS: 22, nF: 8, faU: -20, faF: -120, naU: -40, naF: -100 },
  hit: { dx: -10, dy: -2, t: -18, h: 12, fT: 32, fS: -12, fF: -4, nT: -12, nS: 12, nF: 2, faU: -5, faF: -105, naU: 0, naF: -85 },
  legBlock: { dx: 2, dy: -4, t: -4, h: -2, fT: 8, fS: 0, fF: -6, nT: -85, nS: 85, nF: 15, faU: -20, faF: -120, naU: -40, naF: -100 },
  axeRaise: { dx: 2, dy: -6, t: -24, h: 18, fT: 10, fS: 0, fF: -8, nT: -172, nS: 0, nF: 10, faU: 20, faF: -130, naU: 45, naF: -60 },
  axe: { dx: 8, dy: -4, t: -14, h: 12, fT: 10, fS: 0, fF: -8, nT: -140, nS: 45, nF: 35, faU: 15, faF: -130, naU: 35, naF: -70 },
  chamber: { dx: 6, dy: -2, t: -8, h: 8, fT: 6, fS: 0, fF: -6, nT: -75, nS: 110, nF: 90, faU: 10, faF: -125, naU: 20, naF: -90 },
  // The back kick's strike, seen from behind: the heel straight back into the protector. turn.ts gets there.
  backKick: { dx: 22, dy: 0, t: 45, h: -20, fT: -12, fS: 14, fF: -2, nT: 95, nS: -4, nF: -10, faU: -35, faF: -125, naU: -10, naF: -120, yaw: 180, head: { x: -14, y: -110 } },
  // The jumping side kick's strike, in the air: the rear (far) leg drives out, the near one is folded under. jump.ts gets there.
  jumpSide: { dx: 12, dy: -40.3, t: -20, h: 15, fT: -95, fS: 2, fF: -5, nT: 33, nS: -118, nF: 92, faU: -58, faF: -12, naU: 34, naF: -146, open: 1 },
};

/** The pose each block holds. */
export const BLOCK_POSES: Record<BlockId, PoseName> = { arm: 'block', leg: 'legBlock' };

type Keys = [number, PoseName][];
/** The poses of one phase of a move: keys to ease between, or a path of its own (u from 0 to 1). */
type Path = Keys | ((u: number) => Pose);

interface PhasedPoses {
  windup: Path;
  /**
   * The fast counter kick's wind-up, when it isn't just `windup` from the chamber on (fromChamber). It
   * goes on from the pose `before` the kick: the knee may still be up, or already back down.
   */
  fastWindup?: (before: Pose) => Path;
  recovery: Path;
}

export type MovePoses = {
  strike: PoseName;
  /** Speed lines: sweeping up to the striking foot, straight along the leg, behind a leaping body, or none (hand strikes). */
  speedLines: 'sweep' | 'straight' | 'behind' | null;
} & (PhasedPoses | {
  /** The whole kick as one motion, where a phase on its own can't tell the pose (the height of a jump). `before` is the pose before the kick. */
  whole: (t: KickTime, before: Pose) => Pose;
});

/** Every move in MOVES has an entry: windup keys, the held strike pose, recovery keys (fractions 0–1 of each phase), or the whole kick. */
export const MOVE_POSES: Record<MoveId, MovePoses> = {
  punch: { windup: [[0, 'guard'], [1, 'punch']], strike: 'punch', recovery: [[0, 'punch'], [1, 'guard']], speedLines: null },
  body: kick('body'),
  head: kick('head'),
  push: kick('push'),
  // The leg swings up straight, then comes down on the head: no chamber.
  axe: { speedLines: 'sweep', windup: [[0, 'guard'], [0.7, 'axeRaise'], [1, 'axe']], strike: 'axe', recovery: [[0, 'axe'], [1, 'guard']] },
  // The whole body turns away on the front foot, the rear knee comes up and the heel drives straight back.
  backKick: {
    speedLines: 'straight',
    windup: turnPath(POSES.guard, POSES.backKick),
    fastWindup: (before) => turnPath(before, POSES.backKick),
    strike: 'backKick',
    recovery: turnBackPath(POSES.guard, POSES.backKick),
  },
  // Off the front foot, the chest turns towards us in the air and the rear leg drives out.
  jumpSide: { speedLines: 'behind', strike: 'jumpSide', whole: jumpPath(POSES.guard, POSES.jumpSide) },
};

function kick(strike: PoseName): MovePoses {
  return {
    speedLines: 'sweep',
    windup: [[0, 'guard'], [0.6, 'chamber'], [1, strike]] as Keys,
    strike,
    recovery: [[0, strike], [0.4, 'chamber'], [1, 'guard']] as Keys,
  };
}

/**
 * A fast counter kick starts from the raised knee, so it doesn't snap down to guard first.
 * Keys without a chamber pose are left as they are.
 */
function fromChamber(keys: Path): Path {
  if (typeof keys === 'function') return keys;
  const at = keys.findIndex(([, name]) => name === 'chamber');
  if (at < 0) return keys;
  const u0 = keys[at][0];
  return keys.slice(at).map(([u, name]) => [(u - u0) / (1 - u0), name]) as Keys;
}

export const ease = (u: number): number => u * u * (3 - 2 * u);

export function lerpPose(a: Angles, b: Angles, u: number): Pose {
  const out = {} as Angles;
  for (const k of Object.keys(a) as (keyof Angles)[]) out[k] = a[k] + (b[k] - a[k]) * u;
  return out;
}

function keyed(keys: Path, u: number): Pose {
  if (typeof keys === 'function') return keys(u);
  for (let i = 0; i < keys.length - 1; i++) {
    const [u0, p0] = keys[i];
    const [u1, p1] = keys[i + 1];
    if (u <= u1) return lerpPose(POSES[p0], POSES[p1], ease(Math.max(0, (u - u0) / (u1 - u0))));
  }
  return POSES[keys[keys.length - 1][1]];
}

const BOUNCE_PERIOD = 0.9;

/**
 * The only bridge from game state to the art: which pose to draw for a fighter. `before` is the pose an
 * attack started from (see FighterPoses).
 */
export function poseFor(f: FighterState, timeSec: number, before: Pose = POSES.guard): Pose {
  switch (f.action) {
    case 'attack': {
      const m = MOVES[f.move!];
      const mp = MOVE_POSES[f.move!];
      if ('whole' in mp) return mp.whole({ frame: f.frame, windup: f.windup, active: m.active, recovery: f.recovery }, before);
      if (f.frame < f.windup) return keyed(f.windup < m.windup ? (mp.fastWindup?.(before) ?? fromChamber(mp.windup)) : mp.windup, f.frame / f.windup);
      if (f.frame < f.windup + m.active) return POSES[mp.strike];
      return keyed(mp.recovery, (f.frame - f.windup - m.active) / f.recovery);
    }
    case 'block': {
      const b = BLOCKS[f.block!];
      const raised = lerpPose(POSES.guard, POSES[BLOCK_POSES[f.block!]], ease(Math.min(1, f.frame / 4)));
      if (b.held) return raised;
      return lerpPose(POSES.guard, raised, ease(Math.min(1, (b.frames - f.frame) / 4)));
    }
    case 'hit': {
      const left = f.stunTotal > 0 ? f.stun / f.stunTotal : 0;
      return left >= 0.4 ? POSES.hit : lerpPose(POSES.guard, POSES.hit, ease(left / 0.4));
    }
    case 'step': {
      const p = (f.frame % 20) / 10;
      return lerpPose(POSES.guard, POSES.step, ease(p < 1 ? p : 2 - p));
    }
    case 'idle': {
      const phase = f.side === 'blue' ? 0.45 : 0;
      const u = (1 - Math.cos((2 * Math.PI * (timeSec + phase)) / BOUNCE_PERIOD)) / 2;
      return lerpPose(POSES.guard, POSES.guardB, u);
    }
  }
}

const kickTime = (f: FighterState): KickTime => ({ frame: f.frame, windup: f.windup, active: MOVES[f.move!].active, recovery: f.recovery });

/** In the air: between a leap's take-off and its landing. */
const airborne = (f: FighterState): boolean => f.action === 'attack' && f.move !== null && !!MOVES[f.move].leap && inAir(kickTime(f));

/**
 * The state to draw `steps` after a round ended. The rules stop then, so a fighter in the air would hang there:
 * from the strike on the kick runs to its end; before it, backwards to the mat (a strike now would seem to score).
 * Everyone else is drawn as they stopped.
 */
export function afterRound(f: FighterState, steps: number): FighterState {
  if (steps <= 0 || !airborne(f)) return f;
  const { frame, windup, active, recovery } = kickTime(f);
  return { ...f, frame: frame >= windup ? Math.min(frame + steps, windup + active + recovery) : Math.max(0, frame - steps) };
}

/** Steps a fighter hit in the air takes to come down. */
const FALL_STEPS = 10;

/**
 * One fighter's poses as they are drawn. Remembers the last one before an attack, where a fast kick goes on
 * from, and how high a leap had the hips when a hit ended it.
 */
export class FighterPoses {
  private before: Pose = POSES.guard;
  /** How far the hips are above their standing height (not the feet: the legs may be tucked). */
  private lift = 0;

  /** `sinceRoundEnd`: steps since the rules stopped, 0 while they run. */
  next(f: FighterState, timeSec: number, sinceRoundEnd = 0): Pose {
    const pose = poseFor(f, timeSec, this.before);
    if (f.action !== 'attack') this.before = pose;
    if (f.action !== 'hit') this.lift = airborne(f) ? Math.max(0, -pose.dy) : 0;
    else if (this.lift > 0) {
      const fallen = Math.min(1, (f.frame + sinceRoundEnd) / FALL_STEPS);
      return { ...pose, dy: pose.dy - this.lift * (1 - fallen * fallen) };
    }
    return pose;
  }
}
