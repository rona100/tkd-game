# Spacing and Round Cap Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Equal walking speeds, a 60-point round cap, and a referee break when the fight is stuck at the edge or in a clinch. Together they should stop button mashing from winning.

**Architecture:**
- All three rules live in `src/logic/` (constants, `hits.ts`, `match.ts`).
- The break is a new `MatchState` phase, `'break'`, like `'roundEnd'`.
- The HUD shows its banner through `bannerFor`.
- The computer opponent keeps its interface. It is only checked and, if needed, retuned within limits.

**Tech Stack:** TypeScript, Vitest (node), Phaser 4 for the HUD only.

**Spec:** `docs/superpowers/specs/2026-12-07-spacing-and-round-cap-design.md`. It amends `docs/superpowers/specs/2026-12-07-tkd-first-playable-design.md`.

## Global Constraints

- Walking: forward and back are both 2.2 world units per step.
- Round cap: a round ends as soon as either fighter has 60 points or more, or the clock runs out. The existing tie rules decide the winner.
- Break triggers:
  - **Pinned:** a fighter at the mat edge for 90 steps in a row, with the opponent within kicking range.
  - **Clinch:** the fighters at the minimum gap for 90 steps in a row.
  - A break never starts while either fighter is attacking or stunned.
- During the break:
  - Play stops for 45 steps, under a "Break" banner.
  - Both fighters return to their start positions (red 300, blue 500). Moves are cancelled and inputs ignored.
  - Points stay. The clock keeps running.
- Rules code stays free of Phaser and DOM. No branching on a specific `MoveId`. The computer opponent sees only what a player sees.
- How to play scoring line gains: "A round also ends when a fighter reaches 60 points."
- If the full mashing check can't pass with rule A plus limited retuning (Task 3), stop and report to the user. Don't invent new AI behaviors.

## Review Focus

1. The clock runs out during a break. The round must end normally, not freeze in `'break'`. (Task 1 test.)
2. A hit on the same step takes both fighters to 60 or more. The tie rules must apply, so a tie with both scoring last means a replay. (Task 1 test.)
3. After a break, and at the start of each round, the stuck counter is back at 0, so a break can't fire again at once. (Task 1 test.)
4. A fighter standing at the edge with the opponent out of kicking range is not "pinned" and gets no break. (Task 1 test.)
5. Held keys during a break don't move anyone, and an attack pressed during the break doesn't fire afterwards. (Task 1 logic test; `FightScene` already clears attack latches every step.)

---

### Task 1: Rules in the logic

**Files:**
- Modify: `src/logic/constants.ts`, `src/logic/hits.ts`, `src/logic/match.ts`, `src/logic/ai.ts` (imports only)
- Test: `src/logic/match.test.ts`, `src/logic/hits.test.ts`, `src/logic/fighter.test.ts`

**Interfaces:**
- Produces, in `constants.ts`:
  - `WALK_FWD = 2.2` and `WALK_BACK = 2.2`
  - `ROUND_POINT_CAP = 60`
  - `STUCK_FRAMES = 90`
  - `BREAK_FRAMES = 45`
- Produces, in `hits.ts`:
  - `RANGE: Record<MoveId, number>`: the farthest distance each move reaches.
  - `OUT_OF_RANGE: number`: max of `RANGE` + 1.
  - Both move here from `ai.ts`, which now imports them.
- Produces, in `match.ts`:
  - `MatchState.phase` gains `'break'`.
  - `MatchState` gains `stuckFrames: number`, starting at 0 in `newMatch()`.

- [ ] **Step 1: Write the failing tests** in `match.test.ts`, as `describe('round cap and breaks')`. Use `stepMatch` with `m.phase = 'fight'`. Test names and assertions:
  - `'a round ends when a fighter reaches 60'`: score `{red: 58, blue: 10}`. Red lands a body kick through `stepMatch`. Then `m.phase === 'roundEnd'`, the last result is `{red: 60, blue: 10, winner: 'red'}`, and `m.clock > 0`.
  - `'the cap counts 60 or more'`: score 59. A head kick lands, so the score is 62. Then `'roundEnd'`.
  - `'both reaching the cap on one step uses the tie rules'`: scores `{red: 58, blue: 58}`. Simultaneous body kicks, so `lastScorer === 'both'`. The last result's winner is `null` (replay).
  - `'pinned at the edge for STUCK_FRAMES starts a break'`: red at `ARENA.left`, blue at `ARENA.left + 120`. Run `STUCK_FRAMES` idle steps. Then `m.phase === 'break'`, and `m.red.x === START_X.red`, `m.blue.x === START_X.blue`, both `action === 'idle'`. Points are unchanged.
  - `'a clinch for STUCK_FRAMES starts a break'`: gap `MIN_GAP`, mid-mat, red holding `forward`. After `STUCK_FRAMES` steps the phase is `'break'`.
  - `'at the edge but out of range: no break'`: red at `ARENA.left`, blue at `ARENA.left + OUT_OF_RANGE + 20`. After `STUCK_FRAMES * 2` steps the phase is still `'fight'`.
  - `'no break starts mid-attack'`: pinned for `STUCK_FRAMES - 1` steps, then blue starts a body kick. The phase stays `'fight'` until both fighters are free, then becomes `'break'`.
  - `'the break lasts BREAK_FRAMES, ignores input, keeps the clock running'`: from the start of a break, record `clock`. Run `BREAK_FRAMES` steps with red holding `forward` and pressing `attack: 'head'`.
    - During the break: red's x stays at `START_X.red`.
    - After it: `m.phase === 'fight'`, the clock has gone down by `BREAK_FRAMES`, `m.red.action === 'idle'` and `m.stuckFrames === 0`.
  - `'the clock running out during a break ends the round'`: a break starts with `clock = 10`. After 10 steps the phase is `'roundEnd'`.
  - `'a new round starts with stuckFrames 0'`: set `stuckFrames = 50`, then finish the round via the clock and the `roundEnd` pause. Then `m.stuckFrames === 0`.
- In `fighter.test.ts`, `'walking forward and back are equally fast'`: one step of each moves 2.2 units, written as `WALK_FWD` and `WALK_BACK` equal to 2.2.
- In `hits.test.ts`, `'OUT_OF_RANGE is just past every move's reach'`: move the existing test from `ai.test.ts`, importing from `./hits`.

- [ ] **Step 2: Run the tests and check they fail.**
  Run: `npx vitest run src/logic/match.test.ts src/logic/fighter.test.ts src/logic/hits.test.ts`
  Expected: FAIL. The new cap and break tests fail, and the import of `OUT_OF_RANGE` from `./hits` fails.

- [ ] **Step 3: Implement.**
  - Constants as in the Interfaces block. Move `RANGE` and `OUT_OF_RANGE` into `hits.ts`.
  - In `stepMatch`'s `'fight'` case:
    1. Run `fightStep`, then decrement the clock.
    2. End the round if `clock <= 0` or either score `>= ROUND_POINT_CAP`. Use the existing round-end code, moved into a helper `endRound(m, events)`.
    3. Otherwise update `stuckFrames`: increment it while pinned or clinched, reset it to 0 when neither.
       - Pinned: `(red.x <= ARENA.left || blue.x >= ARENA.right) && gap < OUT_OF_RANGE`.
       - Clinch: `gap <= MIN_GAP + 0.5`.
    4. Enter `'break'` when `stuckFrames >= STUCK_FRAMES` and neither fighter's action is `'attack'` or `'hit'`. On entering, replace both fighters with `newFighter(side)` and set `stuckFrames = 0`.
  - The `'break'` case: decrement the clock, and call `endRound` if it reaches 0. Otherwise return to `'fight'` when `++phaseFrame >= BREAK_FRAMES`. Inputs are ignored.
  - Reset `stuckFrames` with the score at the start of a round.

- [ ] **Step 4: Run the tests and check they pass.**
  Run: `npm test` (the whole suite) and `npm run typecheck`.
  Expected: all PASS. Exception: the balance tests may now fail or change, which is Task 3's job. Note which ones fail and continue.

- [ ] **Step 5: Commit.**
  `git commit -m "feat(logic): equal walking speeds, 60-point round cap, referee break when stuck"`

### Task 2: Break banner and How to play copy

**Files:**
- Modify: `src/ui/hud.ts`, `src/ui/copy.ts`
- Test: `src/ui/hud.test.ts`, `src/ui/copy.test.ts`

**Interfaces:**
- Consumes: `MatchState.phase === 'break'` (Task 1).
- Produces: `bannerFor(m)` returns `'Break!'` in the `'break'` phase.

- [ ] **Step 1: Write the failing tests.**
  - `hud.test.ts`, `'break phase shows Break!'`: `bannerFor({...m, phase: 'break'})` is `'Break!'`.
  - `copy.test.ts`: `HOWTO_SCORING` is `'Punch to the body 1, kick to the body 2, kick to the head 3. Three rounds of 60 seconds, first to win 2 rounds. A round also ends when a fighter reaches 60 points.'`

- [ ] **Step 2: Run the tests and check they fail.**
  Run: `npx vitest run src/ui`
  Expected: FAIL on both.

- [ ] **Step 3: Implement** the banner case and the copy line.

- [ ] **Step 4: Check it passes, then check it in the browser.**
  - Run `npx vitest run src/ui`. Expected: PASS.
  - Run `node scripts/check.mjs "http://localhost:5173/?ai=off" <steps>`, with steps that start a fight, hold → for 4 s to pin blue at the edge, and take a screenshot when the phase is `'break'`.
  - Expected: the "Break!" banner shows, both fighters are at their start spots, and there are no console errors.
  - Also check that the How to play screen fits the longer scoring line, by screenshot.

- [ ] **Step 5: Commit.**
  `git commit -m "feat(ui): Break banner; How to play mentions the 60-point cap"`

### Task 3: Mashing check, computer opponent, measurement

**Files:**
- Modify: `src/logic/balance.test.ts`, and `src/logic/ai.ts` only within the limits of Step 3.

**Interfaces:**
- Consumes: Task 1 rules. `ComputerOpponent` and `LEVELS` are unchanged in shape.

- [ ] **Step 1: Widen the mashing test** back to the full set of patterns on every level.
  - `patterns(level)` covers every attack key × presses every 2, 6, 10 or 15 steps × standing or walking, for all three levels.
  - Pass if each pattern wins at most 1 of 6 matches.
  - Update the comment above it, removing the "known spacing issue" note.

- [ ] **Step 2: Run it.**
  Run: `npx vitest run src/logic/balance.test.ts`
  Expected: either PASS, or a list of the patterns that still win.

- [ ] **Step 3: Retune, within limits, if needed.**
  - **Allowed:**
    - the `LEVELS` numbers;
    - the hover constants (`TARGET_MIN`, `TARGET_MAX`, `DEAD_ZONE`, `CALM_STEPS`);
    - removing AI rules that existed only to cope with the old speeds or the edge trap.
  - **Not allowed:** new AI behaviors.
  - **Time box:** at most 3 measured attempts. If the mashing test or the sensible-player tests still fail after that, restore the best passing state of the other tests. Then stop and report to the user with the failing patterns, as the spec requires (options B or C).

- [ ] **Step 4: Measure, without committing the measurement code.** Use a throwaway `src/logic/*.scratch.test.ts` and delete it afterwards. Record:
  - average points per round for each side, for the sensible player against each level;
  - average breaks per round;
  - the share of rounds that end at the 60 cap.

- [ ] **Step 5: Run everything.**
  Run: `npm test`, `npm run typecheck`, `npm run build`.
  Expected: all pass.

- [ ] **Step 6: Commit** with the measured numbers in the message body.
  `git commit -m "test: full mashing check on every level under the new spacing rules"`, plus `ai.ts` if it was retuned.

### Task 4: A missed attack recovers longer (rule B, spec addendum)

**Files:**
- Modify: `src/logic/constants.ts`, `src/logic/types.ts`, `src/logic/fighter.ts`, `src/art/poses.ts`
- Test: `src/logic/fighter.test.ts`, `src/logic/match.test.ts`, `src/art/poses.test.ts`

**Interfaces:**
- `MISS_RECOVERY = 12` in `constants.ts`.
- `FighterState.recovery: number`: the current attack's recovery length.
  - It is set to `MOVES[move].recovery` when the attack starts.
  - It grows by `MISS_RECOVERY` on the first recovery frame if `!hasHit`.
- `attackFrames(f: FighterState): number`, in `moves.ts`: `windup + active + f.recovery`. The attack ends there.
- `phaseOf` is unchanged: the frames after the strike are still `'recovery'`.

- [ ] **Step 1: Write failing tests.**
  - `fighter.test.ts`:
    - `'a missed punch recovers MISS_RECOVERY steps longer'`: a punch with nobody near stays in `'attack'` for `totalFrames + MISS_RECOVERY` steps.
    - `'a punch that connected recovers normally'`: set `hasHit = true` during active. It ends after `totalFrames`.
  - `match.test.ts`, `'a blocked kick is not a miss'`: a body kick into a blocking defender ends after `totalFrames(MOVES.body)` steps.
  - `poses.test.ts`, `'missed recovery stretches the recovery pose'`: with `recovery` extended, `poseFor` at the last frame is guard, and halfway through equals the unextended pose at its halfway frame.
- [ ] **Step 2: Run them and check they fail.**
  Run: `npx vitest run src/logic/fighter.test.ts src/logic/match.test.ts src/art/poses.test.ts`
  Expected: FAIL.
- [ ] **Step 3: Implement** as in the Interfaces block. `poseFor` uses `f.recovery` instead of `m.recovery`.
- [ ] **Step 4: Run the tests and check they pass:** `npm test`, excluding balance, and `npm run typecheck`.
- [ ] **Step 5: Commit.**
  `feat(logic): a missed attack recovers longer`

### Task 5: The computer sees misses; full mashing check with no exceptions

**Files:** `src/logic/ai.ts`, `src/logic/balance.test.ts`

- [ ] **Step 1:** Remove `KNOWN_EASY_GAPS` from `balance.test.ts`, then run it. Expected: either PASS, or the patterns that still win.
- [ ] **Step 2:** Make the computer see misses.
  - `Seen` gains `missed: boolean`, meaning the opponent is in recovery after a strike with `!hasHit`.
  - When the computer sees the attack it is tracking as missed, it extends that threat's `openUntil` by `MISS_RECOVERY`, once.
- [ ] **Step 3: Tune, at most 3 measured attempts.**
  - Allowed knobs: `MISS_RECOVERY` (between 8 and 24), plus the Task 3 knobs.
  - Measure with a throwaway scratch test: mashing results, sensible-player wins, points per round, breaks per round, and rounds ending at the cap.
  - If it still fails after 3 attempts, stop and report to the user.
- [ ] **Step 4:** Run `npm test`, `npm run typecheck`, `npm run build`, and a live fight check (`scripts/check.mjs`, no console errors).
- [ ] **Step 5: Commit**, with the measured numbers in the message.
