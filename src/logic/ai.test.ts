import { describe, expect, it } from 'vitest';
import { ARENA, COUNTER_WINDOW, INTRO_FRAMES, ROUND_END_FRAMES, ROUND_FRAMES } from './constants';
import { ComputerOpponent, LEVELS, type Level } from './ai';
import { BLOCKS } from './blocks';
import { RANGE } from './hits';
import { fightStep, newMatch, stepMatch, type MatchState } from './match';
import { MOVES } from './moves';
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

  it('never uses the leg block when cornered', () => {
    expect(legRuns('hard', 'body', RANGE.body + 6, ARENA.right)).toBe(0);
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

  it('answers a seen knee with a head kick, more on hard than easy', () => {
    const heads = (level: Level) => {
      let n = 0;
      for (let seed = 1; seed <= 200; seed++) if (firstAttackAtKnee(level, seed) === 'head') n++;
      return n;
    };
    expect(heads('hard')).toBeGreaterThan(heads('easy') + 20);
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
});
