# Practice screen: short design

Status: approved by the user (2026-12-11).
A new screen. The fight, its rules and the computer don't change.

## Why

The user wants to practise the kicks alone and see the name of each one as it is thrown. With stage 3 there are seven attacks and two blocks, and some (↑ + a key) are new. A practice screen lets a player learn the keys, see what each move looks like, and see what lands, without a clock or an opponent hitting back. It also answers the user's question of what the new kicks are worth: their reach, and the axe kick over the arm block.

## Goals

- From the title screen, **Practice** opens a mat with the player (red) and a still training dummy (blue).
- Every move and block the player makes is named on screen as it starts.
- Kicks that land on the dummy show "+N", as in a fight.
- The dummy can stand, hold the arm block, or keep its knee up, so the player can see what gets past each block.

## Non-goals

- No clock, rounds, score total, referee or result screen.
- The dummy never attacks or moves on its own.
- No changes to the fight screen, the rules or the computer.
- No lessons or step-by-step tutorial.

## Approaches (the user chose A, 2026-12-11)

- **A. A new Practice screen of its own (chosen).** It reuses the one-step rule (`fightStep`), the puppets, effects, "+N" and BLOCK pop-ups, key hints and the pause menu. New: a few pure helpers (dummy input, sending the fighters back to their start spots, move names) and the screen.
- B. The fight screen with a practice switch. Not chosen: "unless practising" in many places of a working screen.
- C. A fourth computer level that does nothing. Not chosen: the clock, rounds and referee would still run.

## Design

### Screen

```
            PRACTICE                          Esc: menu
                    Front kick        ← name of what you just did
                                +2    ← when it lands on the dummy
        (you, red)        (dummy, blue)
   ──────────────── mat ────────────────
   Dummy: standing  (D to change)
   ← → move · ↓ arm block · Space leg block · Z punch · …   (key-hint bar, as in a fight)
```

- The same mat and puppets as a fight; red starts on the left, the dummy on the right, at the fight's start spots.
- Title "PRACTICE" at the top, where the scoreboard is in a fight.
- **The name** of each move or block appears large above the fighters when it starts, then fades (about 1 s). A new one replaces the old one. Names: Punch, Body kick, Head kick, Push kick, Front kick, Side kick, Axe kick, Arm block, Leg block (the same words as How to play).
- The "+N" pop-up, the impact star, the grey spark and BLOCK work as in a fight.
- The key-hint bar shows as in a fight (and follows the pause menu's on/off setting).

### The dummy

- **D** cycles the dummy: standing → holding the arm block → knee up → standing. A line above the hint bar shows the mode: "Dummy: standing / arm block / knee up  (D to change)".
- Knee up: the dummy lifts the leg block again each time it comes down, so the knee stays up apart from a moment between lifts.
- A hit knocks the dummy back and stuns it, as in a fight.
- When the dummy has been pushed to the mat's edge and stands there, both fighters go back to their start spots (like after a referee's break).

### Getting in and out

- Title screen: a third button, **Practice**, under Start and How to play. Practice doesn't use the level setting.
- Esc opens the usual pause menu (Resume, Controls, Key hints, Quit to title). Leaving the window pauses too, as in a fight.

### Where the code goes

- `src/logic/practice.ts` (no Phaser): the dummy's input for each mode, the next mode, and the "back to the start spots" check. Unit-tested.
- Move and block names: one table in `src/ui/copy.ts`, used by the practice screen; a test checks every move and block has a name.
- `src/scenes/PracticeScene.ts`: the screen.
- The pause menu learns which screen it paused (Fight or Practice), so Resume and Quit work for both.

## Checks

- Unit tests: the dummy's input in each mode; D's cycle; the reset at the edge; every `MoveId` and `BlockId` has a name.
- A browser check: open Practice from the title, throw each move, screenshot the name and a landed "+N"; switch the dummy to the arm block and screenshot an axe kick scoring through it; Esc opens the pause menu and Resume returns to practice.

## Left to the builder

- Sizes, colours and fade times, in the style of the fight's pop-ups.
- The exact layout of the title button and the dummy line.
