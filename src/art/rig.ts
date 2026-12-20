import type { MoveDef } from '../logic/types';
import type { Pose } from './poses';
import { SHOULDER_X, viewOf } from './view';

/** A point in the figure's space: forward is +x, down is +y. */
export interface Vec { x: number; y: number }

/** The skeleton's sizes: where each part's joint sits on its parent, and the figure's scale. */
export interface Rig {
  /** Hip to knee, and knee to ankle. */
  thigh: number;
  shin: number;
  /** Shoulder and neck joints in torso space (the hip is the torso's origin). */
  shoulder: Vec;
  head: Vec;
  /** Shoulder to elbow. */
  upperArm: number;
  /** The sole in foot space: heel and toe x, and its y below the ankle. */
  sole: { heel: number; toe: number; y: number };
  /** The whole figure's drawn size. */
  scale: number;
}

/**
 * The style A figure (the sample's RIGS.real). Its legs are longer than the old figure's (68 + 64
 * against 58 + 57), so it is drawn at 0.875: the guard pose then stands at the old hip height and
 * the kicks end where the rules place them. The head sits 1 farther back than in the sample (x 2),
 * so the head guard stays inside the head hit area.
 */
export const RIG: Rig = {
  thigh: 68, shin: 64, shoulder: { x: SHOULDER_X, y: -80 }, head: { x: 2, y: -108 }, upperArm: 42,
  sole: { heel: -13, toe: 35, y: 9 }, scale: 0.875,
};

const DEG = Math.PI / 180;

/** SVG's rotation by `deg` degrees. */
const rot = (v: Vec, deg: number): Vec => {
  const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c };
};
const add = (a: Vec, b: Vec): Vec => ({ x: a.x + b.x, y: a.y + b.y });

/** -1 for a figure seen from behind (it is drawn mirrored), otherwise 1. */
export const mirror = (p: Pose): 1 | -1 => (viewOf(p).mirrored ? -1 : 1);

/** A point in the figure's (unscaled) space, placed in hip space: scaled, then moved by the pose's offset. */
const toHip = (p: Pose, v: Vec, rig: Rig): Vec => ({ x: p.dx + rig.scale * mirror(p) * v.x, y: p.dy + rig.scale * v.y });

/** The heel view's sole, in foot space. */
const HEEL_HALF = 9;

/** One leg's ankle, heel, toe and instep, hip-relative. */
export function footPoints(p: Pose, leg: 'far' | 'near', rig: Rig = RIG): { ankle: Vec; heel: Vec; toe: Vec; instep: Vec } {
  const view = viewOf(p);
  const [T, S, F] = leg === 'near' ? [p.nT, p.nS, p.nF] : [p.fT, p.fS, p.fF];
  const hip = { x: leg === 'near' ? view.hip : -view.hip, y: 0 };
  const ankle = add(hip, add(rot({ x: 0, y: rig.thigh * view.thigh[leg] }, T), rot({ x: 0, y: rig.shin }, T + S)));
  const at = (v: Vec) => toHip(p, add(ankle, rot(v, T + S + F)), rig);
  const { y } = rig.sole;
  const [heel, toe] = view.foot === 'heel' ? [-HEEL_HALF, HEEL_HALF] : [rig.sole.heel * view.footWidth, rig.sole.toe * view.footWidth];
  return { ankle: at({ x: 0, y: 0 }), heel: at({ x: heel, y }), toe: at({ x: toe, y }), instep: at({ x: (heel + toe) / 2, y: -8 }) };
}

/** Elbow to the middle of the glove. */
const FOREARM = 43;

/** One hand, hip-relative. */
export function handPoint(p: Pose, arm: 'far' | 'near', rig: Rig = RIG): Vec {
  const view = viewOf(p);
  const [U, F] = arm === 'near' ? [p.naU, p.naF] : [p.faU, p.faF];
  const elbow = add({ x: view.shoulder[arm], y: rig.shoulder.y + view.shoulderDrop }, rot({ x: 0, y: rig.upperArm * view.upper }, U));
  return torsoToHip(p, add(elbow, rot({ x: 0, y: FOREARM * view.fore }, U + F)), rig);
}

/** The lowest point (largest y) of both feet's heel and toe. */
export function lowestFootY(p: Pose, rig: Rig = RIG): number {
  const ys = (['far', 'near'] as const).flatMap((leg) => {
    const f = footPoints(p, leg, rig);
    return [f.heel.y, f.toe.y];
  });
  return Math.max(...ys);
}

/** How high the feet are above the mat: 0, or a few units more in a kick that stands on one foot. */
export const liftOf = (p: Pose): number => Math.max(0, MAT_Y - lowestFootY(p));

/** The mat, below the hip: where the guard pose's feet stand (rig.test.ts checks it). */
export const MAT_Y = 122.1;
/** Feet this high are still a standing kick's: the shadow stays whole. */
const STANDING_LIFT = 8;

/** The ground shadow's size, smaller under a fighter in the air. */
export function shadowScale(p: Pose): number {
  const lift = liftOf(p);
  return lift <= STANDING_LIFT ? 1 : Math.max(0.55, 1 - lift / 110);
}

/** How far the near foot (heel, toe or instep, whichever is nearest) is from the move's strike point. */
export function strikeGap(p: Pose, move: MoveDef, rig: Rig = RIG): number {
  const f = footPoints(p, 'near', rig);
  return Math.min(...[f.heel, f.toe, f.instep].map((v) => Math.hypot(v.x - move.reach, v.y - move.strikeY)));
}

/** A point in torso space, in hip space. */
export function torsoToHip(p: Pose, v: Vec, rig: Rig = RIG): Vec {
  return toHip(p, rot(v, p.t), rig);
}

/** A point in head space, in hip space. */
export function headToHip(p: Pose, v: Vec, rig: Rig = RIG): Vec {
  return toHip(p, rot(add(p.head ?? rig.head, rot(v, p.h)), p.t), rig);
}
