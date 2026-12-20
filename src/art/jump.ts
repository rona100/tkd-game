// The jumping side kick's poses: off the front foot, the chest comes round towards us, the rear leg
// drives out with the other folded underneath, and the fighter lands on that other foot.
// The keys are the sample's (docs/superpowers/specs/images/source/jumping-side-kick.ts).
import { takeoff } from '../logic/moves';
import { curve } from './curve';
import type { Angles, Pose } from './poses';
import { lowestFootY } from './rig';

/** Where a kick is: the step it is on, and how long each of its phases lasts. */
export interface KickTime { frame: number; windup: number; active: number; recovery: number }

/** Steps from the end of the strike to the landing. The same after a miss, which only recovers longer. */
export const LANDS_AFTER = 10;
/** How high the jump goes (the sample's "Middle"). */
const HEIGHT = 38;

type Key = Angles & { open: number };
const key = (open: number, dx: number, t: number, h: number, fT: number, fS: number, fF: number, nT: number, nS: number, nF: number, faU: number, faF: number, naU: number, naF: number): Key =>
  ({ open, dx, dy: 0, t, h, fT, fS, fF, nT, nS, nF, faU, faF, naU, naF });

const BEND = key(0, 4, 16, -14, 26, 28, -54, -46, 56, -10, 5, -115, -5, -110); // the knees bend
const PUSH_OFF = key(0.25, 8, 8, -6, -42, 92, 2, 16, 6, 14, -42, -95, -18, -112); // off the front leg, the rear knee swings through
const TUCK = key(0.85, 10, -8, 6, -98, 100, 4, 28, -72, 56, -48, -70, 14, -135); // the chest opens, both legs tucked
const FOLD = key(0.7, 11, -8, 6, -80, 84, 2, 14, -50, 36, -44, -62, 10, -128); // the leg folds back
const LAND = key(0.2, 8, 12, -10, -6, 56, -22, -32, 40, -8, -25, -108, -18, -108); // down on the mat
const SETTLE = key(0, 5, 14, -12, 25, 25, -50, -42, 52, -10, -18, -120, -28, -104);

const sideView = (p: Pose): Key => {
  const { yaw: _yaw, head: _head, ...angles } = p;
  return { ...angles, dy: 0, open: 0 };
};

/** Whether a kick is between take-off and landing. */
export const inAir = (t: KickTime): boolean => t.frame > takeoff(t.windup) && t.frame < t.windup + t.active + LANDS_AFTER;

/** The whole kick, from the pose before it (`start`: guard, or the raised knee) through `strike` to `guard`. */
export function jumpPath(guard: Pose, strike: Pose): (t: KickTime, start?: Pose) => Pose {
  const mat = lowestFootY(guard);
  const struck: Key = { ...sideView(strike), open: strike.open ?? 0 };
  const joints = Object.keys(struck) as (keyof Key)[];

  return ({ frame, windup, active, recovery }, start = guard) => {
    const up = takeoff(windup);
    const over = windup + active;
    const down = over + LANDS_AFTER;
    const keys: [number, Key][] = [
      [0, sideView(start)], [(windup * 5) / 22, BEND], [up, PUSH_OFF], [(windup * 15) / 22, TUCK], [windup, struck],
      [over, struck], [over + 5, FOLD], [down, LAND], [over + 18, SETTLE], [over + recovery, sideView(guard)],
    ];
    const steps = keys.map(([s]) => s);
    const at = (s: number) => Object.fromEntries(joints.map((j) => [j, curve(steps, keys.map(([, k]) => k[j]), s)])) as unknown as Key;
    // The start may stand a little off the mat (the raised knee's pose does): that is gone by take-off.
    const ground = (s: number) => mat + (lowestFootY(start) - mat) * Math.max(0, 1 - s / up);
    /** The hips' height when the lowest foot stands on the mat. */
    const standing = (s: number) => ground(s) - lowestFootY(at(s));

    const p: Pose = at(frame);
    if (frame <= up || frame >= down) p.dy = standing(frame);
    else {
      const u = (frame - up) / (down - up);
      p.dy = standing(up) + (standing(down) - standing(up)) * u - HEIGHT * 4 * u * (1 - u);
    }
    return p;
  };
}
