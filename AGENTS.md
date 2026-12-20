# AGENTS.md

Instructions and project handoff for any AI coding tool working in this repository (Claude Code, Gemini CLI, OpenAI Codex, …). `CLAUDE.md` and `GEMINI.md` are symlinks to this file: edit `AGENTS.md` only, and keep the links (`src/agentFiles.test.ts` checks them).

## Project

A taekwondo (TKD) sparring game in the browser: 2D, Phaser 4 + TypeScript + Vite, with code-drawn "puppet" fighters in a clean ink, realistic style. You play red against a computer opponent in blue, scored on points over rounds. Planned stages:

1. Runs locally; the player fights a computer opponent.
2. Published on a free web hosting provider, adding online player vs player between connected users.
3. Possibly a mobile app.

Choose hosting and networking so the later stages stay possible: a build that free static hosting can serve, a client that can be wrapped for mobile, and room for a realtime multiplayer server.

The game grows in stages, each with its own short design in `docs/superpowers/specs/`. Stage 1 (first playable) is `2026-12-07-tkd-first-playable-design.md`. The spacing and scoring rules that followed are `2026-12-07-spacing-and-round-cap-design.md` (its addendum adds rule B). Stage 2 (leg block) is `2026-12-08-leg-block-design.md` (its addendum adds the computer's anticipation). The Easy level was made easier in `2026-12-08-easier-easy-design.md` (its addendum makes Medium a bit easier). Block feedback and pausing on focus loss are in `2026-12-10-block-feedback-and-focus-pause-design.md`. Stage 3 (front, side and axe kicks) is `2026-12-10-stage3-side-view-kicks-design.md`. The practice screen is `2026-12-11-practice-screen-design.md`. The stage 3 kick tuning is `2026-12-11-stage3-kick-tuning-design.md`. The new fighter look is `2026-12-17-fighter-look-design.md`. Removing the front and side kicks for now is `2026-12-18-remove-front-side-kicks-design.md`. Stage 4 (the back kick) is `2026-12-18-stage4-back-kick-design.md`. Stage 5 (the jumping side kick) is `2026-12-19-stage5-jumping-side-kick-design.md`. Their plans are in `docs/superpowers/plans/`.

## Commands

- `npm run dev`: dev server on http://localhost:5173
- `npm test`: all unit tests (Vitest, node environment, `src/**/*.test.ts`)
- `npx vitest run src/logic/match.test.ts`: one test file; add `-t "name"` for one test
- `npm run typecheck`
- `npm run build`: typecheck, then a static build in `dist/` (relative paths, so any static host works)
- `node scripts/check.mjs <url> <steps.mjs> [outDir] [WxH]`: drives Playwright's Chromium for visual checks. `steps.mjs` default-exports `async (page, shot) => {}`. The runner prints console errors and exits non-zero if there are any. `CHECK_TIMEOUT=ms` raises the 40 s limit.

Dev URL options (`src/devParams.ts`):
- `?ai=off`: the computer stands still
- `?seed=N`: fixed random seed for the computer
- `?level=easy|medium|hard`

In dev, `window.__game` (the Phaser game) and `window.__tkd.match` (live match state) are exposed for checks.

## Architecture

- **`src/logic/`: the rules, with no Phaser or DOM.** Keep it that way: online play later depends on it.
  - The fight advances in fixed 60 Hz steps. `stepMatch(match, { red: Input, blue: Input })` changes the match in place and returns events (score, blocked, roundEnd, matchEnd).
  - The keyboard, the computer (`ai.ts`) and a future network peer all produce the same `Input` shape.
  - The computer only sees what a player could see, delayed by its level's reaction time; it never sees the other side's `Input`.
- **Adding a move:** add one row at the end of `MOVES` (the computer picks moves by their place in the table, so another order changes the balance; `logic/moves.ts`: timings, reach, target, points, and `getsPast`: the blocks it gets past even when they cover its target) and one entry to `MOVE_POSES` (`art/poses.ts`), plus its poses in `POSES`. A move with its own key also needs a key in `input/keyboard.ts` and `FightScene`; a ↑ + key move is one entry in `UP_KICKS` (`input/keyboard.ts`). Whether a block stops a move is always `stops(block, move)` (`logic/blocks.ts`). Add it to How to play (`ui/copy.ts`) and the key hints (`ui/hud.ts`). Rules code must not branch on a specific `MoveId`; tests enforce that every move has poses.
- **A move that leaps:** give its row a `leap` distance. The fighter travels evenly from `takeoff(windup)` to the last striking step and stops when the strike touches something (`leapStep`). The height is only drawn. `RANGE` and `reachesAt` include the leap; `OUT_OF_RANGE` and the computer's ordinary choices use `GROUNDED` (the moves without one). The computer handles `LEAPS` apart: `waryFrames`, `leapPunishChance`, `leapChance`, `leapAnswerChance`.
- **Adding a block:** one row in `BLOCKS` (`logic/blocks.ts`: areas covered, held or tapped, length, earns a counter) and one entry in `BLOCK_POSES` (`art/poses.ts`). The computer (`logic/ai.ts`) and the keys (`input/keyboard.ts`, `FightScene`) need code too. Rules code must not branch on a specific `BlockId`.
- **`src/art/`: drawing.**
  - `parts.ts` holds the SVG body parts, which become textures in `BootScene`. Each part is drawn from the shapes in `SHAPES` (the in-between drawings of a turn have their own functions there: `torsoTurning`, `headQuarter`, `headBack`) (outline, shade side, light edge, folds), using absolute `M`/`L`/`C`/`Z` path commands only, so `pathBounds` can measure them. The drawing reference is `docs/superpowers/specs/images/source/fighter-look.js`.
  - `rig.ts` holds the skeleton's sizes (`RIG`: where each part attaches, and the figure's scale, 0.875) and the joint sums (`footPoints`, `lowestFootY`, `handPoint`, `strikeGap`, `torsoToHip`, `headToHip`). `Puppet` takes its joint offsets from `RIG`. `rig.test.ts` holds each pose's feet and each kick's strike gap to the old figure's numbers (`BASELINE`), and the protector and head guard to the hit areas.
  - Browser check of every pose: `scripts/checks/fighter-look.mjs` (add `DPR=2 CHECK_TIMEOUT=200000` for sharpness at 2×).
  - `Puppet` nests one Phaser Container per joint.
  - Turning: a pose's `yaw` says how far round the body is (0 faces the opponent, 180 faces away). `viewAt(yaw)` (`view.ts`) gives everything that follows from it: which torso, head and foot drawings show, joint offsets, arm lengths, draw order. From 90 on the figure is mirrored, so its angles are too (`dx` is still forward), and near and far limbs trade names. `turnPath` / `turnBackPath` (`turn.ts`) make the poses of a turning kick from smooth curves in screen angles, pivoting on the front foot; `turn.test.ts` checks that nothing jumps between steps. A `MovePoses` phase is either pose keys or such a path. `FighterPoses` remembers the pose before an attack, where the fast back kick goes on from.
  - Jumping: a pose's `open` says how far the chest is turned towards us (0 side view, 1 fully; never with a `yaw`), and `viewOf(pose)` gives the view for either. A move can be drawn as one motion (`whole` in `MovePoses`): `jumpPath` (`jump.ts`) does that, because the height runs across the phases. `FighterPoses` brings a fighter hit in the air down to the mat, and `afterRound` draws the landing when the round ends in the air.
  - `poseFor(fighterState, time)` is the only bridge from the rules to the art. Replacing the art later only changes `src/art/`.
- **`src/scenes/`:** the scene flow is Boot → Title ⇄ HowTo → Fight (+ Pause overlay, which can open HowTo) → Result, and Title → Practice (+ the same Pause overlay). The registry holds `level` and `keyHints` (on by default; the pause menu switches it).
  - The pause menu is launched with `{ from: 'Fight' | 'Practice' }` and resumes or quits that screen. `wirePause` (`scenes/pauseOnLeave.ts`) is the shared Esc / leave-the-window pausing.
  - Both screens share `PlayerKeys` (`input/playerKeys.ts`: the keyboard as an `Input` each step), `Stage` (`art/stage.ts`: mat, puppets, speed lines, impact star and spark) and the pop-ups and key-hint bar in `ui/hudView.ts`.
  - Practice: `logic/practice.ts` wraps `fightStep` with the dummy's input (`DummyMode`: standing, arm block, knee up) and sends both fighters to their start spots after the dummy stands at the edge for 0.5 s. Move names are `MOVE_NAMES` / `BLOCK_NAMES` in `ui/copy.ts`.
- **`src/ui/`:** pure HUD helpers live in `hud.ts` and `copy.ts` (unit-tested); the Phaser drawing lives in `hudView.ts`, `button.ts` and `style.ts`.
- **Sharp rendering:** layout is always in 1280×720 units, but the canvas is `RENDER_SCALE` times larger (`ui/renderScale.ts`: device pixels the game fills, chosen once at load, capped at 3). Every scene calls `fitView(this)` first in `create()`. Make all text with `text()` (`ui/style.ts`): it gets the matching resolution and is a `SharpText` (`ui/sharpText.ts`), drawn on whole screen pixels so small text isn't blurred. After adding a text to a container, call its `updateDisplayOrigin()`. Browser check: `scripts/checks/sharp-text.mjs` (try several window sizes).

### Phaser 4.2.1 workarounds (in `src/main.ts`): keep them unless re-verified

- `render.maxTextures: 1`: multi-texture batching drew puppet parts with the wrong texture.
- `fps.smoothStep: false`: Phaser capped frame deltas at 16.7 ms when unfocused or early on, slowing the fight; `FixedStep` limits catch-up itself.
- `input.keyboard: false`, with keys from `src/input/keys.ts`: Phaser's keyboard re-dispatched queued events, so quick presses arrived twice. Keys are physical (`event.code`), so they work with any keyboard layout.

## Tooling

- Any tool: `scripts/check.mjs` (see Commands) drives a real browser for visual checks.
- Claude Code only: a `PreToolUse` hook in `.claude/settings.json` runs `.claude/hooks/require-handoff.mjs` before `gh pr create` (and the GitHub tool that creates pull requests). It blocks the pull request when the branch doesn't change `AGENTS.md`, and says why. `[skip-handoff]` in the title lets a pull request through without it. Tests: `src/handoffHook.test.ts`. Other tools only have the rule in "How to work here".
- Claude Code only: `.claude/settings.json` enables the Playwright plugin (browser, keyboard input, screenshots, console). When its tools aren't loaded in a session, use `scripts/check.mjs`. It uses the `playwright-core` devDependency, pinned to the version whose `browsers.json` matches the installed Chromium.
- Google Chrome is not installed on this machine. The setting `PLAYWRIGHT_MCP_BROWSER=chromium` in `.claude/settings.json` makes the plugin use Playwright's own Chromium; keep it. If the plugin reports a missing browser after an update, run `npx @playwright/mcp@latest install-browser chrome-for-testing`.
- Screenshots go to `.playwright-mcp/`, which is gitignored.
- Claude Code only: TypeScript code intelligence comes from the project plugin `.claude/skills/ts7-lsp/`, which runs TypeScript 7's built-in language server (`tsc --lsp --stdio`).
  - TypeScript 7 ships no `tsserver.js`, so the official `typescript-lsp` plugin can't start here. `.claude/settings.json` switches it off for this project.
  - The project plugin loads when Claude Code starts in the repo root, after the workspace trust prompt. Check the `/plugin` Errors tab if code intelligence is missing.

## Current state (update at the end of every piece of work)

As of 2026-12-20:
- **Stage 5, the jumping side kick** (design `2026-12-19-stage5-jumping-side-kick-design.md`, plan `2026-12-20-stage5-jumping-side-kick.md`), is built on the branch `stage5-jumping-side-kick`, waiting for the user to play it: ↑+V, 3 points to the body, leaps 50 forward, lands from up to 214, stopped by both blocks. The computer stays out of leaping distance for 4 s after it sees a leap, and leaps itself sometimes. `REPORT=1`: the beginner wins 7/40 against Easy; the sensible player 40/40, 34/40 and 15/40 against Easy, Medium and Hard; counter check 0.96 (leg) against 0.76 (arm). Body kicks are now 63% of the computer's points on Medium and 76% on Hard. Browser check: `jumping-side-kick.mjs` (every stage, the fast kick, a hit and a round end in the air).
- **The back kick is faster**, merged to `main` (PR #21, design addendum "a faster back kick", plan `2026-12-19-faster-back-kick.md`): it hits after 18 steps (was 24), 9 as the fast kick (was 12). `REPORT=1`: the beginner wins 9/40 against Easy; the sensible player 40/40, 37/40 and 5/40 against Easy, Medium and Hard; counter check unchanged, 0.84 (leg) against 0.65 (arm).
- **Stage 4, the back kick** (design `2026-12-18-stage4-back-kick-design.md`, plan `2026-12-18-stage4-back-kick.md`), is merged to `main` (PR #20): ↑+X, 4 points to the body, slow (wind-up 24, since 2026-12-19 18; recovery 38), reach 142, stopped by both blocks. The whole body turns: the first version narrowed the figure and flipped the picture, and the user found it looked like a flip (design addendum "a real turn", plan `2026-12-18-back-kick-turn.md`). The computer uses it too. Easy was retuned (see Decisions). `REPORT=1` before the faster version: the beginner wins 13/40 against Easy; the sensible player 40/40, 36/40 and 6/40 against Easy, Medium and Hard; counter check 0.84 (leg) against 0.65 (arm). Browser checks: `back-kick-turn.mjs` (every stage of the turn, red and blue), `fighter-look.mjs`, `new-kicks.mjs`, `howto-kicks.mjs`, `practice.mjs`.
- **The front and side kicks are removed for now**, merged to `main` (PR #19, design `2026-12-18-remove-front-side-kicks-design.md`): the user couldn't tell them from the body and push kicks. The axe kick (↑+C) stays; ↑+X came back later as the back kick. Level settings retuned (numbers from before the back kick): the beginner wins 14/40 against Easy; the sensible player 40/40, 35/40 and 10/40 against Easy, Medium and Hard; counter check 0.79 (leg) against 0.53 (arm). The numbers and side-kick notes in the stage 3 lines below are from before this.
- Small text (key-hint bar, the practice screen's dummy line) is no longer blurred, in the same PR #19: `SharpText` lines every text up with the screen's pixels.
- Stage 1 is merged to `main`, and so are the spacing and scoring rules (PR #1).
- Stage 2 (leg block) is merged to `main` (PR #3).
- TypeScript code intelligence in Claude Code comes from the project plugin (PR #4, see Tooling).
- The key-hint bar shows in every round until the player switches it off in the pause menu (PR #6).
- Easy is easier, merged to `main` (PR #7, design `2026-12-08-easier-easy-design.md`): slower reactions and fewer kicks after a miss. A simulated beginner (`beginner` in `sim.ts`) now wins 8 of 40 against Easy (was 0).
- Medium is a bit easier (PR #9, addendum to the easier-Easy design): it reacts in 16 steps (was 14). The sensible player wins 35 of 40 against it (was 24); the beginner still wins none.
- Block feedback and pause on focus loss (PR #11, design `2026-12-10-block-feedback-and-focus-pause-design.md`): when a block stops an attack, a grey spark shows and BLOCK rises above the blocker; FAST KICK! shows above them while the fast kick is ready (steady, then blinking in its last 0.25 s). Leaving the window or tab during a fight opens the pause menu. Browser checks: `scripts/checks/block-feedback.mjs`, `scripts/checks/focus-pause.mjs`. The user found the leg block OK (2026-12-10).
- Stage 3 (front, side and axe kicks) is merged to `main` (PR #12, design `2026-12-10-stage3-side-view-kicks-design.md`). ↑+X front kick (fastest kick), ↑+V side kick (longest reach, pushes hard), ↑+C axe kick (head, gets past the arm block). Balance after tuning (`REPORT=1`): sensible player wins 40/40 against Easy, 36/40 against Medium, 11/40 against Hard; the beginner wins 8/40 against Easy; counter check 0.85 (leg) against 0.65 (arm). The side kick is 55–75% of the computer's points (accepted by the user for now, 2026-12-11; see Decisions). Browser checks: `scripts/checks/new-kicks.mjs`, `scripts/checks/howto-kicks.mjs`.
- Stage 3 kick tuning merged to `main` (PR #14): measured, no kick changes (see Decisions); the kick measurement is part of the balance report.
- Practice screen merged to `main` (PR #13) (design `2026-12-11-practice-screen-design.md`): Title → Practice, a still training dummy (D: standing → arm block → knee up), each move's name shown as it starts, "+N" and BLOCK as in a fight, Esc and leaving the window pause it. Browser check: `scripts/checks/practice.mjs`.
- The new fighter look (design `2026-12-17-fighter-look-design.md`, plan `2026-12-17-fighter-look.md`) is merged to `main` (PR #16): style A body parts, the figure at 0.875 so its legs match the old ones, `src/art/rig.ts`. No pose angles changed: every kick ends within 0.7 of where it did and every pose's feet within 0.4 (`rig.test.ts` holds each pose's feet within 1 of its old height). Two small changes from the sample keep the drawing inside the hit areas: the protector ends at y −5 (sample −4) and the head joint is at x 2 (sample 3). The far glove uses the full team color, as in the sample. Browser check: `scripts/checks/fighter-look.mjs`.
- The handoff rule is merged to `main` (PR #18): step 6 of "How to work here", checked for Claude Code by the `require-handoff` hook (see Tooling).
- All 336 tests pass (plus the report, which runs only with `REPORT=1`); `npm run build` works.
- Balance numbers: `REPORT=1 npx vitest run src/logic/report.test.ts`. They include the beginner's wins against each level, and the kick measurement: each kick as the only kick (`oneKick`) and each new kick in its own situation (`situational`, `kickStats` in `sim.ts`).
- Public repo: https://github.com/rona100/tkd-game (remote `origin`).

## Decisions already made (don't reopen without asking the user)

- **Stack and look:**
  - Web tech only (Godot and Unity were rejected as too complex).
  - 2D, not 3D.
  - Phaser + TypeScript.
  - Code-drawn "puppet" fighters in style A, "clean ink, realistic", chosen by the user on 2026-12-17 (`2026-12-17-fighter-look-design.md`): real body proportions, an open-face head guard with an ear vent, a trunk protector over the white dobok, red/blue gloves and foot protectors; bold ink outlines with one shade tone, a light edge and cloth folds; speed lines on kicks. It replaces the stage 1 comic-ink look. Styles B (soft shaded) and C (arena lights) were not chosen.
  - The back view (back of the dobok and protector, head looking to the side, hands in the guard in front) is drawn in the reference (`images/source/fighter-look.js`, `POSES.back`) and is used by the back kick (stage 4).
  - No filmed or traced real people.
  - The user's reference pictures were stock art: style only, never used in the game.
- **Roadmap:** local play against the computer, then free web hosting and online player vs player, then maybe a mobile app. Choices must keep the later steps possible.
- **Stages:** each later stage adds moves.
  - Stage 2: leg block only (the hand push was dropped on 2026-12-08; see `2026-12-08-leg-block-design.md`).
    - Space taps a leg block: 0.4 s, covers the body, head kicks go over it. If it stops an attack, one fast kick follows.
    - The computer may lift the knee when it sees the player step into range (user's decision, 2026-12-08).
  - Stage 3: side-view kicks. The user chose three (2026-12-10): front (↑+X), side (↑+V) and axe (↑+C). The hook and crescent kicks were left out (they play like the head and axe kicks); they may come back later. The front and side kicks were removed on 2026-12-18 until they are redrawn (see Next step, side task).
  - Stage 4: the back kick (↑+X), what the user called the spin kick (2026-12-18). The spinning hook kick, jumping kicks and new footwork are not in it; the turn can be reused for them.
  - Stage 5: jumping kicks.
  - Then publishing.
  - Each stage gets its own short design, and is built and played before the next one starts.
- **Rules (spacing design):**
  - A round ends at 60 points or when the clock runs out.
  - No referee stop after every point (the user rejected it).
  - The earlier "30-point cap / 12-point lead wins" idea was dropped.
  - Equal walking speeds.
  - A referee break only when a fighter is pinned at the edge or the fighters are clinched.
  - A missed attack recovers longer (rule B).
  - Rule C (a blocked kick pushes the attacker back) was held back.
  - The user accepted two walk-in mashing rhythms that still sometimes win: Easy head kick and Medium punch, every 10 steps while walking. They are listed in `balance.test.ts`.
- **Easy level (2026-12-08, option A of the easier-Easy design):**
  - Easy reacts in 24 steps and kicks back after 30% of misses. A beginner should get close matches and win some, not most (the test wants 6–15 of 40).
  - Making Easy easier always lets some mashing win. The user accepted two more Easy gaps: head and body kick every 15 steps while walking. The softer option B (beginner 18 of 40, five gaps) was not chosen.
  - Hard was left alone.
- **Back kick (2026-12-18, approved by the user):** 4 points, the highest score, for a kick that takes as long as the axe kick from start to finish (62 steps; 68 before 2026-12-19). Easy `goodChoice` 0.8 and `stopHitChance` 0.11 make up for the computer sometimes picking it. On 2026-12-19 the user found it too slow and chose a wind-up of 18, accepting that walking in and repeating it every 10 or 15 steps wins every match against Easy (Easy reacts in 24 steps and can't see it coming). Tried Easy settings and shorter reaches didn't close that gap; a wind-up of 16 or less lets mashing beat Medium too. The counter check's bar is 1.25 (was 1.3), because such a slow kick is easy to answer after any block.
- **Jumping side kick (2026-12-19, approved by the user):** chosen over a tornado kick and a jumping head kick, with the middle jump height (38). Hard gets easier by it (the sensible player wins 15 of 40, was 5), which the user accepted. A leap of 60, a wind-up of 20 or less, or a computer wary for longer than 240 steps was worse (mashing wins, or Hard gets too passive).
- **Front and side kicks removed for now (2026-12-18, the user's choice).** The retuned level settings (Easy `goodChoice` 0.7, `stopHitChance` 0.09, both changed again for the back kick; Medium `attackChance` 0.025; Hard `attackChance` 0.04) replace the stage 3 ones below.
- **Stage 3 balance (2026-12-11, the user's choices; the side-kick points and level settings are history since 2026-12-18):**
  - A move can get past a block (`getsPast`); the axe kick gets past the arm block. Approach A of the stage 3 design.
  - The computer throws the axe kick at a raised arm block with its own per-level chance, `axeAnswerChance` (0.2 / 0.3 / 0.4), and steps back from an axe kick instead of blocking it.
  - The simulated `sensible` player, and the counter check's attacker, step back from an axe kick (a real player learns that fast). The `beginner` doesn't.
  - Level settings were retuned (option A): Easy `goodChoice` 0.4 and `stopHitChance` 0.06; Hard `attackChance` 0.03. Reaction times and Medium are unchanged.
  - The side kick is 55–75% of the computer's points (mostly stop-hits and punishes, where only it reaches). The user accepted this for now (2026-12-11) and judges it by playing. If it feels repetitive, the fix is: in stop-hits and punishes, prefer another kick that reaches after a short step.
  - The counter check's bar was 1.3 (before that 1.5; 1.25 since the back kick): stage 3's faster and longer kicks make hitting back easier after any block. Keeping 1.5 meant a slower front kick (not the fastest kick) or a front-kick mashing gap on Easy.
- **Stage 3 kick tuning (2026-12-11, the user's choices): the new kicks stay as they are.** Measured (design addenda):
  - **Side kick:** a faster wind-up mostly made the computer stronger; Medium and Hard left their ranges.
  - **Front kick:** a reach long enough to counter after a knee block (150) let walk-in ↑+X mashing beat Easy and Medium.
  - **Axe kick:** a computer guard plus a faster axe kick never gave the axe kick a target, because the computer fights about 180 apart and steps back from every axe kick it sees.
  - The knee never stops the axe kick (the user: not realistic).
  - All moves against old moves only (computer against computer, a one-off measurement whose code was not kept): the all-moves side wins on Easy, is even on Medium, and loses badly on Hard. The new kicks are a risk-and-reward choice, not raw power.
  - A computer that walks in behind a raised guard would be its own design, perhaps with stage 4's footwork.
- **Medium level (2026-12-08, the user asked for "a bit easier"):** Medium reacts in 16 steps; the rest is unchanged. The sensible player should win most but not all (the test wants 30–38 of 40). Easier versions where the beginner wins a few made Medium about as easy as Easy and added Easy's mashing gaps, so they were not used.

## How to work here

- **Steps for each feature:**
  1. Talk it through with the user.
  2. Write a short design doc in `docs/superpowers/specs/`. The user approves it.
  3. Write a plan in `docs/superpowers/plans/`.
  4. Build it test-first.
  5. Review the whole branch.
  6. Update the docs and the handoff in the same branch: the design's addenda, and in this file Current state, Decisions, Known small issues and Next step. Write them as things will stand once the pull request is merged ("merged to `main` (PR #N)"), so no follow-up docs pull request is needed.
  7. Open a pull request.
- **Ask first:** ask before merging, pushing, or anything public.
  - Explain in plain words.
  - When there's a choice, give your recommendation.
- **Balance:**
  - Tune the computer opponent by the simulation in `src/logic/balance.test.ts`, not by feel.
  - Report the measured numbers to the user.
- **Commits:**
  - Use the repo's configured GitHub noreply email.
  - This repo is public: no personal names, emails or local paths in files or commits.

## Known small issues (deferred by the user; fix only when asked)

- **From the spacing work:**
  - `src/logic/match.test.ts`, test "no break starts mid-attack":
    - The comment says the punch misses at gap 120, but punch reach is 124, so it lands.
    - Nothing tests that a miss delays a break.
  - `src/logic/balance.test.ts`: `KNOWN_GAPS` exempts the two accepted patterns completely. Better to cap them, for example at 3 of 6.
  - `src/logic/ai.ts`: `prevSeenX` isn't cleared outside the `fight` phase. After a break, the computer reads the jump back to the start spot as an advance (about 20 steps of extra caution).
  - No test for the exact range edge of "pinned": gap `OUT_OF_RANGE - 1` against `OUT_OF_RANGE`.
- **From stage 2:**
  - With about 0.2 s reactions, a reactive leg block almost never stops a body kick (wind-up 12 steps). Since the side kick was removed, only the back kick is slow enough (0.7-1.0 stops a match for a player with those reactions; 12.8 with the side kick). Its value is in anticipating, for the player and the computer.
  - A network peer must send `block: 'leg'` as a single tap. A held `'leg'` input re-triggers every 24 steps.
  - The punch-then-kick counter case and the fast-kick miss timing are only tested indirectly.
  - The computer anticipates before it punishes (the order in `ai.ts`).
- **From the back kick's turn (stage 4 review):**
  - `lerpPose` ignores `yaw` and `head`, so a turned pose must not be used in a move's pose keys (nothing does; use `turnPath`).
  - The turn's paths assume u from 0 to 1 (the game never passes less); below 0 they give no usable position.
  - A fighter hit in the middle of the turn goes straight to the front-facing hit pose in one step.
  - The other fast kicks (body, head, push) still start from the raised knee when thrown from guard, so the leg snaps up for one step, as before stage 4.
- **From the jumping side kick (stage 5):**
  - Two checks pass only just: the knee-block check (1.26, limit 1.25) and Hard's strictest checks (the sensible player wins 14 of 30, limit 15, and 20 of 60, limit 30). Any new move or setting may tip them.
  - When red kicks, blue is drawn in front, so the foot can be hidden behind blue's arm (true of every kick).
- **From the fighter look (PR #16 review):**
  - `src/art/parts.test.ts`: the texture-box test widens each path by 1.5, enough for outlines up to 3 wide; the collar (4.5) and protector strap (3.5) are wider. Nothing is clipped today.
  - `scripts/checks/fighter-look.mjs`: the blue hit shot is taken without pausing the scene; at `DPR=2` it could catch a blended pose.
  - `src/art/puppet.ts`: the comment on the nesting still names the old mockup's `parts.js`; the reference is now `fighter-look.js`.
- **From stage 1:**
  - The RESUME listener is never removed.
  - Held-key latches are not reset when `FightScene` is created.
  - The result screen numbers rounds oddly.
  - The round banner shows through the pause overlay.
  - The buzzer test sets `lastScorer` by hand.

## Next step

1. The user plays the jumping side kick: does it look and feel right, is its range fair, and is Hard still hard enough? (They like the faster back kick, 2026-12-19.) Then decide: another jumping kick, the side task below, or publishing (the next stage of the roadmap). New poses need their own checks in `rig.test.ts` (foot height, strike gap) and shots in `scripts/checks/fighter-look.mjs`.
2. While the user plays, ask how the new fighter look reads, in particular the red gloves against the red protector (the far glove is no longer a darker shade), and whether the computer's many body kicks feel repetitive (63% of its points on Medium, 76% on Hard; over 90% before the jumping side kick).

**Side task, at the end (the user, 2026-12-18):** redraw the body, front, push and side kicks so each is clearly different, show the user sample drawings, and bring the front and side kicks back. The front kick also needs a job of its own. Details and the old numbers: `2026-12-18-remove-front-side-kicks-design.md`.
