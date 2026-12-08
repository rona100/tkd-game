# AGENTS.md

Instructions and project handoff for any AI coding tool working in this repository (Claude Code, Gemini CLI, OpenAI Codex, …). `CLAUDE.md` and `GEMINI.md` are symlinks to this file: edit `AGENTS.md` only, and keep the links (`src/agentFiles.test.ts` checks them).

## Project

A taekwondo (TKD) sparring game in the browser: 2D, Phaser 4 + TypeScript + Vite, with code-drawn comic-ink "puppet" fighters. You play red against a computer opponent in blue, scored on points over rounds. Planned stages:

1. Runs locally; the player fights a computer opponent.
2. Published on a free web hosting provider, adding online player vs player between connected users.
3. Possibly a mobile app.

Choose hosting and networking so the later stages stay possible: a build that free static hosting can serve, a client that can be wrapped for mobile, and room for a realtime multiplayer server.

The game grows in stages, each with its own short design in `docs/superpowers/specs/`. Stage 1 (first playable) is `2026-12-07-tkd-first-playable-design.md`. The spacing and scoring rules that followed are `2026-12-07-spacing-and-round-cap-design.md` (its addendum adds rule B). Stage 2 (leg block) is `2026-12-08-leg-block-design.md` (its addendum adds the computer's anticipation). The Easy level was made easier in `2026-12-08-easier-easy-design.md` (its addendum makes Medium a bit easier). Their plans are in `docs/superpowers/plans/`.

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
- **Adding a move:** add one row to `MOVES` (`logic/moves.ts`: timings, reach, target, points) and one entry to `MOVE_POSES` (`art/poses.ts`), plus its poses in `POSES`. A move with its own key also needs a key in `input/keyboard.ts` and `FightScene`. Rules code must not branch on a specific `MoveId`; tests enforce that every move has poses.
- **Adding a block:** one row in `BLOCKS` (`logic/blocks.ts`: areas covered, held or tapped, length, earns a counter) and one entry in `BLOCK_POSES` (`art/poses.ts`). The computer (`logic/ai.ts`) and the keys (`input/keyboard.ts`, `FightScene`) need code too. Rules code must not branch on a specific `BlockId`.
- **`src/art/`: drawing.**
  - `parts.ts` holds the SVG body parts, which become textures in `BootScene`.
  - `Puppet` nests one Phaser Container per joint.
  - `poseFor(fighterState, time)` is the only bridge from the rules to the art. Replacing the art later only changes `src/art/`.
- **`src/scenes/`:** the scene flow is Boot → Title ⇄ HowTo → Fight (+ Pause overlay, which can open HowTo) → Result. The registry holds `level` and `keyHints` (on by default; the pause menu switches it).
- **`src/ui/`:** pure HUD helpers live in `hud.ts` and `copy.ts` (unit-tested); the Phaser drawing lives in `hudView.ts`, `button.ts` and `style.ts`.
- **Sharp rendering:** layout is always in 1280×720 units, but the canvas is `RENDER_SCALE` times larger (`ui/renderScale.ts`: device pixels the game fills, chosen once at load, capped at 3). Every scene calls `fitView(this)` first in `create()`. Make text with `text()` or `TEXT_BASE` so it gets the matching resolution.

### Phaser 4.2.1 workarounds (in `src/main.ts`): keep them unless re-verified

- `render.maxTextures: 1`: multi-texture batching drew puppet parts with the wrong texture.
- `fps.smoothStep: false`: Phaser capped frame deltas at 16.7 ms when unfocused or early on, slowing the fight; `FixedStep` limits catch-up itself.
- `input.keyboard: false`, with keys from `src/input/keys.ts`: Phaser's keyboard re-dispatched queued events, so quick presses arrived twice. Keys are physical (`event.code`), so they work with any keyboard layout.

## Tooling

- Any tool: `scripts/check.mjs` (see Commands) drives a real browser for visual checks.
- Claude Code only: `.claude/settings.json` enables the Playwright plugin (browser, keyboard input, screenshots, console). When its tools aren't loaded in a session, use `scripts/check.mjs`. It uses the `playwright-core` devDependency, pinned to the version whose `browsers.json` matches the installed Chromium.
- Google Chrome is not installed on this machine. The setting `PLAYWRIGHT_MCP_BROWSER=chromium` in `.claude/settings.json` makes the plugin use Playwright's own Chromium; keep it. If the plugin reports a missing browser after an update, run `npx @playwright/mcp@latest install-browser chrome-for-testing`.
- Screenshots go to `.playwright-mcp/`, which is gitignored.
- Claude Code only: TypeScript code intelligence comes from the project plugin `.claude/skills/ts7-lsp/`, which runs TypeScript 7's built-in language server (`tsc --lsp --stdio`).
  - TypeScript 7 ships no `tsserver.js`, so the official `typescript-lsp` plugin can't start here. `.claude/settings.json` switches it off for this project.
  - The project plugin loads when Claude Code starts in the repo root, after the workspace trust prompt. Check the `/plugin` Errors tab if code intelligence is missing.

## Current state (update at the end of every piece of work)

As of 2026-12-08:
- Stage 1 is merged to `main`, and so are the spacing and scoring rules (PR #1).
- Stage 2 (leg block) is merged to `main` (PR #3).
- TypeScript code intelligence in Claude Code comes from the project plugin (PR #4, see Tooling).
- The key-hint bar shows in every round until the player switches it off in the pause menu (PR #6).
- Easy is easier, merged to `main` (PR #7, design `2026-12-08-easier-easy-design.md`): slower reactions and fewer kicks after a miss. A simulated beginner (`beginner` in `sim.ts`) now wins 8 of 40 against Easy (was 0).
- Medium is a bit easier (PR #9, addendum to the easier-Easy design): it reacts in 16 steps (was 14). The sensible player wins 35 of 40 against it (was 24); the beginner still wins none.
- All 158 tests pass (plus the report, which runs only with `REPORT=1`); `npm run build` works.
- Balance numbers: `REPORT=1 npx vitest run src/logic/report.test.ts`. They include the beginner's wins against each level.
- Public repo: https://github.com/rona100/tkd-game (remote `origin`).

## Decisions already made (don't reopen without asking the user)

- **Stack and look:**
  - Web tech only (Godot and Unity were rejected as too complex).
  - 2D, not 3D.
  - Phaser + TypeScript.
  - Code-drawn comic-ink "puppet" fighters: thick black outlines, flat colors with one shadow tone, white dobok, red/blue gloves, head guards and foot protectors, speed lines on kicks.
  - No filmed or traced real people.
  - The user's reference pictures were stock art: style only, never used in the game.
- **Roadmap:** local play against the computer, then free web hosting and online player vs player, then maybe a mobile app. Choices must keep the later steps possible.
- **Stages:** each later stage adds moves.
  - Stage 2: leg block only (the hand push was dropped on 2026-12-08; see `2026-12-08-leg-block-design.md`).
    - Space taps a leg block: 0.4 s, covers the body, head kicks go over it. If it stops an attack, one fast kick follows.
    - The computer may lift the knee when it sees the player step into range (user's decision, 2026-12-08).
  - Stage 3: side-view kicks.
  - Stage 4: turning kicks.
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
- **Medium level (2026-12-08, the user asked for "a bit easier"):** Medium reacts in 16 steps; the rest is unchanged. The sensible player should win most but not all (the test wants 30–38 of 40). Easier versions where the beginner wins a few made Medium about as easy as Easy and added Easy's mashing gaps, so they were not used.

## How to work here

- **Steps for each feature:**
  1. Talk it through with the user.
  2. Write a short design doc in `docs/superpowers/specs/`. The user approves it.
  3. Write a plan in `docs/superpowers/plans/`.
  4. Build it test-first.
  5. Review the whole branch.
  6. Open a pull request.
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
  - Nothing shows when a block stops an attack or earns the counter.
  - With about 0.2 s reactions, a reactive leg block almost never stops a body kick (wind-up 12 steps). Its value is in anticipating, for the player and the computer.
  - A network peer must send `block: 'leg'` as a single tap. A held `'leg'` input re-triggers every 24 steps.
  - The punch-then-kick counter case and the fast-kick miss timing are only tested indirectly.
  - The computer anticipates before it punishes (the order in `ai.ts`).
- **From stage 1:**
  - The RESUME listener is never removed.
  - Held-key latches are not reset when `FightScene` is created.
  - The result screen numbers rounds oddly.
  - The round banner shows through the pause overlay.
  - The game doesn't pause when the window loses focus.
  - The buzzer test sets `lastScorer` by hand.

## Next step

1. **Leg block feedback (the user's next task).** The user plays Easy and Medium, trying the leg block, and gives feedback:
   - Does the leg block feel useful?
   - Is its fast kick worth it?
   - Does the computer use it too often, or too rarely?
   - Explain it in plain words if asked. Space taps the knee up for 0.4 s: it stops body kicks, punches and push kicks, but head kicks go over it. If it stops an attack, the next kick (X, C or V) comes out at double speed, once, during the block or up to 0.25 s after.
2. **Then two small fixes, in one pull request** (suggested on 2026-12-08; confirm with the user after the feedback), plus anything the feedback turns up:
   - Show when a block stops an attack and when the fast kick is ready. Today nothing shows, so a player can't learn the leg block.
   - Pause the game when the window loses focus.
   Both are also under "Known small issues".
3. Then the stage 3 design: side-view kicks.
