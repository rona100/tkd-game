import { MOVES } from '../logic/moves';
import { BLOCKS } from '../logic/blocks';
import type { BlockId, FighterState, MoveId } from '../logic/types';

/** Joint angles in degrees, plus a small body offset (dx forward, dy down). */
export interface Angles {
  dx: number; dy: number; t: number; h: number;
  fT: number; fS: number; fF: number; nT: number; nS: number; nF: number;
  faU: number; faF: number; naU: number; naF: number;
}

export interface Pose extends Angles {
  /**
   * Seen from behind: the figure is drawn mirrored, with the back of the dobok and protector, so its
   * angles are mirrored too (dx is still forward). (hx, hy) is the head joint in torso space.
   */
  back?: { hx: number; hy: number };
  /** The figure's drawn width; 1 when absent. A turning fighter is narrower. */
  sq?: number;
}

export type PoseName = 'guard' | 'guardB' | 'block' | 'punch' | 'body' | 'head' | 'push' | 'step' | 'hit' | 'chamber' | 'legBlock' | 'axe' | 'axeRaise' | 'backTurn' | 'backTuck' | 'backKick';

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
  // The back kick, seen from behind: turning, knee up, and the heel straight back into the protector.
  backTurn: { dx: 4, dy: 3.1, t: 8, h: -8, fT: -22, fS: 20, fF: 2, nT: 18, nS: 6, nF: -24, faU: -30, faF: -125, naU: -25, naF: -120, back: { hx: -4, hy: -110 }, sq: 0.8 },
  backTuck: { dx: 2, dy: -0.7, t: 24, h: -14, fT: -8, fS: 10, fF: -2, nT: -38, nS: 118, nF: -8, faU: -32, faF: -125, naU: -15, naF: -120, back: { hx: -9, hy: -110 } },
  backKick: { dx: 22, dy: 0, t: 45, h: -20, fT: -12, fS: 14, fF: -2, nT: 95, nS: -4, nF: -10, faU: -35, faF: -125, naU: -10, naF: -120, back: { hx: -14, hy: -110 } },
};

/** The pose each block holds. */
export const BLOCK_POSES: Record<BlockId, PoseName> = { arm: 'block', leg: 'legBlock' };

type Keys = [number, PoseName][];

export interface MovePoses {
  windup: Keys;
  /** The fast counter kick's wind-up, when it isn't just `windup` from the chamber on (fromChamber). */
  fastWindup?: Keys;
  strike: PoseName;
  recovery: Keys;
  /** Speed lines for the striking foot: sweeping up to it, straight along the leg, or none (hand strikes). */
  speedLines: 'sweep' | 'straight' | null;
}

/** Every move in MOVES has an entry: windup keys, the held strike pose, recovery keys (fractions 0–1 of each phase). */
export const MOVE_POSES: Record<MoveId, MovePoses> = {
  punch: { windup: [[0, 'guard'], [1, 'punch']], strike: 'punch', recovery: [[0, 'punch'], [1, 'guard']], speedLines: null },
  body: kick('body'),
  head: kick('head'),
  push: kick('push'),
  // The leg swings up straight, then comes down on the head: no chamber.
  axe: { speedLines: 'sweep', windup: [[0, 'guard'], [0.7, 'axeRaise'], [1, 'axe']], strike: 'axe', recovery: [[0, 'axe'], [1, 'guard']] },
  // The fighter turns away, lifts the knee and drives the heel straight back, then turns to face front again.
  backKick: {
    speedLines: 'straight',
    windup: [[0, 'guard'], [0.35, 'backTurn'], [0.65, 'backTuck'], [1, 'backKick']],
    fastWindup: [[0, 'legBlock'], [0.35, 'backTurn'], [0.65, 'backTuck'], [1, 'backKick']],
    strike: 'backKick',
    recovery: [[0, 'backKick'], [0.4, 'backTurn'], [1, 'guard']],
  },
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
function fromChamber(keys: Keys): Keys {
  const at = keys.findIndex(([, name]) => name === 'chamber');
  if (at < 0) return keys;
  const u0 = keys[at][0];
  return keys.slice(at).map(([u, name]) => [(u - u0) / (1 - u0), name]) as Keys;
}

export const ease = (u: number): number => u * u * (3 - 2 * u);

const mix = (a: number, b: number, u: number): number => a + (b - a) * u;

/** How narrow the figure gets at the middle of a turn, where the view swaps. */
const THINNEST = 0.12;

/** The pose `u` of the way from `a` to `b`. Between a front and a back view, the figure turns. */
export function lerpPose(a: Pose, b: Pose, u: number): Pose {
  if (!a.back !== !b.back) return turnPose(a, b, u);
  const { back: backA, sq: sqA, ...angles } = a;
  const out: Pose = { ...angles };
  for (const k of Object.keys(angles) as (keyof Angles)[]) out[k] = mix(a[k], b[k], u);
  if (backA && b.back) out.back = { hx: mix(backA.hx, b.back.hx, u), hy: mix(backA.hy, b.back.hy, u) };
  if (sqA !== undefined || b.sq !== undefined) out.sq = mix(sqA ?? 1, b.sq ?? 1, u);
  return out;
}

/**
 * A flat figure's turn: `a` narrows, the view swaps at the thinnest point, and `b` widens. The two
 * views' angles are mirrored, so they are never mixed; only the body's offset moves evenly.
 */
function turnPose(a: Pose, b: Pose, u: number): Pose {
  const p = u < 0.5 ? a : b;
  return {
    ...p,
    dx: mix(a.dx, b.dx, u),
    dy: mix(a.dy, b.dy, u),
    sq: (p.sq ?? 1) * Math.max(THINNEST, Math.abs(1 - 2 * u)),
  };
}

function keyed(keys: Keys, u: number): Pose {
  for (let i = 0; i < keys.length - 1; i++) {
    const [u0, p0] = keys[i];
    const [u1, p1] = keys[i + 1];
    if (u <= u1) return lerpPose(POSES[p0], POSES[p1], ease(Math.max(0, (u - u0) / (u1 - u0))));
  }
  return POSES[keys[keys.length - 1][1]];
}

const BOUNCE_PERIOD = 0.9;

/**
 * The only bridge from game state to the art: which pose to draw for a fighter. `frozen`: the fight has
 * stopped (a round's end), so a fighter caught turning stands at full width instead of staying a sliver.
 */
export function poseFor(f: FighterState, timeSec: number, frozen = false): Pose {
  const p = livePose(f, timeSec);
  return frozen && p.sq !== undefined ? { ...p, sq: 1 } : p;
}

function livePose(f: FighterState, timeSec: number): Pose {
  switch (f.action) {
    case 'attack': {
      const m = MOVES[f.move!];
      const mp = MOVE_POSES[f.move!];
      if (f.frame < f.windup) return keyed(f.windup < m.windup ? (mp.fastWindup ?? fromChamber(mp.windup)) : mp.windup, f.frame / f.windup);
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
