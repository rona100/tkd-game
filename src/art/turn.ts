// The turn of a turning kick: the whole body goes round on the front foot, and the rear leg kicks.
// Every joint follows a smooth curve in screen angles, so nothing jumps where the figure passes from
// the front view (near = the front leg) to the back view (near = the rear leg, mirrored).
// The keys are the sample's (docs/superpowers/specs/images/source/back-kick-turn.ts).
import type { Pose } from './poses';
import { RIG, footPoints, lowestFootY } from './rig';
import { viewAt } from './view';

/** Screen angles: `front` is the leg in front at the start and the arm on its side, `rear` the other. */
interface Frame {
  yaw: number; t: number; h: number; headX: number; headY: number;
  frontThigh: number; frontShin: number; frontFoot: number; rearThigh: number; rearShin: number; rearFoot: number;
  frontUpper: number; frontFore: number; rearUpper: number; rearFore: number;
  /** Where the front foot's ankle stands, forward of the fighter's place. */
  pivot: number;
}

/** Between the start and the strike: half-way round, round with the rear heel lifting, and the knee up. */
const MIDDLE: Frame[] = [
  { yaw: 90, t: 1, h: 0, headX: 0, headY: -109, frontThigh: -11, frontShin: 8, frontFoot: 2, rearThigh: 18, rearShin: -14, rearFoot: -2, frontUpper: -22, frontFore: -156, rearUpper: 16, rearFore: -199, pivot: 21 },
  { yaw: 165, t: -8, h: 8, headX: 3, headY: -110, frontThigh: 0, frontShin: -2, frontFoot: 2, rearThigh: 16, rearShin: -52, rearFoot: 4, frontUpper: 18, frontFore: -223, rearUpper: 24, rearFore: -238, pivot: 18 },
  { yaw: 180, t: -24, h: 14, headX: 9, headY: -110, frontThigh: 8, frontShin: -10, frontFoot: 2, rearThigh: 38, rearShin: -118, rearFoot: 8, frontUpper: 32, frontFore: -235, rearUpper: 15, rearFore: -240, pivot: 14 },
];
/** When each key is reached, as fractions of the wind-up and of the recovery. */
const THERE = [0, 0.27, 0.5, 0.72, 1];
const BACK = [0, 0.2, 0.4, 0.68, 1];

/** A front-view pose in screen angles. */
function startFrame(p: Pose): Frame {
  return {
    yaw: 0, t: p.t, h: p.h, headX: RIG.head.x, headY: RIG.head.y,
    frontThigh: p.nT, frontShin: p.nS, frontFoot: p.nF, rearThigh: p.fT, rearShin: p.fS, rearFoot: p.fF,
    frontUpper: p.naU, frontFore: p.naF, rearUpper: p.faU, rearFore: p.faF,
    pivot: frontFootRaised(p) ? MIDDLE[0].pivot : footPoints(p, 'near').ankle.x,
  };
}

/** A back-view pose in screen angles. The forearms have swung on past straight up, so they count on from there. */
function strikeFrame(p: Pose): Frame {
  const head = p.head ?? RIG.head;
  return {
    yaw: 180, t: -p.t, h: -p.h, headX: -head.x, headY: head.y,
    frontThigh: -p.fT, frontShin: -p.fS, frontFoot: -p.fF, rearThigh: -p.nT, rearShin: -p.nS, rearFoot: -p.nF,
    frontUpper: -p.faU, frontFore: -p.faF - 360, rearUpper: -p.naU, rearFore: -p.naF - 360,
    pivot: footPoints(p, 'far').ankle.x,
  };
}

/** A fast kick starts from the raised knee: that foot is well off the mat. */
const frontFootRaised = (p: Pose): boolean => footPoints(p, 'near').ankle.y < footPoints(p, 'far').ankle.y - 20;

/** A smooth curve through (xs, ys) that neither overshoots a key nor stops at it. */
function curve(xs: number[], ys: number[], x: number): number {
  const slope = xs.slice(1).map((x1, i) => (ys[i + 1] - ys[i]) / (x1 - xs[i]));
  const tangent = ys.map((_, i) => {
    if (i === 0 || i === ys.length - 1 || slope[i - 1] * slope[i] <= 0) return 0;
    return (2 * slope[i - 1] * slope[i]) / (slope[i - 1] + slope[i]);
  });
  let i = 0;
  while (i < xs.length - 2 && x > xs[i + 1]) i++;
  const w = xs[i + 1] - xs[i];
  const u = Math.min(1, Math.max(0, (x - xs[i]) / w));
  const u2 = u * u;
  const u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * w * tangent[i] + (3 * u2 - 2 * u3) * ys[i + 1] + (u3 - u2) * w * tangent[i + 1];
}

/** An angle brought into (-180, 180]. */
const wrap = (deg: number): number => deg - 360 * Math.ceil((deg - 180) / 360);

/** A frame as a pose: past half-way the rear leg is the near one, and the figure is mirrored. */
function toPose(f: Frame): Pose {
  const { mirrored } = viewAt(f.yaw);
  const m = mirrored ? -1 : 1;
  const front = { T: m * f.frontThigh, S: m * f.frontShin, F: m * f.frontFoot, U: m * f.frontUpper, A: wrap(m * f.frontFore) };
  const rear = { T: m * f.rearThigh, S: m * f.rearShin, F: m * f.rearFoot, U: m * f.rearUpper, A: wrap(m * f.rearFore) };
  const [near, far] = mirrored ? [rear, front] : [front, rear];
  return {
    dx: 0, dy: 0, t: m * f.t, h: m * f.h, yaw: f.yaw, head: { x: m * f.headX, y: f.headY },
    nT: near.T, nS: near.S, nF: near.F, naU: near.U, naF: near.A,
    fT: far.T, fS: far.S, fF: far.F, faU: far.U, faF: far.A,
  };
}

/** The poses through `frames` (from the start to the strike, or back), for u from 0 to 1. */
function path(frames: Frame[], times: number[], start: Pose, strike: Pose): (u: number) => Pose {
  const keys = Object.keys(frames[0]) as (keyof Frame)[];
  const frameAt = (u: number) => Object.fromEntries(keys.map((k) => [k, curve(times, frames.map((f) => f[k]), u)])) as unknown as Frame;
  const [from, to] = frames[0].yaw === 0 ? [start, strike] : [strike, start];
  const ground = (u: number) => lowestFootY(from) + (lowestFootY(to) - lowestFootY(from)) * u;

  /** The hips' place when the front foot stands on its spot. */
  const planted = (f: Frame, p: Pose) => f.pivot - footPoints(p, f.yaw >= 90 ? 'far' : 'near').ankle.x;
  // A raised front foot has to come down first; until then the hips just move evenly to where it will stand.
  const landsAt = from === start && frontFootRaised(start) ? times[1] : 0;
  const landed = frameAt(landsAt);
  const hipsWhenLanded = planted(landed, toPose(landed));

  return (u) => {
    const f = frameAt(u);
    const p = toPose(f);
    p.dx = u < landsAt ? start.dx + (hipsWhenLanded - start.dx) * (u / landsAt) : planted(f, p);
    p.dy = ground(u) - lowestFootY(p);
    return p;
  };
}

/** From `start` (facing the opponent) round to `strike` (seen from behind), u from 0 to 1. */
export function turnPath(start: Pose, strike: Pose): (u: number) => Pose {
  return path([startFrame(start), ...MIDDLE, strikeFrame(strike)], THERE, start, strike);
}

/** The same turn in reverse: from `strike` back to `start`, u from 0 to 1. */
export function turnBackPath(start: Pose, strike: Pose): (u: number) => Pose {
  return path([strikeFrame(strike), ...[...MIDDLE].reverse(), startFrame(start)], BACK, start, strike);
}
