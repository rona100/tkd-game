# Stage 3 kick tuning: short design

Status: approved by the user (2026-12-11).
Changes the numbers of the three stage 3 kicks and adds one habit to the computer. No new moves, keys or screens.

## Why

The user asked whether the stage 3 kicks (front, side, axe) are worth using against the computer or a real opponent. A measurement (2026-12-11, simulated players over 40 matches per level) said no:

- Used as the only kick, each one loses to the old body kick at every level above Easy. The axe kick lands 10% of the time on Medium.
- Used in its own situation, none helps either:
  - **Front kick as the counter after a knee block:** almost never thrown. After the knee stops a kick the fighters are a little apart, and the front kick (reach 125) no longer reaches; the body kick (150) does.
  - **Side kick to punish from far:** lands 78% on Easy, but 39% on Medium and 26% on Hard (Hard wins drop from 11 to 5 of 40). Its 0.33 s wind-up gives the computer time to recover or step away.
  - **Axe kick against a held arm block:** never thrown. The computer raises its arm block only while the player is attacking, so the player is never free to throw the axe kick at it.

The goal: each new kick gets a situation where a player would choose it over the old kicks, against the computer now and against real players later.

## Goals

- **Front kick: the counter after a knee block.** Longer reach, so it reaches where the body kick does after a knee block. Being the fastest kick, it should then be the best counter.
- **Side kick: punish from far, on Medium too.** A slightly faster wind-up.
- **Axe kick: beat a fighter who holds the arm block.** A slightly faster wind-up, always clearly slower than the head kick.
- **The computer sometimes "holds its guard":** close in, while the player isn't attacking, it sometimes raises the arm block and holds it, like a cautious fighter. This gives the axe kick a target and teaches the habit a player needs online ("arms up → axe kick").
- The kick measurement becomes part of the balance report (`REPORT=1`), so before and after can be compared.

## Non-goals

- No new moves, keys, blocks or screens.
- The blocks don't change: the arm block stops everything but the axe kick; the knee stops body attacks. The knee does not stop the axe kick (the user: a knee lift can't stop a kick coming down on the head). The answers to the axe kick stay stepping back, or hitting first during its wind-up.
- Points don't change.
- The old kicks (punch, body, head, push) don't change.

## Anti-goals (a failure even if the numbers move)

- **A new kick makes an old one pointless.** The front kick must not simply replace the body kick, and the axe kick must not replace the head kick: the axe kick's wind-up stays clearly longer than the head kick's (0.30 s).
- **The computer becomes a turtle.** Holding its guard is rare on Easy and never most of what it does.
- **The levels leave their ranges** (the existing balance tests below).

## Approaches (the user chose A, 2026-12-11)

The kick changes are only numbers in `MOVES` (`logic/moves.ts`). The choice was how the computer comes to hold its guard:

- **A. A new "hold guard" habit (chosen).** When close, free, and the player isn't attacking, it sometimes raises the arm block and holds it for a while. How often is a new per-level setting next to the others in `LEVELS` (`logic/ai.ts`). If it sees an axe kick coming it drops the guard and steps back, as it does today. Easy to tune per level, and it looks like a cautious real fighter.
- B. Keep the arm block up a little longer after blocking. Smaller, but the axe kick's moment would only come right after the player's own blocked attack, while they are still recovering, so it rarely fits. Not chosen.

## Design

### The kicks

| Kick | Today | Change | Chosen by measurement within |
|---|---|---|---|
| Front kick (↑+X) | reach 125 | more reach | 135–150; the shortest that makes the knee counter work |
| Side kick (↑+V) | wind-up 20 steps (0.33 s) | faster wind-up | 15–18 steps |
| Axe kick (↑+C) | wind-up 28 steps (0.47 s) | faster wind-up | 22–26 steps (0.37–0.43 s); the head kick is 18 |

Everything else in their rows stays.

### The computer holds its guard

- When: the computer is free (not attacking, stunned or in its own block), the player is within reach of a strike, and no attack of the player's is under way.
- Each step it may start (per-level chance), then holds the arm block for about 0.5–1 s, then lowers it.
- It lowers it early if the player steps out of reach, and drops it to step back from an axe kick (as today).
- Per level: rare on Easy, more on Medium, most on Hard. The exact chances come from the measurement.

### Measured success

The situational measurement, against each level, 40 matches:
- Front kick as the knee counter: thrown regularly, and the player using it does at least as well as one countering with the body kick (Medium and Hard).
- Side kick to punish from far: no longer makes the player worse on Medium.
- Axe kick against a held guard: thrown, landing most of the time, and the player using it does better than one who doesn't (Medium and Hard).
- Used as the only kick, the body kick and head kick are still at least as good as the front and axe kicks (the anti-goal).

And the existing balance tests still pass, retuning level settings if needed (the earlier design's levers, measured, not by feel):
- sensible player against Easy: at least 8 of 10;
- beginner against Easy: 6–15 of 40;
- sensible player against Medium: 30–38 of 40;
- sensible player against Hard: 3–15 of 40;
- the levels get harder in order;
- no mashing pattern beats a level (besides the accepted ones);
- the counter check: the leg block's counter rate is at least 1.3 times the arm block's.

The side kick's share of the computer's points (55–75% today) is reported; a faster side kick may raise it, and the user decides if that's a problem.

## Where the code goes

- `logic/moves.ts`: the three rows.
- `logic/ai.ts`: the guard habit and its per-level setting.
- `logic/sim.ts`: the one-kick and situational players from the measurement (test-only code).
- `logic/report.test.ts`: prints the kick measurement with the other balance numbers.
- `logic/balance.test.ts`: the measured success above, as tests where it can be stated as numbers.
- How to play's tips (`ui/copy.ts`) only if a kick's job changes from what they say.

## Left to the builder

- The exact numbers inside the ranges above, and the guard's chances and length, chosen by measurement and reported to the user.
- Which level settings to retune if a balance test fails, reported with the numbers.
