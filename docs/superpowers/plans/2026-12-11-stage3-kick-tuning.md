# Stage 3 Kick Tuning Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the front, side and axe kicks each a situation where a player would choose them over the old kicks, and make the computer sometimes hold its arm block up close so the axe kick has a target.

**Architecture:** The kick changes are numbers in `MOVES`. The computer gets one new per-level setting, `guardChance`, and a guard state in `ComputerOpponent`. The measurement from the conversation moves into `sim.ts` (test-only) and becomes balance tests and report lines. All tuning is by measurement, never by feel.

**Tech Stack:** TypeScript, Vitest (node environment).

**Spec:** `docs/superpowers/specs/2026-12-11-stage3-kick-tuning-design.md`

## Global Constraints

- Ranges, from the spec: front kick `reach` 135–150 (today 125); side kick `windup` 15–18 (today 20); axe kick `windup` 22–26 (today 28; the head kick's is 18). Other fields of these rows, and all other moves, unchanged.
- Blocks unchanged: `BLOCKS` and `stops` are not edited. The knee never stops the axe kick.
- Points unchanged. No new moves, keys, blocks or screens.
- Rules code must not branch on a specific `MoveId` or `BlockId` (the existing `ARM` / `LEG` constants in `ai.ts` are how the computer names its blocks).
- The computer only sees what a player could see, delayed by `reactionFrames`.
- Existing balance tests must pass at the end of every task: sensible vs Easy ≥ 8/10; beginner vs Easy 6–15/40; sensible vs Medium 30–38/40; sensible vs Hard 3–15/40 and ≤ 30/60; levels harder in order; no mashing pattern beats a level beyond `KNOWN_GAPS`; counter check leg ≥ 1.3 × arm. If a change breaks one, retune level settings (Easy `goodChoice`/`stopHitChance`, Hard `attackChance` were the earlier levers) or the new `guardChance`, by measurement, and ledger the ruling with before/after numbers.
- Every number chosen inside a range is reported with the measurement that chose it.
- Commits: no personal names, emails or local paths; end messages with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **The computer is guarding and the player throws a body kick:** it keeps the arm block up (it is already blocking), it doesn't step back or drop it. An axe kick still makes it step back. (Task 3 test.)
2. **The player misses and is recovering, close in:** the computer punishes rather than starting a guard. (Task 3 test.)
3. **The player walks out of reach, or a referee break separates them:** the guard drops; the computer never stands with its arms up out of range. (Task 3 test.)
4. **Faster side and axe kicks in the computer's hands:** the mashing and level tests catch a computer that got too strong; the side kick's share of the computer's points is reported to the user. (Tasks 2–3: suite; Task 4: report.)
5. **Head kick pointless next to a faster axe kick, body kick next to a longer front kick:** the one-kick anti-goal tests. (Tasks 2–3.)

---

### Task 1: The kick measurement in `sim.ts` and the report

**Files:**
- Modify: `src/logic/sim.ts`, `src/logic/report.test.ts`
- Create: `src/logic/sim.test.ts` cases (the file exists; add to it)

**Interfaces:**
- Produces, in `sim.ts`:
  - `interface Habits { axeAnswer?: boolean; legCounter?: MoveId; sidePunish?: boolean }`
  - `situational(h: Habits): (seed: number) => Player`: the `sensible` player plus the habits, exactly as in the conversation's measurement. Order of checks: (1) `legCounter` and `m.red.counter > 0` and it reaches → that kick; (2) seen attack the arm doesn't stop → back; (3) seen attack, `rng() < 0.5` → block: `'leg'` if `legCounter` is set and the leg stops the seen move, else `'arm'`; (4) `axeAnswer` and seen `action === 'block' && block === 'arm'` and the axe reaches → `axe`; (5) punish with `body` when it reaches; (6) `sidePunish` and punishable and the side kick reaches → `sideKick`; (7) then `sensible`'s poke and footwork. It reads `m.blue.block` into its delayed history (13 steps, as `sensible`).
  - `oneKick(kick: MoveId): (seed: number) => Player`: `sensible`'s defence, but every attack is `kick`; keeps distance between `RANGE[kick] - 30` and `RANGE[kick] - 5`.
  - `interface KickStats { wins: number; you: number; cpu: number; used: number; landed: number; points: number; kneeStops: number; fastCounters: number }` (`you`/`cpu`: points per match; `used`/`landed`/`points`: of the watched move, per match; `kneeStops`: blue attacks stopped by red's leg block; `fastCounters`: red attacks with the watched move started with a cut wind-up).
  - `kickStats(player: (seed: number) => Player, level: Level, watch: MoveId | null, matches = 40, firstSeed = 101): KickStats`.
- `report.test.ts` prints, per level, the `oneKick` rows for body, head, front, sideKick, axe and the `situational` rows (none, axe answer, knee + body counter, knee + front counter, side punish, all three with the front counter), with wins, points per match, and the watched move's use and landing rate.

- [ ] **Step 1: Write the failing tests** in `src/logic/sim.test.ts`
  - `situational({})` gives the same input as `sensible` on every step of one Medium match, seed 7 (run both side by side on two copies of the match, comparing inputs each step).
  - `oneKick('front')` never gives an attack other than `front` over one Medium match.
  - `kickStats(situational({ legCounter: 'body' }), 'medium', 'body', 2)`: `kneeStops > 0`.
- [ ] **Step 2: Run** `npx vitest run src/logic/sim.test.ts`. Expected: FAIL, not exported.
- [ ] **Step 3: Implement** the interfaces above, and the report rows.
- [ ] **Step 4: Run** `npx vitest run src/logic/sim.test.ts && npm run typecheck`, then `REPORT=1 npx vitest run src/logic/report.test.ts`. Expected: PASS; the report's kick rows match the conversation's numbers (for example Medium: only body 38/40, only axe 0/40, side punish 35/40). Copy the whole report into the ledger as the baseline.
- [ ] **Step 5: Commit** `test: the kick measurement in the simulation and the balance report`.

### Task 2: Front and side kicks

**Files:**
- Modify: `src/logic/moves.ts`, `src/logic/balance.test.ts`, maybe `src/logic/ai.ts` `LEVELS` (only to retune)
- Test: `src/logic/balance.test.ts`, `src/logic/moves.test.ts`

**Interfaces:**
- Consumes: Task 1's `situational`, `oneKick`, `kickStats`.

- [ ] **Step 1: Write the failing tests**
  - `moves.test.ts`: front `reach` in 135–150; side kick `windup` in 15–18.
  - `balance.test.ts`, a new `describe('stage 3 kicks have a use')` (timeout like the others), on Medium and Hard, 40 matches from seed 101:
    - front counter thrown: for `situational({ legCounter: 'front' })` watching `front`, `fastCounters >= 0.5 * kneeStops`;
    - front counter pays: its wins ≥ the wins of `situational({ legCounter: 'body' })`;
    - side punish no longer hurts on Medium: `situational({ sidePunish: true })` wins ≥ `situational({})` wins;
    - anti-goal, every level: `oneKick('body')` wins ≥ `oneKick('front')` wins.
- [ ] **Step 2: Run** `npx vitest run src/logic/moves.test.ts src/logic/balance.test.ts`. Expected: FAIL on the ranges and the front counter.
- [ ] **Step 3: Choose the numbers by measurement.** Front `reach`: try 135, 140, 145, 150 and take the shortest that passes the front tests. Side `windup`: try 18, 17, 16, 15 and take the slowest that passes the side test. Keep each try's key numbers for the ledger.
- [ ] **Step 4: Run** `npm test`. Expected: all pass. If an existing balance test fails, retune per Global Constraints and ledger it.
- [ ] **Step 5: Commit** `feat: front kick reaches far enough to counter; side kick winds up faster`, ledger the numbers.

### Task 3: The computer holds its guard; faster axe kick

**Files:**
- Modify: `src/logic/ai.ts`, `src/logic/moves.ts`, `src/logic/balance.test.ts`, `src/logic/ai.test.ts`, `src/logic/moves.test.ts`

**Interfaces:**
- Produces:
  - `LevelParams.guardChance: number`: chance per step of starting to hold the guard. Starting values Easy 0.004, Medium 0.008, Hard 0.012, then tuned.
  - `GUARD_MIN_STEPS = 30`, `GUARD_MAX_STEPS = 60` in `ai.ts`: a guard lasts a random length in this range (0.5–1 s).
  - In `ComputerOpponent`: `private guardUntil = -Infinity`. In `next()`:
    - **Holding:** while `now < guardUntil` and `reaching.length > 0`, return `{ block: ARM }`, after the threat, block-answer and anticipation branches and after the punish branch, so those win. Out of reach (`reaching.length === 0`) or outside the fight phase: `guardUntil = -Infinity`.
    - **In the threat branch:** while guarding, an attack the arm block stops is met with the arm block (as if `blockFor` had rolled yes); an attack it doesn't stop (the axe kick) ends the guard and it steps back as today.
    - **Starting:** just before the stop-hit roll: not already guarding, `!this.approach`, `seen.action !== 'attack'`, `reaching.length > 0`, and `rng() < guardChance` → `guardUntil = now + GUARD_MIN_STEPS + floor(rng() * (GUARD_MAX_STEPS - GUARD_MIN_STEPS + 1))`, return `{ block: ARM }`.

- [ ] **Step 1: Write the failing tests**
  - `ai.test.ts`, against a still red at a gap of 130 (in reach, not attacking), 3000 steps, 10 seeds:
    - it holds the arm block on some steps on every level, more on Hard than Easy, and on Hard under 25% of steps (not a turtle);
    - each guard, once up with nothing happening, lasts 30–60 steps;
    - red at a gap of 300 (out of reach): it never raises the arm block;
    - guarding, then red steps back out of reach: the guard is down within `reactionFrames + 2` steps of red leaving reach;
    - guarding, red throws `body`: on the steps the kick is seen (`reactionFrames` after it starts) until it ends, blue's `block` is `'arm'` every step (Review Focus 1);
    - guarding, red throws `axe`: blue steps back (as the existing axe test);
    - red throws a body kick from out of reach and misses, then stands close: the computer's first action once it sees the miss is an attack, not a guard, on seeds where `punish` rolled (Review Focus 2; use Hard, whose `punishChance` is 0.8, and check most seeds).
  - `moves.test.ts`: axe `windup` in 22–26 and at least the head kick's `windup` + 4.
  - `balance.test.ts` (`stage 3 kicks have a use`), Medium and Hard:
    - `situational({ axeAnswer: true })` watching `axe`: `used >= 1` per match, `landed / used >= 0.5`, wins > `situational({})` wins;
    - anti-goal, every level: `oneKick('head')` wins ≥ `oneKick('axe')` wins.
- [ ] **Step 2: Run** `npx vitest run src/logic/ai.test.ts src/logic/moves.test.ts src/logic/balance.test.ts`. Expected: FAIL on the new tests.
- [ ] **Step 3: Implement** the guard and choose the axe `windup` by measurement: try 26, 25, 24, 23, 22 and take the slowest that passes the axe tests; tune the `guardChance` values with it (keep Hard's guard share under 25%). Keep each try's numbers.
- [ ] **Step 4: Run** `npm test`. Expected: all pass; retune per Global Constraints if a balance test fails (an existing `ai.test.ts` case that changed because the computer now guards: fix the case only if the guard explains it, and ledger why).
- [ ] **Step 5: Commit** `feat: the computer sometimes holds its guard; the axe kick winds up faster`, ledger the numbers.

### Task 4: Report, copy and handoff

**Files:**
- Modify: `AGENTS.md`, maybe `src/ui/copy.ts` and `src/ui/copy.test.ts`

- [ ] **Step 1: Run** `REPORT=1 npx vitest run src/logic/report.test.ts` and put the before/after numbers side by side in the ledger: wins per level for the sensible player and the beginner, the kick rows, the side kick's share of the computer's points, the counter check.
- [ ] **Step 2: How to play tips.** The tip "The axe kick comes down over the arm block. The side kick reaches farthest; the front kick is fastest." stays unless a kick's job changed. If the front kick's job as the knee counter should be told, change the tip text in `copy.ts` and its test together; otherwise leave both.
- [ ] **Step 3: Update `AGENTS.md`:** Current state (the new numbers, `guardChance`, the test count), Decisions (stage 3 kick tuning: the chosen numbers, the knee never stops the axe kick, approach A), Next step (review, PR, then the user plays).
- [ ] **Step 4: Run** `npm test && npm run build`. Expected: all pass.
- [ ] **Step 5: Commit** `docs: stage 3 kick tuning results; AGENTS.md handoff`.
