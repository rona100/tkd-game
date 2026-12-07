// World units are the mockup's units: a fighter in guard is about 245 units tall.
export const STEP_HZ = 60;
export const ROUND_FRAMES = 60 * STEP_HZ;
/** Allowed hip x positions. */
export const ARENA = { left: 80, right: 720 } as const;
export const MIN_GAP = 70;
export const START_X = { red: 300, blue: 500 } as const;
export const HIP_Y = 290;
export const WALK_FWD = 2.4;
export const WALK_BACK = 2.0;
/** Units per step a knocked-back fighter slides. */
export const KNOCKBACK_SPEED = 4;
export const INTRO_FRAMES = 120;
export const FIGHT_BANNER_AT = 75;
export const ROUND_END_FRAMES = 150;
export const ROUNDS_TO_WIN = 2;
/** The arena container is drawn at this scale, so the world is 800×450 units. */
export const WORLD_SCALE = 1.6;
export const GAME_W = 1280;
export const GAME_H = 720;
