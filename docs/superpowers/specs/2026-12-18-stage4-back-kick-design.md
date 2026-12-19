# Stage 4, back kick: short design

Status: approved by the user on 2026-12-18, the look (picture below) and the rest, with the knee-block limit at 1.25. Plan: `docs/superpowers/plans/2026-12-18-stage4-back-kick.md`.

![Today's body kick (top) and the new back kick (bottom), step by step](images/back-kick.png)

## Why

The user asked for the kick seen from behind in the fighter-look samples, the back kick (dwit chagi). It is the first turning kick. It must never be mistaken for the body kick: that was the problem with the front and side kicks.

## What changes for the player

- **↑+X throws the back kick.** X alone stays the body kick. The kick shows in How to play (10 cards, 5 + 5), the key-hint bar and the practice screen.
- **It scores 4** to the body, as in real matches: the highest score in the game.
- **It is slow and risky.** The numbers, in steps of 1/60 s:

| | Wind-up | Strike | Recovery | Reach | Points |
|---|---|---|---|---|---|
| Body kick | 12 | 6 | 18 | 150 | 2 |
| Head kick | 18 | 6 | 26 | 145 | 3 |
| **Back kick** | **24** | **6** | **38** | **142** | **4** |
| Axe kick | 28 | 6 | 28 | 130 | 3 |

- The rest of its row: strikeY -20, knockback 40, knockback on a block 12, hit-stun 26. Both blocks stop it (`getsPast` is empty). A miss adds the usual 20 steps.
- **Good moments for it:** after the computer misses, and as the fast kick after a knee block.

## Not in this stage

The spinning hook kick, jumping kicks, new footwork. The turn built here can be reused for them.

## Approaches: how the turn is drawn

- **Narrow the figure, then open it out from behind (chosen first; replaced, see the turn addendum).** The fighter gets thin for a few steps, swaps to the back view at the thinnest point, and widens again. This is the usual way to turn a flat figure, and it needs only the back view already drawn.
- Jump straight from front to back. Simplest, but it reads as a glitch, not a turn.
- Draw extra in-between views. Smoothest, but a new set of body parts for something seen for 0.1 s.

## How it is built

- **Rules:** one row in `MOVES`, one entry in `UP_KICKS`. No rule mentions this kick by name.
- **Back view:** the back of the dobok, protector, belt and neck from `images/source/fighter-look.js` become parts. The head is drawn over the near arm in this view.
- **Poses:** a pose can be marked as seen from behind, which mirrors the figure. New poses: turn, tuck (knee up) and the strike. The order is guard, turn, tuck, strike, then turn and guard. The strike is the approved drawing with a short hop forward (about 16) and the leg about 5 degrees higher, so the heel lands on the protector and not on the belt.
- **The picture's pose numbers** (joint angles as in `POSES`; `hx`, `hy` is the head joint in the back view; `sq` is the narrowing). They are for the unscaled figure, before the hop and the higher leg:
  - turn: `dx: 4, t: 8, h: -8, hx: -4, hy: -110, fT: -22, fS: 20, fF: 2, nT: 18, nS: 6, nF: -24, faU: -30, faF: -125, naU: -25, naF: -120, sq: 0.8`
  - tuck: `dx: 2, t: 24, h: -14, hx: -9, hy: -110, fT: -8, fS: 10, fF: -2, nT: -38, nS: 118, nF: -8, faU: -32, faF: -125, naU: -15, naF: -120`
  - strike: `POSES.back` in `images/source/fighter-look.js`, with `dx: 6`
- **Fast version** (after a knee block, 12 steps): it keeps a quick turn, so it never flips in one step.
- **Speed lines:** straight, along the leg.
- **The computer** uses the kick with no new code: it picks among all moves that reach.

## Level settings

Measured in a throwaway copy of the simulation, which gave today's numbers exactly before the kick was added. The back kick makes Easy softer, because the computer sometimes picks this slow kick. So on Easy, `goodChoice` goes from 0.7 to 0.8 and `stopHitChance` from 0.09 to 0.11. Medium and Hard stay as they are.

| Wins of 40 | Today | With the back kick |
|---|---|---|
| Beginner against Easy (goal 6-15) | 14 | 13 |
| Sensible player against Easy | 40 | 40 |
| Sensible player against Medium (goal 30-38) | 35 | 36 |
| Sensible player against Hard | 10 | 6 |

No new mashing pattern wins on any level, with every kick, alone or with the knee block. Faster versions, and some slower ones, let walking in and repeating the back kick win all 6 matches against Easy.

## Known effects

- **Using only the back kick** wins 31 of 40 against Easy, and none against Medium or Hard.
- **Meeting a walk-in with it rarely works:** it lands about 1 time in 10, because the computer steps back.
- **As the fast kick after a knee block** it lands about 8 times in 10.
- **The knee block gets a little more use:** a simulated player with 0.2 s reactions stops 0.7-0.9 attacks a match with it (0.1 today).
- **The computer's points stay mostly body kicks:** 74% on Easy, about 90% on Medium and Hard. The back kick adds 3-9%.

## Decided by the user: the knee-block check

A test makes sure hitting back works at least 1.3 times as often after a knee block as after an arm block. With the back kick it is 1.29 (0.84 against 0.65; today 1.49). The knee block gets better too, but such a slow kick is easy to answer after any block. The user lowered the limit to 1.25 (2026-12-18). The test also has to lift the knee later against this kick, because a knee lifted at its very start comes down before the heel arrives.

## Checks

- The existing tests, with the back kick added to the mashing, reach, pose-height and strike-gap tests.
- New tests: the back kick's poses are seen from behind, and the swap happens only when the figure is thin.
- Browser checks: every pose in `fighter-look.mjs`, the kick in `new-kicks.mjs`, How to play, the practice screen, sharp text.
- The user plays it.

## Addendum: as built (2026-12-18)

- The kick's id is `backKick`, and it is the last row of `MOVES`. The computer picks moves by their place in the table: in any other place tried, the results differ (right after the push kick, the beginner wins only 8 of 40 against Easy).
- One neck drawing serves all three back poses, because the head covers its top. The protector ends 1 higher than in the reference, as the front one does.
- The scoring line in How to play adds "back kick 4".
- The final report gives the numbers measured for this design: 13, 40, 36 and 6 wins of 40, and 0.84 against 0.65 for hitting back. As the fast kick after a knee block it lands 80-86% of the time.
- After the branch review: the fast kick's wind-up starts from the raised knee instead of dropping to guard first, and when a round ends in the middle of the turn the frozen fighter is drawn at full width (fighters don't move between rounds, so a thin figure stayed on screen for 2.5 s). The real turn below replaced both: nothing is drawn thin any more, and the raised foot comes down to turn on.

## Addendum: a real turn (2026-12-18)

Status: approved by the user on 2026-12-18, after choosing it from a moving sample. Plan: `docs/superpowers/plans/2026-12-18-back-kick-turn.md`.

![The new turn, step by step](images/back-kick-turn.png)

**Why.** The user played the back kick: the turn looks like a flip of pictures (front, back, front), not like a person turning. The goal is a turn that looks smooth and natural, both ways.

**Approaches**
- **The whole body turns (chosen).** New drawings for the angles in between, and arms and legs that move a little at every step. The smoothest, and later turning kicks can reuse it. The most work in `src/art/`.
- Only add three or four fixed pictures between front and back. Less work, but still jumpy, most of all in the slower turn back.

**What the player sees**
- The front foot stays on the mat and the body turns on it. The back foot's heel lifts, its knee comes up, and that leg kicks. The arms swing round, and the head passes through the back of the head guard.
- The turn back is the same turn in reverse, over more steps.
- The strike itself is the approved drawing, unchanged.
- The fast kick after a knee block: the raised foot comes down and becomes the foot the body turns on. It has 12 steps instead of 24, so it looks snappier.

**New drawings**, for each team color: the trunk part-way round (two), the head from behind, and the head from behind with a sliver of cheek. Also the foot seen from the heel. The exact shapes, joint keys and draw order are in `images/source/back-kick-turn.ts`.

**How it is built**
- Only `src/art/` changes, plus the call that draws the fight. No rule, timing, reach, score or level setting changes, so the balance numbers stay as they are.
- The turn has its own joint angles, as seen on the screen, so nothing jumps when the figure passes from the front view to the back view. A smooth curve runs through five keys: guard, half-way round, round with the heel lifting, knee up, strike.
- The narrowing goes away, and with it the special case for a round that ends mid-turn: a fighter stopped there is now a whole figure.

**Not in this change:** other kicks' movements, a turn in the other direction (through the front), the spinning hook kick.

**Checks**
- Tests: no joint jumps from one step to the next, in the normal, fast and missed kick; the front foot stays in place while the body turns; a foot is always on the mat; the kick starts at guard and passes through the approved strike; the figure is never squeezed thin.
- Browser: shots of the turning steps for red and blue, at normal and double sharpness.
- The user plays it.

**As built (2026-12-18).** A pose carries only how far round the body is; the drawings, offsets and draw order follow from that (`src/art/view.ts`), and the path through the turn is in `src/art/turn.ts`. The farthest any foot or hand moves in one step is 32 units in the normal kick and 60 in the fast one (the body kick's foot: 47). In the normal kick the front foot moves at most 1.7 units in a step. The fast kick goes on from the pose on the screen: from the raised knee, or from guard when it is thrown after the knee has come down (`FighterPoses`). The shoe is drawn over the trouser leg from behind too, as everywhere else in the game.

## Addendum: a faster back kick (2026-12-19)

Status: approved by the user on 2026-12-19 (option B). Plan: `docs/superpowers/plans/2026-12-19-faster-back-kick.md`.

**Why.** The user played the back kick and found it too slow.

**What changes.** The wind-up goes from 24 to 18 steps (0.40 s to 0.30 s), the same as the head kick. The whole kick takes 62 steps (was 68), as long as the axe kick. The fast kick after a knee block takes 9 steps to hit (was 12). Recovery, reach, points and the level settings stay.

**Approaches**

| | Before | A: quicker return | B: quicker hit (chosen) |
|---|---|---|---|
| Wind-up / recovery | 24 / 38 | 22 / 26 | 18 / 38 |
| Beginner against Easy, of 40 | 13 | 11 | 9 |
| Sensible player against Easy, Medium, Hard, of 40 | 40, 36, 6 | 40, 36, 9 | 40, 37, 5 |
| New mashing patterns that win | none | none | two, on Easy |

- **A** passes every check, but narrowly (many versions close to it fail), and the hit comes only 0.03 s sooner.
- **B** is the one a player feels on pressing the key.
- Faster still (wind-up 16 or 14) lets mashing beat Medium too. So does 18 with a recovery of 32 or less.

**The accepted gap.** Easy reacts in 24 steps, so it can't see a kick that hits in 18. Walking in and repeating the back kick every 10 or 15 steps wins 6 of 6 matches against Easy, and doesn't beat Medium or Hard. Reaches of 136 and 130, and 16 combinations of Easy's `goodChoice` and `stopHitChance`, didn't close it. The user accepted it; both patterns are in `KNOWN_GAPS` (`balance.test.ts`).

**The turn.** Same path, 1.33 times faster. The kicking foot moves at most 42 units in a step (the body kick's: 47), and 73 in the fast kick. The limits in `turn.test.ts` went up to match.

**Other measurements.** Hitting back after a block is unchanged (0.84 leg, 0.65 arm). As the fast kick after a knee block it lands 79-91% of the time. Using only the back kick wins 40 of 40 against Easy (31 before), 18 against Medium and 2 against Hard (none before).
