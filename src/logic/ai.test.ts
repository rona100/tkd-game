import { describe, expect, it } from 'vitest';
import { ARENA, COUNTER_WINDOW, INTRO_FRAMES, ROUND_END_FRAMES, ROUND_FRAMES } from './constants';
import { ComputerOpponent, LEVELS, type Level } from './ai';
import { BLOCKS, stops } from './blocks';
import { RANGE, reachesAt } from './hits';
import { fightStep, newMatch, stepMatch, type MatchState } from './match';
import { GROUNDED, MOVES } from './moves';
import { makeRng } from './rng';
import { NO_INPUT, type Input, type MoveId } from './types';

function fightAt(redX: number, blueX: number): MatchState {
  const m = newMatch();
  m.phase = 'fight';
  m.red.x = redX;
  m.blue.x = blueX;
  return m;
}

/**
 * Red gives `red` once, from D `gap`, after `warmup` quiet steps. The AI's outputs are
 * recorded but not applied, so its own attacks can't get in the way of measuring blocks.
 * Returns the AI's outputs from the step of red's input on (index 0 is that step).
 */
function outputs(level: Level, seed: number, red: Input, gap = 150, warmup = 30, after = 60, blueX = 500): Input[] {
  const m = fightAt(blueX - gap, blueX);
  const ai = new ComputerOpponent('blue', level, makeRng(seed));
  const out: Input[] = [];
  for (let i = -warmup; i < after; i++) {
    const o = ai.next(m);
    if (i >= 0) out.push(o);
    fightStep(m, { red: i === 0 ? red : NO_INPUT, blue: NO_INPUT });
  }
  return out;
}

const atk = (attack: MoveId): Input => ({ ...NO_INPUT, attack });

/** Red throws a head kick from D 150. Returns the step indices (relative to the kick) at which the AI asked to block. */
function blockSteps(level: Level, seed: number): number[] {
  return outputs(level, seed, atk('head')).flatMap((o, i) => (o.block !== null ? [i] : []));
}

/**
 * How many of seeds 1–200 the AI answered red's `attack` with the leg block. The default gap is just
 * outside the body kick's reach (but close enough to look dangerous), so it can't hit the AI before
 * the AI sees it: no level reacts within the body kick's wind-up.
 */
function legRuns(level: Level, attack: MoveId, gap = RANGE.body + 6, blueX?: number): number {
  let runs = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const legs = outputs(level, seed, atk(attack), gap, 30, 60, blueX).filter((o) => o.block === 'leg').length;
    expect(legs).toBeLessThanOrEqual(1); // sent once, not every step
    if (legs) runs++;
  }
  return runs;
}

/** The farthest gap at which an attack the leg block covers reaches from where the fighter stands. */
const COVERED = Math.max(...GROUNDED.filter((id) => BLOCKS.leg.covers.includes(MOVES[id].target)).map((id) => RANGE[id]));

/**
 * Red stands at D `fromGap` for 30 steps, then walks in until the gap is at most `stopGap` and
 * stands there. The AI's outputs are recorded from red's first step on, not applied.
 * `entered` is the first step after which the gap is inside COVERED (-1 if never).
 */
function walkIn(level: Level, seed: number, stopGap: number, fromGap = 230, after = 150): { out: Input[]; entered: number } {
  const m = fightAt(500 - fromGap, 500);
  const ai = new ComputerOpponent('blue', level, makeRng(seed));
  const out: Input[] = [];
  let entered = -1;
  for (let i = -30; i < after; i++) {
    const o = ai.next(m);
    if (i >= 0) out.push(o);
    const walk = i >= 0 && m.blue.x - m.red.x > stopGap;
    fightStep(m, { red: walk ? { ...NO_INPUT, move: 'forward' } : NO_INPUT, blue: NO_INPUT });
    if (entered < 0 && m.blue.x - m.red.x <= COVERED) entered = i;
  }
  return { out, entered };
}
const legCount = (out: Input[]) => out.filter((o) => o.block === 'leg').length;

/** Blue's leg block is up with `counter` steps of fast kick left; red stands at D `gap`. The AI's output. */
function counterOutput(level: Level, seed: number, counter: number, gap: number): Input {
  const m = fightAt(500 - gap, 500);
  Object.assign(m.blue, { action: 'block', block: 'leg', frame: 5 });
  const ai = new ComputerOpponent('blue', level, makeRng(seed));
  for (let i = 0; i < 30; i++) ai.next(m); // the AI has seen red standing there
  m.blue.counter = counter;
  return ai.next(m);
}

/** Red taps the leg block from D 140; the AI's first attack once it can see the knee. */
function firstAttackAtKnee(level: Level, seed: number): MoveId | null {
  const out = outputs(level, seed, { ...NO_INPUT, block: 'leg' }, 140);
  const seenFrom = LEVELS[level].reactionFrames + 1;
  return out.slice(seenFrom, seenFrom + BLOCKS.leg.frames).find((o) => o.attack !== null)?.attack ?? null;
}

describe('ComputerOpponent', () => {
  it('only sees the match state, never the other side\'s input', () => {
    const ai = new ComputerOpponent('blue', 'easy', makeRng(1));
    // @ts-expect-error next() takes no input argument
    ai.next(newMatch(), NO_INPUT);
  });

  it('reacts no sooner than reactionFrames', () => {
    for (let seed = 1; seed <= 50; seed++) {
      for (const b of blockSteps('hard', seed)) expect(b).toBeGreaterThanOrEqual(LEVELS.hard.reactionFrames);
    }
  });

  it('blocks more on hard than easy', () => {
    let hard = 0;
    let easy = 0;
    for (let seed = 1; seed <= 200; seed++) {
      if (blockSteps('hard', seed).length) hard++;
      if (blockSteps('easy', seed).length) easy++;
    }
    expect(hard).toBeGreaterThan(easy + 40);
  });

  it('does not act while attacking or stunned', () => {
    const m = fightAt(350, 500);
    const ai = new ComputerOpponent('blue', 'hard', makeRng(3));
    m.blue.action = 'attack';
    m.blue.move = 'body';
    for (let i = 0; i < 20; i++) expect(ai.next(m)).toEqual(NO_INPUT);
    m.blue.action = 'hit';
    m.blue.move = null;
    m.blue.stun = 10;
    for (let i = 0; i < 20; i++) expect(ai.next(m)).toEqual(NO_INPUT);
  });

  it('is deterministic for a seed', () => {
    const play = () => {
      const m = newMatch();
      const ai = new ComputerOpponent('blue', 'medium', makeRng(7));
      const out: Input[] = [];
      for (let i = 0; i < 600; i++) {
        const blue = ai.next(m);
        out.push(blue);
        const red: Input = i % 90 === 30 ? { ...NO_INPUT, attack: 'body' } : { ...NO_INPUT, move: i % 200 < 100 ? 'forward' : 'none' };
        stepMatch(m, { red, blue });
      }
      return out;
    };
    expect(play()).toEqual(play());
  });

  it('uses the leg block against body kicks, never against head kicks', () => {
    expect(legRuns('hard', 'body')).toBeGreaterThan(0);
    // From D 150 the head kick reaches, and the AI blocks it (see 'blocks more on hard than easy').
    expect(legRuns('hard', 'head', 150)).toBe(0);
  });

  it('uses the leg block more on hard than easy', () => {
    expect(legRuns('hard', 'body')).toBeGreaterThan(legRuns('easy', 'body') + 20);
  });

  it('never uses the leg block when cornered: it blocks with the arm', () => {
    expect(legRuns('hard', 'body', RANGE.body + 6, ARENA.right)).toBe(0);
    for (let seed = 1; seed <= 200; seed++) {
      expect(outputs('hard', seed, atk('body'), RANGE.body + 6, 30, 60, ARENA.right).some((o) => o.block === 'arm')).toBe(true);
    }
  });

  it('throws its earned fast kick only with a kick that reaches', () => {
    const gap = RANGE.body; // only the body kick reaches without a leap
    expect(GROUNDED.filter((id) => MOVES[id].kick && reachesAt(id, gap))).toEqual(['body']);
    for (const level of ['easy', 'hard'] as Level[]) {
      for (let seed = 1; seed <= 100; seed++) expect(counterOutput(level, seed, 2, gap).attack).toBe('body');
    }
  });

  it('does not throw a "fast" kick on the last counter step, when it would no longer be fast', () => {
    // stepFighter counts the counter down before using it, so 1 step left is none.
    for (let seed = 1; seed <= 50; seed++) expect(counterOutput('hard', seed, 1, 150)).toEqual(NO_INPUT);
  });

  it('plans its punish with the wind-up it will really have: 1 counter step left is none', () => {
    const run = (counter: number, attack: MoveId, gap: number, seed: number) => {
      const m = fightAt(500 - gap, 500);
      const ai = new ComputerOpponent('blue', 'hard', makeRng(seed));
      const out: Input[] = [];
      for (let i = -30; i < 80; i++) {
        m.blue.counter = counter; // held, so it never runs out while the AI watches
        out.push(ai.next(m));
        fightStep(m, { red: i === 0 ? atk(attack) : NO_INPUT, blue: NO_INPUT });
      }
      return out;
    };
    for (const attack of ['punch', 'body', 'head'] as MoveId[]) {
      for (const gap of [150, 190, 230, 270]) {
        for (let seed = 1; seed <= 40; seed++) expect(run(1, attack, gap, seed)).toEqual(run(0, attack, gap, seed));
      }
    }
  });

  it('anticipates an opponent walking in with the leg block, at about its chance, more on hard than easy', () => {
    const N = 200;
    const runs = (level: Level) => {
      let n = 0;
      for (let seed = 1; seed <= N; seed++) if (legCount(walkIn(level, seed, 150).out)) n++;
      // One approach per run, so one roll: within 3 standard deviations of N × anticipateChance.
      const p = LEVELS[level].anticipateChance;
      expect(Math.abs(n - N * p)).toBeLessThanOrEqual(3 * Math.sqrt(N * p * (1 - p)) + 1);
      return n;
    };
    expect(runs('hard')).toBeGreaterThan(runs('easy'));
  });

  it('anticipates no sooner than reactionFrames after the opponent comes into range', () => {
    for (const level of ['easy', 'hard'] as Level[]) {
      for (let seed = 1; seed <= 200; seed++) {
        const { out, entered } = walkIn(level, seed, 150);
        out.forEach((o, i) => {
          if (o.block === 'leg') expect(i).toBeGreaterThan(entered + LEVELS[level].reactionFrames);
        });
      }
    }
  });

  it('does not anticipate an opponent who stays out of the covered range', () => {
    for (let seed = 1; seed <= 200; seed++) expect(legCount(walkIn('hard', seed, COVERED + 3).out)).toBe(0);
  });

  it('rolls once per approach: an opponent who stays in range gets at most one leg', () => {
    for (let seed = 1; seed <= 200; seed++) expect(legCount(walkIn('hard', seed, 150, 230, 400).out)).toBeLessThanOrEqual(1);
  });

  it('an opponent who leaves the covered range and comes back gets a new roll', () => {
    // Red walks in to D 150, back out to D 230, then in again. Blue's outputs are not applied.
    // An rng that always returns 0 makes every roll succeed, so each approach gives exactly one leg block.
    const m = fightAt(270, 500);
    const ai = new ComputerOpponent('blue', 'hard', () => 0);
    let legs = 0;
    for (let i = -30; i < 300; i++) {
      if (ai.next(m).block === 'leg') legs++;
      const gap = m.blue.x - m.red.x;
      const move = i < 0 ? 'none' : i < 100 ? (gap > 150 ? 'forward' : 'none') : i < 200 ? (gap < 230 ? 'back' : 'none') : gap > 150 ? 'forward' : 'none';
      fightStep(m, { red: { ...NO_INPUT, move }, blue: NO_INPUT });
    }
    expect(legs).toBe(2);
  });

  it('lifts the anticipated knee on the step it sees the opponent come into range, or not at all', () => {
    let legs = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const { out, entered } = walkIn('hard', seed, 150);
      out.forEach((o, i) => {
        if (o.block !== 'leg') return;
        legs++;
        expect(i).toBe(entered + 1 + LEVELS.hard.reactionFrames);
      });
    }
    expect(legs).toBeGreaterThan(0);
  });

  it('a roll it could not act on does not fire later: cornered as the opponent came in, then off the edge', () => {
    // Blue is pinned at the mat edge while red walks in to D 150 (it doesn't roll there). Later both
    // move 10 units off the edge, same gap: red is in range but has not just stepped in.
    for (let seed = 1; seed <= 200; seed++) {
      const m = fightAt(ARENA.right - 230, ARENA.right);
      const ai = new ComputerOpponent('blue', 'hard', makeRng(seed));
      for (let i = -30; i < 150; i++) {
        expect(ai.next(m).block).not.toBe('leg');
        const walk = i >= 0 && m.blue.x - m.red.x > 150;
        fightStep(m, { red: walk ? { ...NO_INPUT, move: 'forward' } : NO_INPUT, blue: NO_INPUT });
        if (i === 100) {
          m.red.x -= 10;
          m.blue.x -= 10;
        }
      }
    }
  });

  it('an anticipated leg block can stop a body kick, and the AI counters', () => {
    // Red walks in to D 150 and throws a body kick; the AI's outputs are applied throughout.
    let countered = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const m = fightAt(270, 500);
      const ai = new ComputerOpponent('blue', 'hard', makeRng(seed));
      for (let i = 0; i < 30; i++) ai.next(m);
      let kickAt = -1;
      let legAt = -1;
      let blockedAt = -1;
      for (let i = 0; i < 150; i++) {
        const blue = ai.next(m);
        if (blue.block === 'leg' && legAt < 0) legAt = i;
        let red: Input = NO_INPUT;
        if (kickAt < 0 && m.red.action !== 'hit') {
          if (m.blue.x - m.red.x > 150) red = { ...NO_INPUT, move: 'forward' };
          else {
            red = atk('body');
            kickAt = i;
          }
        }
        const ev = fightStep(m, { red, blue });
        if (ev.some((e) => e.type === 'blocked' && e.side === 'red') && m.blue.block === 'leg') blockedAt = i;
        if (blockedAt >= 0 && m.blue.action === 'attack' && m.blue.frame === 0 && m.blue.windup < MOVES[m.blue.move!].windup) {
          // Anticipated, not an answer to the kick: the leg was sent before the AI could see the kick start
          // (it sees red's state reactionFrames + 1 steps late).
          expect(legAt).toBeGreaterThanOrEqual(0);
          expect(legAt).toBeLessThanOrEqual(kickAt + LEVELS.hard.reactionFrames);
          countered++;
          break;
        }
      }
    }
    expect(countered).toBeGreaterThan(0);
  });

  it('counters with a fast kick after its leg block works', () => {
    // At every level the reaction time is at least the body kick's wind-up, so a body kick thrown
    // in range lands before the AI can lift its knee. The leg here is tapped for it on red's first
    // step (a guess); from then on the AI's outputs are applied.
    for (let seed = 1; seed <= 200; seed++) {
      const m = fightAt(360, 500);
      const ai = new ComputerOpponent('blue', 'hard', makeRng(seed));
      for (let i = 0; i < 30; i++) ai.next(m); // warm up: the AI has seen red standing
      let blockedAt = -1;
      let fastKickAt = -1;
      for (let i = 0; i < 80 && fastKickAt < 0; i++) {
        const out = ai.next(m);
        const blue = i === 0 ? { ...NO_INPUT, block: 'leg' as const } : out;
        const ev = fightStep(m, { red: i === 0 ? atk('body') : NO_INPUT, blue });
        if (ev.some((e) => e.type === 'blocked' && e.side === 'red')) blockedAt = i;
        if (blockedAt >= 0 && m.blue.action === 'attack' && m.blue.frame === 0) {
          expect(MOVES[m.blue.move!].kick).toBe(true);
          expect(m.blue.windup).toBeLessThan(MOVES[m.blue.move!].windup);
          fastKickAt = i;
        }
      }
      expect(blockedAt).toBeGreaterThanOrEqual(0);
      expect(fastKickAt - blockedAt).toBeGreaterThan(0);
      expect(fastKickAt - blockedAt).toBeLessThanOrEqual(COUNTER_WINDOW + BLOCKS.leg.frames);
    }
  });

  it('answers a seen knee with a kick that goes over it, more on hard than easy', () => {
    const over = (level: Level) => {
      let n = 0;
      for (let seed = 1; seed <= 200; seed++) {
        const attack = firstAttackAtKnee(level, seed);
        if (attack && !stops('leg', attack)) n++;
      }
      return n;
    };
    expect(over('hard')).toBeGreaterThan(over('easy') + 20);
  });

  it('does not react to a knee sooner than reactionFrames', () => {
    // Up to the step it can first see the knee, the AI does exactly what it does when red stays in guard.
    for (const level of ['easy', 'hard'] as Level[]) {
      for (let seed = 1; seed <= 50; seed++) {
        const knee = outputs(level, seed, { ...NO_INPUT, block: 'leg' }, 140);
        const guard = outputs(level, seed, NO_INPUT, 140);
        const n = LEVELS[level].reactionFrames + 1;
        expect(knee.slice(0, n)).toEqual(guard.slice(0, n));
      }
    }
  });

  it('full AI-vs-AI match finishes', () => {
    const m = newMatch();
    const red = new ComputerOpponent('red', 'medium', makeRng(1));
    const blue = new ComputerOpponent('blue', 'medium', makeRng(2));
    let scored = false;
    const limit = 5 * (ROUND_FRAMES + INTRO_FRAMES + ROUND_END_FRAMES);
    for (let i = 0; i < limit && m.phase !== 'over'; i++) {
      const events = stepMatch(m, { red: red.next(m), blue: blue.next(m) });
      if (events.some((e) => e.type === 'score')) scored = true;
    }
    expect(m.phase).toBe('over');
    expect(scored).toBe(true);
  });

  // Stage 3 design, "The computer": it walks in with any move, not only the longest-reaching kick.
  it('stepping in on its own, it mixes its moves', () => {
    const first: MoveId[] = [];
    for (let seed = 1; seed <= 200; seed++) {
      const m = fightAt(270, 500);
      const ai = new ComputerOpponent('blue', 'hard', makeRng(seed));
      for (let i = 0; i < 600; i++) {
        stepMatch(m, { red: NO_INPUT, blue: ai.next(m) });
        if (m.blue.action === 'attack') {
          first.push(m.blue.move!);
          break;
        }
      }
    }
    expect(first.length).toBeGreaterThan(100);
    for (const id of new Set(first)) expect(first.filter((x) => x === id).length / first.length, id).toBeLessThan(0.6);
  });

  /**
   * Red holds the arm block at D 140 (every move reaches); the AI's first attack once it can see the
   * block (reactionFrames on). Outputs are not applied.
   */
  function firstAttackAtArmBlock(level: Level, seed: number): MoveId | null {
    const m = fightAt(360, 500);
    const ai = new ComputerOpponent('blue', level, makeRng(seed));
    const seenFrom = LEVELS[level].reactionFrames + 1;
    for (let i = 0; i < 120; i++) {
      const o = ai.next(m);
      if (i >= seenFrom && o.attack) return o.attack;
      fightStep(m, { red: { ...NO_INPUT, block: 'arm' }, blue: NO_INPUT });
    }
    return null;
  }

  it('answers a held arm block with the axe kick sometimes, not always', () => {
    for (const level of ['easy', 'medium', 'hard'] as Level[]) {
      const first = Array.from({ length: 200 }, (_, i) => firstAttackAtArmBlock(level, i + 1)).filter((a) => a !== null);
      const share = first.filter((a) => a === 'axe').length / first.length;
      expect(share, level).toBeGreaterThanOrEqual(LEVELS[level].axeAnswerChance);
      // Above its chance, because an attack picked at random is the axe kick 1 time in 5.
      expect(share, level).toBeLessThanOrEqual(LEVELS[level].axeAnswerChance + 0.2);
    }
  });

  it('steps back from an axe kick instead of holding the arm block', () => {
    for (const level of ['easy', 'medium', 'hard'] as Level[]) {
      for (let seed = 1; seed <= 100; seed++) {
        const during = outputs(level, seed, atk('axe'), 140).slice(0, MOVES.axe.windup + MOVES.axe.active);
        expect(during.some((o) => o.block === 'arm'), `${level} seed ${seed}`).toBe(false);
      }
      const backs = Array.from({ length: 100 }, (_, i) => outputs(level, i + 1, atk('axe'), 140)).filter((out) => out.some((o) => o.move === 'back')).length;
      expect(backs, level).toBeGreaterThan(50);
    }
  });

  it('pinned at the edge, it still arm-blocks an axe kick', () => {
    let arms = 0;
    for (let seed = 1; seed <= 100; seed++) if (outputs('hard', seed, atk('axe'), 140, 30, 60, ARENA.right).some((o) => o.block === 'arm')) arms++;
    expect(arms).toBeGreaterThan(0);
  });

  // Stage 5 design, "What changes in the computer": it waits inside the leap's range, so it has to learn from the first one.
  describe('against the jumping side kick', () => {
    const LEVEL_NAMES = ['easy', 'medium', 'hard'] as Level[];

    /** Red throws `attack` once at step 0 from `gap`, then stands still. The AI plays; `each` sees every step after it. */
    function play(level: Level, rng: () => number, attack: MoveId | null, gap: number, steps: number, each: (m: MatchState, i: number) => void): void {
      const m = fightAt(430 - gap, 430);
      const ai = new ComputerOpponent('blue', level, rng);
      for (let i = -30; i < steps; i++) {
        const blue = i < 0 ? (ai.next(m), NO_INPUT) : ai.next(m);
        fightStep(m, { red: i === 0 && attack ? atk(attack) : NO_INPUT, blue });
        each(m, i);
      }
    }

    it.each(LEVEL_NAMES)('%s keeps out of leaping distance after seeing a leap, and comes back later', (level) => {
      // A roll of 0.999 fails every chance below 1, so only its footwork (and Easy's sure counter) is left.
      const gaps: number[] = [];
      play(level, () => 0.999, 'jumpSide', 270, 700, (m, i) => { if (i >= 0) gaps[i] = m.blue.x - m.red.x; });
      for (let i = 190; i <= 240; i++) expect(gaps[i], `step ${i}`).toBeGreaterThan(RANGE.jumpSide);
      expect(gaps[699]).toBeLessThan(RANGE.jumpSide);
    });

    it('Easy always tries to hit back after a leap, but not after other kicks', () => {
      const counters = (attack: MoveId, gap: number) => {
        let n = 0;
        for (let seed = 1; seed <= 100; seed++) {
          let hitBack = false;
          play('easy', makeRng(seed), attack, gap, 94, (m) => { if (m.red.action === 'attack' && m.blue.action === 'attack') hitBack = true; });
          if (hitBack) n++;
        }
        return n;
      };
      expect(counters('jumpSide', 270)).toBeGreaterThanOrEqual(90);
      expect(counters('head', 200)).toBeLessThan(60);
    });

    it.each(LEVEL_NAMES)('%s leaps on its own now and then, only from where nothing else reaches', (level) => {
      let leaps = 0;
      for (let seed = 1; seed <= 200; seed++) {
        play(level, makeRng(seed), null, 200, 200, (m) => {
          if (m.blue.move !== 'jumpSide' || m.blue.frame !== 0) return;
          leaps++;
          expect(m.blue.x - m.red.x).toBeGreaterThan(RANGE.body);
        });
      }
      expect(leaps).toBeGreaterThan(0);
      expect(leaps).toBeLessThan(100);
    });

    it('Medium and Hard answer a spent attack from far away with a leap sometimes; Easy never does', () => {
      const answers = (level: Level) => {
        // Seen attacking, red is only leapt at as an answer (its own leaps wait until red is done).
        const seen = LEVELS[level].reactionFrames + MOVES.head.windup + MOVES.head.active + MOVES.head.recovery;
        let n = 0;
        for (let seed = 1; seed <= 200; seed++) if (outputs(level, seed, atk('head'), 205, 30, seen).slice(LEVELS[level].reactionFrames + 1).some((o) => o.attack === 'jumpSide')) n++;
        return n;
      };
      expect(answers('medium')).toBeGreaterThan(5);
      expect(answers('hard')).toBeGreaterThan(5);
      expect(answers('easy')).toBe(0);
    });
  });
});
