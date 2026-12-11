# Stage 3, Side-View Kicks Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the front kick (↑+X), side kick (↑+V) and axe kick (↑+C, gets past the arm block), used by the player and the computer, with the levels' difficulty unchanged.

**Architecture:** Each kick is one `MOVES` row plus poses. One new rules field, `MoveDef.getsPast: BlockId[]`, and one function, `stops(block, move)` in `logic/blocks.ts`, used by the scoring rules, the computer and the simulated sensible player. The keyboard turns ↑ + a kick key into the new move id; `Input` keeps its shape.

**Tech Stack:** TypeScript, Phaser 4.2.1, Vitest, `scripts/check.mjs` (Playwright Chromium).

**Spec:** `docs/superpowers/specs/2026-12-10-stage3-side-view-kicks-design.md`

## Global Constraints

- Move ids: `front`, `sideKick`, `axe`. Keys: ↑+X front, ↑+V side, ↑+C axe; ↑+Z is still a punch; X/C/V without ↑ unchanged.
- Starting numbers (windup/active/recovery/reach/strikeY/target/points/knockback/blockKnockback/hitstun/getsPast):
  - front: 8/5/16/125/−35/body/2/20/6/18/[]
  - sideKick: 16/6/24/175/−35/body/2/50/30/22/[]
  - axe: 20/6/28/130/−100/head/3/20/6/26/['arm'] (blockKnockback is unused against the arm block; 6 is for the unlikely case it is ever blocked)
  - every existing move: `getsPast: []`.
- Points unchanged: body kick 2, head kick 3. All three are `kick: true`.
- `src/logic/` has no Phaser/DOM. Rules code never branches on a specific `MoveId` or `BlockId`.
- `Input` shape unchanged.
- Level settings: existing `LEVELS` values unchanged. New field `axeAnswerChance`: easy 0.2, medium 0.3, hard 0.4.
- If the balance tests fail, change only the three new kicks' numbers and `axeAnswerChance`. Anything else (existing `LevelParams` values, reaction times, `KNOWN_GAPS`) needs the user's OK: stop and report the numbers.
- Simulated players: only `sensible` changes (steps back from a move the arm block doesn't stop). `beginner` unchanged.
- Existing tests whose setup assumed the old move list (for example `ai.test.ts` "gap 170: only the body kick reaches") are updated to keep their intent, never deleted; each one is a ledger ruling.
- Commits: no personal names, emails or local paths; end messages with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Kick key pressed before ↑ within one step, or ↑ released between press and step:** the step reads ↑ when it uses the press; a press with ↑ held at that step gives the ↑ kick. (Task 2 keyboard test covers the mapping; FightScene reads `isHeld('ArrowUp')` in the same step as the press latch.)
2. **↑ + kick during the fast-counter window:** the new kick comes out fast, like the old kicks (all are `kick: true`). (Task 4 test.)
3. **Computer pinned at the edge facing an axe kick:** it still arm-blocks (accepted: the axe gets through); it must not freeze or walk into it. (Task 5 test.)
4. **A held arm block against the axe kick in a full match:** the axe scores 3, the defender takes hit-stun, and the referee's pinned/clinch logic still works with the wider `OUT_OF_RANGE`. (Task 4 test; Task 7 balance.)
5. **How to play with 11 controls:** everything fits one screen, no overlap with scoring text, tips or Back. (Task 6 screenshot.)

---

### Task 1: `getsPast` and `stops()`

**Files:** Modify `src/logic/types.ts`, `src/logic/moves.ts`, `src/logic/blocks.ts`, `src/logic/match.ts`. Test `src/logic/blocks.test.ts`.

**Interfaces — Produces:**
- `MoveDef.getsPast: BlockId[]` (doc comment: "Blocks this move gets past even when they cover its target.")
- `stops(block: BlockId, move: MoveId): boolean` in `blocks.ts`: `BLOCKS[block].covers.includes(MOVES[move].target) && !MOVES[move].getsPast.includes(block)`

- [ ] **Step 1: failing tests** in `blocks.test.ts`:
  - `stops` agrees with `covers` for every existing move and block (loop over `MOVES` × `BLOCKS`, all `getsPast` are empty).
  - With a move whose `getsPast` includes `'arm'` (test-local: temporarily push `'arm'` into `MOVES.head.getsPast` in a `try/finally`), `stops('arm', 'head')` is false and `stops('leg', 'head')` is still false.
- [ ] **Step 2:** `npx vitest run src/logic/blocks.test.ts` → FAIL (`stops` not exported).
- [ ] **Step 3:** add the field (`[]` on the four rows), `stops()`, and use it in `match.ts` for `blocked` (replacing `BLOCKS[def.block!].covers.includes(MOVES[att.move!].target)`).
- [ ] **Step 4:** `npm test` → all pass; `npm run typecheck` clean.
- [ ] **Step 5:** commit `rules: a move can get past a block (getsPast, stops)`.

---

### Task 2: Front kick and the ↑ key

**Files:** `src/logic/types.ts` (MoveId), `src/logic/moves.ts`, `src/art/poses.ts`, `src/input/keyboard.ts`, `src/scenes/FightScene.ts`. Tests: `src/input/keyboard.test.ts`, `src/logic/moves.test.ts` (create).

**Interfaces — Produces:**
- `KeyState.up: boolean` (held).
- `UP_KICKS: Partial<Record<MoveId, MoveId>>` in `keyboard.ts`: `{ body: 'front' }` now; Tasks 3–4 add `push: 'sideKick'`, `head: 'axe'`. `keysToInput` picks the attack as today, then replaces it with `UP_KICKS[attack]` when `up` is held.
- `PoseName` gains `'front'`; `MOVE_POSES.front = kick('front')`.

- [ ] **Step 1: failing tests.**
  - `keyboard.test.ts`: `keys({ up: true, body: true })` → attack `'front'`; `keys({ body: true })` → `'body'`; `keys({ up: true, punch: true })` → `'punch'`; `keys({ up: true })` → attack `null`, move `'none'`. Add `up: false` to the test's `keys()` default.
  - `moves.test.ts`: "the front kick has the shortest wind-up of all kicks" (strictly less than every other `kick: true` move); "the punch is still the fastest move" (punch wind-up strictly less than every other move).
- [ ] **Step 2:** `npx vitest run src/input/keyboard.test.ts src/logic/moves.test.ts` → FAIL.
- [ ] **Step 3:** add `'front'` to `MoveId`, its `MOVES` row (Global Constraints), `UP_KICKS`, the `up` field, `POSES.front` (knee up, leg straight forward at body height, foot pulled back) and `MOVE_POSES.front`. In `FightScene.step()`, pass `up: k.isHeld('ArrowUp')`.
- [ ] **Step 4:** `npm test` → all pass (fix any test that assumed four moves, keeping its intent; ledger each). `npm run typecheck`.
- [ ] **Step 5:** commit `moves: front kick (up + X)`.

---

### Task 3: Side kick, and the computer's step-in choice

**Files:** `types.ts`, `moves.ts`, `poses.ts`, `keyboard.ts`, `src/logic/ai.ts`. Tests: `moves.test.ts`, `keyboard.test.ts`, `src/logic/ai.test.ts`.

**Interfaces — Produces:** MoveId `'sideKick'`; `UP_KICKS.push = 'sideKick'`; `PoseName` `'sideKick'`.

- [ ] **Step 1: failing tests.**
  - `moves.test.ts`: "the side kick reaches farther than any other move" (`RANGE.sideKick` strictly greatest).
  - `keyboard.test.ts`: `up + push` → `'sideKick'`.
  - `ai.test.ts`: "stepping in on its own, it doesn't always pick the side kick": for seeds 1–200 on hard, a match in `fight` phase with red standing still (`NO_INPUT`) 230 units from blue; step `stepMatch` with the computer as blue until blue's first attack starts (at most 600 steps). Collect those first moves: at least two different moves appear, and `sideKick` is under 60% of them.
- [ ] **Step 2:** run those files → FAIL.
- [ ] **Step 3:** add the move, pose (body leaning back, side-on, leg straight out at body height, heel first), `MOVE_POSES.sideKick = kick('sideKick')`. In `ai.ts`, the step-in choice `this.choose(near, ALL_MOVES)` (with `near` = moves reaching at `OUT_OF_RANGE - 20`) becomes `this.pick(ALL_MOVES)`; the approach then walks in until that move reaches (existing `approach` logic). Delete `near`.
- [ ] **Step 4:** `npm test`. Expected: some tests change because `OUT_OF_RANGE` moved (about 175 → 200) — for example `ai.test.ts` "throws its earned fast kick only with a kick that reaches" (gap 170 now also reaches with the side kick: pick a gap where only the body kick reaches, or assert "a kick that reaches"). Update each keeping its intent; ledger each. Balance tests may fail here: note the numbers in the ledger, don't tune yet (Task 7).
- [ ] **Step 5:** commit `moves: side kick (up + V); computer picks any move when it steps in`.

---

### Task 4: Axe kick

**Files:** `types.ts`, `moves.ts`, `poses.ts`, `keyboard.ts`. Tests: `moves.test.ts`, `keyboard.test.ts`, `src/logic/match.test.ts`, `src/art/poses.test.ts`.

**Interfaces — Produces:** MoveId `'axe'` with `getsPast: ['arm']`; `UP_KICKS.head = 'axe'`; `PoseName` `'axe'` and `'axeRaise'`; `MOVE_POSES.axe = { windup: [[0,'guard'],[0.7,'axeRaise'],[1,'axe']], strike: 'axe', recovery: [[0,'axe'],[1,'guard']], speedLines: true }`.

- [ ] **Step 1: failing tests.**
  - `match.test.ts`: "an axe kick scores 3 through a held arm block": red throws `axe` from a gap where it reaches, blue holds `block: 'arm'` every step; a `score` event for red with 3 points, no `blocked` event.
  - `match.test.ts`: "the leg block doesn't stop the axe kick" (blue taps leg on red's first step → red scores 3).
  - `match.test.ts`: "front and side kicks into a leg block are blocked and earn the fast counter" (each: `blocked` event, `blue.counter > 0`).
  - `match.test.ts`: "↑ kicks come out fast in the counter window": blue has `counter = 10`, throws `front` → `blue.windup === Math.ceil(8 * COUNTER_WINDUP_SCALE)`.
  - `keyboard.test.ts`: `up + head` → `'axe'`.
  - `poses.test.ts`: the axe kick is in `axeRaise` at 70% of its wind-up and in `axe` when active.
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3:** add the move (Global Constraints), poses (`axeRaise`: kicking leg straight up above the head; `axe`: leg coming down, foot at head height in front), `MOVE_POSES.axe`, `UP_KICKS.head`.
- [ ] **Step 4:** `npm test` (balance may still fail: ledger, Task 7). `npm run typecheck`.
- [ ] **Step 5:** commit `moves: axe kick (up + C) gets past the arm block`.

---

### Task 5: The computer and the sensible player learn the axe kick

**Files:** `src/logic/ai.ts`, `src/logic/sim.ts`. Tests: `src/logic/ai.test.ts`, `src/logic/sim.test.ts` (create).

**Interfaces — Consumes:** `stops()` (Task 1). **Produces:** `LevelParams.axeAnswerChance: number` (doc: "Rolled once per seen arm block: chance of throwing a move that block doesn't stop, when one reaches."), values easy 0.2 / medium 0.3 / hard 0.4.

- [ ] **Step 1: failing tests.**
  - `ai.test.ts` "answers a held arm block with the axe kick sometimes": red holds `block: 'arm'` at a gap where the axe reaches; over seeds 1–200 on hard, some first attacks are `axe`; on every level the share is at most `axeAnswerChance + 0.15`.
  - `ai.test.ts` "steps back from an axe kick instead of blocking it": red throws `axe` from a gap where it reaches (not pinned); on every level, over seeds 1–100, the computer's outputs during the axe's wind-up never contain `block: 'arm'` and contain `move: 'back'`.
  - `ai.test.ts` "pinned at the edge, it still arm-blocks an axe kick" (blue at `ARENA.right`, over seeds: some `block: 'arm'`).
  - `sim.test.ts` "the sensible player steps back from an axe kick it sees": run `sensible(1)` against a blue fighter set to `axe` windup frames; after its 13-step delay it returns `move: 'back'`, never `block: 'arm'`.
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3:** in `ai.ts`:
  - `LEG_COVERED` uses `stops(LEG, id)`.
  - Threat response: block only with a block that `stops` the threat's move: arm if `stops(ARM, t.move)`, leg as now if `stops(LEG, t.move)`; if neither and not cornered, `move: 'back'`; cornered: arm as now.
  - Answering a raised block: `open = ALL_MOVES.filter((id) => !stops(seen.block, id))`; the roll uses `kneeHeadChance` for the leg block and `axeAnswerChance` for the arm block (a private `answerChance(block: BlockId)`).
  - `sim.ts` `sensible`: record `move` in its seen history; when the seen attack's move is not stopped by the arm block (`!stops('arm', move)`), return `move: 'back'` instead of blocking.
- [ ] **Step 4:** `npm test` (balance: ledger only). `npm run typecheck`.
- [ ] **Step 5:** commit `computer: answers an arm block with the axe kick, steps back from one`.

---

### Task 6: Help on screen

**Files:** `src/ui/hud.ts`, `src/ui/copy.ts`, `src/scenes/HowToScene.ts`, `src/ui/hudView.ts` (if the hint bar needs two lines). Tests: `src/ui/hud.test.ts`, `src/ui/copy.test.ts`. Create `scripts/checks/howto-kicks.mjs`.

- [ ] **Step 1: failing tests.**
  - `hud.test.ts`: `KEY_HINT_TEXT` contains `↑+X front kick`, `↑+C axe kick`, `↑+V side kick` (exact text may wrap to two lines: assert with `toContain`).
  - `copy.test.ts`: the controls list is `['← →', '↓ hold', 'Space', 'Z', 'X', 'C', 'V', '↑+X', '↑+C', '↑+V', 'Esc']`, moves `Front kick`, `Axe kick`, `Side kick` with poses `front`, `axe`, `sideKick`; `HOWTO_TIPS` adds `'The axe kick comes down over the arm block. The side kick reaches farthest; the front kick is fastest.'`; every move id in `MOVES` has a control row whose pose is its strike pose (`MOVE_POSES[id].strike`).
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3:** update the copy; How to play lays out 11 cells (suggested: two rows of 6, smaller cells and puppet scale) so the scoring text, tips and Back don't overlap; hint bar fits (two lines allowed).
- [ ] **Step 4:** `npm test`; browser check `howto-kicks.mjs` opens How to play from the title and screenshots it, plus a fight screenshot of the hint bar; look at both and fix overlaps.
- [ ] **Step 5:** commit `help: the new kicks in the key hints and How to play`.

---

### Task 7: Balance

**Files:** `src/logic/balance.test.ts`, `src/logic/report.test.ts`, possibly `moves.ts` (new rows only) and `ai.ts` (`axeAnswerChance` only).

- [ ] **Step 1:** add `front`, `sideKick`, `axe` to `ATTACKS` and `KICKS` in `balance.test.ts`. Add to the report: per level, how many points the computer scored with each move (count `score` events for blue by `m.blue.move` at the event).
- [ ] **Step 2:** `npx vitest run src/logic/balance.test.ts src/logic/counter.test.ts` and `REPORT=1 npx vitest run src/logic/report.test.ts`; save outputs in the workspace; record the before/after numbers in the ledger (before = `main`'s report).
- [ ] **Step 3:** if anything fails, tune only the new kicks' numbers and `axeAnswerChance`, re-running after each change. If it can't pass that way, or a new mashing gap remains: **stop and report to the user** (numbers, what was tried). Don't edit `KNOWN_GAPS` or other `LevelParams` without their OK.
- [ ] **Step 4:** `npm test` all pass.
- [ ] **Step 5:** commit `balance: new kicks in the mashing checks and the report` (plus `balance: tune <what>` if tuned).

---

### Task 8: Pose screenshots and handoff notes

**Files:** Create `scripts/checks/new-kicks.mjs`. Modify `AGENTS.md`.

- [ ] **Step 1:** `new-kicks.mjs` (`?ai=off`): for each of ↑+X, ↑+C, ↑+V, walk into reach, throw it, screenshot at the strike (wait for `__tkd.match.red.move === id` and the active phase). Print `PASS` per kick. Run it; look at each screenshot; adjust poses until they read as the kick at a glance.
- [ ] **Step 2:** `AGENTS.md`: Project (stage 3 design listed), Current state (stage 3 on its branch, test count, balance numbers), Decisions (Stage 3: front/side/axe; hook and crescent left out; `getsPast`; `axeAnswerChance`; sensible player steps back from the axe), Next step (user plays stage 3; then stage 4 design: turning kicks), "Adding a move" mentions `getsPast` and `UP_KICKS`.
- [ ] **Step 3:** `npm test && npm run build` → pass.
- [ ] **Step 4:** commit `docs: AGENTS.md after stage 3` (and the check script).
