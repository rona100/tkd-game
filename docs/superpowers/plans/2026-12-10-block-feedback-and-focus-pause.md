# Block Feedback and Pause on Focus Loss Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show when a block stops an attack and when the fast kick is ready, and open the pause menu when the window loses focus during a fight.

**Architecture:** Display only; `src/logic/` doesn't change. The `blocked` event (its `side` is the attacker) and `FighterState.counter` (steps the fast kick stays ready) already exist. Pure decisions go in `src/ui/hud.ts` (unit-tested); the drawing goes in `src/art/effects.ts` and `src/ui/hudView.ts`. `FightScene` wires the event and the focus listeners.

**Tech Stack:** Phaser 4.2.1, TypeScript, Vitest (node environment), `scripts/check.mjs` (Playwright Chromium) for visual checks.

**Spec:** `docs/superpowers/specs/2026-12-10-block-feedback-and-focus-pause-design.md`

## Global Constraints

- No changes in `src/logic/` (rules, timings, computer).
- No changes to the puppet art (`src/art/puppet.ts`, `parts.ts`, `poses.ts`).
- Shown for both fighters, the computer too.
- Copy: `BLOCK` and `FAST KICK!`, exactly.
- Scores keep their yellow star; the block spark is grey.
- Make text with `text()` from `src/ui/style.ts` (sharp rendering).
- Keep the Phaser workarounds in `src/main.ts`.
- Commits: no personal names, emails or local paths; end messages with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Focus lost while the pause menu or How to play is already open:** no second pause menu; one Resume returns to the fight. (Task 3, `canAutoPause` test + browser check.)
2. **Fast kick ready when a round ends or a break starts:** `counter` stops counting down outside the `fight` phase, so the label would hang over the "wins the round" banner. Show it only in `fight`. (Task 1 test.)
3. **Focus lost after the match ends** (phase `over`, Result screen starting): nothing opens. (Task 1 test.)
4. **Fast kick used:** the label goes away on the step the kick starts (the rules set `counter` to 0). (Task 1 test.)
5. **Arm block stops an attack:** BLOCK and the spark show, but no FAST KICK! (the arm block earns no counter). (Task 3 browser check.)

---

### Task 1: Pure HUD helpers

**Files:**
- Modify: `src/ui/hud.ts`
- Test: `src/ui/hud.test.ts`

**Interfaces:**
- Produces:
  - `BLOCK_TEXT = 'BLOCK'`, `FAST_KICK_TEXT = 'FAST KICK!'`
  - `FAST_KICK_BLINK = 5` (steps on, then steps off)
  - `blockerOf(e: Extract<MatchEvent, { type: 'blocked' }>): Side`: the side opposite `e.side`
  - `fastKickVisible(f: FighterState, phase: MatchState['phase']): boolean`: `phase === 'fight' && f.counter > 0 && (f.counter > 3 * FAST_KICK_BLINK || Math.floor(f.counter / FAST_KICK_BLINK) % 2 === 0)`. Steady while there is time, blinking in the last 15 steps (0.25 s) as it runs out.
  - `canAutoPause(m: MatchState): boolean`: `m.phase !== 'over'`. Esc uses it too.

- [ ] **Step 1: Write the failing tests** in `src/ui/hud.test.ts`

```ts
describe('blockerOf', () => {
  it('is the side the attack was made against', () => {
    expect(blockerOf({ type: 'blocked', side: 'red', x: 0, y: 0 })).toBe('blue');
    expect(blockerOf({ type: 'blocked', side: 'blue', x: 0, y: 0 })).toBe('red');
  });
});

describe('fastKickVisible', () => {
  const f = (counter: number) => ({ ...newFighter('red'), counter });
  it('shows steadily, then blinks as the fast kick runs out', () => {
    expect(fastKickVisible(f(39), 'fight')).toBe(true);
    expect(fastKickVisible(f(14), 'fight')).toBe(true);
    expect(fastKickVisible(f(9), 'fight')).toBe(false);
  });
});
```

With `FAST_KICK_BLINK = 5`: `counter` 16 and up → on; 10–14 → on, 15 → off, 5–9 → off, 1–4 → on. Assert exactly these:
- `fastKickVisible(f(39), 'fight')`, `f(16)`, `f(14)`, `f(1)` → `true`; `f(15)`, `f(9)`, `f(5)` → `false`
- `fastKickVisible(f(0), 'fight')` → `false` (kick used or window over)
- `fastKickVisible(f(10), 'roundEnd')`, `'break'`, `'intro'`, `'over'` → `false`
- `canAutoPause(match({ phase: 'fight' }))`, `'intro'`, `'break'`, `'roundEnd'` → `true`; `'over'` → `false`

Import `newFighter` from `../logic/fighter`.

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run src/ui/hud.test.ts`
Expected: FAIL, `blockerOf` / `fastKickVisible` / `canAutoPause` not exported.

- [ ] **Step 3: Implement the constants and three functions above in `src/ui/hud.ts`**

- [ ] **Step 4: Run to verify they pass**

Run: `npx vitest run src/ui/hud.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/hud.ts src/ui/hud.test.ts
git commit -m "hud: helpers for block feedback and auto-pause"
```

---

### Task 2: Block feedback on screen

**Files:**
- Modify: `src/art/effects.ts` (spark color)
- Modify: `src/ui/hudView.ts` (BLOCK pop-up, FAST KICK! labels)
- Modify: `src/scenes/FightScene.ts` (`onEvent`)
- Create: `scripts/checks/block-feedback.mjs`

**Interfaces:**
- Consumes: `BLOCK_TEXT`, `FAST_KICK_TEXT`, `blockerOf`, `fastKickVisible` from Task 1.
- Produces:
  - `impactStar(scene, parent, x, y, fill = '#ffe066')`: new optional last parameter; the block spark calls it with `'#c9ced6'`.
  - `Hud.blockPopup(side: Side): void`

- [ ] **Step 1: Spark color.** Add the `fill` parameter to `impactStar`; existing calls keep yellow.

- [ ] **Step 2: Hud.**
  - Share the rise-and-fade code of `popup()` with `blockPopup()` (a private helper taking side, label, color, start y, size).
  - `blockPopup(side)`: `BLOCK` in the blocker's color (`RED`/`BLUE`), ink stroke, size 40, starting at `(HIP_Y - 195) * WORLD_SCALE` above the blocker's current x; same rise and fade as "+N" (40 px, 800 ms).
  - Two `FAST KICK!` texts (one per side), made once in the constructor: size 30, bold, `#ffd23f` with ink stroke 6. In `update(m, …)`, place each at the fighter's x, `(HIP_Y - 150) * WORLD_SCALE`, and `setVisible(fastKickVisible(m[side], m.phase))`.

- [ ] **Step 3: FightScene.** In `onEvent`, for `e.type === 'blocked'`: `impactStar(this, this.arena, e.x, e.y, '#c9ced6')` and `this.hud.blockPopup(blockerOf(e))`.

- [ ] **Step 4: Typecheck and tests**

Run: `npm run typecheck && npm test`
Expected: no type errors; all tests pass.

- [ ] **Step 5: Browser check** `scripts/checks/block-feedback.mjs`, following `scripts/checks/break.mjs`. Run with the computer on, Hard, fixed seed: `node scripts/check.mjs "http://localhost:5173/?level=hard&seed=1" scripts/checks/block-feedback.mjs`.
  - Start the fight; walk in until the gap is under 200; hold ↓ (arm block).
  - Poll `window.__tkd.match` until `blue.hasHit && red.action === 'block'` (an attack met the block), then screenshot `arm-block`: grey spark, red BLOCK, no FAST KICK!.
  - Release ↓. Set `window.__tkd.match.red.counter = 14` with `page.evaluate`, screenshot `fast-kick` within 2 steps: FAST KICK! above red.
  - Print `PASS` lines; the runner fails on console errors.
  - Look at both screenshots; if BLOCK and FAST KICK! overlap or sit off the head, adjust the y values and re-run.

- [ ] **Step 6: Commit**

```bash
git add src/art/effects.ts src/ui/hudView.ts src/scenes/FightScene.ts scripts/checks/block-feedback.mjs
git commit -m "fight: show BLOCK and FAST KICK! when a block stops an attack"
```

---

### Task 3: Pause when the window loses focus

**Files:**
- Modify: `src/scenes/FightScene.ts`
- Create: `scripts/checks/focus-pause.mjs`

**Interfaces:**
- Consumes: `canAutoPause(m)` from Task 1.
- Produces: `FightScene.pause(): void` (private), used by Esc and focus loss.

- [ ] **Step 1: One pause function.** `private pause()`: return if `!canAutoPause(this.match)` or `this.scene.isPaused()`; otherwise `this.scene.launch('Pause')` and `this.scene.pause()`. The Esc handler calls it.

- [ ] **Step 2: Listeners.** In `create()`, add `window` `blur` → `pause()` and `document` `visibilitychange` → `pause()` when `document.visibilityState === 'hidden'`. Remove both on the scene's `shutdown` event (`this.events.once('shutdown', …)`), so a finished or quit fight doesn't pause later.

- [ ] **Step 3: Typecheck and tests**

Run: `npm run typecheck && npm test`
Expected: no type errors; all tests pass.

- [ ] **Step 4: Browser check** `scripts/checks/focus-pause.mjs`, with `?ai=off`:
  - Start the fight; wait for `phase === 'fight'`.
  - `page.evaluate(() => window.dispatchEvent(new Event('blur')))`. Assert `window.__game.scene.isPaused('Fight')` and `window.__game.scene.isActive('Pause')`; screenshot `paused-on-blur`.
  - Dispatch `blur` again; assert there is still exactly one Pause scene running and nothing threw.
  - Press Enter (Resume is focused); assert the fight runs again (`isPaused('Fight') === false`, `phase === 'fight'`).
  - Hide the tab: override `document.visibilityState` to `'hidden'` with `Object.defineProperty` and dispatch `visibilitychange`; assert paused again.
  - Print `PASS` lines.

- [ ] **Step 5: Run the check**

Run: `node scripts/check.mjs "http://localhost:5173/?ai=off" scripts/checks/focus-pause.mjs`
Expected: `PASS` lines, exit 0. Also re-run `scripts/checks/pause-controls.mjs` to see that Esc still works.

- [ ] **Step 6: Commit**

```bash
git add src/scenes/FightScene.ts scripts/checks/focus-pause.mjs
git commit -m "fight: pause when the window loses focus"
```

---

### Task 4: Handoff notes

**Files:**
- Modify: `AGENTS.md`

- [ ] **Step 1:** Under "Known small issues", remove "Nothing shows when a block stops an attack or earns the counter" and "The game doesn't pause when the window loses focus". Under "Current state", add a line for this work and the new test count (from `npm test`). Add the design to the list of stage designs in "Project". Update "Next step": the stage 3 design (side-view kicks).

- [ ] **Step 2: Verify**

Run: `npm test && npm run build`
Expected: all pass (including `src/agentFiles.test.ts`); build succeeds.

- [ ] **Step 3: Commit**

```bash
git add AGENTS.md
git commit -m "docs: AGENTS.md after block feedback and focus pause"
```
