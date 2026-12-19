# Faster Back Kick Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The back kick hits after 18 steps instead of 24.

**Architecture:** One number in `MOVES`. The poses follow from it, because the turn is a path over the wind-up.

**Tech Stack:** TypeScript, Vitest, Playwright through `scripts/check.mjs`.

**Spec:** `docs/superpowers/specs/2026-12-18-stage4-back-kick-design.md`, "Addendum: a faster back kick".

## Global Constraints

- Only `windup` changes in the rules: no other move number, no level setting.
- Only the two accepted Easy patterns join `KNOWN_GAPS`.

## Review Focus

- **The fast kick (9 steps):** no jump, from the raised knee or from guard. Pinned in `turn.test.ts`.
- **A knee lifted in answer:** still stops the kick. Pinned in `match.test.ts`.
- **Mashing on Medium and Hard:** still never wins. Pinned in `balance.test.ts`.

### Task 1: The timing

**Files:** Modify `src/logic/moves.ts`, `scripts/checks/back-kick-turn.mjs`. Test: `src/logic/{moves,match,balance}.test.ts`, `src/art/{poses,turn}.test.ts`.

- [x] **Step 1:** Tests: the back kick's wind-up equals the head kick's and its recovery is longer; 9 steps in the counter window; the turn tests at 18 and 9 steps; `backKick every 10 walking` and `backKick every 15 walking` in Easy's `KNOWN_GAPS`.
- [x] **Step 2:** Run them: the timing tests fail with 24 and 12.
- [x] **Step 3:** `windup: 18` in the `backKick` row.
- [x] **Step 4:** Scale the limits in `turn.test.ts` to the measured movement (about 1.33 times).
- [x] **Step 5:** `npm test`, `npm run build`, `REPORT=1`, and the browser checks `back-kick-turn`, `new-kicks`, `fighter-look`, `practice`, `howto-kicks`.
- [x] **Step 6:** Design addendum, `AGENTS.md`, commit.
