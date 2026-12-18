# Stage 4: Back Kick Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the back kick (↑+X, 4 points, slow and risky), drawn as a real turn seen from behind.

**Architecture:** The art comes first: a pose can be marked as seen from behind, which mirrors the figure and swaps the torso part; moving between a front pose and a back pose narrows the figure and swaps the view at the thinnest point. The kick itself is then one row in `MOVES`, one in `MOVE_POSES` and one in `UP_KICKS`, plus the Easy retune and the knee-block check.

**Tech Stack:** TypeScript, Phaser 4.2.1, Vitest (node), Playwright through `scripts/check.mjs`.

**Spec:** `docs/superpowers/specs/2026-12-18-stage4-back-kick-design.md`. Picture: `docs/superpowers/specs/images/back-kick.png`. Shapes: `docs/superpowers/specs/images/source/fighter-look.js` (`R`, `realParts`).

## Global Constraints

- The move's id is `backKick` (not `back`: `Input.move` already uses `'back'` for walking). Its poses are `backTurn`, `backTuck`, `backKick`.
- `backKick` is the **last** row of `MOVES`. The computer picks moves by their place in the table, so another place gives other results (checked: the last place gives the design's 13 / 40 / 36 / 6; after the push kick the beginner wins only 8).
- Row: windup 24, active 6, recovery 38, reach 142, strikeY -20, target body, kick, points 4, knockback 40, blockKnockback 12, hitstun 26, getsPast [].
- Easy: `goodChoice` 0.8 (was 0.7), `stopHitChance` 0.11 (was 0.09). Medium and Hard unchanged.
- Counter check limit: 1.25 (was 1.3), the user's decision on 2026-12-18.
- `src/logic/` has no Phaser or DOM, and no rule names a specific move.
- Part paths use absolute `M`, `L`, `C`, `Z` only.
- No pose, row or key of an existing move changes.
- Commits: the repo's noreply email, ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; no personal names or local paths. No push or pull request without asking the user.

## Review Focus

- **Blue throws it (facing -1):** the turn and the heel go toward red, not away. Pinned by the blue shot in Task 3.
- **The fast version after a knee block (12 steps):** it still turns through a thin figure. Pinned by the thin-swap test in Task 2.
- **A miss (recovery 58 instead of 38):** the turn back is stretched, not skipped. Pinned by the same test.
- **Hit in the middle of the turn:** the fighter is at full width in the front view at once. Pinned by a pose test in Task 2 and by `setPose` always setting the view and width (Task 1).
- **↑+X with ↓ held, or ↑ released early:** the block wins; X alone is still the body kick. Pinned by the keyboard tests in Task 2.

---

### Task 1: The back view in the art

**Files:**
- Modify: `src/art/poses.ts`, `src/art/rig.ts`, `src/art/parts.ts`, `src/art/puppet.ts`
- Test: `src/art/poses.test.ts`, `src/art/rig.test.ts`, `src/art/parts.test.ts`

**Interfaces (produced):**
- `poses.ts`: `interface Angles` (today's numeric `Pose` fields) and
  `interface Pose extends Angles { back?: { hx: number; hy: number }; sq?: number }`. `back` means seen from behind, with the head joint at (hx, hy) in torso space. `sq` is the drawn width, 1 when absent.
- `lerpPose(a: Pose, b: Pose, u: number): Pose` keeps its signature. `PoseName` gains `'backTurn' | 'backTuck' | 'backKick'`.
- `rig.ts`: `figureWidth(p: Pose): number` = `(p.back ? -1 : 1) * (p.sq ?? 1)`.
- `parts.ts`: part keys `'torso-back-red' | 'torso-back-blue'` (`shapeOf` already gives `'torso'`).

- [ ] **Step 1: Write the failing tests**

`rig.test.ts`:

```ts
const BACK_POSES = ['backTurn', 'backTuck', 'backKick'] as const satisfies readonly PoseName[];

it('a pose seen from behind is mirrored and narrowed, but dx still moves it forward', () => {
  const p: Pose = { ...ZERO, dx: 5, back: { hx: -9, hy: -110 }, sq: 0.5 };
  expect(footPoints(p, 'near', TODAY_RIG).toe.x).toBeCloseTo(5 - 31 * 0.5, 6);
  expect(headToHip(p, { x: 0, y: 0 }, TODAY_RIG).x).toBeCloseTo(5 + 9 * 0.5, 6);
  expect(headToHip(p, { x: 0, y: 0 }, TODAY_RIG).y).toBeCloseTo(-110, 6);
});

// No old figure to compare with: these stand on the mat as the guard pose does.
it.each(BACK_POSES)('%s stands on the mat', (name) => {
  expect(Math.abs(lowestFootY(POSES[name]) - BASELINE.ground)).toBeLessThanOrEqual(1);
});

it('the back kick puts the heel forward, above the belt', () => {
  const { heel } = footPoints(POSES.backKick, 'near');
  expect(heel.x).toBeCloseTo(146.8, 0);
  expect(heel.y).toBeCloseTo(-16.1, 0);
});
```

`BASELINE.lowest` becomes `Record<Exclude<PoseName, (typeof BACK_POSES)[number]>, number>`, and the "keeps its feet where the old figure had them" test runs over `Object.keys(BASELINE.lowest)`. No number in it changes.

`poses.test.ts`:

```ts
describe('turning', () => {
  it('between a front and a back pose, the view swaps halfway, at the thinnest point', () => {
    const at = (u: number) => lerpPose(POSES.guard, POSES.backTurn, u);
    expect(at(0.49).back).toBeUndefined();
    expect(at(0.51).back).toEqual(POSES.backTurn.back);
    expect(at(0.49).sq).toBeLessThanOrEqual(0.15);
    expect(at(0.51).sq).toBeLessThanOrEqual(0.15);
    expect(at(0.49).nT).toBe(POSES.guard.nT);     // each half keeps its own pose's angles
    expect(at(0.51).nT).toBe(POSES.backTurn.nT);
    expect(at(1)).toEqual(POSES.backTurn);
  });
  it('between two back poses, the head joint and width move smoothly', () => {
    const p = lerpPose(POSES.backTurn, POSES.backTuck, 0.5);
    expect(p.back!.hx).toBeCloseTo(-6.5, 6);
    expect(p.sq).toBeCloseTo(0.9, 6);
  });
});
```

`parts.test.ts`: `'builds all 18 parts'`, length 18; `partSvg('torso-back-red')` contains `#e8322f`, the blue one `#2f62d9`. The existing path and box test covers the new parts.

- [ ] **Step 2: Run them, expect failures:** `npx vitest run src/art`

- [ ] **Step 3: Poses and turning in `poses.ts`**

```ts
backTurn: { dx: 4, dy: 3.1, t: 8, h: -8, fT: -22, fS: 20, fF: 2, nT: 18, nS: 6, nF: -24, faU: -30, faF: -125, naU: -25, naF: -120, back: { hx: -4, hy: -110 }, sq: 0.8 },
backTuck: { dx: 2, dy: -0.7, t: 24, h: -14, fT: -8, fS: 10, fF: -2, nT: -38, nS: 118, nF: -8, faU: -32, faF: -125, naU: -15, naF: -120, back: { hx: -9, hy: -110 } },
backKick: { dx: 22, dy: 0, t: 45, h: -20, fT: -12, fS: 14, fF: -2, nT: 95, nS: -4, nF: -10, faU: -35, faF: -125, naU: -10, naF: -120, back: { hx: -14, hy: -110 } },
```

(`dy` puts the lower foot at the guard pose's 122.1. `backKick` is the approved drawing with the 16 hop and the leg 5 degrees higher.)

`lerpPose`: with the same view, every number moves evenly, `back` and `sq` too, and a pose without `sq` counts as 1. With different views, the width is `sq * max(0.12, |1 - 2u|)`, the angles, `back` and `sq` come from `a` while u < 0.5 and from `b` after, and `dx`/`dy` move evenly throughout.

- [ ] **Step 4: `rig.ts`:** add `figureWidth`, use it for x in `toHip`, and take the head joint from `p.back` when it is set.

- [ ] **Step 5: The back torso in `parts.ts`**

Copy `dobokBack`, `hoguBackL`, `hoguBackR` and `beltBack` from the reference into `SHAPES`, ending the protector at y -5 instead of -4 (as the front one does). One neck fits all three poses, because the head covers its top:

```ts
neckBack: { o: 'M-9,-80 C-9,-88 -17,-92 -17,-102 L-2,-102 C-2,-92 9,-88 9,-80 Z', s: 'M-9,-80 C-9,-88 -17,-92 -17,-102 L-11,-102 C-11,-92 -3,-88 -3,-80 Z' },
```

`torsoBack(team)` follows the reference's `torsoBack`: same order, straps and collar line, with `INK` for `softInk`. The torso box becomes `[-29, -104, 66, 133]`, because the back is slightly wider and taller.

- [ ] **Step 6: `puppet.ts`:** `setPose` sets the root's x scale to `facing * RIG.scale * figureWidth(p)`. Whenever the view differs from the one shown, it swaps the torso image's texture (`torso-<team>` or `torso-back-<team>`) and the order of head and near arm (the head is in front in the back view). The head joint's position is set on every call: `p.back` or `RIG.head`.

- [ ] **Step 7: Run `npx vitest run src/art` and `npm run typecheck`, expect passes. Commit:** `feat: the fighter seen from behind, and turning between views`

### Task 2: The kick

**Files:**
- Modify: `src/logic/types.ts`, `src/logic/moves.ts`, `src/logic/ai.ts`, `src/logic/sim.ts`, `src/input/keyboard.ts`, `src/art/poses.ts`, `src/art/effects.ts`, `src/ui/copy.ts`, `src/ui/hud.ts`
- Test: the matching tests, `src/logic/match.test.ts`, `balance.test.ts`, `counter.test.ts`, `report.test.ts`, `src/ui/practice.test.ts`, `src/input/playerKeys.test.ts`

**Interfaces:**
- Consumes: the poses and `lerpPose` from Task 1.
- Produces: `MoveId` includes `'backKick'`; `MovePoses.speedLines: 'sweep' | 'straight' | null` (today's `true` becomes `'sweep'`, `false` becomes `null`).

- [ ] **Step 1: Write the failing tests**

`match.test.ts`, using the file's helpers:

```ts
describe('the back kick', () => {
  it('scores 4 to the body', () => {
    const m = fightAt(360, 500);
    const events = run(m, 60, (i) => ({ red: i === 0 ? atk('backKick') : NO_INPUT, blue: NO_INPUT }));
    expect(events.filter((e) => e.type === 'score')).toEqual([expect.objectContaining({ side: 'red', points: 4, area: 'body' })]);
  });
  it('is stopped by the arm block', () => {
    const m = fightAt(360, 500);
    run(m, 60, (i) => ({ red: i === 0 ? atk('backKick') : NO_INPUT, blue: block }));
    expect(m.score.red).toBe(0);
  });
  it('is stopped by a knee lifted once the turn is seen', () => {
    const m = fightAt(360, 500);
    const events = run(m, 60, (i) => ({ red: i === 0 ? atk('backKick') : NO_INPUT, blue: i === 12 ? leg : NO_INPUT }));
    expect(m.score.red).toBe(0);
    expect(events.filter((e) => e.type === 'blocked')).toHaveLength(1);
  });
  it('comes out in 12 steps in the counter window', () => {
    const m = fightAt(300, 500);
    m.blue.counter = 10;
    fightStep(m, { red: NO_INPUT, blue: atk('backKick') });
    expect(m.blue.windup).toBe(12);
  });
});
```

`moves.test.ts`: the back kick scores more than every other move.

`poses.test.ts` (`expectPose` compares with `toEqual` when the expected value is an object):

```ts
it.each([[24, 38], [12, 38], [24, 58], [12, 58]])('the back kick only swaps its view while thin (wind-up %i, recovery %i)', (windup, recovery) => {
  const f = { ...attacking('backKick', 0), windup, recovery };
  const poses = Array.from({ length: windup + MOVES.backKick.active + recovery }, (_, frame) => poseFor({ ...f, frame }, 0));
  const swaps = poses.map((_, i) => i).filter((i) => i > 0 && !poses[i].back !== !poses[i - 1].back);
  expect(swaps).toHaveLength(2); // there and back
  for (const i of swaps) for (const p of [poses[i - 1], poses[i]]) expect(p.sq).toBeLessThanOrEqual(0.6);
  expectPose(poses[windup], POSES.backKick);
});
it('a fighter hit in the middle of the turn faces front at full width', () => {
  const f = { ...attacking('backKick', 5), action: 'hit' as const, move: null, stun: 20, stunTotal: 20 };
  expect(poseFor(f, 0).back).toBeUndefined();
  expect(poseFor(f, 0).sq ?? 1).toBe(1);
});
```

`rig.test.ts`: `strikeGap(POSES.backKick, MOVES.backKick)` is at most 7 (it is 6.2).

`keyboard.test.ts`: ↑+X is `backKick`, X alone `body`, ↑+V still `push`; with `down` also held, `block` is `'arm'`. `playerKeys.test.ts`: ↑ held and `KeyX` gives `backKick`. `practice.test.ts`: it is named "Back kick".

`copy.test.ts` and `hud.test.ts`, exact copy:
- Keys, 10 cards: `['← →', '↓ hold', 'Space', 'Z', 'X', 'C', 'V', '↑+X', '↑+C', 'Esc']`, the new card `{ keys: '↑+X', move: 'Back kick', pose: 'backKick' }`
- `MOVE_NAMES.backKick`: `'Back kick'`
- `HOWTO_SCORING` starts `Punch to the body 1, kick to the body 2, kick to the head 3, back kick 4.`; the rest is unchanged
- Hint bar ends `· V push kick · ↑+X back kick · ↑+C axe kick`

`balance.test.ts`: add `'backKick'` to `ATTACKS` and `KICKS`; `KNOWN_GAPS` stays as it is. `counter.test.ts`: limit 1.25, title and comment updated with the reason and date.

- [ ] **Step 2: Run them, expect failures:** `npx vitest run src/logic/match.test.ts src/logic/moves.test.ts src/art src/input src/ui`

- [ ] **Step 3: Implement**
  - The `MOVES` row (last), `MoveId`, `UP_KICKS.body = 'backKick'`, the Easy settings, and the copy.
  - `MOVE_POSES.backKick`: windup `[[0, 'guard'], [0.35, 'backTurn'], [0.65, 'backTuck'], [1, 'backKick']]`, strike `'backKick'`, recovery `[[0, 'backKick'], [0.4, 'backTurn'], [1, 'guard']]`, speedLines `'straight'`.
  - `SpeedLines.draw` for `'straight'`: two lines, `#8b95a3`, 3 wide, from `(reach - 100, strikeY - 20)` to `(reach - 34, strikeY - 17)` and from `(reach - 100, strikeY + 46)` to `(reach - 36, strikeY + 43)` (corrected after the first screenshots: the leg hid the lower line).
  - `counterScores` in `sim.ts`: blue taps the knee on step `Math.max(0, MOVES[move].windup - 12)` instead of step 0 (step 0 for every older move). Update the comment on `counterRate`.
  - `report.test.ts`: `'backKick'` in the one-kick list, and a situation `['+ knee, counter back kick', { legCounter: 'backKick' }, 'backKick']`.

- [ ] **Step 4: Run `npm test`, then `npm run typecheck`, expect passes.**

- [ ] **Step 5: Run `REPORT=1 npx vitest run src/logic/report.test.ts --silent=false --reporter=verbose`, alone.** Expected: beginner 13/40 against Easy; sensible player 40, 36 and 6 of 40; counter check 0.84 against 0.65. If any differs, stop and find out why. Don't retune.

- [ ] **Step 6: Commit:** `feat: the back kick (↑+X), 4 points to the body`

### Task 3: Browser checks

**Files:** Modify `scripts/checks/fighter-look.mjs`, `new-kicks.mjs`, `howto-kicks.mjs` (comment: 10 controls), `practice.mjs`

- [ ] **Step 1: Extend the checks**
  - `fighter-look.mjs`: `['backKick', 'KeyX', true]` in `MOVES`; wind-up shots at 0.1 (narrowing, front), 0.35 (turn) and 0.65 (knee up); a blue back kick at its strike, through a stand-in computer as the blue block shot does.
  - `new-kicks.mjs`: `['KeyX', 'backKick']`.
  - `practice.mjs`: `['KeyX', true, 'Back kick']` in `MOVES`.
- [ ] **Step 2: With `npm run dev` running, run those four and `sharp-text.mjs`.** Run them one at a time: they time short poses, and a busy machine makes them miss. Expected: every line PASS, no console errors.
- [ ] **Step 3: Look at every new shot** beside `back-kick.png`: heel on the blue protector, head in front of the near arm, no gap at the neck, speed lines along the leg, blue mirrored, the How to play picture inside its card, the hint bar on one line. Fix what's wrong and rerun that check.
- [ ] **Step 4: Run `fighter-look.mjs` once more with `DPR=2 CHECK_TIMEOUT=200000`,** because the torso texture changed size.
- [ ] **Step 5: Commit:** `test: browser checks for the back kick`

### Task 4: Docs, review and handoff

- [ ] **Step 1: Design addendum:** the place in the moves table, the single neck shape, and the final report numbers.
- [ ] **Step 2: `AGENTS.md`:** the spec list, Current state (with the new test count), Decisions (the back kick's numbers, Easy settings, limit 1.25; stage 4), Known small issues, Next step, and the `Pose.back` / turning note under `src/art/`.
- [ ] **Step 3: Run `npm test` and `npm run build`, expect passes. Commit:** `docs: handoff for the back kick`
- [ ] **Step 4: Review the whole branch** and fix what it finds.
- [ ] **Step 5: The user plays it.** Ask how the turn reads, whether the many body kicks feel repetitive, and whether the red gloves read against the red protector. Then ask before pushing or opening a pull request.
