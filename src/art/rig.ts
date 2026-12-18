import type { MoveDef } from '../logic/types';
import type { Pose } from './poses';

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
  thigh: 68, shin: 64, shoulder: { x: 2, y: -80 }, head: { x: 2, y: -108 }, upperArm: 42,
  sole: { heel: -13, toe: 35, y: 9 }, scale: 0.875,
};

const DEG = Math.PI / 180;

/** SVG's rotation by `deg` degrees. */
const rot = (v: Vec, deg: number): Vec => {
  const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c };
};
const add = (a: Vec, b: Vec): Vec => ({ x: a.x + b.x, y: a.y + b.y });

/** The figure's drawn width, negative when seen from behind (the back view is mirrored). */
export const figureWidth = (p: Pose): number => (p.back ? -1 : 1) * (p.sq ?? 1);

/** The head joint in torso space: the back view sets its own for each pose. */
export const headJoint = (p: Pose, rig: Rig = RIG): Vec => (p.back ? { x: p.back.hx, y: p.back.hy } : rig.head);

/** A point in the figure's (unscaled) space, placed in hip space: scaled, then moved by the pose's offset. */
const toHip = (p: Pose, v: Vec, rig: Rig): Vec => ({ x: p.dx + rig.scale * figureWidth(p) * v.x, y: p.dy + rig.scale * v.y });

/** One leg's heel, toe and instep, hip-relative. */
export function footPoints(p: Pose, leg: 'far' | 'near', rig: Rig = RIG): { heel: Vec; toe: Vec; instep: Vec } {
  const [T, S, F] = leg === 'near' ? [p.nT, p.nS, p.nF] : [p.fT, p.fS, p.fF];
  const ankle = add(rot({ x: 0, y: rig.thigh }, T), rot({ x: 0, y: rig.shin }, T + S));
  const at = (v: Vec) => toHip(p, add(ankle, rot(v, T + S + F)), rig);
  const { heel, toe, y } = rig.sole;
  return { heel: at({ x: heel, y }), toe: at({ x: toe, y }), instep: at({ x: (heel + toe) / 2, y: -8 }) };
}

/** The lowest point (largest y) of both feet's heel and toe. */
export function lowestFootY(p: Pose, rig: Rig = RIG): number {
  const ys = (['far', 'near'] as const).flatMap((leg) => {
    const f = footPoints(p, leg, rig);
    return [f.heel.y, f.toe.y];
  });
  return Math.max(...ys);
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
  return toHip(p, rot(add(headJoint(p, rig), rot(v, p.h)), p.t), rig);
}
