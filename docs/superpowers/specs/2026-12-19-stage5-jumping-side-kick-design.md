# Stage 5, jumping side kick: short design

Status: approved by the user on 2026-12-19: the look, the middle jump height and the speed from a moving sample, then the rest, including Hard getting easier.

![The jumping side kick, step by step](images/jumping-side-kick.png)

## Why

Every kick today is thrown from where the fighter stands, so an opponent who hovers out of reach or steps back is hard to hit. The jumping side kick closes that distance. It is the first jumping kick, and it must never be mistaken for the body or push kick.

## What changes for the player

- **↑+V throws the jumping side kick.** V alone stays the push kick.
- **It leaps forward** off the front foot. In the air the chest turns towards us, the rear leg drives straight out and the other leg folds underneath.
- **3 points to the body.** Both blocks stop it.
- **Its risk:** there is no steering or stopping in the air, and a miss ends close to the opponent with a long recovery.

In steps of 1/60 s:

| | Wind-up | Strike | Recovery | Lands from up to | Points |
|---|---|---|---|---|---|
| Body kick | 12 | 6 | 18 | 174 | 2 |
| Back kick | 18 | 6 | 38 | 166 | 4 |
| **Jumping side kick** | **22** | **6** | **46** | **214** | **3** |

- The feet leave the mat after 9 steps. The leap is 50 units and the leg reaches 140.
- The rest of its row: strikeY -50, knockback 40, knockback on a block 12, hit-stun 26, `getsPast` empty. A miss adds the usual 20 steps.
- After a knee block it is a fast kick like the others: 11 steps.

## What changes in the computer

The computer waits about 190 away, inside this kick's range. Without a change, standing still and repeating the kick wins every match against Easy, at every speed tried. So:

- **Wary:** for 4 s (240 steps) after it sees a leap, the computer stays just outside leaping distance. The first leap can surprise it, and repeating it misses.
- **Easy always tries to hit back after a leap,** instead of after 30% of attacks. Other attacks stay at 30%.
- **It uses the kick too,** but rarely on its own (a chance of 0.0025 a step while only a leap reaches). Medium and Hard also use it to answer a spent attack from far away (chance 0.2 and 0.1). Easy doesn't.

No existing level setting changes.

## Approaches

**Stopping repeated leaps**
- **A wary computer (chosen).** It works at all levels, and it is what a real opponent does.
- A slower kick. Still beaten by repeating it at every speed tried, and the user wants quick kicks.
- A computer that always stands farther back. It would take away the kick's job and make every fight more distant.

**The leap**
- **A move can have a `leap` distance (chosen).** The fighter moves forward during the kick. The height is only drawn, so the rules stay flat and simple for online play.
- Real height in the rules, with low kicks passing underneath. More new rules, and harder to balance. It can come with a later jumping kick.

**The leap's length**
- **50 (chosen).** Every check passes.
- 60. It lands more often on Medium and Hard, but some mashing patterns win again once the computer uses the kick.

## How it is built

- **Rules:** one row at the end of `MOVES`, with a new `leap` field. The fighter travels evenly from take-off (0.4 of the wind-up) to the last striking step, and stops when the strike lands or is blocked. No rule names this kick.
- **Range:** `reachesAt` and `RANGE` include the leap. `OUT_OF_RANGE` (where the computer hovers, and when a fighter counts as pinned) leaves leaping moves out, so ordinary fighting distance stays as it is.
- **Computer:** leaping moves are kept out of its ordinary choices. New level settings cover being wary, hitting back after a leap, leaping on its own and leaping as an answer.
- **Drawing:** two new trunk drawings for each team (chest half-way and fully towards us), the poses on smooth curves, the jump's height, a smaller shadow in the air, and straight speed lines behind the body. Shapes, keys and draw order: `images/source/jumping-side-kick.ts`. The sample leaps 60; the game uses 50. The jump's height is 38, the sample's "Middle".
- **Nobody hangs in the air:** a fighter hit in mid-air comes down to the mat over a few steps, and when a round ends during the jump the landing is still drawn.
- **Screens:** How to play (11 cards), the scoring line, the key-hint bar and the practice screen's move name.

## Measured

First in a throwaway copy of the simulation, then again in the real build (2026-12-20), which gave the same wins. "Today" is before this stage; the real build still gave those numbers exactly before the computer knew the kick.

| Wins of 40 | Today | With the kick |
|---|---|---|
| Beginner against Easy (goal 6-15) | 9 | 7 |
| Sensible player against Easy | 40 | 40 |
| Sensible player against Medium (goal 30-38) | 37 | 34 |
| Sensible player against Hard | 5 | 15 |

- **No new mashing pattern wins** on any level. The accepted ones stay accepted.
- **Hard gets easier.** It wins 16 of 30 in the strictest check, which allows no fewer than 15.
- **Well-timed leaps by the player** land about 84% of the time on Easy, 25% on Medium and 6% on Hard.
- **Less of the same from the computer:** body kicks fall to about 63% of its points on Medium and 76% on Hard (over 80% without its leaps as an answer).
- **The knee-block check** stays above its limit of 1.25, narrowly (1.26 in the real build: 0.96 against 0.76).

## Not in this stage

Low kicks passing under a jump, the tornado kick, the jumping head kick, jumping without a kick.

## Checks

- Tests: the leap's distance and where it stops, the range, both blocks, the fast version, every balance and mashing check with the new kick added, no joint jumping between steps, never below the mat, the heel on the protector, landing after a hit or a round end in mid-air.
- Browser: the steps of the kick for red and blue, How to play, the key-hint bar, practice.
- The user plays it.
