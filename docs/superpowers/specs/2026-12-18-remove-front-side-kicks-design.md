# Remove the front and side kicks for now: short design

Status: the removal was asked for by the user on 2026-12-18. The level settings below are the builder's measured proposal.

## Why

The user played stage 3 and couldn't tell the body kick from the front kick, or the push kick from the side kick. All four were drawn as a straight leg at belly height with the same raised knee and the same speed lines. The front kick was also only 0.03 s faster than the body kick, with a shorter reach, so it had no real job.

## What changes

- The front kick (↑+X) and side kick (↑+V) are gone: moves, poses, keys, How to play, key hints, practice names, checks.
- ↑+X is a plain body kick and ↑+V a plain push kick: ↑ only changes C (the axe kick, which stays).
- The edge of kicking range (`OUT_OF_RANGE`) moves in by about 25 units, because the body kick (reach 150) is now the longest. The computer hovers closer.
- The key-hint bar is one line again, and How to play shows its 9 cards as 5 + 4.

## Approaches

- **Remove them from the code (chosen).** Each kick was a few table rows; this document and the git history keep the numbers.
- Hide them behind a switch. Leaves unused moves that the computer, the tests and the balance would all have to step around. Not chosen.

## Level settings

Removing the side kick made Easy too easy (the beginner won 21 of 40; the test wants 6-15), put Medium at the top of its range and made Hard harder. Retuned by simulation, reaction times unchanged:

| Level | Setting | Before | Now |
|---|---|---|---|
| Easy | `goodChoice` | 0.4 | 0.7 |
| Easy | `stopHitChance` | 0.06 | 0.09 |
| Medium | `attackChance` | 0.035 | 0.025 |
| Hard | `attackChance` | 0.03 | 0.04 |

| Wins of 40 | With the kicks | Removed, old settings | Removed, new settings |
|---|---|---|---|
| Beginner against Easy | 8 | 21 | 14 |
| Sensible player against Easy | 40 | 40 | 40 |
| Sensible player against Medium | 36 | 38 | 35 |
| Sensible player against Hard | 11 | 5 | 10 |

No new mashing pattern wins. Going back to the settings from before stage 3 was measured too (Easy 0.6 / 0.12, Hard 0.07): walk-in axe-kick mashing then won 3 of 6 against Easy, and the sensible player won 36 of 40 against Hard.

## Known effects

- **The body kick is now most of the computer's points** (75% on Easy, over 90% on Medium and Hard). The side kick had that place before (55-75%).
- **The knee is hard to use by reacting.** The side kick was the only body attack slow enough to see and then stop. A simulated player with 0.2 s reactions stopped 12.8 attacks a match with the knee on Medium; now 0.1. The knee works only by anticipating, as in stage 2.
- The counter check is 0.79 (leg) against 0.53 (arm). Its bar stays at 1.3.

## Side task, at the end: bring them back, clearly different

- Each of the four kicks gets its own shape, wind-up, body position and speed lines. Sample drawings go to the user first.
  - Body kick (roundhouse): swings around from the side, hits with the top of the foot.
  - Front kick: snaps straight up and forward, hits with the ball of the foot.
  - Push kick: knee high, then the sole shoves.
  - Side kick: body turned sideways, hips over, heel drives out in a line.
- The front kick needs a job of its own (not just more reach: that made ↑+X mashing win, see `2026-12-11-stage3-kick-tuning-design.md`), or it stays out.
- The numbers they had: front kick 10/5/22, reach 125, strikeY -35, knockback 20/24, hit-stun 18; side kick 20/6/24, reach 175, strikeY -35, knockback 60/50, hit-stun 22. Both 2 points to the body. Poses: `POSES.front` and `POSES.sideKick` in `src/art/poses.ts` before this change.
