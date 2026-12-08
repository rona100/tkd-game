# Easier Easy: short design

Status: approved by the user on 2026-12-08 (option A).
Changes only the Easy level's numbers in `src/logic/ai.ts`. Medium and Hard stay as they are.

## Why

The user can't get close against Easy. The balance tests didn't show it: their "sensible" player reacts in 0.2 s every time, keeps exact distance and kicks back after every missed attack. That is stronger than a new player.

A new simulated player, the "beginner", shows the problem. It reacts in about 0.3 s, blocks a third of the attacks it sees, kicks back after a spent attack 40% of the time, and sometimes kicks from too far away. Before this change it lost all 40 matches against Easy, about 22 points to 59 per round.

## What we found

- Easy mostly scores by kicking back after a miss (about half its points against the beginner). It reacted almost as fast as Hard (16 steps against 12) and kicked back after 80% of misses, as often as Hard.
- Every change that lets the beginner compete also lets some button mashing win. A beginner, like a masher, throws many kicks that miss.
- Spotting non-stop attacking and punishing only that didn't help. Slower reactions themselves let a masher in: the computer sees each new kick too late and walks into it.
- Standing closer to the player helped the beginner score, but let more mashers win than slower reactions did.

## Goals

- A new player gets close matches on Easy and wins some.
- Easy is still not a walkover for a new player.
- The levels still get harder in order.

## Non-goals

- Medium and Hard. Medium still beats the beginner 40 to 0; the user may look at it later.
- New AI behaviour or code. This changes numbers only.

## Anti-goal, relaxed for Easy only

"Button mashing wins": on Easy, three patterns of walking in and kicking slowly now win some matches. The user accepted them. They are listed in `KNOWN_GAPS` in `src/logic/balance.test.ts`, so any other pattern that starts winning still fails the test.

## Approaches (beginner's wins out of 40 against Easy, seeds 101–140)

| | Reactions / kicks back after a miss | Beginner wins | Points per round (beginner–Easy) | Mashing that beats Easy |
|---|---|---|---|---|
| Before | 16 steps / 80% | 0 | 22–59 | 1 pattern |
| **A. Middle (chosen)** | 24 steps / 30% | 8 | 28–35 | 3 patterns |
| B. Soft | 26 steps / 25% | 18 | 29–30 | 5 patterns |

The user picked A over B (my recommendation was B): Easy stays a bit tougher, and fewer mashing patterns win.

## The change

- `LEVELS.easy`: `reactionFrames` 16 → 24, `punishChance` 0.8 → 0.3.
- `sim.ts`: add the `beginner` player.
- `balance.test.ts`: the beginner wins 6–15 of 40 against Easy; Easy's known mashing gaps gain "head every 15 walking" and "body every 15 walking".
- `report.test.ts`: print the beginner's wins against each level.

## Check

- The beginner wins 8 of 40 against Easy and 0 against Medium and Hard.
- The sensible player wins 40 of 40 against Easy (was 32), 24 against Medium and 11 against Hard (unchanged).
- The user plays Easy and says whether they can now compete.
