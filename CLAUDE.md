# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

A taekwondo (TKD) fighting game. Planned stages:

1. Runs locally; the player fights a computer opponent.
2. Published on a free web hosting provider, adding online player vs player between connected users.
3. Possibly a mobile app.

Choose the engine, hosting and networking so the later stages stay possible: a build that free static hosting can serve, a client that can be wrapped for mobile, and room for a realtime multiplayer server.

## Status

There is no code yet. The stack is chosen: 2D, Phaser + TypeScript + Vite, with code-drawn comic-ink "puppet" fighters. The approved stage 1 design is `docs/superpowers/specs/2026-12-07-tkd-first-playable-design.md`; the game grows in stages, each with its own short design. Run `/init` again once the project is scaffolded, to add commands and architecture.

## Tooling

- `.claude/settings.json` enables the Playwright plugin, which lets Claude open the game in a browser, send keyboard input, take screenshots and read console errors.
- Google Chrome is not installed on this machine. The setting `PLAYWRIGHT_MCP_BROWSER=chromium` in `.claude/settings.json` makes the plugin use Playwright's own Chromium instead; keep it. If the plugin reports a missing browser after an update, run `npx @playwright/mcp@latest install-browser chrome-for-testing`.
- Playwright writes its snapshots and screenshots to `.playwright-mcp/`, which is gitignored.
