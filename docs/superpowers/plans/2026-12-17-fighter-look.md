# New Fighter Look Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redraw the fighters in the approved style A ("clean ink, realistic") without changing how the game plays.

**Architecture:** Only `src/art/` changes. A new pure module `rig.ts` holds the skeleton's sizes and the joint sums (forward kinematics), so tests can measure where feet, protector and head guard land. Today's numbers are measured and frozen first. Then the parts are redrawn, the figure is scaled to today's leg length, and the poses are retuned until the tests pass.

**Tech Stack:** TypeScript, Phaser 4.2.1, Vitest (node), Playwright via `scripts/check.mjs`.

**Spec:** `docs/superpowers/specs/2026-12-17-fighter-look-design.md`. Drawing reference: `docs/superpowers/specs/images/source/fighter-look.js` (shapes `R`, `BASE_TONES`, `LOOKS.a`, `RIGS.real`, `POSES`). Picture: `docs/superpowers/specs/images/fighter-look.png`.

## Global Constraints

- Nothing in `src/logic/` changes. The balance and rules tests pass untouched.
- Team colors stay `#e8322f` / `#b01d1d` (red) and `#2f62d9` / `#1c3d9a` (blue). All other colors come from the reference's `BASE_TONES`, with lighting `LOOKS.a`: shade at full strength, light edge at 0.85, folds ink 1.2 wide, outline ink `#151515` 2.2 wide.
- The same 16 part keys (`PartKey`), so `BootScene`, `Puppet` and the scenes keep working.
- No back view in this work (stage 4).
- Every part path uses only absolute `M`, `L`, `C`, `Z` commands, so its bounds can be measured. Write circles with a `circlePath()` helper made of 4 `C` curves.
- The Phaser workarounds in `src/main.ts` stay.
- Commits use the repo's noreply email, end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`, and contain no personal names or local paths.

## Review Focus

- **Blue fighter (facing −1):** mirrored correctly in every pose, nothing drawn on the wrong side. Pinned by the blue shots in Task 3's browser check.
- **Hard-bent joints** (chamber, leg block, axe raise): no gaps or broken outlines at the knee or elbow. Pinned by the mid-wind-up shots in Task 3.
- **How to play cells:** every pose picture stays inside its cell, including the high axe-raise leg. Pinned by Task 4's How to play shot.
- **Sharpness at high device pixel ratio:** parts look crisp at `DPR=2`. Pinned by Task 3's check run with `DPR=2`.
- **The idle bounce** (`guardB`) keeps the feet on the mat. Pinned by including `guardB` in Task 3's ground test.

---

### Task 1: Rig module and today's measurements

**Files:**
- Create: `src/art/rig.ts`
- Create: `src/art/rig.test.ts`
- Modify: `src/art/puppet.ts` (joint offsets and root scale come from `RIG`)

**Interfaces:**
- Produces, in `src/art/rig.ts` (no Phaser imports):
  - `interface Vec { x: number; y: number }`
  - `interface Rig { thigh: number; shin: number; shoulder: Vec; head: Vec; upperArm: number; sole: { heel: number; toe: number; y: number }; scale: number }`
  - `const RIG: Rig`: in this task, today's sizes: thigh 58, shin 57, shoulder (2, −66), head (2, −100), upperArm 40, sole heel −12, toe 31, y 8, scale 1.
  - `footPoints(p: Pose, leg: 'far' | 'near', rig?: Rig): { heel: Vec; toe: Vec; instep: Vec }`: hip-relative, forward is +x, down is +y. Point = (p.dx, p.dy) + rig.scale × (joint sums). Thigh rotates by `fT`/`nT` about the hip; the shin is at (0, thigh) and rotates by `fS`/`nS`; the foot is at (0, shin) and rotates by `fF`/`nF`. The heel and toe are (sole.heel, sole.y) and (sole.toe, sole.y) in foot space; the instep is ((heel + toe) / 2, −8). Rotation is SVG's: (x, y) → (x cos a − y sin a, x sin a + y cos a).
  - `lowestFootY(p: Pose, rig?: Rig): number`: the largest y of both legs' heel and toe.
  - `strikeGap(p: Pose, move: MoveDef, rig?: Rig): number`: the smallest distance from the near foot's heel, toe or instep to (move.reach, move.strikeY).
  - `torsoToHip(p: Pose, v: Vec, rig?: Rig): Vec` and `headToHip(p: Pose, v: Vec, rig?: Rig): Vec`: a point in torso or head space, in hip space. The head is offset by `rig.head` and rotated by `h` inside the torso, which is rotated by `t`.

- [ ] **Step 1: Write the failing tests** in `src/art/rig.test.ts`:
  - `footPoints` with every angle 0 and dx = dy = 0: near heel = (−12, 123), toe = (31, 123) with today's `RIG`.
  - `footPoints` with `nT: -90` (rest 0): the leg points straight forward, so the near ankle is at (115, 0) and the near toe at (123, −31) (check with `toBeCloseTo(…, 1)`).
  - `lowestFootY(POSES.guard)` equals the frozen `BASELINE.ground` (below).
  - `BASELINE` holds today's numbers, measured with a frozen copy of today's rig (`TODAY_RIG`, a constant in the test file) and today's `POSES`: `ground` (guard), `lowest[name]` for every `PoseName`, and `gap[id]` for every kick (`body`, `head`, `push`, `front`, `sideKick`, `axe`, using each move's `MOVE_POSES[id].strike`).
- [ ] **Step 2: Run** `npx vitest run src/art/rig.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement `rig.ts`.** Then measure today's numbers once (a temporary `console.log` in the test), round each to 1 decimal, and write them into `BASELINE` as literals. They must not be computed from `POSES` from now on.
- [ ] **Step 4: Make `Puppet` use `RIG`** for the shin, foot, arm, forearm and head offsets, and `setScale(facing * RIG.scale, RIG.scale)` on the root. Today's look must not change.
- [ ] **Step 5: Run** `npm test` and `npm run typecheck`. Expected: all pass.
- [ ] **Step 6: Commit** `feat(art): rig module with joint sums; freeze today's foot and kick measurements`.

### Task 2: Style A body parts

**Files:**
- Modify: `src/art/parts.ts` (rewrite the fragments; keep `PartKey`, `ALL_PART_KEYS`, `partSvg`, `TEX_SCALE`, `INK`)
- Modify: `src/art/rig.ts` (`RIG` gets the new sizes)
- Modify: `src/art/parts.test.ts`, `src/art/rig.test.ts`

**Interfaces:**
- Consumes: `RIG`, `torsoToHip`, `headToHip`, `lowestFootY`, `BASELINE` (Task 1).
- Produces, in `parts.ts`:
  - `circlePath(cx: number, cy: number, r: number): string`
  - `pathBounds(d: string): { x0: number; y0: number; x1: number; y1: number }`: min and max over all coordinate pairs (control points included, so the bounds are safe).
  - `SHAPES`: the reference's `R` shapes the tests need, at least `hogu` and `guard`, as `{ o: string; s?: string; h?: string; l?: string }`.
- New `RIG`: thigh 68, shin 64, shoulder (2, −80), head (3, −108), upperArm 42, sole heel −13, toe 35, y 9, and `scale` about 0.875, tuned so the ground test passes.

- [ ] **Step 1: Write the failing tests.**
  - `parts.test.ts`: every `d="…"` path in each part's SVG matches `/^[MLCZ0-9.,\s-]+$/`, and its `pathBounds`, widened by 1.5 for the outline, lies inside that part's `PART_BOXES`. Keep the team-color test (`#e8322f` in `torso-red`, `fore-near-red`; `#2f62d9` in `torso-blue`, `head-blue`) and the 16-parts test.
  - `rig.test.ts`: `Math.abs(lowestFootY(POSES.guard) - BASELINE.ground) <= 2`.
  - `rig.test.ts`, hit areas in guard: the four corners of `pathBounds(SHAPES.hogu.o)` through `torsoToHip` lie inside `HURT_BOXES.body`, and those of `pathBounds(SHAPES.guard.o)` through `headToHip` lie inside `HURT_BOXES.head`, each within 3 units.
- [ ] **Step 2: Run** `npx vitest run src/art`. Expected: the new tests FAIL.
- [ ] **Step 3: Rewrite the fragments** from the reference: the shaded part (base, shade, light edge, folds, outline) and the parts in its `realParts()` with `LOOKS.a`. The forearm is wrist, sleeve, glove and the white glove stripe. The torso is neck, dobok, black collar, protector with its line, target circle and shoulder strap, then belt, knot and tails. The head is skull, cheek shade, guard, round ear vent, eye, brow, nostril, mouth and chin strap. Leave out the reference's back-view shapes. Set `PART_BOXES` to fit. Set the new `RIG` and tune `scale`.
- [ ] **Step 4: Run** `npm test`. Expected: all pass. The pose tests that compare to `BASELINE.gap` don't exist yet.
- [ ] **Step 5: Look** at `npm run dev` (Title and a fight) and fix anything clearly broken (for example a part drawn at the wrong joint).
- [ ] **Step 6: Commit** `feat(art): style A body parts and sizes`.

### Task 3: Retune poses, and the fighter-look browser check

**Files:**
- Modify: `src/art/poses.ts` (`POSES` angles only)
- Modify: `src/art/rig.test.ts`
- Create: `scripts/checks/fighter-look.mjs`

**Interfaces:**
- Consumes: `strikeGap`, `lowestFootY`, `BASELINE` (Task 1), the new `RIG` (Task 2).

- [ ] **Step 1: Write the failing tests** in `rig.test.ts`:
  - for each kick id: `strikeGap(POSES[MOVE_POSES[id].strike], MOVES[id]) <= BASELINE.gap[id] + 0.5`;
  - for every `PoseName`, `guardB` included: `Math.abs(lowestFootY(POSES[name]) - BASELINE.ground) <= Math.max(3, Math.abs(BASELINE.lowest[name] - BASELINE.ground) + 0.5)`.
- [ ] **Step 2: Run** `npx vitest run src/art/rig.test.ts`. Expected: the poses that need retuning FAIL.
- [ ] **Step 3: Retune angles (and `dx`/`dy`)** in `POSES` until the tests pass and the poses still read as today's (same blocks, hit reaction, step and chamber).
- [ ] **Step 4: Write `scripts/checks/fighter-look.mjs`** in the style of `new-kicks.mjs` (`?ai=off`, fight screen). It takes these shots:
  - both fighters idle;
  - each move at its strike frame: punch, body, head, push, ↑+X front, ↑+V side, ↑+C axe;
  - the body kick halfway through its wind-up (chamber), and the axe kick at 70% of its wind-up (raised leg);
  - the arm block (↓ held) and the leg block (Space);
  - a step;
  - the hit pose: set `blue.action = 'hit'` with `stun = stunTotal = 20` through `window.__tkd.match`;
  - the blue fighter in the hit pose and in an arm block, to check the mirrored drawing.
  It prints `PASS: <name>` per shot.
- [ ] **Step 5: Run** with `npm run dev` running: `node scripts/check.mjs "http://localhost:5173/?ai=off" scripts/checks/fighter-look.mjs .playwright-mcp/look`, then again with `DPR=2` into `.playwright-mcp/look-dpr2`. Expected: `no console errors`. Look at every shot: feet on the mat, each kick's foot at the opponent, no joint gaps, crisp at DPR 2.
- [ ] **Step 6: Run** `npm test`. Expected: all pass.
- [ ] **Step 7: Commit** `feat(art): retune poses for the new figure; fighter-look browser check`.

### Task 4: Screens, existing checks and handoff

**Files:**
- Modify (only if a shot shows a problem): `src/scenes/HowToScene.ts` (`PUPPET_SCALE` or the puppet's position in a cell)
- Modify: `AGENTS.md`

- [ ] **Step 1: Run the existing browser checks** against the dev server: `new-kicks.mjs`, `practice.mjs`, `howto-kicks.mjs`, `block-feedback.mjs`. Expected: each prints its PASS lines and `no console errors`.
- [ ] **Step 2: Look** at the How to play shot: every pose picture lies inside its cell, the axe raise included. Look at the title screen: both fighters stand on the mat. Fix `HowToScene` placement if needed and rerun `howto-kicks.mjs`.
- [ ] **Step 3: Update `AGENTS.md`:**
  - the specs list gains `2026-12-17-fighter-look-design.md`;
  - Decisions, "Stack and look": the fighters are style A, "clean ink, realistic", chosen by the user on 2026-12-17 (real proportions, open-face head guard, trunk protector, bold ink with shade and a light edge). It replaces the stage 1 comic look. Styles B and C were not chosen. The back view is drawn in the reference and comes with stage 4;
  - Architecture: `src/art/rig.ts` (sizes and joint sums) and the new browser check;
  - Current state and Next step: the look is built; stage 4 is next and uses the reference's back view.
- [ ] **Step 4: Run** `npm test` and `npm run build`. Expected: all pass, and the build works.
- [ ] **Step 5: Commit** `docs: AGENTS.md handoff for the new fighter look`.
- [ ] **Step 6: Show the user** the shots from Task 3 and the How to play and title shots, before the pull request.
