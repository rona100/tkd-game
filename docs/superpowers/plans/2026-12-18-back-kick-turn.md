# Back Kick Turn Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the back kick's picture flip with a turn of the whole body.

**Architecture:** A pose says how far round the body is (`yaw`, 0 facing the opponent, 180 facing away). `viewAt(yaw)` gives everything that follows from it: which drawings, joint offsets, foreshortening, draw order. `turnPath` makes the poses of the turn from smooth curves through screen angles. `Puppet` and the rig sums read both.

**Tech Stack:** TypeScript, Phaser 4.2.1, Vitest (node), Playwright through `scripts/check.mjs`.

**Spec:** `docs/superpowers/specs/2026-12-18-stage4-back-kick-design.md`, "Addendum: a real turn". Reference: `docs/superpowers/specs/images/source/back-kick-turn.ts` (shapes, keys, draw order).

## Global Constraints

- Nothing in `src/logic/` changes. The balance and rules tests pass untouched.
- `POSES.backKick`'s joint numbers stay: the strike is the approved drawing.
- Part paths use absolute `M`, `L`, `C`, `Z` only.
- The squeezing goes: `Pose.sq`, `Pose.back`, `turnPose`, `poseFor`'s `frozen`, and the poses `backTurn` and `backTuck`.
- Commits: noreply email, the Claude attribution line, no personal names or local paths. No push without asking.

## Review Focus

- **Blue (facing -1):** turns the right way and pivots on its front foot. Pinned by blue shots in Task 2.
- **The near/far swap at 90 degrees:** the same leg and arm carry on, they don't trade places. Pinned by the step-to-step test.
- **The fast kick from a raised knee:** the raised foot comes down before the body turns on it, and the hips don't jump. Pinned by the same test.
- **Hit mid-turn, or a round ending mid-turn:** a whole figure, and the next pose resets every drawing, width and offset. Pinned by a pose test, and by `setPose` setting all of them every call.
- **A miss (58 steps back):** the same path, slower. Pinned by the same test.

### Task 1: The turn

**Files:** Create `src/art/view.ts`, `src/art/turn.ts`, `src/art/turn.test.ts`. Modify `src/art/{poses,rig,parts,puppet,stage}.ts` and their tests, `src/scenes/FightScene.ts`.

**Interfaces:**
- `Pose extends Angles { yaw?: number; head?: Vec }` (`head`: the head joint in torso space, when not `RIG.head`).
- `view.ts`: `viewAt(yaw: number): View` with `mirrored`, `torso: 'front' | 'side' | 'quarter' | 'back'`, `torsoWidth`, `head: 'side' | 'quarter' | 'back'`, `headWidth`, `foot: 'side' | 'heel'`, `footWidth`, `hip` (near leg +, far leg -), `shoulder: { far, near }`, `upper`, `fore` (arm lengths), `arms: 'around' | 'behind' | 'back'` (draw order).
- `turn.ts`: `turnPath(start: Pose, strike: Pose): (u: number) => Pose` and `turnBackPath(start: Pose, strike: Pose): (u: number) => Pose`.
- `rig.ts`: `footPoints` also returns `ankle`; `handPoint(p, arm)`.
- `MovePoses.windup`, `fastWindup`, `recovery`: `Keys | ((u: number) => Pose)`.
- Parts: `torso-side-*`, `torso-quarter-*`, `head-quarter-*`, `head-back-*` for each team, `foot-heel-near`, `foot-heel-far`: 28 parts.

- [ ] **Step 1:** Tests for the design's checks: each path starts and ends at its poses; no hand, ankle or head jumps between steps (normal, fast, missed); the front foot stays put and on the mat; a foot is always on the mat; no drawing is narrower than 0.6 (feet) or 0.8 (body). Run, expect failures.
- [ ] **Step 2:** Implement. Run `npm test` and `npm run typecheck`, expect passes. Commit.

### Task 2: Look, docs and review

- [ ] **Step 1:** `fighter-look.mjs`: shots at steps 3, 5, 7, 9, 12 and 17 of the wind-up and half-way back, for red and for blue; the fast kick's landing foot. `new-kicks.mjs`: drop the round-end width check. Run the checks one at a time, look at every new shot beside `images/back-kick-turn.png`, and run `fighter-look.mjs` at `DPR=2`.
- [ ] **Step 2:** Design "as built", `AGENTS.md`, `npm test`, `npm run build`. Commit.
- [ ] **Step 3:** One fresh reviewer for the whole change. Fix what matters. The user plays it.
