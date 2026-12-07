import { describe, expect, it } from 'vitest';
import { INTRO_FRAMES, ROUND_END_FRAMES, ROUND_FRAMES } from './constants';
import { ComputerOpponent, LEVELS, type Level } from './ai';
import { fightStep, newMatch, stepMatch, type MatchState } from './match';
import { makeRng } from './rng';
import { NO_INPUT, type Input } from './types';

function fightAt(redX: number, blueX: number): MatchState {
  const m = newMatch();
  m.phase = 'fight';
  m.red.x = redX;
  m.blue.x = blueX;
  return m;
}

/**
 * Red throws a head kick from D 150 after `warmup` quiet steps. The AI's outputs are
 * recorded but not applied, so its own attacks can't get in the way of measuring blocks.
 * Returns the step indices (relative to the kick) at which the AI asked to block.
 */
function blockSteps(level: Level, seed: number, warmup = 30, after = 60): number[] {
  const m = fightAt(350, 500);
  const ai = new ComputerOpponent('blue', level, makeRng(seed));
  const blocks: number[] = [];
  for (let i = -warmup; i < after; i++) {
    const out = ai.next(m);
    if (out.block && i >= 0) blocks.push(i);
    fightStep(m, { red: i === 0 ? { ...NO_INPUT, attack: 'head' } : NO_INPUT, blue: NO_INPUT });
  }
  return blocks;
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

describe('OUT_OF_RANGE', () => {
  it('is just past the farthest distance any move reaches', async () => {
    const { OUT_OF_RANGE } = await import('./ai');
    const { reachesAt } = await import('./hits');
    const { MOVES } = await import('./moves');
    const ids = Object.keys(MOVES) as (keyof typeof MOVES)[];
    expect(ids.some((id) => reachesAt(id, OUT_OF_RANGE - 1))).toBe(true);
    for (let d = OUT_OF_RANGE; d < OUT_OF_RANGE + 100; d++) expect(ids.some((id) => reachesAt(id, d))).toBe(false);
  });
});
