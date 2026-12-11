# Practice Screen Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Practice screen, opened from the title, where the player (red) throws every move at a still training dummy (blue), sees each move's name as it starts, and sees what lands through the dummy's arm block or raised knee.

**Architecture:** The rules stay as they are. A new pure module `src/logic/practice.ts` wraps `fightStep` with the dummy's input and the "back to the start spots" reset. The parts of `FightScene` that Practice also needs (the player's keys, the stage with puppets, the pop-ups and the key-hint bar, the pause wiring) move into shared helpers without any change in behavior. Then `PracticeScene` is built from them.

**Tech Stack:** Phaser 4.2.1, TypeScript, Vite, Vitest (node environment), `scripts/check.mjs` (Playwright Chromium) for browser checks.

**Spec:** `docs/superpowers/specs/2026-12-11-practice-screen-design.md`

## Global Constraints

- No change to the rules, timings or the computer: `fightStep`, `stepMatch`, `MOVES`, `BLOCKS`, `ai.ts` are not edited. `src/logic/practice.ts` has no Phaser or DOM.
- The fight screen behaves exactly as before. Task 3 and Task 4 are refactors; the existing browser checks must still pass.
- Copy, exactly: names `Punch`, `Body kick`, `Head kick`, `Push kick`, `Front kick`, `Side kick`, `Axe kick`, `Arm block`, `Leg block`. Title `PRACTICE`. Dummy line `Dummy: standing  (D to change)`, `Dummy: arm block  (D to change)`, `Dummy: knee up  (D to change)` (two spaces before the bracket). Title-screen button `Practice`.
- **D** (`KeyD`) cycles the dummy: standing → arm block → knee up → standing.
- No clock, rounds, score total, referee banner, FAST KICK! label or result screen in Practice. Practice ignores the level.
- Make text with `text()` or `TEXT_BASE` from `src/ui/style.ts`; every scene calls `fitView(this)` first in `create()`.
- Keep the Phaser workarounds in `src/main.ts`.
- Commits: no personal names, emails or local paths; end messages with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Quit to title from a Practice pause, then Start a fight:** Esc in the fight opens the pause menu and Resume goes back to the fight, not to Practice. The pause menu must take its screen from each launch. (Task 5 browser check.)
2. **Pause → Controls → Back while practising:** How to play is drawn on top of Practice, Back returns to the pause menu, Resume returns to Practice. Practice must come before Pause and HowTo in the scene list in `main.ts`. (Task 5 browser check.)
3. **Keys pressed while paused:** an X pressed while the pause menu is open does not throw a kick on Resume. (Task 3 `PlayerKeys.clear` test; Task 5 browser check.)
4. **D pressed while a block is up:** knee up → standing lets the knee come down within one leg block (24 steps); arm block → standing drops the arm on the next step. (Task 1 test.)
5. **Walking into the dummy at the edge:** pushing it there by walking (not a kick) also sends both back to their start spots after a short wait, and the reset can repeat. A dummy still stunned at the edge waits until it recovers. (Task 1 tests.)

---

### Task 1: Practice rules (dummy input, edge reset)

**Files:**
- Create: `src/logic/practice.ts`
- Test: `src/logic/practice.test.ts`

**Interfaces:**
- Consumes: `fightStep(m, inputs): MatchEvent[]` and `newMatch()` (`logic/match.ts`), `newFighter(side)` (`logic/fighter.ts`), `ARENA`, `START_X` (`logic/constants.ts`), `NO_INPUT` (`logic/types.ts`).
- Produces:
  - `type DummyMode = 'standing' | 'arm' | 'knee'`
  - `DUMMY_MODES: readonly DummyMode[] = ['standing', 'arm', 'knee']`
  - `nextDummyMode(mode: DummyMode): DummyMode`, the next one in `DUMMY_MODES`, wrapping round.
  - `dummyInput(mode: DummyMode): Input`: no move, no attack; `block` from a table `Record<DummyMode, BlockId | null>` = `{ standing: null, arm: 'arm', knee: 'leg' }` (data, not a branch on a `BlockId`). Giving `'leg'` every step re-lifts the knee each time its 24-step block ends (see `stepFighter`).
  - `EDGE_RESET_FRAMES = 30` (0.5 s)
  - `interface PracticeState { match: MatchState; dummy: DummyMode; edgeFrames: number }`
  - `newPractice(): PracticeState`: `newMatch()` with `phase` set to `'fight'`, dummy `'standing'`, `edgeFrames` 0.
  - `practiceStep(p: PracticeState, red: Input): MatchEvent[]`: `fightStep(p.match, { red, blue: dummyInput(p.dummy) })`, then the edge check. `edgeFrames` counts steps in a row where `blue.x >= ARENA.right`, `blue.action !== 'hit'` and `red.action !== 'attack'`; any other step sets it to 0. When it reaches `EDGE_RESET_FRAMES`: `match.red = newFighter('red')`, `match.blue = newFighter('blue')`, `edgeFrames = 0`; `dummy` is kept. Returns `fightStep`'s events.

- [ ] **Step 1: Write the failing tests** in `src/logic/practice.test.ts`

Helper in the test: `run(p, inputs: Input[], n)` steps `n` times, using `inputs[i]` or `NO_INPUT`, and collects the events. Place red at a gap of 120 with `p.match.red.x = START_X.blue - 120`.

- `nextDummyMode`: `'standing' → 'arm' → 'knee' → 'standing'`.
- `dummyInput('standing')` equals `NO_INPUT`; `dummyInput('arm')` is `{ move: 'none', block: 'arm', attack: null }`; `dummyInput('knee')` is `{ move: 'none', block: 'leg', attack: null }`.
- `newPractice()`: `match.phase === 'fight'`, `dummy === 'standing'`, both fighters at `START_X`.
- arm: after 1 step `blue.action === 'block'` and `blue.block === 'arm'`; still so after 100 steps.
- knee: on every one of 120 steps, `blue.action === 'block'` and `blue.block === 'leg'`.
- What gets past (gap 120, one attack input on the first step, then 60 steps):
  - arm + `axe` → exactly one `score` event, `points: 3`.
  - arm + `head` → one `blocked` event, no `score`.
  - knee + `head` → one `score` event, `points: 3`.
  - knee + `body` → one `blocked` event, no `score`.
  - standing + `body` → one `score` event, `points: 2`.
- Changing mode mid-block (Review Focus 4): knee for 10 steps, then `p.dummy = 'standing'`; within 24 more steps `blue.action !== 'block'`. Arm for 10 steps, then standing; after 1 more step `blue.action === 'idle'`.
- Edge reset: `blue.x = ARENA.right`, `red.x = ARENA.right - 150`, `p.dummy = 'arm'`. After `EDGE_RESET_FRAMES - 1` steps of `NO_INPUT`, `blue.x === ARENA.right`. After one more, `red.x === START_X.red`, `blue.x === START_X.blue`, `edgeFrames === 0`, `dummy === 'arm'`.
- No reset while stunned: at the edge, set `blue.action = 'hit'`, `blue.stun = blue.stunTotal = 40`; after `EDGE_RESET_FRAMES` steps `blue.x === ARENA.right`.
- No reset while red attacks: at the edge with gap 300, red throws `punch` on the first step (a miss lasts 6 + 4 + 12 + 20 = 42 steps); after `EDGE_RESET_FRAMES` steps `blue.x === ARENA.right`.
- No reset away from the edge: `blue.x = ARENA.right - 1`, standing, 100 steps of `NO_INPUT`: `blue.x === ARENA.right - 1`.
- Walking in (Review Focus 5): `blue.x = ARENA.right`, `red.x = ARENA.right - 120`, red input `forward` every step for 400 steps. Count the resets as steps where `red.x` drops by more than 100 from the step before: at least 2 (the first comes after `EDGE_RESET_FRAMES` steps; the second after red walks back in and pushes the dummy across the mat).

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run src/logic/practice.test.ts`
Expected: FAIL, `./practice` not found.

- [ ] **Step 3: Implement `src/logic/practice.ts`** with the interfaces above.

- [ ] **Step 4: Run the tests**

Run: `npx vitest run src/logic/practice.test.ts && npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/logic/practice.ts src/logic/practice.test.ts
git commit -m "feat: practice rules: the dummy's modes and the reset at the edge"
```

### Task 2: Names and practice text

**Files:**
- Modify: `src/ui/copy.ts`, `src/ui/copy.test.ts`
- Create: `src/ui/practice.ts`, `src/ui/practice.test.ts`

**Interfaces:**
- Consumes: `DummyMode` (Task 1), `MOVE_POSES`, `BLOCK_POSES` (`art/poses.ts`), `HOWTO_CONTROLS` (`ui/copy.ts`).
- Produces:
  - `MOVE_NAMES: Record<MoveId, string>` and `BLOCK_NAMES: Record<BlockId, string>` in `copy.ts`, with the names from Global Constraints.
  - `DUMMY_LABELS: Record<DummyMode, string> = { standing: 'standing', arm: 'arm block', knee: 'knee up' }` in `copy.ts`.
  - In `src/ui/practice.ts` (pure, no Phaser): `PRACTICE_TITLE = 'PRACTICE'`; `dummyLine(mode: DummyMode): string` → `` `Dummy: ${DUMMY_LABELS[mode]}  (D to change)` ``; `startedName(f: FighterState): string | null`: the name of the attack or block `f` started on the step just taken, else null. An attack started this step has `action === 'attack' && frame === 0`; a block started (or re-tapped) has `action === 'block' && frame === 0`. A held arm block counts up from 0, so it is named once.

- [ ] **Step 1: Write the failing tests**

In `copy.test.ts`:
- `MOVE_NAMES` equals `{ punch: 'Punch', body: 'Body kick', head: 'Head kick', push: 'Push kick', front: 'Front kick', sideKick: 'Side kick', axe: 'Axe kick' }`; `BLOCK_NAMES` equals `{ arm: 'Arm block', leg: 'Leg block' }`.
- Every `MoveId` has a name equal to the `move` of the How to play card whose `pose === MOVE_POSES[id].strike`; every `BlockId` has a name equal to the card whose `pose === BLOCK_POSES[id]` (the same words as How to play).

In `practice.test.ts`, using `newFighter('red')` and `stepFighter`:
- `startedName` on a fresh fighter → `null`.
- One step with `attack: 'head'` → `'Head kick'`; the next step (no input) → `null`.
- One step with `attack: 'sideKick'` → `'Side kick'`.
- Steps with `block: 'arm'` held: first → `'Arm block'`, second → `null`.
- One step with `block: 'leg'` → `'Leg block'`.
- A walking step (`move: 'forward'`) → `null`.
- `dummyLine('standing')` → `'Dummy: standing  (D to change)'`; `'arm'` → `'Dummy: arm block  (D to change)'`; `'knee'` → `'Dummy: knee up  (D to change)'`.

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run src/ui/copy.test.ts src/ui/practice.test.ts`
Expected: FAIL, the names and `./practice` are missing.

- [ ] **Step 3: Implement** the names in `copy.ts` and `src/ui/practice.ts`.

- [ ] **Step 4: Run the tests**

Run: `npx vitest run src/ui && npm run typecheck`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/copy.ts src/ui/copy.test.ts src/ui/practice.ts src/ui/practice.test.ts
git commit -m "feat: move and block names for the practice screen"
```

### Task 3: Shared pieces from the fight screen (no change in behavior)

**Files:**
- Create: `src/input/playerKeys.ts`, `src/input/playerKeys.test.ts`, `src/art/stage.ts`
- Modify: `src/ui/hudView.ts`, `src/scenes/FightScene.ts`

**Interfaces:**
- Produces:
  - `class PlayerKeys` (`input/playerKeys.ts`, no Phaser import): `constructor(scene: SceneLike, k: Keys = keys())` registers the press keys now in `FightScene` (`PRESS_KEYS`: Z punch, X body, C head, V push, Space leg). `read(facing: 1 | -1): Input` builds the input from the held arrows plus the presses since the last read (via `keysToInput`), then clears the presses. `clear(): void` drops the presses.
  - `class Stage` (`art/stage.ts`): `constructor(scene: Phaser.Scene)` builds what `FightScene.create` builds now: the arena container at `WORLD_SCALE`, mat, shadows, speed lines and both puppets, in the same order. `readonly arena: Phaser.GameObjects.Container`. `draw(fighters: Record<Side, FighterState>, timeMs: number): void` does the puppet and speed-line update from `FightScene.update`. `impact(e: score or blocked MatchEvent): void` draws the yellow star for a score and the grey `BLOCK_SPARK` (`#c9ced6`, moved here) for a block.
  - In `ui/hudView.ts`: `keyHintBar(scene: Phaser.Scene): Phaser.GameObjects.Container` (the bar the `Hud` constructor draws now); `scorePopup(scene, fighters: Record<Side, FighterState>, e: score MatchEvent): void` and `blockPopup(scene, fighters: Record<Side, FighterState>, side: Side): void` (what `Hud.popup` and `Hud.blockPopup` do now: same positions, sizes, colors and 0.8 s rise). `Hud` uses all three; its `popup` and `blockPopup` methods stay for `FightScene`.
  - `FightScene` uses `PlayerKeys`, `Stage` and the `Hud` as before. Its pause code stays for Task 4.

- [ ] **Step 1: Write the failing tests** in `src/input/playerKeys.test.ts`

Use `new Keys(target)` on an `EventTarget` and a fake scene (`{ sys: { isActive: () => true }, events: { once() {} } }`), as `keys.test.ts` does. Dispatch `KeyboardEvent`-shaped events (`Object.assign(new Event('keydown'), { code, repeat: false, preventDefault() {} })`).
- Press `KeyX`, `read(1)` → `attack: 'body'`; a second `read(1)` → `attack: null`.
- Hold `ArrowUp`, press `KeyX` → `attack: 'front'`.
- Hold `ArrowRight` → `move: 'forward'` for facing 1, `'back'` for facing −1.
- Press `Space` → `block: 'leg'`.
- Press `KeyC`, `clear()`, `read(1)` → `attack: null` (Review Focus 3).

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run src/input/playerKeys.test.ts`
Expected: FAIL, `./playerKeys` not found.

- [ ] **Step 3: Implement `PlayerKeys`, `Stage` and the `hudView.ts` functions; make `FightScene` use them.** `FightScene`'s RESUME handler calls `playerKeys.clear()` where it reset `pressed` before.

- [ ] **Step 4: Run tests, typecheck and the fight's browser checks**

Run: `npm test && npm run typecheck`
Expected: PASS.

With `npm run dev` running, run each check in `scripts/checks/` with the URL in its header comment, for example `node scripts/check.mjs "http://localhost:5173/?ai=off" scripts/checks/new-kicks.mjs .playwright-mcp/practice`. Expected: every check prints its PASS lines and exits 0. Look at the screenshots of `new-kicks` and `block-feedback`: the fighters, star, spark and pop-ups look as before.

- [ ] **Step 5: Commit**

```bash
git add src/input/playerKeys.ts src/input/playerKeys.test.ts src/art/stage.ts src/ui/hudView.ts src/scenes/FightScene.ts
git commit -m "refactor: move the player's keys, the stage and the pop-ups out of the fight screen"
```

### Task 4: Pause wiring shared by both screens

**Files:**
- Create: `src/scenes/pauseOnLeave.ts`
- Modify: `src/scenes/PauseScene.ts`, `src/scenes/FightScene.ts`

**Interfaces:**
- Produces:
  - `type PausedScene = 'Fight' | 'Practice'`, exported from `PauseScene.ts`. `PauseScene.create(data: { from?: PausedScene })`, default `'Fight'`: Resume resumes `from`, Quit to title stops `from`. Each launch passes its own `from` (Review Focus 1).
  - `wirePause(scene: Phaser.Scene, from: PausedScene, canPause: () => boolean, onResume: () => void): void` in `pauseOnLeave.ts`: everything `FightScene` does now for pausing. Esc, window `blur` and `visibilitychange` to hidden ask to pause; the `pauseAsked` latch; `scene.scene.launch('Pause', { from })` then `scene.scene.pause()`; the window listeners removed on SHUTDOWN; on RESUME the latch is cleared and `onResume()` runs.
  - `FightScene` calls `wirePause(this, 'Fight', () => canAutoPause(this.match), () => this.playerKeys.clear())` and keeps no pause code of its own.

- [ ] **Step 1: Implement `wirePause` and the `from` data, and use them in `FightScene`.** This code is Phaser scene wiring; the browser checks below test it.

- [ ] **Step 2: Typecheck, tests and the pause checks**

Run: `npm test && npm run typecheck`, then with the dev server: `scripts/checks/focus-pause.mjs` and `scripts/checks/pause-controls.mjs` (URLs in their headers).
Expected: all PASS, exit 0.

- [ ] **Step 3: Commit**

```bash
git add src/scenes/pauseOnLeave.ts src/scenes/PauseScene.ts src/scenes/FightScene.ts
git commit -m "refactor: share the pause wiring; the pause menu knows which screen it paused"
```

### Task 5: The Practice screen

**Files:**
- Create: `src/ui/practiceView.ts`, `src/scenes/PracticeScene.ts`, `scripts/checks/practice.mjs`
- Modify: `src/scenes/TitleScene.ts`, `src/main.ts`

**Interfaces:**
- Consumes: Task 1 (`newPractice`, `practiceStep`, `nextDummyMode`), Task 2 (`startedName`, `dummyLine`, `PRACTICE_TITLE`), Task 3 (`PlayerKeys`, `Stage`, `keyHintBar`, `scorePopup`, `blockPopup`), Task 4 (`wirePause`), `blockerOf` (`ui/hud.ts`), `FixedStep` (`logic/loop.ts`).
- Produces:
  - `class PracticeView` (`ui/practiceView.ts`): draws `PRACTICE` at the top centre (where the scoreboard is in a fight), `Esc: menu` small at the top right, the dummy line just above the key-hint bar, and the key-hint bar. `readonly name: Phaser.GameObjects.Text`, large, ink with a white outline like the fight's banner, above the fighters. `showName(label: string): void` sets the text, stops the running fade, shows it fully, holds about 0.4 s and fades out over about 0.6 s. `update(p: PracticeState, hintsOn: boolean): void` sets the dummy line and the bar's visibility.
  - `class PracticeScene` (key `'Practice'`). `create()`: `fitView`, `newPractice()`, a fresh `FixedStep`, `Stage`, `PlayerKeys`, `PracticeView`; `KeyD` → `p.dummy = nextDummyMode(p.dummy)`; `wirePause(this, 'Practice', () => true, () => playerKeys.clear())`; in dev, `window.__tkd = { match: p.match, practice: p }`. Each step: `practiceStep(p, playerKeys.read(1))`; if `startedName(p.match.red)` gives a name, `view.showName` it; for each event, `stage.impact(e)`, then `scorePopup` for a score or `blockPopup` with `blockerOf(e)` for a block. Each frame: `stage.draw(p.match, time)` and `view.update(p, registry keyHints)`.
  - Title: a third button `Practice` under How to play (y 570), `this.scene.start('Practice')`.
  - `main.ts`: `PracticeScene` in the scene list after `FightScene` and before `PauseScene` (Review Focus 2: scenes draw in list order).

- [ ] **Step 1: Write the browser check** `scripts/checks/practice.mjs`

Header: `node scripts/check.mjs "http://localhost:5173/" scripts/checks/practice.mjs`. Same `expect` helper as `focus-pause.mjs`; read the name from `window.__game.scene.getScene('Practice').view.name.text`. Before each throw, set `m.red.x = m.blue.x - 120` and wait until red is idle.
1. Title: ArrowDown twice, Enter → `Practice` is active and `window.__tkd.practice.dummy === 'standing'`. Screenshot `practice-open`.
2. Each move (Z, X, C, V, ↑+X, ↑+C, ↑+V) → the name shown is its name from Global Constraints. Screenshot the body kick landing (`practice-body-kick`: the name and "+2").
3. ↓ held → `Arm block`; Space → `Leg block`.
4. D → `dummy === 'arm'`. Head kick (C) → red's score unchanged. Axe kick (↑+C) → red's score up by 3; screenshot `practice-axe-through-arm`.
5. D twice → `'standing'`.
6. Edge: set `blue.x = 720`; within 1.5 s `blue.x === 500` and `red.x === 300`.
7. Esc → `Pause` open, `Practice` paused. Press X, then Enter (Resume) → `Practice` running and `red.action !== 'attack'` after 200 ms.
8. Esc, ArrowDown, Enter (Controls) → `HowTo` above `Practice` in the scene list. Esc (Back) → Pause; Enter (Resume) → `Practice` running.
9. Window `blur` → pause menu opens; Resume.
10. Esc, ArrowDown three times, Enter (Quit to title) → `Title` active, `Practice` not. Enter (Start) → wait for `window.__tkd.match.phase === 'fight'`; Esc, Enter (Resume) → `Fight` running, not paused.

- [ ] **Step 2: Run it to verify it fails**

Run (dev server on): `node scripts/check.mjs "http://localhost:5173/" scripts/checks/practice.mjs .playwright-mcp/practice`
Expected: FAIL at step 1 (no Practice button).

- [ ] **Step 3: Implement `PracticeView`, `PracticeScene`, the title button and the `main.ts` entry.**

- [ ] **Step 4: Run the check and look at the screenshots**

Run the same command. Expected: every PASS line, exit 0, no console errors. In the screenshots: the name above the fighters, "+2" over red, the axe kick landing over the dummy's raised arms, nothing overlapping the key-hint bar.

- [ ] **Step 5: Run everything**

Run: `npm test && npm run build`, and the other checks in `scripts/checks/`.
Expected: all PASS; the build writes `dist/`.

- [ ] **Step 6: Commit**

```bash
git add src/ui/practiceView.ts src/scenes/PracticeScene.ts src/scenes/TitleScene.ts src/main.ts scripts/checks/practice.mjs
git commit -m "feat: practice screen with a training dummy"
```

### Task 6: Handoff

**Files:**
- Modify: `AGENTS.md`

- [ ] **Step 1: Update `AGENTS.md`**
  - Project: list the practice design with the others.
  - Architecture, `src/scenes/`: the flow gains Title → Practice (+ Pause, which can open HowTo); the pause menu is told which screen it paused; the shared pieces (`PlayerKeys`, `Stage`, `wirePause`) and `logic/practice.ts`.
  - Current state: the practice screen is built on `practice-screen`, with the test count from `npm test` and the browser check `scripts/checks/practice.mjs`.
  - Next step: review the branch and open the pull request (ask first), then the user plays stage 3 using Practice.

- [ ] **Step 2: Commit**

```bash
git add AGENTS.md
git commit -m "docs: AGENTS.md handoff: practice screen built"
```
