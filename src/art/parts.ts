// Body parts in the "clean ink, realistic" style (style A), ported from the approved sample
// (docs/superpowers/specs/images/source/fighter-look.js: shapes R, BASE_TONES, LOOKS.a).
// Each part has its joint at (0,0) with the limb pointing down +y. Every path uses absolute
// M, L, C and Z only, so its bounds can be measured (pathBounds).
// One change from the sample: the protector ends 1 higher (y -5, as the old one did), so it stays
// inside the body hit area.
import { WORLD_SCALE } from '../logic/constants';
import type { Side } from '../logic/types';
import { RENDER_SCALE } from '../ui/renderScale';

export const INK = '#151515';
/** Lighting "clean ink": outline width, fold width, light-edge opacity. */
const OUTLINE = 2.2;
const FOLD = 1.2;
const LIGHT = 0.85;

/** Base, shade and light-edge colors of one material. */
interface Tone { b: string; s: string; h: string }
const TONES = {
  cloth: { b: '#fbfcfe', s: '#cfd6e0', h: '#ffffff' },
  clothF: { b: '#e4e8ee', s: '#b8c2cf', h: '#f3f5f8' },
  skin: { b: '#f0c3a0', s: '#d29c78', h: '#ffe2cc' },
  foot: { b: '#3a3f48', s: '#22262c', h: '#6b737f' },
  footF: { b: '#2b2f36', s: '#1a1d22', h: '#555c66' },
  belt: { b: '#181818', s: '#0b0b0b', h: '#4a4a4a' },
} satisfies Record<string, Tone>;
/** Team colors stay today's (the scoreboard uses them too); the light edges come from the sample. */
export const TEAM: Record<Side, Tone> = {
  red: { b: '#e8322f', s: '#b01d1d', h: '#ff7a6b' },
  blue: { b: '#2f62d9', s: '#1c3d9a', h: '#79a0ff' },
};

/** A circle as four cubic curves (absolute commands only). */
export function circlePath(cx: number, cy: number, r: number): string {
  const k = 0.5523 * r;
  const n = (v: number) => +v.toFixed(3);
  return `M${n(cx + r)},${n(cy)} ` +
    `C${n(cx + r)},${n(cy + k)} ${n(cx + k)},${n(cy + r)} ${n(cx)},${n(cy + r)} ` +
    `C${n(cx - k)},${n(cy + r)} ${n(cx - r)},${n(cy + k)} ${n(cx - r)},${n(cy)} ` +
    `C${n(cx - r)},${n(cy - k)} ${n(cx - k)},${n(cy - r)} ${n(cx)},${n(cy - r)} ` +
    `C${n(cx + k)},${n(cy - r)} ${n(cx + r)},${n(cy - k)} ${n(cx + r)},${n(cy)} Z`;
}

/** Min and max over every coordinate pair of a path (control points included, so the bounds are safe). */
export function pathBounds(d: string): { x0: number; y0: number; x1: number; y1: number } {
  const nums = (d.match(/-?\d*\.?\d+/g) ?? []).map(Number);
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (let i = 0; i + 1 < nums.length; i += 2) {
    b.x0 = Math.min(b.x0, nums[i]); b.x1 = Math.max(b.x1, nums[i]);
    b.y0 = Math.min(b.y0, nums[i + 1]); b.y1 = Math.max(b.y1, nums[i + 1]);
  }
  return b;
}

/** A shaded shape: outline, shade side, light edge, cloth folds. */
export interface Shape { o: string; s?: string; h?: string; l?: string }

/** The sample's shapes (R in the reference). */
export const SHAPES = {
  thigh: { o: 'M-17,0 C-17,-10 17,-10 17,0 C18,22 15,46 12,68 C12,76 -12,76 -12,68 C-15,46 -19,22 -17,0 Z', s: 'M-17,0 C-19,22 -15,46 -12,68 C-10,72 -7,73 -5,73 C-8,50 -9,24 -7,2 Z', h: 'M17,2 C18,22 15,46 12,66 L9,66 C12,46 14,22 13,4 Z', l: 'M4,14 C8,24 8,34 5,42 M-2,48 C1,54 2,60 0,66' },
  shin: { o: 'M-12,0 C-12,-8 12,-8 12,0 C13,22 13,44 15,62 L-15,62 C-13,44 -13,22 -12,0 Z', s: 'M-12,0 C-13,22 -13,44 -15,62 L-7,62 C-6,44 -6,22 -5,2 Z', h: 'M12,4 C13,24 13,44 14,60 L11,60 C10,44 10,24 9,6 Z', l: 'M3,12 C6,20 6,30 4,38' },
  foot: { o: 'M-10,-6 C-4,-10 8,-9 16,-6 C24,-4 32,-3 35,1 C37,5 34,9 29,9 L-8,9 C-13,9 -14,2 -13,-1 C-12,-4 -11,-5 -10,-6 Z', s: 'M-13,3 L35,3 C36,6 33,9 29,9 L-8,9 C-12,9 -13,6 -13,3 Z', h: 'M-8,-6 C0,-9 10,-8 16,-5 L15,-3 C8,-6 0,-7 -8,-4 Z', l: 'M4,-8 L6,2' },
  upper: { o: 'M-11,0 C-11,-9 11,-9 11,0 C12,14 12,30 10,42 C10,49 -10,49 -10,42 C-12,30 -12,14 -11,0 Z', s: 'M-11,0 C-12,14 -12,30 -10,42 C-9,46 -6,47 -4,47 C-5,30 -5,14 -3,2 Z', h: 'M11,4 C12,16 12,30 10,40 L8,40 C9,30 9,16 8,6 Z', l: 'M3,12 C5,20 5,28 3,34' },
  sleeve: { o: 'M-9,0 C-9,-8 9,-8 9,0 C10,12 11,22 12,30 L-12,30 C-11,22 -10,12 -9,0 Z', s: 'M-9,0 C-10,12 -11,22 -12,30 L-5,30 C-5,22 -4,12 -3,2 Z', h: 'M9,3 C10,13 10,22 11,28 L8,28 C8,22 7,13 7,5 Z', l: 'M2,8 C4,14 4,20 3,25' },
  wrist: { o: 'M-5,28 L5,28 L5,35 L-5,35 Z' },
  glove: { o: 'M-9,36 C-9,33 -6,32 0,32 C6,32 9,33 9,37 L9,48 C9,52 6,53 0,53 C-6,53 -9,52 -9,48 Z', s: 'M-9,37 L-9,48 C-9,52 -6,53 0,53 L-2,53 C-4,49 -4,40 -3,32 C-7,32 -9,34 -9,37 Z', h: 'M9,39 L9,47 C9,50 8,51 6,52 L6,39 Z', l: 'M-6,44 L7,44 M-6,48 L7,48' },
  neck: { o: 'M-6,-100 L7,-100 L8,-78 L-6,-78 Z', s: 'M-6,-100 L-1,-100 L-1,-78 L-6,-78 Z' },
  dobok: { o: 'M-19,8 L21,8 C22,-10 23,-30 24,-46 C25,-66 15,-80 8,-84 L-12,-84 C-24,-78 -26,-62 -25,-46 C-24,-26 -21,-8 -19,8 Z', s: 'M-25,-46 C-26,-62 -24,-78 -12,-84 L-8,-82 C-16,-70 -17,-50 -15,-26 L-13,8 L-19,8 C-21,-8 -24,-26 -25,-46 Z', h: 'M22,-48 C23,-62 15,-76 8,-82 C17,-78 25,-66 24,-46 L23,-20 L21,-20 Z' },
  hogu: { o: 'M-21,-5 L23,-5 C24,-16 24,-30 24,-44 C24,-60 15,-70 10,-72 L-12,-72 C-22,-66 -23,-56 -23,-44 C-23,-30 -22,-16 -21,-5 Z', s: 'M-23,-44 C-23,-56 -22,-66 -12,-72 L-6,-71 C-13,-60 -14,-44 -13,-28 L-11,-5 L-21,-5 C-22,-16 -23,-30 -23,-44 Z', h: 'M24,-44 C24,-30 24,-16 23,-6 L20,-6 C21,-16 21,-30 21,-44 C21,-56 16,-64 11,-68 C16,-66 24,-58 24,-44 Z' },
  belt: { o: 'M-21,-3 L24,-3 L24,6 L-21,6 Z', h: 'M-19,-2 L23,-2 L23,0 L-19,0 Z' },
  knot: { o: 'M15,-5 L25,-5 L25,7 L15,7 Z' },
  tail1: { o: 'M18,7 C19,14 20,20 22,27 L27,26 C26,19 24,13 23,7 Z' },
  tail2: { o: 'M21,7 C24,13 27,17 31,22 L35,20 C32,15 28,11 25,6 Z' },
  guard: { o: 'M-16,6 C-18,-6 -14,-21 0,-23 C9,-24 16,-20 17,-12 L16,-9 C11,-11 7,-10 5,-6 C3.5,-2 4.5,4 6.5,10 C6.5,13.5 4.5,15.5 1,16.5 C-6,17.5 -13,14 -16,6 Z', s: 'M-6,-22 C-15,-18 -18,-6 -16,4 C-14,11 -9,15.5 -3,17 C-11,10 -12,-8 -6,-22 Z', h: 'M-6,-21 C2,-24 11,-22 15,-15 L13,-13.5 C9,-19 1,-21 -5,-19 Z', l: 'M-10,-14 C-4,-19 4,-20 10,-17' },
  skull: { o: 'M-14,8 C-16,-4 -12,-17 0,-19 C9,-20 15,-15 16,-8 C17,-5 17,-3 17,-2 C18,0 20,2 21,4 C21.5,5 20.5,5.8 19,6 C19,7.5 19.5,8.5 18.5,9.5 C19,10.5 18.5,11.5 17.5,12 C17.5,14 16,16.5 12,17 C8,17.5 4,16 2,14 C-2,15 -8,14 -14,8 Z', s: 'M2,14 C4,16 8,17.5 12,17 C10,15 7,13 6,10 Z', h: 'M16.5,-7 C17,-4 17,-2.5 17.5,-1.5 L16.5,-1.2 C16,-3 15.8,-5 15.5,-7 Z' },
  // The back view (R's *Back shapes). One neck fits every back pose: the head covers its top.
  dobokBack: { o: 'M-21,8 L22,8 C23,-10 25,-30 26,-48 C27,-68 17,-82 8,-86 L-10,-86 C-22,-82 -27,-68 -26,-48 C-25,-30 -23,-10 -21,8 Z', s: 'M-26,-48 C-27,-68 -22,-82 -10,-86 L-6,-84 C-15,-72 -17,-52 -15,-28 L-13,8 L-21,8 C-23,-10 -25,-30 -26,-48 Z', h: 'M24,-50 C25,-66 16,-80 8,-84 C18,-80 27,-68 26,-48 L25,-22 L23,-22 Z', l: 'M-14,-66 C-8,-60 -6,-54 -7,-48 M16,-66 C10,-60 9,-54 10,-48' },
  hoguBackL: { o: 'M-24,-46 C-24,-58 -20,-68 -12,-72 L-4,-72 C-5,-50 -5,-26 -4,-5 L-22,-5 C-23,-18 -24,-32 -24,-46 Z', s: 'M-24,-46 C-24,-58 -20,-68 -12,-72 L-9,-71 C-15,-60 -16,-44 -15,-28 L-14,-5 L-22,-5 C-23,-18 -24,-32 -24,-46 Z' },
  hoguBackR: { o: 'M24,-46 C24,-58 20,-68 12,-72 L4,-72 C5,-50 5,-26 4,-5 L22,-5 C23,-18 24,-32 24,-46 Z', h: 'M24,-46 C24,-58 20,-68 12,-72 L15,-71 C19,-64 21,-56 21,-46 L20,-6 L22,-5 C23,-18 24,-32 24,-46 Z' },
  // The chest turned towards us (the jumping side kick's reference: images/source/jumping-side-kick.ts).
  dobokChest: { o: 'M-21,8 L21,8 C23,-10 26,-30 27,-48 C28,-68 18,-82 9,-85 L-9,-85 C-18,-82 -28,-68 -27,-48 C-26,-30 -23,-10 -21,8 Z', s: 'M-27,-48 C-28,-68 -18,-82 -9,-85 L-6,-82 C-15,-72 -18,-52 -16,-28 L-13,8 L-21,8 C-23,-10 -26,-30 -27,-48 Z' },
  hoguChest: { o: 'M-22,-5 L22,-5 C23,-16 25,-30 25,-44 C25,-58 19,-69 12,-72 L-12,-72 C-19,-69 -25,-58 -25,-44 C-25,-30 -23,-16 -22,-5 Z', s: 'M-25,-44 C-25,-58 -19,-69 -12,-72 L-7,-69 C-14,-60 -17,-44 -15,-28 L-13,-5 L-22,-5 C-23,-16 -25,-30 -25,-44 Z', h: 'M25,-44 C25,-30 23,-16 22,-6 L19,-6 C20,-16 22,-30 22,-44 C22,-56 17,-65 12,-69 C18,-66 25,-58 25,-44 Z' },
  beltBack: { o: 'M-22,-3 L23,-3 L23,6 L-22,6 Z', h: 'M-20,-2 L22,-2 L22,0 L-20,0 Z' },
  neckBack: { o: 'M-9,-80 C-9,-88 -17,-92 -17,-102 L-2,-102 C-2,-92 9,-88 9,-80 Z', s: 'M-9,-80 C-9,-88 -17,-92 -17,-102 L-11,-102 C-11,-92 -3,-88 -3,-80 Z' },
} satisfies Record<string, Shape>;

const path = (d: string, attrs: string) => `<path d="${d}" ${attrs}/>`;
/** A plain stroke (straps, collar, face lines), optionally filled. */
const line = (d: string, stroke: string, width: number, fill = 'none') =>
  path(d, `fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`);
const dot = (d: string, fill: string) => path(d, `fill="${fill}"`);

/** A shape lit the "clean ink" way: base, shade side, light edge, folds, then the ink outline. */
const shaded = (sh: Shape, tone: Tone) =>
  dot(sh.o, tone.b) +
  (sh.s ? dot(sh.s, tone.s) : '') +
  (sh.h ? path(sh.h, `fill="${tone.h}" fill-opacity="${LIGHT}"`) : '') +
  (sh.l ? line(sh.l, INK, FOLD) : '') +
  line(sh.o, INK, OUTLINE);

const fore = (cloth: Tone, team: Side) =>
  shaded(SHAPES.wrist, TONES.skin) + shaded(SHAPES.sleeve, cloth) + shaded(SHAPES.glove, TEAM[team]) +
  line('M-9,38 L9,38', '#ffffff', 2.2);

const torso = (team: Side) => {
  const t = TEAM[team];
  return shaded(SHAPES.neck, TONES.skin) +
    shaded(SHAPES.dobok, TONES.cloth) + line('M8,-84 L0,-66 L-8,-84', INK, 4.5) +
    shaded(SHAPES.hogu, t) + line('M-21,-26 C0,-24 12,-24 24,-26', t.s, 2) + line(circlePath(8, -46, 8), t.s, 2) +
    line('M-7,-71 C-6,-76 -4,-80 -2,-84', INK, 3.5) +
    shaded(SHAPES.belt, TONES.belt) + shaded(SHAPES.knot, TONES.belt) +
    shaded(SHAPES.tail1, TONES.belt) + shaded(SHAPES.tail2, TONES.belt);
};

const torsoBack = (team: Side) => {
  const t = TEAM[team];
  return shaded(SHAPES.dobokBack, TONES.cloth) +
    shaded(SHAPES.neckBack, TONES.skin) + line('M-9,-85 C-3,-88 5,-88 9,-85', INK, 4.5) +
    shaded(SHAPES.hoguBackL, t) + shaded(SHAPES.hoguBackR, t) +
    line('M-7,-61 L7,-61 L7,-56 L-7,-56 Z', INK, 1.2, t.s) + line('M-7,-33 L7,-33 L7,-28 L-7,-28 Z', INK, 1.2, t.s) +
    line('M-10,-72 C-8,-78 -6,-82 -4,-85 M10,-72 C8,-78 6,-82 4,-85', INK, 3.5) +
    shaded(SHAPES.beltBack, TONES.belt);
};

/** A path part-way between two with the same commands. */
function between(a: string, b: string, u: number): string {
  const to = (b.match(/-?\d*\.?\d+/g) ?? []).map(Number);
  let i = 0;
  return a.replace(/-?\d*\.?\d+/g, (n) => String(+(+n + (to[i++] - +n) * u).toFixed(2)));
}

/**
 * The trunk part-way round, turned away to the right. `u`: how far its outline is from the front's to
 * the back's; `gap`: the middle of the protector's back opening (0 is straight behind).
 */
const torsoTurning = (team: Side, u: number, gap: number, knot: boolean) => {
  const t = TEAM[team];
  const [l, r] = [gap - 4, gap + 4];
  const dobok = { o: between(SHAPES.dobok.o, SHAPES.dobokBack.o, u), s: between(SHAPES.dobok.s, SHAPES.dobokBack.s, u) };
  const strap = (y: number) => line(`M${l - 3},${y} L${r + 3},${y} L${r + 3},${y + 5} L${l - 3},${y + 5} Z`, INK, 1.2, t.s);
  // The far half of the protector is only a sliver, and gone once the opening is at the edge.
  const farHalf = `M-23.5,-45 C-24,-58 -20,-68 ${Math.min(-12, l - 1)},-72 L${l},-72 C${l - 1},-50 ${l - 1},-26 ${l},-5 L-21.5,-5 C-22.5,-18 -23.5,-32 -23.5,-45 Z`;
  const nearHalf: Shape = {
    o: `M24,-45 C24,-59 19,-69 12,-72 L${r},-72 C${r + 1},-50 ${r + 1},-26 ${r},-5 L22.5,-5 C23.5,-18 24,-32 24,-45 Z`,
    s: `M${r},-72 L${r + 5},-72 C${r + 5},-50 ${r + 6},-26 ${r + 5},-5 L${r},-5 C${r + 1},-26 ${r + 1},-50 ${r},-72 Z`,
  };
  return shaded(dobok, TONES.cloth) +
    shaded({ o: 'M-7,-80 L-6,-102 L8,-102 L8,-80 Z', s: 'M-7,-80 L-6,-102 L-1,-102 L-1,-80 Z' }, TONES.skin) +
    line('M-9,-84 C-3,-87 5,-87 10,-84', INK, 4.5) +
    (l > -20 ? dot(farHalf, t.s) + line(farHalf, INK, OUTLINE) : '') + shaded(nearHalf, t) + strap(-61) + strap(-33) +
    line(`M${r + 6},-72 C${r + 4},-78 4,-82 3,-85`, INK, 3.5) +
    shaded({ o: 'M-21,-3 L23,-3 L23,6 L-21,6 Z' }, TONES.belt) +
    (knot ? dot('M20,-5 L27,-5 L27,7 L20,7 Z', TONES.belt.b) + dot('M22,7 L28,24 L32,22 L27,6 Z', TONES.belt.b) : '');
};

/** The trunk with the chest coming round towards us: `u` 0.5 is half-way, 1 fully. The knot comes to the middle, its ends stream back. */
const torsoOpening = (team: Side, u: number) => {
  const t = TEAM[team];
  const n = (a: number, b: number) => +(a + (b - a) * u).toFixed(1);
  const part = (a: Shape, b: Shape): Shape => ({ o: between(a.o, b.o, u), s: between(a.s!, b.s!, u), h: a.h && b.h && between(a.h, b.h, u) });
  const hogu = part(SHAPES.hogu, SHAPES.hoguChest);
  const k = n(20, 1);
  return shaded(SHAPES.neck, TONES.skin) +
    shaded(part(SHAPES.dobok, { ...SHAPES.dobokChest, h: undefined }), TONES.cloth) +
    dot(hogu.o, t.b) + dot(hogu.s!, t.s) + path(hogu.h!, `fill="${t.h}" fill-opacity="${LIGHT}"`) +
    line(`M${n(-21, -23)},-26 C-8,${n(-24, -22)} 10,${n(-24, -22)} 23.5,-26`, t.s, 2) + line(circlePath(n(8, 0), -44, n(8, 9)), t.s, 2) +
    line(hogu.o, INK, OUTLINE) +
    dot(`M${n(-6, -8)},-74 C-4,${n(-70, -64)} 4,${n(-70, -64)} 8,-74 L8,-84 L-8,-84 Z`, TONES.cloth.b) +
    line(`M9,-84 L0,${n(-68, -65)} L-9,-84`, INK, 4.5) +
    line(`M${n(-7, -12)},-71 C${n(-6, -12)},-76 -10,-80 -9,-84 M12,-71 C12,-76 10,-80 9,-84`, INK, 3.5) +
    shaded({ o: 'M-22,-3 L23,-3 L23,6 L-22,6 Z', h: 'M-20,-2 L22,-2 L22,0 L-20,0 Z' }, TONES.belt) +
    line(`M${k - 2},3 C${k - 12},10 ${k - 22},8 ${k - 34},12 L${k - 33},17 C${k - 22},14 ${k - 10},16 ${k + 2},7 Z`, INK, 1.6, TONES.belt.b) +
    line(`M${k - 2},4 C${k - 8},14 ${k - 16},17 ${k - 25},24 L${k - 22},28 C${k - 12},22 ${k - 4},18 ${k + 3},7 Z`, INK, 1.6, TONES.belt.b) +
    line(`M${k - 5},-5 L${k + 5},-5 L${k + 5},7 L${k - 5},7 Z`, INK, 1.6, TONES.belt.b);
};

/** The head from straight behind: the guard's seam, straps and buckle, no face. */
const headBack = (team: Side) => shaded({
  o: 'M-16.5,3 C-18,-11 -12,-23 0,-23 C12,-23 18,-11 16.5,3 C15.5,12 9,17 0,17 C-9,17 -15.5,12 -16.5,3 Z',
  s: 'M-16.5,3 C-18,-11 -12,-23 -3,-23 C-11,-14 -12,8 -5,16.5 C-11,15.5 -15.5,11 -16.5,3 Z',
  h: 'M5,-21 C12,-19 15,-12 15.5,-5 L13.5,-4 C12.5,-11 10,-17 4,-19 Z',
  l: 'M-15.5,0 C-7,4 7,4 15.5,0 M-14,8 C-6,12 6,12 14,8 M0,-22 L0,2',
}, TEAM[team]) + line('M-4,3.5 L4,3.5 L4,10.5 L-4,10.5 Z', INK, 1.2, TEAM[team].s);

/** The head from behind, turned a quarter: mostly guard, with a sliver of cheek and nose. */
const headQuarter = (team: Side) =>
  shaded({ o: 'M8,-11 C13,-12 16,-9 16.5,-4 C18,-1 19.5,1 18.5,3 C18.5,7 17.5,12 13,14.5 L6,14 Z' }, TONES.skin) +
  shaded({
    o: 'M-16.5,5 C-18,-9 -13,-22 0,-23 C10,-24 16.5,-19 16.5,-11 C13,-11 11.5,-8 12,-3 C12.5,3 12.5,9 10.5,14.5 C7,17 2,17.5 -2,17 C-9,16.5 -15.5,12 -16.5,5 Z',
    s: 'M-16.5,5 C-18,-9 -13,-22 -4,-23 C-12,-14 -12,8 -5,16.5 C-11,15 -15.5,11 -16.5,5 Z',
    l: 'M-12,-13 C-5,-18 4,-19 11,-16 M-15.5,0 C-11,3 -6,4 0,3',
  }, TEAM[team]) +
  line(circlePath(5.5, 2, 4), INK, 1.4, TEAM[team].s) + dot(circlePath(5.5, 2, 1.6), INK); // ear vent

const HEEL: Shape = { o: 'M-8.5,-6 C-4,-9.5 4,-9.5 8.5,-6 C10.5,-1 11,5 9,9 L-9,9 C-11,5 -10.5,-1 -8.5,-6 Z', s: 'M-10,3 L10,3 C10.3,6 10,8 9,9 L-9,9 C-10,8 -10.3,6 -10,3 Z', l: 'M0,-8 L0,2' };

const head = (team: Side) => {
  const t = TEAM[team];
  return shaded(SHAPES.skull, TONES.skin) +
    dot('M5,-6 C3.5,-2 4.5,4 6.5,10 L8.5,9.5 C7,4 6.5,-2 7.5,-6.5 Z', TONES.skin.s) + // cheek shade
    shaded(SHAPES.guard, t) +
    line(circlePath(-3, 2, 4.5), INK, 1.4, t.s) + dot(circlePath(-3, 2, 1.8), INK) + // ear vent
    line('M10.5,-2.5 C12,-3.8 14,-3.8 15.2,-2.6 C14,-1.6 12,-1.5 10.5,-2.5 Z', INK, 1, '#ffffff') + dot(circlePath(13.8, -2.7, 1.1), INK) + // eye
    line('M10,-6.2 C12,-7.2 14.5,-7.2 16.3,-6.2', INK, 1.8) + // brow
    line('M18,4.6 C18.6,5.2 19.2,5.3 19.6,5', INK, 1) + // nostril
    line('M17,9.6 L18.7,9.4', INK, 1.2) + // mouth
    line('M4,14.5 C8,18.5 12,19 15.5,17', '#222222', 2.5); // chin strap
};

export type PartKey =
  | TurnKey
  | 'thigh-near' | 'thigh-far' | 'shin-near' | 'shin-far' | 'foot-near' | 'foot-far' | 'upper-near' | 'upper-far'
  | 'fore-near-red' | 'fore-far-red' | 'fore-near-blue' | 'fore-far-blue'
  | 'torso-red' | 'torso-blue' | 'torso-back-red' | 'torso-back-blue' | 'head-red' | 'head-blue';

/** What shows as a fighter turns: see viewOf (view.ts). */
type TurnKey =
  | `torso-${'side' | 'quarter' | 'half' | 'chest'}-${Side}` | `head-${'quarter' | 'back'}-${Side}` | 'foot-heel-near' | 'foot-heel-far';

type PartShape = 'thigh' | 'shin' | 'foot' | 'upper' | 'fore' | 'torso' | 'head';

/** [x, y, w, h] around each joint at (0,0), stroke padding included. */
export const PART_BOXES: Record<PartShape, [number, number, number, number]> = {
  thigh: [-21, -12, 42, 90],
  shin: [-17, -10, 34, 74],
  foot: [-16, -12, 55, 23],
  upper: [-14, -11, 28, 62],
  fore: [-14, -10, 28, 65],
  torso: [-36, -104, 73, 134],
  head: [-20, -26, 45, 47],
};

/**
 * Textures are rasterized at this multiple of world units, then drawn at 1/TEX_SCALE: enough
 * detail for the largest puppet (WORLD_SCALE) at the render scale, so parts are never stretched.
 */
export const TEX_SCALE = Math.max(3, Math.ceil(WORLD_SCALE * RENDER_SCALE));

const FRAGMENTS: Record<PartKey, () => string> = {
  'thigh-near': () => shaded(SHAPES.thigh, TONES.cloth),
  'thigh-far': () => shaded(SHAPES.thigh, TONES.clothF),
  'shin-near': () => shaded(SHAPES.shin, TONES.cloth),
  'shin-far': () => shaded(SHAPES.shin, TONES.clothF),
  'foot-near': () => shaded(SHAPES.foot, TONES.foot),
  'foot-far': () => shaded(SHAPES.foot, TONES.footF),
  'upper-near': () => shaded(SHAPES.upper, TONES.cloth),
  'upper-far': () => shaded(SHAPES.upper, TONES.clothF),
  'fore-near-red': () => fore(TONES.cloth, 'red'),
  'fore-far-red': () => fore(TONES.clothF, 'red'),
  'fore-near-blue': () => fore(TONES.cloth, 'blue'),
  'fore-far-blue': () => fore(TONES.clothF, 'blue'),
  'torso-red': () => torso('red'),
  'torso-blue': () => torso('blue'),
  'torso-back-red': () => torsoBack('red'),
  'torso-back-blue': () => torsoBack('blue'),
  'torso-side-red': () => torsoTurning('red', 0.35, -17, true),
  'torso-side-blue': () => torsoTurning('blue', 0.35, -17, true),
  'torso-quarter-red': () => torsoTurning('red', 0.7, -8, false),
  'torso-quarter-blue': () => torsoTurning('blue', 0.7, -8, false),
  'torso-half-red': () => torsoOpening('red', 0.5),
  'torso-half-blue': () => torsoOpening('blue', 0.5),
  'torso-chest-red': () => torsoOpening('red', 1),
  'torso-chest-blue': () => torsoOpening('blue', 1),
  'head-quarter-red': () => headQuarter('red'),
  'head-quarter-blue': () => headQuarter('blue'),
  'head-back-red': () => headBack('red'),
  'head-back-blue': () => headBack('blue'),
  'foot-heel-near': () => shaded(HEEL, TONES.foot),
  'foot-heel-far': () => shaded(HEEL, TONES.footF),
  'head-red': () => head('red'),
  'head-blue': () => head('blue'),
};

export const ALL_PART_KEYS = Object.keys(FRAGMENTS) as PartKey[];

export const shapeOf = (key: PartKey): PartShape => key.split('-')[0] as PartShape;

export function partSvg(key: PartKey): string {
  const [x, y, w, h] = PART_BOXES[shapeOf(key)];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w * TEX_SCALE}" height="${h * TEX_SCALE}" viewBox="${x} ${y} ${w} ${h}">${FRAGMENTS[key]()}</svg>`;
}
