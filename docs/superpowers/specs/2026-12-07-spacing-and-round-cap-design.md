# Spacing and round cap (stage 1 tuning): short design

Status: approved by the user on 2026-12-07 (option A).
Changes the stage 1 design (`2026-12-07-tkd-first-playable-design.md`) where it says so; everything else there stands.

## Why

Stage 1 plays like an arcade game: rounds score about 60–160 points, and walking forward while pressing one kick key beats Easy and Medium (the default). The anti-goal is broken: "Button mashing wins. Distance and timing must matter more than pressing fast."

The cause is spacing in the rules, not the computer's tuning:
- Walking forward (2.4) is faster than walking back (2.0), so a fighter who backs away is always caught.
- The mat is short, so the fighter backing away gets pinned at the edge, where every kick lands.

## Goals

- Distance and timing decide who scores, not pressing fast.
- A round can't run away into huge totals.
- The fight keeps flowing: no stop after every point.

## Non-goals

- A referee stop after every point (the user rejected it).
- A 12-point-lead win (the user dropped it).
- New moves, penalties or new art.

## Approaches

- **A. Movement fixes only (chosen by the user):** equal walking speeds, plus a referee break only when the fight is stuck at the edge or in a clinch.
- B. A, plus a longer recovery after a missed kick. Held back; used only if A isn't enough (see "Check").
- C. A, plus blocks that push the attacker back. Held back for the same reason.

## The rules

1. **Equal walking speeds.** Forward and back are both 2.2 world units per step (now 2.4 and 2.0).
2. **Round point cap.** A round ends as soon as either fighter has 60 points or more, or when the clock runs out, whichever comes first.
   - The round goes to the fighter with more points, using the existing tie rules.
   - Example: a hit on the same step takes both to 60 or more.
   - The same "Red wins the round" banner is shown.
3. **Edge and clinch break.** The referee separates the fighters when the fight is stuck:
   - **Pinned:** a fighter has been at the mat edge for 1.5 s (90 steps) in a row, with the opponent within kicking range.
   - **Clinch:** the fighters have been at the minimum gap (chest to chest) for 1.5 s in a row.
   - Neither fighter must be mid-attack or stunned when the break starts.
   - **The break:**
     - Play stops for 0.75 s (45 steps). A short "Break" banner is shown.
     - Both fighters return to their starting positions (red 300, blue 500).
     - Moves in progress are cancelled and no input counts.
     - Points stay as they are.
   - **The clock keeps running during the break.** The stage 1 design says the round clock never stops.

## Where it lives

- All three rules are in `src/logic/` (constants and `match.ts`), so later online play gets them for free.
- The break is a new match phase, like the round-end pause.
- The HUD shows its banner.
- The How to play scoring line adds "A round also ends when a fighter reaches 60 points."

## The computer opponent

It must still work with the new rules: equal speeds, and the break phase where it does nothing. Its decisions may be retuned, but it still sees only what a player sees.

## Check (simulation, before the user plays)

- **Mashing:** every attack key, pressed every 2, 6, 10 or 15 steps, standing or walking, on every level. Each pattern wins at most 1 of 6 matches.
  - This is the full set of patterns that stage 1 had to narrow.
- **Balance:** a sensible player beats Easy at least 8 of 10 times, and Hard 3–15 of 30 times.
- **Report to the user:**
  - average points per round, for the sensible player against each level;
  - how often breaks happen.
- **If A can't pass the mashing check:** stop and come back to the user with B or C, rather than going deeper into tuning.

## Left to the builder

- How the break is drawn (banner text style).
- Retuning the computer opponent.
- Test structure.

## Addendum: rule B (chosen by the user after A, 2026-12-07)

A alone left Easy beatable by walk-in kick rhythms: body kick every 6 or 15 steps, or head kick every 15 steps, while walking forward. The user chose B.

4. **A missed attack leaves you open.**
   - A missed attack is a punch or kick whose strike ends without touching the opponent: not landed, not blocked.
   - It recovers `MISS_RECOVERY` steps longer. The starting value is 12 steps (0.2 s), tuned by measurement between 8 and 24.
   - The recovery pose stretches over the longer time, so the miss is visible.
   - The computer opponent can see a miss, as a player can, and times its counter to the longer opening.

**Check:** the same check as above, with no exceptions: no mashing pattern may win more than 1 of 6 matches on any level.
