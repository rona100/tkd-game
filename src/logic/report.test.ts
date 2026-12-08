// Prints the numbers used to compare balance before and after a change. Run: REPORT=1 npx vitest run src/logic/report.test.ts
import { describe, it } from 'vitest';
import { ComputerOpponent, type Level } from './ai';
import { newMatch, stepMatch } from './match';
import { makeRng } from './rng';
import { sensible, wins } from './sim';

const MATCHES = 40;
const FIRST_SEED = 101;

/** Average points per round for each side, with the sensible player as red. */
function averagePoints(level: Level): { red: number; blue: number } {
  let red = 0;
  let blue = 0;
  let rounds = 0;
  for (let seed = FIRST_SEED; seed < FIRST_SEED + MATCHES; seed++) {
    const m = newMatch();
    const ai = new ComputerOpponent('blue', level, makeRng(seed));
    const p = sensible(seed);
    for (let i = 0; i < 40000 && m.phase !== 'over'; i++) stepMatch(m, { red: p(m, i), blue: ai.next(m) });
    for (const r of m.results) {
      red += r.red;
      blue += r.blue;
      rounds++;
    }
  }
  return { red: red / rounds, blue: blue / rounds };
}

describe.runIf(process.env.REPORT)('balance report', () => {
  it('prints the sensible player against each level', () => {
    for (const level of ['easy', 'medium', 'hard'] as Level[]) {
      const w = wins(sensible, level, MATCHES, FIRST_SEED);
      const pts = averagePoints(level);
      console.log(`${level}: sensible player wins ${w}/${MATCHES}; avg points per round red ${pts.red.toFixed(1)}, blue ${pts.blue.toFixed(1)}`);
    }
  }, 120_000);
});
