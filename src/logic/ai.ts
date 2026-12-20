import { BLOCKS, stops } from './blocks';
import { ARENA, MISS_RECOVERY, WALK_FWD } from './constants';
import { OUT_OF_RANGE, RANGE, reachesAt } from './hits';
import type { MatchState } from './match';
import { GROUNDED, LEAPS, MOVES, attackWindup, phaseOf } from './moves';
import type { Rng } from './rng';
import { NO_INPUT, type BlockId, type FighterState, type Input, type MoveId, type Phase, type Side } from './types';

export type Level = 'easy' | 'medium' | 'hard';

export interface LevelParams {
  /** How many steps old the opponent information is when the computer acts on it. */
  reactionFrames: number;
  /** Chance of picking a move that actually reaches. */
  goodChoice: number;
  /** Chance of blocking a visible attack (rolled once per attack). */
  blockChance: number;
  /** Chance per step of stepping in to attack when near range. */
  attackChance: number;
  /** Chance of countering an opponent's spent attack (rolled once per attack). */
  punishChance: number;
  /** Chance per step of kicking an opponent who has stepped into range without attacking. */
  stopHitChance: number;
  /** When it has rolled to block a visible attack the leg block covers: chance of using the leg instead of the arm. */
  legBlockChance: number;
  /** Rolled once per seen leg block: chance of throwing a move that block doesn't stop, when one reaches. */
  kneeHeadChance: number;
  /** Rolled once per seen arm block: chance of throwing a move that block doesn't stop (the axe kick), when one reaches. */
  axeAnswerChance: number;
  /** Rolled once per approach: chance of lifting the knee as the opponent steps into range of what it covers. */
  anticipateChance: number;
  /** Steps it stays just outside leaping distance after seeing a leap. */
  waryFrames: number;
  /** punishChance after a leap. */
  leapPunishChance: number;
  /** Chance per step of leaping on its own while only a leap reaches. */
  leapChance: number;
  /** Rolled once per spent attack it counters: chance of leaping when only a leap reaches in time. */
  leapAnswerChance: number;
}

export const LEVELS: Record<Level, LevelParams> = {
  easy: { reactionFrames: 24, goodChoice: 0.8, blockChance: 0.15, attackChance: 0.03, punishChance: 0.3, stopHitChance: 0.11, legBlockChance: 0.2, kneeHeadChance: 0.3, axeAnswerChance: 0.2, anticipateChance: 0.03, waryFrames: 240, leapPunishChance: 1, leapChance: 0.0025, leapAnswerChance: 0 },
  medium: { reactionFrames: 16, goodChoice: 0.7, blockChance: 0.3, attackChance: 0.025, punishChance: 0.65, stopHitChance: 0.08, legBlockChance: 0.35, kneeHeadChance: 0.45, axeAnswerChance: 0.3, anticipateChance: 0.06, waryFrames: 240, leapPunishChance: 0.65, leapChance: 0.0025, leapAnswerChance: 0.2 },
  hard: { reactionFrames: 12, goodChoice: 0.9, blockChance: 0.4, attackChance: 0.04, punishChance: 0.8, stopHitChance: 0.12, legBlockChance: 0.5, kneeHeadChance: 0.6, axeAnswerChance: 0.4, anticipateChance: 0.1, waryFrames: 240, leapPunishChance: 0.8, leapChance: 0.0025, leapAnswerChance: 0.1 },
};

/** What a player could see of the opponent: position and the visible move and phase. */
export interface Seen {
  x: number;
  action: FighterState['action'];
  move: MoveId | null;
  phase: Phase | null;
  /** How far into its current action (a player can see how far a kick has got). */
  frame: number;
  /** Increases each time the opponent starts an attack. */
  attackId: number;
  /** Their strike is over and touched nothing: they are slow to recover (a player sees that). */
  missed: boolean;
  /** Which block is up (a raised knee is plain to see). */
  block: BlockId | null;
  /** Increases each time the opponent starts a block. */
  blockId: number;
  /** Their current attack's wind-up (a fast counter kick visibly comes quicker). */
  windup: number;
}

/** The arm block is the AI's default; the leg block is its occasional choice against what it covers. */
const ARM: BlockId = 'arm';
const LEG: BlockId = 'leg';
/** The moves the leg block stops. */
const LEG_COVERED = GROUNDED.filter((id) => stops(LEG, id));
/** Hover just outside kicking range; step in only to attack. */
const TARGET_MIN = OUT_OF_RANGE + 12;
const TARGET_MAX = OUT_OF_RANGE + 28;
const DEAD_ZONE = 4;
/** While wary it hovers this far outside the leap's range, and steps in from up to WARY_APPROACH outside it. */
const WARY_GAP = 14;
const WARY_APPROACH = 30;
/** The soonest any attack can become active after the opponent recovers. */
const QUICKEST_WINDUP = Math.min(...GROUNDED.map((id) => MOVES[id].windup));
const APPROACH_STEPS = 40;
/** Don't step in on its own until the opponent has stopped attacking for this long. */
const CALM_STEPS = 20;
/** Steps of walking forward before `move` reaches from `dist`. */
const stepsToReach = (move: MoveId, dist: number) => Math.max(0, Math.ceil((dist - RANGE[move]) / WALK_FWD));

/** A visible opponent attack, timed from its public move data. Times are in this AI's steps. */
interface Threat {
  id: number;
  move: MoveId;
  /** Its strike is over after this. */
  dangerUntil: number;
  /** The opponent can't strike again before this. */
  openUntil: number;
  punish: boolean;
  /** openUntil already includes the miss recovery. */
  missSeen: boolean;
}

/** Computer-controlled fighter. Call next() once per step, before stepMatch. */
export class ComputerOpponent {
  private readonly params: LevelParams;
  private readonly history: Seen[] = [];
  private attackCount = 0;
  private rolledFor = -1;
  private blockFor = -1;
  /** The attack it will meet with the leg block; cleared once the leg is sent. */
  private legFor = -1;
  private blockCount = 0;
  /** The last opponent block it rolled kneeHeadChance for, and the one it will answer. */
  private kneeRolledFor = -1;
  private answerFor = -1;
  /** The opponent was (as last seen) in range of a move the leg block covers. */
  private inLegRange = false;
  private targetDist = TARGET_MIN;
  private retargetIn = 0;
  private now = 0;
  private threat: Threat | null = null;
  private approach: { move: MoveId; until: number } | null = null;
  /** When the opponent was last seen attacking, and with what. */
  private lastAttackSeen = -Infinity;
  private lastAttackMove: MoveId | null = null;
  /** The last leap it saw, and when. */
  private lastLeap: { move: MoveId; at: number } | null = null;
  /** The last spent attack it rolled leapAnswerChance for. */
  private leapRolledFor = -1;
  /** When the opponent was last seen stepping toward this AI. */
  private lastAdvanceSeen = -Infinity;
  private prevSeenX: number | null = null;

  constructor(
    private readonly side: Side,
    level: Level,
    private readonly rng: Rng,
  ) {
    this.params = LEVELS[level];
  }

  next(m: MatchState): Input {
    this.now++;
    const self = m[this.side];
    const opp = m[this.side === 'red' ? 'blue' : 'red'];
    const seen = this.see(opp);
    // While busy (attacking or stunned) it isn't reading the opponent: it picks up from what it
    // sees once free. (Tracking during that time made it more passive; see balance.test.ts.)
    if (m.phase !== 'fight' || self.action === 'attack' || self.action === 'hit') {
      this.approach = null;
      return NO_INPUT;
    }
    const dist = Math.abs(seen.x - self.x);
    const cornered = self.facing === 1 ? self.x <= ARENA.left : self.x >= ARENA.right;
    this.noticeAttack(seen);
    // The opponent moved toward this AI (judged by their movement alone, not this AI's own steps).
    const advancing = this.prevSeenX !== null && (seen.x - this.prevSeenX) * Math.sign(self.x - seen.x) > 0.5;
    if (advancing) this.lastAdvanceSeen = this.now;
    this.prevSeenX = seen.x;
    const reaching = GROUNDED.filter((id) => reachesAt(id, dist));
    // Decided on the step the approach is seen, and good for that step only.
    const anticipate = this.noticeApproach(seen, reaching, advancing, cornered);

    // Its own block has stopped an attack and earned a fast kick: throw it, with a kick that reaches.
    // (stepFighter counts the counter down before using it: 1 step left is none.)
    if (self.counter > 1) {
      const kicks = reaching.filter((id) => MOVES[id].kick);
      if (kicks.length) return { ...NO_INPUT, attack: this.pick(kicks) };
    }
    // Its own timed block is running: nothing but that fast kick gets through, so wait.
    if (self.block !== null && !BLOCKS[self.block].held) return NO_INPUT;

    // A visible attack is coming: block (decided once per attack) or back off; never walk into it.
    const t = this.threat;
    if (t && this.now < t.dangerUntil) {
      if (reachesAt(t.move, dist - 10)) {
        if (this.rolledFor !== t.id) {
          this.rolledFor = t.id;
          if (this.rng() < this.params.blockChance) {
            this.blockFor = t.id;
            if (stops(LEG, t.move) && this.rng() < this.params.legBlockChance) this.legFor = t.id;
          }
        }
        // The leg, once, and not when another block is already up. Pinned at the mat edge,
        // the arm block covers more (and backing off does nothing).
        if (this.legFor === t.id && self.block === null && !cornered) {
          this.legFor = -1;
          return { ...NO_INPUT, block: LEG };
        }
        // The arm block only if it stops this move (not an axe kick); pinned at the edge it's all there is.
        if (cornered || (this.blockFor === t.id && stops(ARM, t.move))) return { ...NO_INPUT, block: ARM };
        return { ...NO_INPUT, move: 'back' };
      }
    }

    // The opponent's block is up: answer with a move it doesn't cover (decided once per block).
    if (seen.action === 'block' && seen.block !== null) {
      const block = seen.block;
      const open = GROUNDED.filter((id) => !stops(block, id));
      if (open.length && this.kneeRolledFor !== seen.blockId) {
        this.kneeRolledFor = seen.blockId;
        if (this.rng() < this.answerChance(block)) this.answerFor = seen.blockId;
      }
      const answers = open.filter((id) => reaching.includes(id));
      if (this.answerFor === seen.blockId && answers.length) {
        this.answerFor = -1;
        this.approach = null;
        return { ...NO_INPUT, attack: this.pick(answers) };
      }
    }

    // Anticipation: the opponent has just stepped into range of what the leg block covers.
    if (anticipate && self.block === null) {
      this.approach = null;
      return { ...NO_INPUT, block: LEG };
    }

    // Its strike is spent: counter, but only with a move that can step in and land before
    // the opponent can strike again. (Never step in while the strike is still coming.)
    if (t && t.punish && this.now >= t.dangerUntil && this.now < t.openUntil) {
      // stepFighter counts the counter down before the attack starts, so judge it one step on.
      const startsAs = { ...self, counter: Math.max(0, self.counter - 1) };
      const inTime = GROUNDED.filter((id) => this.now + stepsToReach(id, dist) + attackWindup(startsAs, id) < t.openUntil);
      const reachingInTime = inTime.filter((id) => reachesAt(id, dist));
      if (reachingInTime.length) {
        t.punish = false;
        return { ...NO_INPUT, attack: this.choose(reachingInTime, inTime) };
      }
      // Nothing reaches from here: leap, sometimes, if that lands in time.
      const leaps = LEAPS.filter((id) => reachesAt(id, dist + 6) && this.now + attackWindup(startsAs, id) < t.openUntil);
      if (this.params.leapAnswerChance > 0 && leaps.length && this.leapRolledFor !== t.id) {
        this.leapRolledFor = t.id;
        if (this.rng() < this.params.leapAnswerChance) {
          t.punish = false;
          return { ...NO_INPUT, attack: this.pick(leaps) };
        }
      }
      if (inTime.length) return { ...NO_INPUT, move: 'forward' };
    }

    // The opponent has stepped into range without attacking: hit them as they come in. Not while
    // walking in with a chosen move (the approach below): at the start of that walk only the
    // longest-reaching kick reaches, so this would always throw it.
    if (!this.approach && seen.action !== 'attack' && reaching.length && this.rng() < this.params.stopHitChance) {
      this.approach = null;
      return { ...NO_INPUT, attack: this.choose(reaching) };
    }

    // Only a leap reaches from here: now and then, leap.
    if (!this.approach && seen.action !== 'attack' && !reaching.length) {
      const leaps = LEAPS.filter((id) => reachesAt(id, dist + 10));
      if (leaps.length && this.rng() < this.params.leapChance) return { ...NO_INPUT, attack: this.pick(leaps) };
    }

    // Step in to attack on its own initiative.
    if (this.approach) {
      if (this.now > this.approach.until) this.approach = null;
      else if (reachesAt(this.approach.move, dist)) {
        const attack = this.approach.move;
        this.approach = null;
        return { ...NO_INPUT, attack };
      } else return { ...NO_INPUT, move: 'forward' };
    }
    // Step in on its own only once the opponent has stopped attacking: a fighter who keeps
    // kicking is only safe to enter right after a kick (the counter above).
    const calm = this.now - this.lastAttackSeen > CALM_STEPS;
    // The leap it has lately seen, if any: it fights from farther back, where that can't reach.
    const wary = this.lastLeap && this.now - this.lastLeap.at < this.params.waryFrames ? RANGE[this.lastLeap.move] : null;
    if (calm && dist <= (wary === null ? TARGET_MAX + 20 : wary + WARY_APPROACH) && this.rng() < this.params.attackChance) {
      // Any move: the approach walks in until it reaches. (Picking a move that reaches from out here
      // would always be the longest-reaching kick.)
      this.approach = { move: this.pick(GROUNDED), until: this.now + APPROACH_STEPS };
      return { ...NO_INPUT, move: 'forward' };
    }

    const recovering = seen.action === 'attack' && t?.id === seen.attackId && this.now >= t.dangerUntil;
    if (wary !== null) {
      const hover = wary + WARY_GAP;
      if (dist < hover - DEAD_ZONE && !recovering) return { ...NO_INPUT, move: 'back' };
      if (calm && dist > hover + DEAD_ZONE) return { ...NO_INPUT, move: 'forward' };
      return NO_INPUT;
    }

    // Footwork: hover just outside kicking range.
    if (--this.retargetIn <= 0) {
      this.targetDist = TARGET_MIN + this.rng() * (TARGET_MAX - TARGET_MIN);
      this.retargetIn = 60 + Math.floor(this.rng() * 61);
    }
    // Close in while the opponent is calm. Against one who keeps attacking, close in only to just
    // outside the reach of the move they keep using, between their strikes, so a counter can land.
    if (calm && dist > this.targetDist + DEAD_ZONE) return { ...NO_INPUT, move: 'forward' };
    const edge = this.lastAttackMove ? RANGE[this.lastAttackMove] + 6 : Infinity;
    const holding = this.now - this.lastAdvanceSeen > CALM_STEPS;
    if (!calm && holding && recovering && dist > edge + DEAD_ZONE) return { ...NO_INPUT, move: 'forward' };
    // Back off to the preferred distance, but not from an opponent who is still recovering.
    if (dist < this.targetDist - DEAD_ZONE && !recovering) return { ...NO_INPUT, move: 'back' };
    return NO_INPUT;
  }

  /**
   * The first time an opponent attack is seen, work out when it ends from its visible wind-up and
   * the move's public timings (as a player knows how long a kick takes). Seen info is reactionFrames old.
   */
  private noticeAttack(seen: Seen): void {
    if (seen.action === 'attack' && seen.move) {
      this.lastAttackSeen = this.now;
      this.lastAttackMove = seen.move;
      if (MOVES[seen.move].leap) this.lastLeap = { move: seen.move, at: this.now };
    }
    const t = this.threat;
    if (t && t.id === seen.attackId && seen.missed && !t.missSeen) {
      t.missSeen = true;
      t.openUntil += MISS_RECOVERY;
    }
    if (seen.action !== 'attack' || !seen.move || seen.attackId === this.threat?.id) return;
    const mv = MOVES[seen.move];
    const start = this.now - this.params.reactionFrames - seen.frame;
    this.threat = {
      id: seen.attackId,
      move: seen.move,
      dangerUntil: start + seen.windup + mv.active,
      openUntil: start + seen.windup + mv.active + mv.recovery + QUICKEST_WINDUP,
      punish: this.rng() < (mv.leap ? this.params.leapPunishChance : this.params.punishChance),
      missSeen: false,
    };
    this.approach = null;
  }

  /**
   * Rolls anticipateChance once each time the opponent is seen stepping into range of a move the
   * leg block covers. A new roll needs them to leave that range first. Pinned at the mat edge it
   * doesn't roll (the arm block covers more there). True: lift the knee now; the moment passes
   * with this step, whether or not something else takes it.
   */
  private noticeApproach(seen: Seen, reaching: MoveId[], advancing: boolean, cornered: boolean): boolean {
    const inRange = reaching.some((id) => LEG_COVERED.includes(id));
    const steppedIn = inRange && !this.inLegRange && advancing && seen.action === 'step';
    this.inLegRange = inRange;
    return steppedIn && !cornered && this.rng() < this.params.anticipateChance;
  }

  /** Records what is visible now and returns what was visible reactionFrames ago. */
  private see(opp: FighterState): Seen {
    if (opp.action === 'attack' && opp.frame === 0) this.attackCount++;
    if (opp.action === 'block' && opp.frame === 0) this.blockCount++;
    this.history.push({
      x: opp.x,
      action: opp.action,
      move: opp.move,
      phase: phaseOf(opp),
      frame: opp.frame,
      attackId: this.attackCount,
      missed: phaseOf(opp) === 'recovery' && !opp.hasHit,
      block: opp.block,
      blockId: this.blockCount,
      windup: opp.windup,
    });
    if (this.history.length > this.params.reactionFrames + 1) this.history.shift();
    return this.history[0];
  }

  /** Chance of answering a seen block with a move it doesn't stop: over the knee, or the axe kick over the arms. */
  private answerChance(block: BlockId): number {
    return block === LEG ? this.params.kneeHeadChance : this.params.axeAnswerChance;
  }

  /** A good move with probability goodChoice, otherwise any from `fallback`. */
  private choose(good: MoveId[], fallback: MoveId[] = GROUNDED): MoveId {
    return this.pick(good.length && this.rng() < this.params.goodChoice ? good : fallback);
  }

  private pick(pool: MoveId[]): MoveId {
    return pool[Math.floor(this.rng() * pool.length)];
  }
}
