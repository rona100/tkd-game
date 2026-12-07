import { reachesAt } from './hits';
import type { MatchState } from './match';
import { MOVES, phaseOf } from './moves';
import type { Rng } from './rng';
import { NO_INPUT, type FighterState, type Input, type MoveId, type Phase, type Side } from './types';

export type Level = 'easy' | 'medium' | 'hard';

export interface LevelParams {
  /** How many steps old the opponent information is when the computer acts on it. */
  reactionFrames: number;
  /** Chance of picking a move that actually reaches. */
  goodChoice: number;
  /** Chance of blocking a visible attack (rolled once per attack). */
  blockChance: number;
  /** Chance per step of attacking when in range. */
  attackChance: number;
}

export const LEVELS: Record<Level, LevelParams> = {
  easy: { reactionFrames: 24, goodChoice: 0.5, blockChance: 0.15, attackChance: 0.03 },
  medium: { reactionFrames: 16, goodChoice: 0.7, blockChance: 0.35, attackChance: 0.05 },
  hard: { reactionFrames: 10, goodChoice: 0.9, blockChance: 0.6, attackChance: 0.07 },
};

/** What a player could see of the opponent: position and the visible move and phase. */
export interface Seen {
  x: number;
  action: FighterState['action'];
  move: MoveId | null;
  phase: Phase | null;
  /** Increases each time the opponent starts an attack. */
  attackId: number;
}

const ALL_MOVES = Object.keys(MOVES) as MoveId[];
const TARGET_MIN = 130;
const TARGET_MAX = 175;
const DEAD_ZONE = 8;

/** Computer-controlled fighter. Call next() once per step, before stepMatch. */
export class ComputerOpponent {
  private readonly params: LevelParams;
  private readonly history: Seen[] = [];
  private attackCount = 0;
  private rolledFor = -1;
  private blockFor = -1;
  private targetDist = 150;
  private retargetIn = 0;

  constructor(
    private readonly side: Side,
    level: Level,
    private readonly rng: Rng,
  ) {
    this.params = LEVELS[level];
  }

  next(m: MatchState): Input {
    const self = m[this.side];
    const opp = m[this.side === 'red' ? 'blue' : 'red'];
    const seen = this.see(opp);
    if (m.phase !== 'fight' || self.action === 'attack' || self.action === 'hit') return NO_INPUT;

    const dist = Math.abs(seen.x - self.x);
    const reaching = ALL_MOVES.filter((id) => reachesAt(id, dist));

    // Block a visible attack that would reach (decided once per attack).
    if ((seen.phase === 'windup' || seen.phase === 'active') && seen.move && reachesAt(seen.move, dist - 10)) {
      if (this.rolledFor !== seen.attackId) {
        this.rolledFor = seen.attackId;
        if (this.rng() < this.params.blockChance) this.blockFor = seen.attackId;
      }
      if (this.blockFor === seen.attackId) return { ...NO_INPUT, block: true };
    }

    // Punish an opponent who is recovering or stunned.
    if ((seen.phase === 'recovery' || seen.action === 'hit') && reaching.length) {
      return { ...NO_INPUT, attack: this.choose(reaching) };
    }

    if (reaching.length && this.rng() < this.params.attackChance) {
      return { ...NO_INPUT, attack: this.choose(reaching) };
    }

    if (--this.retargetIn <= 0) {
      this.targetDist = TARGET_MIN + this.rng() * (TARGET_MAX - TARGET_MIN);
      this.retargetIn = 60 + Math.floor(this.rng() * 61);
    }
    if (dist > this.targetDist + DEAD_ZONE) return { ...NO_INPUT, move: 'forward' };
    if (dist < this.targetDist - DEAD_ZONE) return { ...NO_INPUT, move: 'back' };
    return NO_INPUT;
  }

  /** Records what is visible now and returns what was visible reactionFrames ago. */
  private see(opp: FighterState): Seen {
    if (opp.action === 'attack' && opp.frame === 0) this.attackCount++;
    this.history.push({ x: opp.x, action: opp.action, move: opp.move, phase: phaseOf(opp), attackId: this.attackCount });
    if (this.history.length > this.params.reactionFrames + 1) this.history.shift();
    return this.history[0];
  }

  private choose(reaching: MoveId[]): MoveId {
    const pool = this.rng() < this.params.goodChoice ? reaching : ALL_MOVES;
    return pool[Math.floor(this.rng() * pool.length)];
  }
}
