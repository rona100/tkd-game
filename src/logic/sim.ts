// Simulated players and measurements shared by the balance, counter and report tests. Test-only code; no test cases here.
import { ComputerOpponent, type Level } from './ai';
import { stops } from './blocks';
import { MIN_GAP } from './constants';
import { RANGE, reachesAt } from './hits';
import { fightStep, newMatch, stepMatch, type MatchState } from './match';
import { MOVES, phaseOf } from './moves';
import { makeRng } from './rng';
import { NO_INPUT, type BlockId, type Input, type MoveId } from './types';

export type Player = (m: MatchState, i: number) => Input;

/**
 * About 200 ms reactions: keeps body-kick range, blocks half the attacks it sees, punishes recovery.
 * Steps back from an attack the arm block doesn't stop (the axe kick), as a real player soon learns to.
 */
export function sensible(seed: number): Player {
  const rng = makeRng(seed);
  const seenHistory: { x: number; phase: string | null; action: string; move: MoveId | null }[] = [];
  return (m) => {
    seenHistory.push({ x: m.blue.x, phase: phaseOf(m.blue), action: m.blue.action, move: m.blue.move });
    const seen = seenHistory[Math.max(0, seenHistory.length - 13)];
    const dist = seen.x - m.red.x;
    const coming = seen.phase === 'windup' || seen.phase === 'active';
    if (coming && seen.move && !stops('arm', seen.move)) return { ...NO_INPUT, move: 'back' };
    if (coming && rng() < 0.5) return { ...NO_INPUT, block: 'arm' };
    if ((seen.phase === 'recovery' || seen.action === 'hit') && reachesAt('body', dist)) return { ...NO_INPUT, attack: 'body' };
    if (reachesAt('body', dist) && rng() < 0.04) return { ...NO_INPUT, attack: rng() < 0.7 ? 'body' : 'head' };
    if (dist > 165) return { ...NO_INPUT, move: 'forward' };
    if (dist < 140) return { ...NO_INPUT, move: 'back' };
    return NO_INPUT;
  };
}

/** Situational habits added to the sensible player, for the stage 3 kick measurement. */
export interface Habits {
  /** Throw the axe kick at an arm block it sees held, when the axe kick reaches. */
  axeAnswer?: boolean;
  /** Meet a body attack with the knee instead of the arm, then counter with this kick. */
  legCounter?: MoveId;
}

/** The sensible player plus `h`. With no habits it plays exactly as `sensible` (same inputs, same rolls). */
export function situational(h: Habits): (seed: number) => Player {
  return (seed) => {
    const rng = makeRng(seed);
    const seenHistory: { x: number; phase: string | null; action: string; move: MoveId | null; block: BlockId | null }[] = [];
    return (m) => {
      seenHistory.push({ x: m.blue.x, phase: phaseOf(m.blue), action: m.blue.action, move: m.blue.move, block: m.blue.block });
      const seen = seenHistory[Math.max(0, seenHistory.length - 13)];
      const dist = seen.x - m.red.x;
      const coming = seen.phase === 'windup' || seen.phase === 'active';
      // Its own earned fast kick is plain to the player: no delay.
      if (h.legCounter && m.red.counter > 0 && reachesAt(h.legCounter, dist)) return { ...NO_INPUT, attack: h.legCounter };
      if (coming && seen.move && !stops('arm', seen.move)) return { ...NO_INPUT, move: 'back' };
      if (coming && rng() < 0.5) return { ...NO_INPUT, block: h.legCounter && seen.move && stops('leg', seen.move) ? 'leg' : 'arm' };
      if (h.axeAnswer && seen.action === 'block' && seen.block === 'arm' && reachesAt('axe', dist)) return { ...NO_INPUT, attack: 'axe' };
      const punishable = seen.phase === 'recovery' || seen.action === 'hit';
      if (punishable && reachesAt('body', dist)) return { ...NO_INPUT, attack: 'body' };
      if (reachesAt('body', dist) && rng() < 0.04) return { ...NO_INPUT, attack: rng() < 0.7 ? 'body' : 'head' };
      if (dist > 165) return { ...NO_INPUT, move: 'forward' };
      if (dist < 140) return { ...NO_INPUT, move: 'back' };
      return NO_INPUT;
    };
  };
}

/** The sensible player's defence, but every attack is `kick`, kept at that kick's range. */
export function oneKick(kick: MoveId): (seed: number) => Player {
  return (seed) => {
    const rng = makeRng(seed);
    const seenHistory: { x: number; phase: string | null; action: string; move: MoveId | null }[] = [];
    const far = RANGE[kick] - 5;
    const near = RANGE[kick] - 30;
    return (m) => {
      seenHistory.push({ x: m.blue.x, phase: phaseOf(m.blue), action: m.blue.action, move: m.blue.move });
      const seen = seenHistory[Math.max(0, seenHistory.length - 13)];
      const dist = seen.x - m.red.x;
      const coming = seen.phase === 'windup' || seen.phase === 'active';
      if (coming && seen.move && !stops('arm', seen.move)) return { ...NO_INPUT, move: 'back' };
      if (coming && rng() < 0.5) return { ...NO_INPUT, block: 'arm' };
      if ((seen.phase === 'recovery' || seen.action === 'hit') && reachesAt(kick, dist)) return { ...NO_INPUT, attack: kick };
      if (reachesAt(kick, dist) && rng() < 0.04) return { ...NO_INPUT, attack: kick };
      if (dist > far) return { ...NO_INPUT, move: 'forward' };
      if (dist < near) return { ...NO_INPUT, move: 'back' };
      return NO_INPUT;
    };
  };
}

/** Kick measurement results; `you` and `cpu` are points per match, the watched move's numbers are per match too. */
export interface KickStats {
  wins: number;
  you: number;
  cpu: number;
  /** The watched move: thrown, landed, and points scored with it, per match. */
  used: number;
  landed: number;
  points: number;
  /** Computer attacks stopped by the player's knee, and fast counters thrown with the watched move, per match. */
  kneeStops: number;
  fastCounters: number;
}

/** Plays `matches` matches of `player` (red) against `level` and measures the watched move. */
export function kickStats(player: (seed: number) => Player, level: Level, watch: MoveId | null, matches = 40, firstSeed = 101): KickStats {
  const s = { wins: 0, you: 0, cpu: 0, used: 0, landed: 0, points: 0, kneeStops: 0, fastCounters: 0 };
  for (let seed = firstSeed; seed < firstSeed + matches; seed++) {
    const m = newMatch();
    const ai = new ComputerOpponent('blue', level, makeRng(seed));
    const p = player(seed);
    for (let i = 0; i < 40000 && m.phase !== 'over'; i++) {
      const events = stepMatch(m, { red: p(m, i), blue: ai.next(m) });
      const r = m.red;
      if (watch && r.action === 'attack' && r.frame === 0 && r.move === watch) {
        s.used++;
        if (r.windup < MOVES[watch].windup) s.fastCounters++;
      }
      for (const e of events) {
        if (e.type === 'score' && e.side === 'red' && r.move === watch) {
          s.landed++;
          s.points += e.points;
        }
        if (e.type === 'blocked' && e.side === 'blue' && r.block === 'leg') s.kneeStops++;
      }
    }
    if (m.winner === 'red') s.wins++;
    for (const r of m.results) {
      s.you += r.red;
      s.cpu += r.blue;
    }
  }
  const per = (n: number) => n / matches;
  return { wins: s.wins, you: per(s.you), cpu: per(s.cpu), used: per(s.used), landed: per(s.landed), points: per(s.points), kneeStops: per(s.kneeStops), fastCounters: per(s.fastCounters) };
}

/**
 * A new player: about 300 ms reactions and loose habits. Blocks a third of the attacks it sees, kicks
 * back after a spent attack only sometimes, and now and then kicks from too far away.
 */
export function beginner(seed: number): Player {
  const rng = makeRng(seed);
  const seenHistory: { x: number; phase: string | null; action: string; frame: number }[] = [];
  let attackSeen = 0;
  let decidedFor = -1;
  let blocks = false;
  let punishes = false;
  return (m) => {
    seenHistory.push({ x: m.blue.x, phase: phaseOf(m.blue), action: m.blue.action, frame: m.blue.frame });
    const seen = seenHistory[Math.max(0, seenHistory.length - 19)];
    if (seen.action === 'attack' && seen.frame === 0) attackSeen++;
    if (decidedFor !== attackSeen) {
      decidedFor = attackSeen;
      blocks = rng() < 0.35;
      punishes = rng() < 0.4;
    }
    const dist = seen.x - m.red.x;
    if (blocks && (seen.phase === 'windup' || seen.phase === 'active')) return { ...NO_INPUT, block: 'arm' };
    if (punishes && (seen.phase === 'recovery' || seen.action === 'hit') && reachesAt('body', dist)) {
      punishes = false;
      return { ...NO_INPUT, attack: 'body' };
    }
    if (dist < 190 && rng() < 0.03) {
      const r = rng();
      return { ...NO_INPUT, attack: r < 0.5 ? 'body' : r < 0.75 ? 'head' : r < 0.9 ? 'punch' : 'push' };
    }
    if (dist > 175) return { ...NO_INPUT, move: 'forward' };
    if (dist < 125) return { ...NO_INPUT, move: 'back' };
    return NO_INPUT;
  };
}

export function wins(player: (seed: number) => Player, level: Level, matches: number, firstSeed = 1): number {
  let won = 0;
  for (let seed = firstSeed; seed < firstSeed + matches; seed++) {
    const m = newMatch();
    const ai = new ComputerOpponent('blue', level, makeRng(seed));
    const p = player(seed);
    for (let i = 0; i < 40000 && m.phase !== 'over'; i++) stepMatch(m, { red: p(m, i), blue: ai.next(m) });
    if (m.winner === 'red') won++;
  }
  return won;
}

/** A player's reaction, in steps (about 0.2 s): the sensible player's too. */
const REACTION = 13;

/**
 * Leg block design, "Check", "How it is measured": red throws each move the leg block covers, at
 * every gap it reaches (from MIN_GAP, in steps of 2), then holds the arm block as soon as it can
 * (stepping back instead from a kick the arm block doesn't stop, once it has seen it for REACTION steps). Blue blocks it
 * with `block` (the arm held until the blocked event; the leg tapped on red's first step, or
 * later against a slow wind-up, so the knee is still up when the strike comes), then
 * throws each kick REACTION steps after the blocked event. A case lands if any of those kicks scores.
 * Returns lands / cases.
 */
export function counterRate(block: BlockId): number {
  const ids = Object.keys(MOVES) as MoveId[];
  const covered = ids.filter((id) => stops('leg', id));
  const kicks = ids.filter((id) => MOVES[id].kick);
  let cases = 0;
  let lands = 0;
  for (const move of covered) {
    for (let gap = MIN_GAP; gap <= 400; gap += 2) {
      if (!reachesAt(move, gap)) continue;
      cases++;
      if (kicks.some((kick) => counterScores(block, move, gap, kick))) lands++;
    }
  }
  return lands / cases;
}

/** The knee goes up this many steps before a slow move's strike (it stays up for 24). */
const KNEE_LEAD = 12;

/** One case of counterRate, with one counter kick. */
function counterScores(block: BlockId, move: MoveId, gap: number, kick: MoveId): boolean {
  const m = newMatch();
  m.phase = 'fight';
  m.blue.x = 500;
  m.red.x = 500 - gap;
  const kneeAt = Math.max(0, MOVES[move].windup - KNEE_LEAD);
  let blockedAt = -1;
  for (let i = 0; i < 200; i++) {
    // The attacker covers up with the arm block, but steps back from a kick it can see the arm
    // block doesn't stop (the axe kick), as the sensible player does.
    const dodges = m.blue.action === 'attack' && m.blue.frame >= REACTION && !stops('arm', m.blue.move!);
    const red: Input = i === 0 ? { ...NO_INPUT, attack: move } : dodges ? { ...NO_INPUT, move: 'back' } : { ...NO_INPUT, block: 'arm' };
    let blue: Input = NO_INPUT;
    if (blockedAt < 0) blue = block === 'arm' ? { ...NO_INPUT, block: 'arm' } : i === kneeAt ? { ...NO_INPUT, block: 'leg' } : NO_INPUT;
    else if (i === blockedAt + REACTION) blue = { ...NO_INPUT, attack: kick };
    const events = fightStep(m, { red, blue });
    if (events.some((e) => e.type === 'score' && e.side === 'blue')) return true;
    if (blockedAt < 0 && events.some((e) => e.type === 'blocked' && e.side === 'red')) blockedAt = i;
    if (blockedAt < 0 && i > 60) throw new Error(`the ${block} block did not stop ${move} at gap ${gap}`);
  }
  return false;
}
