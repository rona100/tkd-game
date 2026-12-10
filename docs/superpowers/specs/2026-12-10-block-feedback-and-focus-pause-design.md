# Block feedback and pause on focus loss: short design

Status: approved by the user on 2026-12-10.
Two small fixes in one pull request. Both were under "Known small issues". The rules (`src/logic/`) don't change.

## Why

- **Block feedback.** The user played with the leg block and found it OK. But nothing shows when a block stops an attack or when the fast kick is ready, so a player can't learn the leg block. The rules already report each stopped attack (the `blocked` event) and count down the fast kick (`FighterState.counter`); the fight screen ignores both.
- **Focus loss.** Switching to another window leaves the fight running, so the player loses points while away.

## Goals

- A player sees at once that a block stopped an attack, whose block it was, and when the fast kick is ready and for how long.
- Leaving the window during a fight pauses it.

## Non-goals

- No rule changes: block timings, the counter window and the computer stay as they are.
- No changes to the puppet art (no glow or color change on the fighter).
- The other known small issues (for example the round banner showing through the pause overlay).

## Approaches

- **Chosen: pop-ups at the fighters.** Text and a spark where the player is already looking, in the style of the "+N" score pop-ups.
- A marker in the bottom bar or by the scoreboard: too far from the action to notice mid-fight.
- A glow or color change on the fighter: needs puppet art changes, more work for the same information.
- For focus loss there is one sensible way: open the same pause menu that Esc opens.

## Design

### Block feedback (both fighters)

- When any block (arm or leg) stops an attack:
  - a grey spark at the point where the attack met the block (the event's x, y), in the impact star's style; scores keep their yellow star.
  - the word **BLOCK** rises and fades above the blocker, in the blocker's color, like the "+N" pop-up.
  - The blocker is the side opposite the event's `side` (the event names the attacker).
- While the fast kick is ready (`counter > 0`, up to about 0.65 s): **FAST KICK!** blinks just above the blocker's head, following them. It goes away when they kick (the rules clear `counter`) or the window ends.
- Shown for the computer too, so the player sees when the computer blocked them and has a fast kick coming.
- BLOCK starts higher than FAST KICK! so the two don't overlap.

### Pause on focus loss

- When the browser window loses focus or the tab is hidden during a fight, open the pause menu exactly as Esc does.
- The game stays paused until the player picks Resume (no automatic resume when focus returns).
- Nothing happens if the fight is already paused or the match is over (the same check Esc uses).
- Esc and focus loss share one pause function in `FightScene`; the window listeners are removed when the fight scene shuts down.

## Left to the builder

- Exact sizes, colors, blink rate and fade times, matching the existing pop-ups.
- Pure, unit-tested helpers go in `src/ui/hud.ts` (for example the FAST KICK! visibility and the blocker's side); Phaser drawing goes in `hudView.ts` and `art/effects.ts`.
- Check the look in a real browser with `scripts/check.mjs` and screenshots.
