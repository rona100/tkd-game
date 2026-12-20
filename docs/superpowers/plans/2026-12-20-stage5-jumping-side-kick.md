# Stage 5: Jumping Side Kick Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the jumping side kick (↑+V): a 3-point leap that closes the distance, with a computer that learns to stay clear of it and sometimes uses it.

**Architecture:** The art comes first: a pose can have its chest turned towards us (`open`), and one function draws the whole jump from its step and the lengths of its phases. The rules get a general `leap` distance on a move; the height is only drawn. The computer keeps leaping moves out of its ordinary choices and has four new level settings for them.

**Tech Stack:** TypeScript, Phaser 4.2.1, Vitest (node), Playwright through `scripts/check.mjs`.

**Spec:** `docs/superpowers/specs/2026-12-19-stage5-jumping-side-kick-design.md`. Drawing reference: `docs/superpowers/specs/images/source/jumping-side-kick.ts` (called "the reference" below).

## Global Constraints

- The move's id and its strike pose's name are `jumpSide`; its name on screen is "Jumping side kick"; its keys are ↑+V.
- It is the **last** row of `MOVES`: windup 22, active 6, recovery 46, reach 140, strikeY -50, target body, kick, points 3, knockback 40, blockKnockback 12, hitstun 26, getsPast [], leap 50.
- Take-off is after `Math.round(0.4 * windup)` steps (9; 4 for the fast kick of 11). The travel is even, from take-off to the last striking step, and stops when the strike lands or is blocked.
- The jump's height is 38 (the sample's "Middle"). It lands 10 steps after the strike phase ends, also after a miss.
- No existing level setting, move row or pose changes. `OUT_OF_RANGE` stays 175.
- `src/logic/` has no Phaser or DOM, and rules code names no move.
- Part paths use absolute `M`, `L`, `C`, `Z` only.
- Commits: the repo's noreply email, ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; no personal names or local paths. No push or pull request without asking the user.

## Review Focus

- **A leap into a fighter pinned at the mat's edge:** both stay on the mat and at least `MIN_GAP` apart, and the kick still lands. Task 2.
- **Leaping from right next to the opponent:** it pushes them back instead of passing through, and lands. Task 2.
- **The fast version after a knee block (wind-up 11), from the raised knee or from guard:** no joint jumps. Task 1.
- **Hit in mid-air, by a frame rate that skips steps:** the fighter comes down from the height last drawn, never hangs or sinks below the mat. Task 4.
- **The round ends in mid-air before the strike:** the fighter comes down without seeming to land a kick that scored nothing. Task 4.

---

### Task 1: The drawing: a chest that turns towards us, and the jump's poses

**Files:**
- Create: `src/art/curve.ts` (moved out of `turn.ts`), `src/art/jump.ts`, `src/art/jump.test.ts`
- Modify: `src/art/view.ts`, `src/art/parts.ts`, `src/art/rig.ts`, `src/art/puppet.ts`, `src/art/poses.ts`, `src/art/turn.ts`
- Test: `src/art/parts.test.ts`, `src/art/rig.test.ts`

**Interfaces, produced:**
- `Pose.open?: number`: 0 (when absent) is the side view, 1 has the chest fully towards us.
- `viewOf(p: { yaw?: number; open?: number }): View`; `View` gains `thigh: { near: number; far: number }` (drawn lengths), `shoulderDrop: number`, `swapped: boolean` (the kicking far leg is the nearer one: light tones, drawn on top), torso values `'half' | 'chest'` and the arm order `'front'` (torso, head, far arm, near arm).
- Part keys `torso-half-red|blue`, `torso-chest-red|blue`.
- `curve(xs: number[], ys: number[], x: number): number` in `curve.ts`.
- `jumpPose(t: { frame: number; windup: number; active: number; recovery: number }, start: Pose): Pose`; `LANDS_AFTER = 10`.
- `liftOf(p: Pose): number` and `shadowScale(p: Pose): number` in `rig.ts`.
- `POSES.jumpSide`.

Values, all from the reference: hip joints ±7 × open (far leg forward), near thigh length 1 − 0.14 × open, shoulders 2 − 17 × open (near) and 2 + 13 × open (far), shoulder drop 4 × open, `swapped` from open 0.45, trunk drawing side / half / chest at 0.2 and 0.75, trunk shapes `CHEST` and `trunk(team, 0.5 | 1)`, pose `KEYS`, shadow `max(0.55, 1 − lift / 110)`. A lift under 8 (today's kicks rise up to 5) leaves the shadow alone.

- [ ] **Step 1: Failing tests.** `parts.test.ts`: 32 parts, the new ones in both team colors (the box test covers their paths). `rig.test.ts`: `jumpSide`'s kicking (far) heel is within 12 of reach 140 and inside the body hit area's height at strikeY ± 15; its feet are over 40 above the mat; `shadowScale` is 1 for every old pose and under 0.75 for `jumpSide`. `jump.test.ts`, over every step of the normal (22/6/46), missed (22/6/66) and fast (11/6/46, from guard and from the raised knee) kick:
  - starts on `start` and ends on guard (joints within 0.1); at the strike it is `POSES.jumpSide` (within 1);
  - no ankle, hand, head or hip moves more per step than the limits: feet 43, hands 20, head 12, hip 14 (fast: twice that);
  - the lowest foot is never more than 1 below the mat; it is on the mat (within 1, or 4 from the raised knee) up to take-off and from landing on; it is off the mat in between;
  - landing is at the same step after the strike with and without a miss.
- [ ] **Step 2:** `npx vitest run src/art` fails on the missing parts, poses and module.
- [ ] **Step 3: Implement.** `jumpPose` places the reference's keys by phase: wind-up keys at 0, 5/22, take-off, 15/22 and 1 of the wind-up; recovery keys 5, 10 and 18 steps after the strike phase, then guard at the end. The first key is `start`. On the mat the hips sit so the lowest foot stands (easing from `start`'s own foot height); in the air they follow `height · 4u(1 − u)` from take-off to landing.
- [ ] **Step 4:** `npx vitest run src/art` and `npm run typecheck` pass. The existing turn and rig tests pass unchanged.
- [ ] **Step 5:** Commit `feat: the figure can turn its chest towards us, and the jumping side kick's poses`.

### Task 2: The rules: a move can leap

**Files:**
- Modify: `src/logic/types.ts`, `src/logic/moves.ts`, `src/logic/fighter.ts`, `src/logic/hits.ts`, `src/logic/ai.ts` (leaping moves out of its choices), `src/art/poses.ts` (`MOVE_POSES.jumpSide`), `src/ui/copy.ts` (`MOVE_NAMES` and its How to play card)
- Test: `src/logic/fighter.test.ts`, `hits.test.ts`, `moves.test.ts`, `match.test.ts`, `ai.test.ts`, `src/art/poses.test.ts`, `src/ui/copy.test.ts`

**Interfaces, produced:**
- `MoveDef.leap?: number`; `takeoff(windup: number): number` in `moves.ts`.
- `GROUNDED: MoveId[]` and `LEAPS: MoveId[]` in `moves.ts` (moves without and with a leap, in table order).
- `MovePoses` is either today's phases or `{ strike, speedLines, whole: typeof jumpPose }`; `speedLines` gains `'behind'`.

- [ ] **Step 1: Failing tests.**
  - `fighter.test.ts`: played alone, x is unchanged through step 9, then grows by 50/18 a step to +50 at step 27, and stays; blue goes the other way; the fast one (11) travels from step 5 to 16, also 50; with `hasHit` set at step 22 it goes no farther.
  - `hits.test.ts`: the "agrees with strikeLands" test covers `GROUNDED`. New: for every gap from `MIN_GAP` to 260, a leap played through `fightStep` scores exactly when `reachesAt('jumpSide', gap)`. `RANGE.jumpSide` is 214; `OUT_OF_RANGE` is 175.
  - `match.test.ts`: both blocks stop it, and the leap ends there; against a blue pinned at `ARENA.right`, and from `MIN_GAP`, it scores and the gap is never under `MIN_GAP`; after a leg block it is a fast kick of 11; a miss recovers in 66.
  - `moves.test.ts`: the body kick reaches farther than any other grounded move; the jumping side kick reaches farther than every move and is slower to recover than every move.
  - `ai.test.ts`: over 200 seeds standing inside its range and walking in, no level throws it (until Task 3).
- [ ] **Step 2:** The named files fail.
- [ ] **Step 3: Implement.** `reachesAt` sweeps to `reach + leap`. Summed steps can fall a hair short of the whole leap, so `strikeLands` allows a leaping move 1e-6. Existing tests that mean "any ordinary move" use `GROUNDED`.
- [ ] **Step 4:** `npm test` passes, and `REPORT=1` gives exactly today's numbers: beginner 9/40 on Easy; sensible player 40, 37 and 5. (The counter check includes the new kick: expect about 1.27, limit 1.25.)
- [ ] **Step 5:** Commit `feat: the jumping side kick's rules, a move that leaps forward`.

### Task 3: The computer

**Files:**
- Modify: `src/logic/ai.ts`, `src/logic/balance.test.ts` (`ATTACKS`, `KICKS`), `src/logic/report.test.ts`
- Test: `src/logic/ai.test.ts`

**Interfaces, produced:** `LevelParams` gains `waryFrames` (240 / 240 / 240), `leapPunishChance` (Easy 1, Medium 0.65, Hard 0.8), `leapChance` (0.0025 each), `leapAnswerChance` (0 / 0.2 / 0.1).

- [ ] **Step 1: Failing tests** in `ai.test.ts`:
  - after it sees a missed leap, and once that attack is over, it backs off to stand farther than `RANGE.jumpSide` from a still opponent within 120 steps, and 300 steps after the leap it hovers inside that range again;
  - Easy counters a missed leap (walks in or attacks while red recovers) in at least 90 of 100 seeds, and a missed head kick in fewer than 60;
  - at gap 200, against a still opponent, each level throws the leap in some of 200 seeds, always with the gap over `RANGE.body`;
  - Medium and Hard answer a spent attack from gap 205 with a leap in some seeds; Easy never does.
- [ ] **Step 2:** They fail.
- [ ] **Step 3: Implement**, in this order inside `next` (the order decides the random rolls, and with them the balance): the leap answer after the ordinary in-time counters and before walking in; the unprompted leap after the stop-hit and before the approach; while wary, the approach starts from up to `RANGE + 30` and the hover distance is `RANGE + 14`.
- [ ] **Step 4:** `npx vitest run src/logic` passes with the new kick in every mashing pattern and no new entry in `KNOWN_GAPS`. `REPORT=1`: expect about 7 (beginner, Easy) and 40, 34, 15. If a check fails, change only the four new settings, measure again, and tell the user the numbers.
- [ ] **Step 5:** Commit `feat: the computer stays clear of repeated leaps, and leaps itself`.

### Task 4: On the screen: keys, speed lines, landing

**Files:**
- Modify: `src/input/keyboard.ts`, `src/art/effects.ts`, `src/art/poses.ts` (`FighterPoses`), `src/art/stage.ts`, `src/scenes/FightScene.ts`, `src/ui/copy.ts`, `src/ui/hud.ts`, `src/scenes/HowToScene.ts`
- Create: `scripts/checks/jumping-side-kick.mjs`
- Modify: `scripts/checks/new-kicks.mjs`, `howto-kicks.mjs`, `fighter-look.mjs`
- Test: `src/input/keyboard.test.ts`, `src/art/poses.test.ts`, `src/ui/copy.test.ts`, `src/ui/hud.test.ts`

**Interfaces, produced:**
- `UP_KICKS.push = 'jumpSide'`.
- `afterRound(f: FighterState, steps: number): FighterState` in `poses.ts`: the state to draw `steps` after the round ended.
- `Stage.draw(fighters, timeMs, sinceRoundEnd = 0)`; `SpeedLines.update(f: FighterState, pose: Pose)`.

- [ ] **Step 1: Failing tests.**
  - Keyboard: ↑+V is `jumpSide`, V alone still `push`, ↑+V with ↓ held still blocks.
  - `FighterPoses`: hit at each airborne step, the lowest foot starts within 8 of where it was, only comes down, never goes over 1 below the mat, and stands within 10 steps; hit on the mat, the pose is the same as today; a hit from any other kick is unchanged.
  - `afterRound`: from any airborne step the fighter stands within 30 steps; frozen before the strike, it never shows the strike; every other move and a fighter on the mat are returned as they are.
  - Copy: 11 controls; the scoring line begins `Punch to the body 1, kick to the body 2, kick to the head 3, jumping side kick 3, back kick 4.`; the key-hint text ends `↑+X back kick · ↑+C axe kick · ↑+V jumping side kick`.
- [ ] **Step 2:** They fail.
- [ ] **Step 3: Implement.** A fighter hit in the air keeps the last drawn height and loses it over 10 steps (`f.frame`, plus the steps since the round ended). `afterRound` runs the kick on from the strike phase, and backwards to the mat before it. How to play: 6 cards a row. Speed lines behind the body: the reference's three lines, from 4 steps after take-off to 4 after the strike.
- [ ] **Step 4:** `npm test`, `npm run build`.
- [ ] **Step 5: Look at it.** `scripts/checks/jumping-side-kick.mjs` sets each step directly, as `back-kick-turn.mjs` does: red and blue, normal and fast, hit in the air, round end in the air. Run it, `new-kicks`, `howto-kicks`, `fighter-look`, `practice`, and `sharp-text`, and look at the pictures against `docs/superpowers/specs/images/jumping-side-kick.png`: draw order, shadow, nothing clipped, the card names and the hint bar fit.
- [ ] **Step 6:** Commit `feat: throw the jumping side kick with ↑+V`.

### Task 5: Review and handoff

- [ ] **Step 1:** A fresh review of the whole branch; fix what is real, with a test for each fix.
- [ ] **Step 2:** `AGENTS.md`: Project (spec list), Architecture (`leap`, `open`, `jump.ts`, the computer's settings), Current state, Decisions, Known small issues, Next step (the user has said they like the back kick). Spec: "Measured" gets the real build's numbers, and the height 38.
- [ ] **Step 3:** `npm test`, `npm run build`, commit. The user plays it; ask before pushing or opening a pull request.
