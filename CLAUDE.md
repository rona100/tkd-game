# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

A taekwondo (TKD) sparring game in the browser: 2D, Phaser 4 + TypeScript + Vite, with code-drawn comic-ink "puppet" fighters. You play red against a computer opponent in blue, scored on points over rounds. Planned stages:

1. Runs locally; the player fights a computer opponent.
2. Published on a free web hosting provider, adding online player vs player between connected users.
3. Possibly a mobile app.

Choose hosting and networking so the later stages stay possible: a build that free static hosting can serve, a client that can be wrapped for mobile, and room for a realtime multiplayer server.

The game grows in stages, each with its own short design in `docs/superpowers/specs/`. Stage 1 (first playable) is `2026-12-07-tkd-first-playable-design.md`; its plan is in `docs/superpowers/plans/`.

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
- **Adding a move:** add one row to `MOVES` (`logic/moves.ts`: timings, reach, target, points) and one entry to `MOVE_POSES` (`art/poses.ts`), plus its poses in `POSES`. Rules code must not branch on a specific `MoveId`; tests enforce that every move has poses.
- **`src/art/`: drawing.**
  - `parts.ts` holds the SVG body parts, which become textures in `BootScene`.
  - `Puppet` nests one Phaser Container per joint.
  - `poseFor(fighterState, time)` is the only bridge from the rules to the art. Replacing the art later only changes `src/art/`.
- **`src/scenes/`:** the scene flow is Boot → Title ⇄ HowTo → Fight (+ Pause overlay, which can open HowTo) → Result. The registry holds `level`, `firstMatchDone` and `keyHints`.
- **`src/ui/`:** pure HUD helpers live in `hud.ts` and `copy.ts` (unit-tested); the Phaser drawing lives in `hudView.ts`, `button.ts` and `style.ts`.
- **Sharp rendering:** layout is always in 1280×720 units, but the canvas is `RENDER_SCALE` times larger (`ui/renderScale.ts`: device pixels the game fills, chosen once at load, capped at 3). Every scene calls `fitView(this)` first in `create()`. Make text with `text()` or `TEXT_BASE` so it gets the matching resolution.

### Phaser 4.2.1 workarounds (in `src/main.ts`): keep them unless re-verified

- `render.maxTextures: 1`: multi-texture batching drew puppet parts with the wrong texture.
- `fps.smoothStep: false`: Phaser capped frame deltas at 16.7 ms when unfocused or early on, slowing the fight; `FixedStep` limits catch-up itself.
- `input.keyboard: false`, with keys from `src/input/keys.ts`: Phaser's keyboard re-dispatched queued events, so quick presses arrived twice. Keys are physical (`event.code`), so they work with any keyboard layout.

## Tooling

- `.claude/settings.json` enables the Playwright plugin (browser, keyboard input, screenshots, console). When its tools aren't loaded in a session, use `scripts/check.mjs`. It uses the `playwright-core` devDependency, pinned to the version whose `browsers.json` matches the installed Chromium.
- Google Chrome is not installed on this machine. The setting `PLAYWRIGHT_MCP_BROWSER=chromium` in `.claude/settings.json` makes the plugin use Playwright's own Chromium; keep it. If the plugin reports a missing browser after an update, run `npx @playwright/mcp@latest install-browser chrome-for-testing`.
- Screenshots go to `.playwright-mcp/`, which is gitignored.
