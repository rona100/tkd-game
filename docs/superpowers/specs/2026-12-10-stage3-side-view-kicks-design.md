# Stage 3, side-view kicks: design

Status: approved by the user on 2026-12-10. Questions from the builder check answered by the user on 2026-12-10. The addendum at the end records what changed while building (2026-12-11).
Adds to the stage 1 design (`2026-12-07-tkd-first-playable-design.md`), the spacing rules (`2026-12-07-spacing-and-round-cap-design.md`) and stage 2 (`2026-12-08-leg-block-design.md`). Everything there stands unless this document says otherwise.

## Why

Today there are three kicks: body, head and push. Stage 3 adds kicks from the same side view. Each new kick must do something the current ones can't, so it changes what a player chooses, not only how the fighter looks:

- **Front kick (ap chagi):** the fastest kick. Short reach, to the body. Hard to react to; good for getting in first or hitting back quickly.
- **Side kick (yeop chagi):** the longest reach, slower, to the body, pushes hard. Scores from where nothing else reaches.
- **Axe kick (naeryeo chagi):** a head kick that comes down from above, so it gets past the arm block. The answer to a fighter who holds ↓.

## Change to the roadmap

- The stage 1 design listed five stage 3 kicks. The user chose three (2026-12-10): **front, side and axe**.
- The **hook kick** and **crescent kick** are left out: from the side they look and play almost like the head kick and the axe kick. They may come back later if the game feels short of kicks.
- `AGENTS.md` (Decisions: Stages) is updated to match.

## Goals

- Each new kick has a situation where it is the best choice:
  - front kick: the fastest kick (shortest wind-up of any kick);
  - side kick: reaches farther than any other move;
  - axe kick: scores through a held arm block.
- The computer uses all three, at every level, including the axe kick against a raised arm block, and it doesn't stand in an arm block against an axe kick.
- The levels feel as they do now: the existing balance tests still pass.

## Non-goals

- The hook and crescent kicks (above). Turning and jumping kicks (stages 4 and 5).
- New blocks, or changes to the arm and leg blocks' own rows.
- New points: a body kick is still 2, a head kick 3 (bonus points are for stage 4's turning kicks).
- Changing the simulated players beyond one thing: the `sensible` player learns to step back from an axe kick instead of holding the arm block (see Balance). The `beginner` stays as it is: a beginner really would get caught by it.

## Anti-goals (a failure even if it works)

- Mashing a new kick wins (for example ↑ + X every few steps).
- One new kick replaces the old ones: for example a front kick so fast and safe that the body kick is never worth it.
- The arm block becomes useless, or the computer throws axe kicks all the time.

## Approaches (rule change: the axe kick gets past the arm block)

- **A. The move says which blocks it gets past (chosen by the user, 2026-12-10).**
  - `MoveDef` gains `getsPast: BlockId[]` (empty for every other move; `['arm']` for the axe kick).
  - One rules function, `stops(block, move)`: the block covers the move's target area and the move doesn't get past it. The scoring rules (`match.ts`) and the computer (`ai.ts`) both use it, so they can't disagree.
- B. The block lists the moves it misses (`misses: ['axe']` on the arm block). Works, but the blocks table would name specific kicks, and each new kick must be checked against every block. Not chosen.
- C. A new target area "from above" that the arm block doesn't cover. Scoring, hurt boxes and points all hang off areas, so it changes much more, and the axe kick stops being a head kick. Not chosen.

## Design

### Controls (decided with the user)

| Keys | Move |
|---|---|
| ↑ + X | Front kick |
| ↑ + V | Side kick |
| ↑ + C | Axe kick |

- ↑ is held, like ← → and ↓. The kick key is a press, as now. The step that uses a kick press reads whether ↑ is held then.
- ↑ + Z is still a punch (no new hand move). ↑ alone does nothing.
- The current keys don't change: X body kick, C head kick, V push kick.
- `Input` keeps its shape (`attack: MoveId | null`): the keyboard turns ↑ + X into `attack: 'front'`. The computer and a future network peer send the new ids the same way.

### Moves (starting numbers, tuned by the balance tests)

Move ids: `front`, `sideKick`, `axe` (`sideKick`, so it doesn't read like the `Side` type).

| | Wind-up | Active | Recovery | Reach | Height (strikeY) | Target | Points | Knockback (hit / blocked) | Hit-stun | Gets past |
|---|---|---|---|---|---|---|---|---|---|---|
| Body kick (now) | 12 | 6 | 18 | 150 | −35 | body | 2 | 28 / 8 | 20 | – |
| **Front kick** | 8 | 5 | 16 | 125 | −35 | body | 2 | 20 / 6 | 18 | – |
| **Side kick** | 16 | 6 | 24 | 175 | −35 | body | 2 | 50 / 30 | 22 | – |
| **Axe kick** | 20 | 6 | 28 | 130 | −100 | head | 3 | 20 / – | 26 | arm |

- All three are kicks (`kick: true`), so each can be the fast counter after a leg block.
- The leg block stops the front and side kicks (body); the axe kick goes over it (head), like the head kick.
- The front kick's wind-up stays above the punch's (6), so the punch is still the fastest move.
- The axe kick is the slowest move to come out, so a player who sees it coming can step back; it is meant to punish standing in a block, not to replace the head kick.

### The edge of kicking range moves out

`OUT_OF_RANGE` is "just past the farthest reach of any move", so the side kick pushes it out by about 25 units. Two things follow it:
- the computer's hovering distance (`TARGET_MIN`/`TARGET_MAX` in `ai.ts`) moves out with it: the computer waits farther away, out of side-kick range;
- the referee's "pinned at the edge" check (`match.ts`) uses it too.

That is intended (the side kick is a real long-range threat), but it changes the spacing every level plays at. The balance tests are the check (see "If the balance tests fail").

### The computer

- It picks from all moves that reach, as today, so the new kicks join its choices.
- **Stepping in on its own (builder's call, 2026-12-10):** today it picks a move that reaches from just inside the edge of kicking range (`OUT_OF_RANGE - 20`). With the side kick that distance is about 180, where only the side kick reaches, so it would always pick the side kick. Instead it picks from every move, then walks in until that move reaches (as the approach already does with `stepsToReach`). Its hovering distance stays tied to `OUT_OF_RANGE` (out of side-kick reach). Stop-hits from that distance can only be side kicks; that is the side kick's job.
- Wherever it asks "does this block stop that move?", it uses `stops()`:
  - answering a raised block: it throws a move the block doesn't stop, so against a held arm block it may throw the axe kick;
  - seeing an attack coming: if no block it can use stops it (the axe kick against the arm block), it steps back instead of blocking. Pinned at the edge, it blocks as now (and the axe kick gets through: accepted);
  - the leg block's list of moves it covers (`LEG_COVERED`).
- **The axe kick against a raised arm block (builder's call, 2026-12-10):** a new per-level chance in `LevelParams`, `axeAnswerChance`, rolled once per arm block it sees raised, with a low start (about 0.2 Easy, 0.3 Medium, 0.4 Hard). It is not `kneeHeadChance`, which stays the leg-block answer: reusing it would make the computer axe-kick most arm blocks.
- The existing level settings (reaction times and the other `LevelParams` values) don't change; see "If the balance tests fail".

### Drawing

- Three new poses in `POSES` and three rows in `MOVE_POSES`, in the existing comic-ink style, from the side:
  - front kick: knee up, then the leg snaps straight forward at body height, foot pulled back (ball of the foot);
  - side kick: body leans back and turns side-on, leg straight out at body height, heel first;
  - axe kick: leg swings up straight above the head, then comes down at head height (the strike pose is on the way down).
- Speed lines on all three.
- The builder shows the user screenshots of the three poses before the pull request.

### Help on screen

- Key-hint bar: add `↑+X front kick · ↑+C axe kick · ↑+V side kick`. If the bar no longer fits one line at its size, it may use two lines.
- How to play: three new rows (keys, name, pose picture), a tip: "The axe kick comes down over the arm block. The side kick reaches farthest; the front kick is fastest."
- Points copy is unchanged (body kick 2, head kick 3).

## Checks

- Unit tests:
  - `stops()`: the arm block stops body, head, push, front and side kicks and punches, not the axe kick; the leg block stops body-target moves only.
  - In a match: an axe kick into a held arm block scores 3; a front or side kick into a leg block is blocked and earns the fast counter.
  - The goals as table facts: the front kick has the shortest wind-up of all kicks; the side kick has the farthest `RANGE` of all moves; the punch is still the fastest move.
  - The keyboard: ↑ + X / V / C give `front` / `sideKick` / `axe`; X / V / C without ↑ are unchanged; ↑ + Z is a punch.
  - Every move has poses (existing test), and the How to play rows cover every move key.
  - The computer: against a held arm block in reach it can answer with the axe kick; seeing an axe kick coming (not pinned), it steps back rather than holding the arm block.
- The simulated `sensible` player (`sim.ts`) steps back from an axe kick it sees coming instead of holding the arm block (decided by the user, 2026-12-10). A real player learns this fast; without it the level tests would measure the simulated player's blind spot, not the levels. The `beginner` is unchanged.
- Balance (`balance.test.ts`):
  - The mashing patterns include the three new kicks (`ATTACKS`, `KICKS`), at every rhythm, walking and standing, with and without the leg block. No new pattern may win more than 1 of 6. A new gap is reported to the user, not added to `KNOWN_GAPS` without their OK.
  - The existing level tests still pass: sensible player vs Easy, beginner vs Easy (6–15 of 40), sensible vs Medium (30–38 of 40), Hard, and the order of the levels.
  - The report (`REPORT=1`) shows how often each kick scores for the computer, per level, so a kick that takes over shows up. Numbers go to the user.
- **If the balance tests fail (decided by the user, 2026-12-10):** the builder may change only the new kicks' numbers in the moves table and the computer's new axe-kick chance (`axeAnswerChance`), tuning by simulation. The level settings the user chose (Easy reacts in 24 steps, Medium in 16, and the other `LevelParams` values) are not changed without asking the user first. If the tests can't pass with those knobs, the builder stops and reports the numbers.
- Browser check: a script that throws each new kick against a still opponent (`?ai=off`) and takes screenshots of each strike pose.

## Left to the builder

- The exact numbers in the moves table and the `axeAnswerChance` values, within the goals and anti-goals; any change from the starting numbers is reported with the balance results.
- The pose angles.
- How the key-hint bar fits the longer text.
- The order of the work (one kick at a time is suggested: front, side, then axe with `getsPast`).

## Addendum: what changed while building (2026-12-11)

Tuning only the new kicks' numbers could not meet the balance targets, so the builder stopped and asked twice.

- **The user chose option A (2026-12-11): retune the level settings too**, with the same targets; reaction times stay as they are. Final changes: Easy `goodChoice` 0.6 → 0.4 and `stopHitChance` 0.12 → 0.06; Hard `attackChance` 0.07 → 0.03. Medium is unchanged.
- **The counter check (stage 2):**
  - its simulated attacker now steps back from a kick its arm block doesn't stop (the axe kick), like the sensible player (user's OK, 2026-12-11);
  - its bar is 1.3 instead of 1.5 (user's choice, 2026-12-11). The faster and longer kicks make hitting back easier after any block. Keeping 1.5 meant either a front kick no faster than the body kick, or accepting "walk in + front kick" as a mashing gap on Easy.
- **Final kick numbers** (windup/active/recovery, reach, knockback hit/blocked):
  - front kick 10/5/22, reach 125, 20/24;
  - side kick 20/6/24, reach 175, 60/50;
  - axe kick 28/6/28, reach 130, 20/6.
- **The computer:**
  - Stepping in on its own, it picks any move, as planned.
  - It also doesn't stop-hit while walking in with a chosen move. Without this, its first attack was a side kick 80% of the time.
- **Results** (sensible player's wins; the beginner's against Easy):
  - Easy: sensible 40/40; beginner 8/40 (was 8 before stage 3).
  - Medium: 36/40 (was 35).
  - Hard: 11/40 (was 11).
  - Counter check: 0.85 leg, 0.65 arm.
  - No mashing pattern with a new kick wins.
- **The side kick is 55–75% of the computer's points.** Most come from its stop-hits and punishes, where at distances 175–199 only the side kick reaches. Against the anti-goal "one new kick replaces the old ones", the user accepted this for now (2026-12-11) and will judge it by playing. If it feels repetitive, the fix is: in stop-hits and punishes, prefer another kick that reaches after a short step.

## Addendum 2 (2026-12-18): the front and side kicks are removed for now

The user couldn't tell them from the body and push kicks. The axe kick stays. See `2026-12-18-remove-front-side-kicks-design.md`.
