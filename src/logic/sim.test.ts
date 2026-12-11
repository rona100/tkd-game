// The simulated players used by the balance tests.
import { describe, expect, it } from 'vitest';
import { fightStep, newMatch } from './match';
import { sensible } from './sim';
import { NO_INPUT, type Input } from './types';

describe('sensible player', () => {
  // Stage 3 design: it learns what a real player learns fast, that the arm block doesn't stop an axe kick.
  it('steps back from an axe kick it sees instead of holding the arm block', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const m = newMatch();
      m.phase = 'fight';
      m.red.x = 360;
      m.blue.x = 500;
      const p = sensible(seed);
      const out: Input[] = [];
      for (let i = 0; i < 40; i++) {
        const red = p(m, i);
        out.push(red);
        fightStep(m, { red: NO_INPUT, blue: i === 0 ? { ...NO_INPUT, attack: 'axe' } : NO_INPUT });
      }
      expect(out.some((o) => o.block === 'arm'), `seed ${seed}`).toBe(false);
      expect(out.some((o) => o.move === 'back'), `seed ${seed}`).toBe(true);
    }
  });
});
