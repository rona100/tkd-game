# Taekwondo game: first playable version (design)

Date: 2026-12-07. Status: approved by the user on 2026-12-07.

## Intent

A taekwondo sparring game that runs in the browser. You play the red fighter against a computer opponent in blue. It should feel like real sparring: two fighters seen from the side, landing clean kicks to score points over rounds. It should not feel like a brawler with health bars.

![The fight screen: you are red, the computer is blue](images/screen.png)

This first version is the base for later steps: free web hosting, online player vs player, and maybe a mobile app. So the code has to keep those possible, but they are not built now.

**Success:** you open the game on your own computer, play a full match against the computer, and the kicks feel quick and clear. You can win at the easy level, and the hard level is a real challenge.

## Goals

- One complete match: title screen, three rounds, result screen, play again.
- A small set of moves that feel good: stepping, guard, punch, body kick, head kick, push kick and arm block. More moves come in later stages (see Stages).
- Points scoring shown on a tournament-style scoreboard, with a round timer.
- A computer opponent with three levels that plays by the same rules as you.
- The comic-ink fighters from the approved mockup, moving smoothly.

## Non-goals (later, not in this version)

- Online play, a second player on the same keyboard, touch controls, phones.
- Spinning kicks, penalties, the referee, crowd, sound effects and music.
- Saving progress, unlocks, character choice. An interactive tutorial that walks you through each move (stage 1 has a How to play screen and key hints instead).
- Better art (AI-drawn or bought poses). The art must be easy to swap later, but stays code-drawn for now.

## Anti-goals (a failure even if it works)

- Button mashing wins. Distance and timing must matter more than pressing fast.
- The computer cheats: it reacts instantly, reads your button presses, or follows different rules.
- Moves are hard to read: you can't tell what you or the opponent are doing.
- It turns into an arcade fighter with health bars, knockouts and combos.

## Constraints

- Plain web tech: Phaser (current stable version), TypeScript, Vite. It runs from `npm run dev` on localhost and builds to static files that free hosting can serve.
- Free: no paid assets or services.
- Visual style: comic ink, with thick black outlines, flat colors with one shadow tone, white uniforms, red and blue protectors, head guards, gloves, foot protectors and speed lines on kicks. The reference pictures the user shared are stock art: style guide only, never put in the game.

## Approaches considered

1. **2D, code-drawn "puppet" fighters (chosen).** Each fighter is drawn once as body pieces, and moves are joint angles. It's free and quick, and Claude can make and check all the art. It looks less lifelike than recorded motion.
2. **3D with recorded motion (Three.js + Mixamo).** The most lifelike movement, but it needs 3D models dressed in uniforms (Blender skill), takes longer, and is heavier on phones. The user found it too heavy.
3. **Filmed real people.** It looks real, but the user doesn't want real people.

The user chose 2D after a side-by-side comparison. Upgrade path for later: swap in drawn poses, or 3D recorded moves turned into 2D frames, without changing the game logic.

## The design

### The fight

- Side view on a blue mat. Red starts on the left, blue on the right, and they always face each other.
- Fighters move only left and right. They can't pass through each other, and the mat edges stop them.
- **Moves** (keys are Claude's call):

  | Key | Move | Notes |
  |---|---|---|
  | ← / → | Step back / forward | Light bouncing in guard while standing |
  | ↓ (hold) | Arm block | Arms cover the body and head; blocked attacks score nothing. You can't move or attack while holding it |
  | Z | Punch | Short reach, fast, scores to the protector only |
  | X | Body roundhouse kick | The main scoring kick |
  | C | Head roundhouse kick | Slower and riskier, scores more |
  | V | Push kick | Pushes the opponent back; scores only if it lands on the protector |
  | Esc | Pause | |

  ![The stage 1 moves and their keys](images/moves.png)

- Every attack has three phases: **wind-up** (can't hit yet), **active** (can hit), and **recovery** (open to a counter). A slower, stronger move has a longer wind-up and recovery. The exact timings are tuned while playing.
- **Hit detection:** each fighter has a body area (the protector) and a head area (the head guard). An attack scores if its striking part (the foot or the fist) touches the right area during the active phase, and the defender is not blocking.
- **Hit reaction:** the fighter who is hit is knocked back a little and can't act for a short moment, as in the mockup.

  ![Hit areas and the three phases of an attack](images/hits.png)

- **Settled details (Claude's calls):**
  - The arm block stops every attack from the front, head kicks included.
  - A push kick still pushes the opponent back when it's blocked, but scores nothing.
  - If both fighters land a hit on the same step, both score.
  - The round clock runs without stopping.
  - The game screen is 16:9 and scales to fit the browser window.

### Scoring and rounds

Simplified sparring rules (Claude's call, loosely based on real sparring; adjust if you train):

- Punch to the body: 1 point. Kick to the body: 2 points. Kick to the head: 3 points.
- Each attack can score only once.
- 3 rounds of 60 seconds. The fighter with more points wins the round; first to 2 rounds wins the match.
- A tied round goes to whoever scored last. If neither scored, the round is replayed.
- Scoreboard: red and blue points, round number, timer, and the rounds won so far.

### The computer opponent

- It plays by the same rules as the player: the same moves, timings and hit areas. It sees only what a player could see: positions and which move the other fighter is visibly doing.
- How it behaves: it keeps a fighting distance, steps in and out, attacks when the player is in range, punishes a player who is recovering from a missed attack, and sometimes blocks.
- **Three levels:** Easy, Medium and Hard. They differ in reaction time, how often it picks a good move, and how often it blocks. Hard should be tough but beatable.
- It uses a seeded random generator, so a test can replay the same match.

### Screens

1. **Title:** game name, choose the level (Easy, Medium, Hard), Start, and **How to play**.
2. **How to play:** one screen with everything a new player needs:
   - **Controls:** each key with a small picture of the move, like the moves picture below.
   - **Scoring:** punch to the body 1, kick to the body 2, kick to the head 3. Three rounds of 60 seconds, first to win 2 rounds.
   - **Three tips:**
     - Kicks score more, but leave you open while you recover.
     - Block when the opponent comes in.
     - Step out of range, then counter.
   - A Back button to the title.
3. **Fight:** arena, both fighters, scoreboard at the top. Short banners: "Round 1", "Fight!", "Red wins the round". Help during the fight:
   - **Key hints:** a thin bar at the bottom shows the keys ("← → move · ↓ block · Z punch · X body kick · C head kick · V push kick"). It's on during round 1 of your first match and can be switched on or off in the pause menu.
   - **Points pop-up:** when a hit scores, a small "+2" or "+3" appears over the fighter who scored, so you learn what scores.
   - **Pause (Esc):** Resume, Controls (the same content as How to play), Key hints on/off, Quit to title.
4. **Result:** who won, the round scores, Play again / Change level.

![Title, how to play, fight and result screens](images/screens.png)

### How the code is organized

- **Game logic** is plain TypeScript with no drawing in it. It covers fighter state, the moves table, hit detection, scoring, rounds and the computer opponent. It runs at a fixed 60 steps per second, and each step takes the inputs of both fighters.
- **Inputs** are one shared shape, e.g. "forward, attack: body kick". The keyboard, the computer opponent and, later, an online opponent all produce the same shape. That's what makes online play possible later without rewriting the game.
- **Drawing** is the Phaser part. It reads the game state each frame and draws it: puppet fighters, scoreboard, effects. The puppet pieces and poses come from the mockup (`.superpowers/brainstorm/679460-1796642840/content/fighters-ink.html`: the body-part drawings, the pose table and the joint-angle approach).
- The art sits behind one boundary: "given a fighter's state, draw it". Replacing the puppet with drawn frames later only changes that part.

### Testing

- Unit tests for the game logic: scoring, hit detection, blocking, round and match rules, and the computer opponent with a fixed seed.
- Visual check in the browser with the Playwright plugin: screenshots of the title screen, the How to play screen, the key-hint bar, the guard, a kick landing and the result screen.

## Stages

The game grows one stage at a time. Each stage gets its own short design, is built and played, and only then does the next one start. This document covers stage 1.

![The stages, from first playable to going online](images/stages.png)

1. **Stage 1, first playable (this document):** basic moves only. Stepping, guard, punch, body kick, head kick, push kick, arm block.
2. **Stage 2, more defense:**
   - **Leg block:** the front knee comes up to stop body attacks. A head kick still gets through, and a kick right after it starts faster.
   - **Hand push:** shoves the opponent back to make room. It scores nothing.
3. **Stage 3, more kicks from the same side view:** front kick (ap chagi), side kick (yeop chagi), axe kick (naeryeo chagi), hook kick (huryeo chagi), crescent kick (bandal chagi). Only new poses are needed. With this many kicks, they use a direction plus a key (for example ↑ + X), not one key each.
4. **Stage 4, turning kicks:** back kick (dwit chagi), spinning back kick (bandae dwi chagi). These need extra drawings of the fighter's back and a turning motion. Spinning kicks can score bonus points.
5. **Stage 5, jumping kicks:** tornado kick (huryeo narae chagi), flying side kick (twimyo yeop chagi). These add jumping.
6. **After that:** publish on a free website, online player vs player, maybe a mobile app.

**What stage 1 must get right for this:** every move is one row in a moves table (timings, reach, target area, points) plus a set of poses. Adding a move in a later stage must not touch the game rules code.

## Left to the builder

- Exact move timings, distances and reach. Tune them by playing; start from the mockup's timings.
- How the SVG body pieces get into Phaser (for example, each piece as its own image inside a container).
- Pose details for the new moves (punch, head kick, push kick, block), in the mockup's style.
- File layout, test tool (e.g. Vitest), and folder names.
- The pictures in this document are drawn by `images/source/gen.html` (open `gen.html#moves` etc. in a browser). The poses in them are a starting point for the game's poses.

## Claude's calls, for you to check

- Keys: ←/→ move, ↓ arm block, Z punch, X body kick, C head kick, V push kick, Esc pause.
- Points 1/2/3, three 60-second rounds, best of three, the tie rules.
- No sound in this version.
- You play red against a blue computer opponent.
