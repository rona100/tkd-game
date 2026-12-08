# Stage 2, leg block: short design

Status: approved by the user on 2026-12-08.
Adds to the stage 1 design (`2026-12-07-tkd-first-playable-design.md`) and the spacing rules (`2026-12-07-spacing-and-round-cap-design.md`). Everything there stands unless this document says otherwise.

## Why

Defense today is one move: hold ↓ and the arm block stops everything, head kicks included. The leg block adds a second defense that covers less but lets you hit back faster. Reading the attack and timing the counter should pay off, not holding a key. It is also how a check works in real sparring: the front knee comes up against a body kick, and you kick right off it.

## Change to the roadmap

- Stage 2 was "leg block and hand push". The user cut it to **the leg block only** (2026-12-08).
- The hand push adds little: the push kick already shoves the opponent back, even through a block, and the referee break already ends clinches. Revisit it only if clinches feel bad in play.
- `AGENTS.md` (Decisions: Stages) is updated to match.

## Goals

- A second defense with a clear trade-off against the arm block: less cover, but a faster counter.
- Guessing right and countering beats both holding a block and pressing keys fast.

## Non-goals

- The hand push (see above).
- Changes to the arm block's rules.
- New art beyond the knee-up pose.

## Anti-goals (a failure even if it works)

- Tapping Space and then a kick becomes a faster kick that anyone can mash.
- The leg block is never worth using, because the arm block's counter is just as good.

## Approaches

- **A blocks table, like the moves table (chosen by the user).**
  - Each block is one row: which areas it covers, held or tapped, how long it lasts, and whether it earns a fast counter.
  - `Input.block` becomes one value, `'arm' | 'leg' | null`, instead of a boolean.
  - Rules code never names a specific block. The arm block moves onto the table too.
- **A separate leg-block switch beside the arm block.** The least work now, but it's a named special case in the rules code, and the two switches could both be on at once. Not chosen.
- **The leg block as a row in the moves table.** Ruled out: attacks carry hit detection, a miss penalty and scoring, so the rules would need exceptions to skip all of it.

## The rules

1. **Starting it (the user chose a single tap and Space):**
   - Space lifts the front knee for a fixed time, `LEG_BLOCK_FRAMES`. It starts at 24 steps (0.4 s) and is tuned between 18 and 30.
   - Holding Space does nothing more: a tap starts one leg block.
   - It can start whenever an attack could start: from standing, walking or the arm block. It can't start during your own attack or while stunned.
   - If ↓ is held and Space is tapped on the same step, the arm block wins and the tap is ignored.
   - While the knee is up you can't step, block with the arms or attack. The one exception is the counter below.
   - When the time is up, the fighter goes back to guard, or to the arm block if ↓ is held.
2. **What it stops:**
   - It covers the body area: the punch, the body kick and the push kick.
   - A head kick goes over it and scores as usual. That is the risk of guessing wrong.
   - A blocked attack has the same effect as against the arm block: it scores nothing, the defender slides back by `blockKnockback` (so a blocked push kick still pushes), and the attacker is not counted as missing.
   - A leg block that stops nothing has no extra penalty. Its 0.4 s on one leg already leaves you open to a head kick.
3. **The counter (the user chose: only after the block stops an attack):**
   - Once the leg block has stopped an attack, the fighter has earned one fast kick.
   - A kick started while the knee is still up, or up to `COUNTER_WINDOW` steps after it comes down, has its wind-up cut. Starting values: 15 steps (0.25 s), and the wind-up multiplied by 0.5 and rounded up. For example, the body kick goes from 12 steps to 6.
   - Starting the kick while the knee is up ends the leg block at once.
   - Only kicks count, not the punch. Each row of the moves table says whether the move is a kick (a new field), so the rules never name a move.
   - One fast kick per successful leg block. The window ends when it's used, or when it runs out.
   - The fast kick is otherwise normal: same reach, active time, recovery, points and miss penalty.
4. **Being hit:** a hit cancels the leg block and any earned counter, the same as it cancels any other action.

## Where it lives

- The blocks table, the new constants and the counter state on `FighterState` live in `src/logic/`, so online play later gets them for free.
- `Input.block: 'arm' | 'leg' | null` is the only change to the input shape. The keyboard, the computer and a future network peer all produce it.
- Keys: ↓ held gives `'arm'`. A Space press since the last step gives `'leg'`.
- Space also confirms menu buttons. A Space press during the fight must not click a button on the result screen when the match ends.

## The computer opponent

- It uses the leg block too, with a new per-level chance. It uses it only against a visible body attack, never against a head kick it can see coming.
- When its leg block works, it throws the fast counter, with a kick that reaches.
- When it sees the player's knee up, it may throw a head kick, mostly on Hard.
- It still sees only what a player could see. A raised knee is visible, and so is whether it stopped a kick.

### Addendum: anticipation (chosen by the user, 2026-12-08)

- **Why:** while building, it turned out the computer's leg block almost never stopped anything. Its reaction time (12–16 steps) is at least a body kick's wind-up (12 steps), so by the time it sees a kick, the kick has landed. In 40 simulated matches it raised the knee about 250 times and stopped nothing. A person uses the leg block by anticipating, not reacting.
- **The rule:**
  - When the computer sees the opponent step toward it and come into range of an attack the leg block covers, it may lift the knee before any attack starts.
  - It rolls once per approach, with a new per-level chance. Starting values: easy 0.1, medium 0.2, hard 0.3, tuned by measurement.
  - A new roll needs the opponent to leave that range and come back.
  - It still acts only on what it saw, delayed by its reaction time. It never sees the opponent's input.
- **The risk stays:** a raised knee is visible, and a head kick goes over it.
- This changes "It uses it only against a visible body attack" above: it also uses it against an opponent it sees stepping in.
- **Check:** the report adds how often the computer's leg block, anticipated or not, stops an attack and lands the counter. The balance and mashing checks are unchanged.

## Screens

- A knee-up pose (`MOVE_POSES` and `POSES`, in the existing style).
- The fast kick may look the same as a normal kick, just quicker.
- Key hints: add "Space leg block".
- How to play: one line for the leg block, saying it stops body attacks but not head kicks, and that once it stops one, your next kick comes out faster.

## Check (simulation, before the user plays)

- **Mashing:** the same patterns as now, plus Space alone, and Space followed by each kick. Every rhythm (2, 6, 10, 15 steps), standing and walking, on every level. No new pattern may win more than 1 of 6 matches. The two patterns the user already accepted (`KNOWN_GAPS` in `balance.test.ts`) stay as they are.
- **Balance:** the same targets as now. A sensible player beats Easy at least 8 of 10 times, and Hard 3 to 15 of 30 times.
- **Leg block against arm block:** measure how often a counter lands right after each kind of block. The leg block's counter must land clearly more often: at least 1.5 times as often. If it doesn't, tune the wind-up cut (between 0.3 and 0.6) and `COUNTER_WINDOW`; don't change the design.
  - **How it is measured (Claude's call, 2026-12-08):**
    - The attacker throws a punch, body kick or push kick at every distance where it reaches, then holds the arm block as soon as it can.
    - The defender blocks it, then throws its best kick 13 steps (about 0.2 s, a player's reaction) after the block. That's the same delay as the simulated sensible player.
    - With instant reactions the comparison means nothing: the arm block's counter already lands 83% of the time.
    - Measured before the build: the arm block's counter lands 18% of the time at 13 steps. A counter with half the wind-up lands 57%.
- **Report to the user:**
  - the counter rates for both blocks;
  - how often each level uses the leg block and lands the counter;
  - points per round against each level, compared with before.

## Left to the builder

- Exact timings within the ranges above.
- Names of the blocks table and its fields, and of the "is a kick" field.
- The knee-up pose and its ease in and out.
- The computer's new per-level numbers.
- Test structure.
