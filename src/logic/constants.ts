// World units are the mockup's units: a fighter in guard is about 245 units tall.
export const STEP_HZ = 60;
export const ROUND_FRAMES = 60 * STEP_HZ;
/** Allowed hip x positions. */
export const ARENA = { left: 80, right: 720 } as const;
export const MIN_GAP = 70;
export const START_X = { red: 300, blue: 500 } as const;
export const HIP_Y = 290;
/** Walking back is as fast as walking forward: walking alone can't catch anyone. */
export const WALK_FWD = 2.2;
export const WALK_BACK = 2.2;
/** Units per step a knocked-back fighter slides. */
export const KNOCKBACK_SPEED = 4;
export const INTRO_FRAMES = 120;
export const FIGHT_BANNER_AT = 75;
export const ROUND_END_FRAMES = 150;
export const ROUNDS_TO_WIN = 2;
/** Extra recovery after a strike that touched nothing (not landed, not blocked). */
export const MISS_RECOVERY = 20;
/** A round ends as soon as a fighter has this many points. */
export const ROUND_POINT_CAP = 60;
/** Pinned at the edge or clinched this long: the referee separates the fighters. */
export const STUCK_FRAMES = 90;
/** How long the referee's break stops play. */
export const BREAK_FRAMES = 45;
/** Steps after a counter-earning block comes down in which a kick still starts fast. */
export const COUNTER_WINDOW = 15;
/** A fast counter kick's wind-up is the move's times this, rounded up. */
export const COUNTER_WINDUP_SCALE = 0.5;
/** The arena container is drawn at this scale, so the world is 800×450 units. */
export const WORLD_SCALE = 1.6;
export const GAME_W = 1280;
export const GAME_H = 720;
