# New fighter look: design

Status: approved by the user on 2026-12-17.
Changes the look decided in the stage 1 design (`2026-12-07-tkd-first-playable-design.md`, "comic-ink puppet"). Nothing else there changes.

![Today's fighter (top) and the new look (bottom): guard, body kick, back kick seen from behind, blue corner](images/fighter-look.png)

## Why

The user pictured fighters that look more real than today's comic figures, which they saw as "stick men": closer to a polished 2D taekwondo game, still in 2D. They chose this before stage 4 (turning kicks): spinning kicks need new drawings anyway (a back view, a turn), so they get drawn once, in the new style.

The user compared three new styles on a sample page (2026-12-17) and chose **A, "clean ink, realistic"**. Along the way they asked for:
- the head as first redrawn: an open-face head guard with a round ear vent, the face in profile, a chin strap;
- the trunk protector to show from behind too (two panels with straps across the spine), not a plain back;
- in the back kick, the head on top of the shoulders looking back, not pushed out in front of the body; then higher and toward the opponent, on a visible neck; finally looking to the side, the way the body leans, with the hands in the guard in front.

## Goals

- Fighters with real body proportions: longer legs, a smaller head, a trunk protector over the dobok, a head guard that reads as one.
- The look of the sample: bold ink outlines, one shade tone and a light edge on each part, cloth folds.
- Every screen that draws a fighter gets the new look: the fight, practice, the title screen and How to play.
- The game plays exactly as now: same moves, reach, hit areas and balance numbers.

## Non-goals

- New moves, or wiring in the back view. Both come with stage 4, which uses the back view drawn for the sample (see "Left for stage 4").
- A new arena, scoreboard or effects (speed lines, impact star, pop-ups): they stay as they are.
- Styles B (soft shaded) and C (arena lights); they could come back later as an option.

## Anti-goals (a failure even if it works)

- Kicks that look farther from where they score than today's do: the drawing must still match where the rules count a hit at least as well as now.
- Fighters that float above, or sink into, the mat.
- Anything that copies another game's fighters or art: the drawings are made for this game.

## Approaches

- **A. Replace the body-part drawings and the skeleton's sizes; scale the figure so its legs are as long as today's (chosen; the builder's call, the only sensible way).** The game already keeps all drawing in `src/art/`, and the rules only know a fighter's hip position, reach and hit areas. The new figure's legs are longer (68 + 64 against 58 + 57), so it is drawn about 0.87 of its sample size: feet then stand on the mat at today's hip height, kicks end where the rules place the strike, and the trunk protector and head guard sit inside the existing hit areas.
- B. Keep the sample's full size and change the reach and hit areas to match. That changes the rules and every balance number, for no gain in looks. Not chosen.
- C. Drawn picture frames (sprite sheets) instead of code-drawn parts. The user picked a code-drawn style; frames would also need drawings for every move. Not chosen.

## Design

### The figure

The approved sample's drawing code is kept as a reference: `images/source/fighter-look.js` (shapes `R`, colors `BASE_TONES`, lighting `LOOKS.a`, sizes `RIGS.real`).

- **Body parts:** the same 16 parts as today (thigh, shin and foot, near and far; upper arm, near and far; forearm with glove, near and far, per team; torso and head, per team), each redrawn from the sample:
  - each part is its outline, a shade tone on the side away from the light, a light edge on the side toward it, cloth folds, and an ink outline (2.2 wide);
  - the torso holds the neck, the dobok with its black collar, the trunk protector with its target circle and shoulder strap, and the belt with its knot and tails;
  - the head is the face in profile with eye, brow, nostril and mouth; the head guard over the top, back and ear with a round vent; and a chin strap.
- **Colors:** as the sample, except the team colors stay today's (`#e8322f` red, `#2f62d9` blue), which the scoreboard also uses.
- **Sizes:** the joint offsets that today are written into `Puppet` (where the shin, foot, arms, forearm and head attach) move next to the parts, from the sample's `RIGS.real`, so the shapes and their joints live in one place.
- **Scale:** one figure scale, about 0.87, chosen so that in the guard pose:
  - the feet rest on the mat with the hip at today's height (`HIP_Y`), as the shadow shows now;
  - the trunk protector lies inside the body hit area and the head guard inside the head hit area (`HURT_BOXES` in `logic/hits.ts`), as today's drawings do.
  - The textures are still drawn sharp at the largest size they are shown (`TEX_SCALE`).

### Poses

- The pose angles (`POSES`) were set for today's shorter legs. Each pose is checked with the new figure and its angles adjusted where needed, so that:
  - a kick's foot ends at least as close to the move's strike point (`reach`, `strikeY`) as today's does; the impact star and speed lines appear at that point;
  - the standing foot stays on the mat;
  - the blocks, hit reaction and step still read as they do now.
- How poses blend over time (`poseFor`, wind-up and recovery keys) doesn't change.

### Screens

The title screen and How to play draw the same `Puppet`, so they change with it. How to play's move pictures must still fit their cells; the builder adjusts their scale or position if they don't.

## Left for stage 4

The sample's back kick shows the back view: the back of the dobok, the trunk protector's two back panels with straps across the spine and shoulder straps, and the head drawn in front of the near arm. At the user's request (2026-12-17) the head sits higher and toward the opponent than in the front view, on a visible neck about as long as in the other poses (`hx`, `hy` and `neckBack` in the reference). The user compared three head directions and chose the head looking to the side, the way the body leans, tipped a little forward with it (`h: -20`, and `hm: false` so the head is not mirrored). The hands stay in the guard in front of the chest; arms raised toward the opponent looked unnatural. Its pose is in the reference (`POSES.back`). Stage 4 adds it together with the kick that uses it, so it can be tested and played. This changes what was said on 2026-12-17 ("built now"): building it with no move to show it would leave it untested.

## Checks

- Unit tests (`npm test`): the existing art tests still pass, updated where they name today's shapes. New tests:
  - every part's drawing fits inside its texture box (`PART_BOXES`);
  - in the guard pose, the lowest point of each foot is on the mat at today's height, within a couple of units;
  - for every kick, the foot's tip in its strike pose is no farther from the move's strike point than today's drawing is (measured once from today's art before it is replaced; some reaches, like the side kick's 175, are longer than a straight leg, so today's drawings fall short too);
  - in the guard pose, the trunk protector and the head guard lie inside the body and head hit areas.
  These follow the joints with the same sums the sample used (`leg()` in the reference).
- The balance and rules tests don't change, and must still pass untouched.
- Browser checks (`scripts/check.mjs`): screenshots of every move's strike pose and of the blocks, the hit pose and a step, on the fight screen, the practice screen, the title and How to play. The existing checks (`new-kicks.mjs`, `practice.mjs`, `howto-kicks.mjs`) still pass. The user sees the screenshots before the pull request.
- `npm run build` works.

## Left to the builder

- The exact figure scale, within the rules above.
- Each pose's angles, and the texture boxes.
- Small shape fixes that keep the approved look (for example, a joint that shows a gap when bent).
- How the reference's drawing code is turned into the game's part strings (`parts.ts`); the sample's lighting is the "clean ink" look only.
