// Reference for the jumping side kick: the sample the user approved on 2026-12-19 (trunk drawings, keys, timing).
// It drew a moving page from the game's parts; it is not code the game imports.
import { ALL_PART_KEYS, INK, SHAPES, TEAM, circlePath, partSvg, type PartKey } from '../../../../../src/art/parts';
import { POSES, poseFor, lerpPose, ease, type Angles, type Pose } from '../../../../../src/art/poses';
import { RIG, lowestFootY as lowestSide } from '../../../../../src/art/rig';
import { newFighter } from '../../../../../src/logic/fighter';
import { MOVES } from '../../../../../src/logic/moves';
const inner = (k: PartKey) => partSvg(k).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
const part = Object.fromEntries(ALL_PART_KEYS.map((k) => [k, inner(k)])) as Record<string, string>;
const g = (t: string, c: string) => `<g transform="${t}">${c}</g>`;
const HIP = 290;

/* ---- new drawings: the trunk with the chest turned towards us, half-way and fully ---- */
const fill = (d: string, f: string, o = 1) => `<path d="${d}" fill="${f}" fill-opacity="${o}"/>`;
const ln = (d: string, w: number, c = INK, f = 'none') => `<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const mix = (a: string, b: string, u: number) => { const n = b.match(/-?\d*\.?\d+/g)!.map(Number); let i = 0; return a.replace(/-?\d*\.?\d+/g, (v) => (+v + (n[i++] - +v) * u).toFixed(2)); };
const CHEST = {
  dobok: 'M-21,8 L21,8 C23,-10 26,-30 27,-48 C28,-68 18,-82 9,-85 L-9,-85 C-18,-82 -28,-68 -27,-48 C-26,-30 -23,-10 -21,8 Z',
  dobokS: 'M-27,-48 C-28,-68 -18,-82 -9,-85 L-6,-82 C-15,-72 -18,-52 -16,-28 L-13,8 L-21,8 C-23,-10 -26,-30 -27,-48 Z',
  hogu: 'M-22,-5 L22,-5 C23,-16 25,-30 25,-44 C25,-58 19,-69 12,-72 L-12,-72 C-19,-69 -25,-58 -25,-44 C-25,-30 -23,-16 -22,-5 Z',
  hoguS: 'M-25,-44 C-25,-58 -19,-69 -12,-72 L-7,-69 C-14,-60 -17,-44 -15,-28 L-13,-5 L-22,-5 C-23,-16 -25,-30 -25,-44 Z',
  hoguH: 'M25,-44 C25,-30 23,-16 22,-6 L19,-6 C20,-16 22,-30 22,-44 C22,-56 17,-65 12,-69 C18,-66 25,-58 25,-44 Z',
};
function trunk(team: 'red' | 'blue', u: number): string {
  const T = TEAM[team], o = mix(SHAPES.dobok.o, CHEST.dobok, u), hg = mix(SHAPES.hogu.o, CHEST.hogu, u), n = (a: number, b: number) => +(a + (b - a) * u).toFixed(1);
  const k = n(20, 1); // the belt's knot comes round to the middle, its ends stream back
  return fill('M-6,-100 L7,-100 L8,-78 L-6,-78 Z', '#f0c3a0') + fill('M-6,-100 L-1,-100 L-1,-78 L-6,-78 Z', '#d29c78') + ln('M-6,-100 L-6,-78 M7,-100 L8,-78', 2.2) +
    fill(o, '#fbfcfe') + fill(mix(SHAPES.dobok.s!, CHEST.dobokS, u), '#cfd6e0') + ln(o, 2.2) +
    fill(hg, T.b) + fill(mix(SHAPES.hogu.s!, CHEST.hoguS, u), T.s) + fill(mix(SHAPES.hogu.h!, CHEST.hoguH, u), T.h, 0.85) +
    fill(`M${n(-7, -9)},-73 C-5,${n(-69, -62)} 5,${n(-69, -62)} 9,-73 L8,-84 L-8,-84 Z`, '#fbfcfe') +
    ln(`M${n(-21, -23)},-26 C-8,${n(-24, -22)} 10,${n(-24, -22)} 23.5,-26`, 2, T.s) + ln(circlePath(n(8, 0), -44, n(8, 9)), 2, T.s) + ln(hg, 2.2) +
    fill(`M${n(-6, -8)},-74 C-4,${n(-70, -64)} 4,${n(-70, -64)} 8,-74 L8,-84 L-8,-84 Z`, '#fbfcfe') + ln(`M9,-84 L0,${n(-68, -65)} L-9,-84`, 4.5) +
    ln(`M${n(-7, -12)},-71 C${n(-6, -12)},-76 -10,-80 -9,-84 M12,-71 C12,-76 10,-80 9,-84`, 3.5) +
    fill('M-22,-3 L23,-3 L23,6 L-22,6 Z', '#181818') + fill('M-20,-2 L22,-2 L22,0 L-20,0 Z', '#4a4a4a', 0.85) + ln('M-22,-3 L23,-3 L23,6 L-22,6 Z', 2.2) +
    ln(`M${k - 2},3 C${k - 12},10 ${k - 22},8 ${k - 34},12 L${k - 33},17 C${k - 22},14 ${k - 10},16 ${k + 2},7 Z`, 1.6, INK, '#181818') +
    ln(`M${k - 2},4 C${k - 8},14 ${k - 16},17 ${k - 25},24 L${k - 22},28 C${k - 12},22 ${k - 4},18 ${k + 3},7 Z`, 1.6, INK, '#181818') +
    ln(`M${k - 5},-5 L${k + 5},-5 L${k + 5},7 L${k - 5},7 Z`, 1.6, INK, '#181818');
}
const TRUNKS = { red: [trunk('red', 0.5), trunk('red', 1)], blue: [trunk('blue', 0.5), trunk('blue', 1)] };

/* ---- joints, with the chest turned `open` (0 side view, 1 facing us) ---- */
type P = Pose & { open?: number };
const rot = (x: number, y: number, d: number) => { const r = (d * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r); return { x: x * c - y * s, y: x * s + y * c }; };
/** The leg folded under comes towards us a little, so its thigh looks shorter. */
const thighOf = (p: P, leg: 'near' | 'far') => (leg === 'near' ? 1 - 0.14 * (p.open ?? 0) : 1);
const hipOf = (p: P, leg: 'near' | 'far') => (leg === 'near' ? -7 : 7) * (p.open ?? 0);
function foot(p: P, leg: 'near' | 'far') {
  const [T, S, F] = leg === 'near' ? [p.nT, p.nS, p.nF] : [p.fT, p.fS, p.fF];
  const a1 = rot(0, RIG.thigh * thighOf(p, leg), T), a2 = rot(0, RIG.shin, T + S), x = hipOf(p, leg) + a1.x + a2.x, y = a1.y + a2.y;
  const at = (fx: number, fy: number) => { const v = rot(fx, fy, T + S + F); return { x: p.dx + RIG.scale * (x + v.x), y: p.dy + RIG.scale * (y + v.y) }; };
  return { ankle: at(0, 0), heel: at(RIG.sole.heel, RIG.sole.y), toe: at(RIG.sole.toe, RIG.sole.y) };
}
const lowestFootY = (p: P) => Math.max(...(['near', 'far'] as const).flatMap((l) => { const f = foot(p, l); return [f.heel.y, f.toe.y]; }));
const GROUND = lowestSide(POSES.guard);

/** One fighter, nested like the game's Puppet. */
function fighter(p: P, x: number, face: 1 | -1, team: 'red' | 'blue'): string {
  const o = p.open ?? 0, turned = o > 0.45;
  // Once the chest is turned, the kicking leg is the nearer one.
  const leg = (c: 'near' | 'far', tone: 'near' | 'far', T: number, S: number, F: number) => { const k = thighOf(p, c);
    return g(`translate(${hipOf(p, c)} 0) rotate(${T})`, g(`scale(1 ${k})`, part[`thigh-${tone}`]) + g(`translate(0 ${RIG.thigh * k}) rotate(${S})`, part[`shin-${tone}`] + g(`translate(0 ${RIG.shin}) rotate(${F})`, part[`foot-${tone}`]))); };
  const arm = (c: 'near' | 'far', tone: 'near' | 'far', U: number, F: number) =>
    g(`translate(${RIG.shoulder.x + (c === 'near' ? -17 : 13) * o} ${RIG.shoulder.y + 4 * o}) rotate(${U})`, part[`upper-${tone}`] + g(`translate(0 ${RIG.upperArm}) rotate(${F})`, part[`fore-${tone}-${team}`]));
  const near = leg('near', turned ? 'far' : 'near', p.nT, p.nS, p.nF), far = leg('far', turned ? 'near' : 'far', p.fT, p.fS, p.fF);
  const body = o < 0.2 ? part[`torso-${team}`] : TRUNKS[team][o < 0.75 ? 0 : 1];
  const head = g(`translate(${RIG.head.x} ${RIG.head.y}) rotate(${p.h})`, part[`head-${team}`]);
  const farArm = arm('far', turned ? 'near' : 'far', p.faU, p.faF), nearArm = arm('near', 'near', p.naU, p.naF);
  const up = Math.max(0, GROUND - lowestFootY(p)), k = Math.max(0.55, 1 - up / 110);
  return `<ellipse cx="${x - 4 * face}" cy="${HIP + 116}" rx="${46 * k}" ry="${6 * k}" fill="#000" fill-opacity="${0.35 * k}"/>` +
    g(`translate(${x + p.dx * face} ${HIP + p.dy}) scale(${face * RIG.scale} ${RIG.scale})`,
      (turned ? near + far : far + near) + g(`rotate(${p.t})`, turned ? body + head + farArm + nearArm : farArm + body + head + nearArm));
}

/* ---- the flying side kick: every joint on a smooth curve through these keys (steps of 1/60 s) ---- */
const W = 22, ACTIVE = 6, REC = 46, MISS = 20, LEAP = 60, UP = 9, DOWN = 38;
type J = Angles & { open: number };
const a = (open: number, dx: number, t: number, h: number, fT: number, fS: number, fF: number, nT: number, nS: number, nF: number, faU: number, faF: number, naU: number, naF: number): J =>
  ({ open, dx, dy: 0, t, h, fT, fS, fF, nT, nS, nF, faU, faF, naU, naF });
const GUARD: J = { ...POSES.guard, open: 0 };
const STRIKE = a(1, 12, -20, 15, -95, 2, -5, 33, -118, 92, -58, -12, 34, -146);
const KEYS: [number, J][] = [
  [0, GUARD],
  [5, a(0, 4, 16, -14, 26, 28, -54, -46, 56, -10, 5, -115, -5, -110)], // knees bend
  [UP, a(0.25, 8, 8, -6, -42, 92, 2, 16, 6, 14, -42, -95, -18, -112)], // off the front leg, the rear knee swings through
  [15, a(0.85, 10, -8, 6, -98, 100, 4, 28, -72, 56, -48, -70, 14, -135)], // the chest opens, both legs tucked
  [W, STRIKE],
  [W + ACTIVE, STRIKE],
  [33, a(0.7, 11, -8, 6, -80, 84, 2, 14, -50, 36, -44, -62, 10, -128)], // the leg folds back
  [DOWN, a(0.2, 8, 12, -10, -6, 56, -22, -32, 40, -8, -25, -108, -18, -108)], // lands on the other foot
  [46, a(0, 5, 14, -12, 25, 25, -50, -42, 52, -10, -18, -120, -28, -104)],
];
function curve(xs: number[], ys: number[], x: number): number {
  const d = xs.slice(1).map((x1, i) => (ys[i + 1] - ys[i]) / (x1 - xs[i]));
  const m = ys.map((_, i) => (i === 0 || i === ys.length - 1 || d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  let i = 0; while (i < xs.length - 2 && x > xs[i + 1]) i++;
  const w = xs[i + 1] - xs[i], u = Math.min(1, Math.max(0, (x - xs[i]) / w)), u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * w * m[i] + (3 * u2 - 2 * u3) * ys[i + 1] + (u3 - u2) * w * m[i + 1];
}
function flying(step: number, rec: number, height: number): P {
  const keys: [number, J][] = [...KEYS, [W + ACTIVE + rec, GUARD]], xs = keys.map((k) => k[0]);
  const at = (s: number) => Object.fromEntries(Object.keys(GUARD).map((j) => [j, curve(xs, keys.map((k) => k[1][j as keyof J]), s)])) as unknown as P;
  const stand = (s: number) => GROUND - lowestFootY({ ...at(s), dy: 0 });
  const p = at(step);
  if (step <= UP || step >= DOWN) p.dy = stand(step);
  else { const u = (step - UP) / (DOWN - UP); p.dy = stand(UP) + (stand(DOWN) - stand(UP)) * u - height * 4 * u * (1 - u); }
  return p;
}

/* ---- the scene ---- */
const BEFORE = 34, AFTER = 30;
type Kick = 'flying' | 'body' | 'push';
export const length = (kick: Kick, miss: boolean) => BEFORE + (kick === 'flying' ? W + ACTIVE + REC : MOVES[kick].windup + 6 + MOVES[kick].recovery) + (miss ? MISS : 0) + AFTER;
const star = (x: number, y: number, r: number) => `<path d="${Array.from({ length: 16 }, (_, i) => { const q = (i * Math.PI) / 8, l = i % 2 ? r * 0.5 : r; return `${i ? 'L' : 'M'}${(x + Math.cos(q) * l).toFixed(1)},${(y + Math.sin(q) * l).toFixed(1)}`; }).join('')}Z" fill="#ffe066" stroke="#151515" stroke-width="3" stroke-linejoin="round"/>`;

export function scene(kick: Kick, frame: number, miss: boolean, height: number): { svg: string; step: number; gap: number; air: boolean } {
  const fly = kick === 'flying', m = fly ? { windup: W, recovery: REC, reach: 140, strikeY: -45, knockback: 40, hitstun: 26 } : MOVES[kick];
  const s = frame - BEFORE, rec = m.recovery + (miss ? MISS : 0), total = m.windup + ACTIVE + rec;
  const gap0 = fly ? (miss ? 208 : 192) : 145, x0 = 400 - (fly ? 116 : gap0 / 2), idle = (side: 'red' | 'blue') => poseFor(newFighter(side), frame / 60);
  let x = x0;
  // A hit stops the leap, as in the rules.
  if (fly && s > UP) x += (LEAP * (Math.min(s, miss ? W + ACTIVE - 1 : W) - UP)) / (W + ACTIVE - 1 - UP);
  let red: P = idle('red');
  if (s >= 0 && s < total) red = fly ? flying(s, rec, height) : poseFor({ ...newFighter('red'), action: 'attack', move: kick as 'body', windup: m.windup, recovery: rec, frame: s }, 0);
  else if (s < 0 && s > -8) red = lerpPose(red, POSES.guard, ease((s + 8) / 8));
  let bx = x0 + gap0, blue: Pose = idle('blue');
  const since = s - m.windup;
  if (!miss && since >= 0) {
    bx += Math.min(m.knockback, 4 * since);
    if (since < m.hitstun) { const left = 1 - since / m.hitstun; blue = left >= 0.4 ? POSES.hit : lerpPose(POSES.guard, POSES.hit, ease(left / 0.4)); }
  }
  if (miss) { const w = Math.max(0, Math.min(34, s - 3)); bx += 2.2 * w; if (w > 0 && w < 34) { const p = (w % 20) / 10; blue = lerpPose(POSES.guard, POSES.step, ease(p < 1 ? p : 2 - p)); } }
  const air = fly && s > UP && s < DOWN;
  let fx = '';
  if (fly && s >= 13 && s < W + ACTIVE + 4) {
    const o = Math.min(1, (s - 12) / 5, (W + ACTIVE + 4 - s) / 4), hx = x + red.dx, hy = HIP + red.dy;
    fx += `<g stroke-linecap="round" opacity="${o}">` + [[-58, -62, 56, 4, '#8b95a3'], [-42, -28, 74, 3, '#151515'], [-34, 22, 62, 5, '#8b95a3']].map(([dx, dy, l, w, c]) => `<path d="M${hx + +dx},${hy + +dy} h${-l}" stroke="${c}" stroke-width="${w}"/>`).join('') + '</g>';
  }
  const hit = !miss && since >= 0 && since < 14 ? star(x + m.reach, HIP + m.strikeY, 24 * Math.min(1, 0.6 + since / 8)) : '';
  return { svg: fx + fighter(blue, bx, -1, 'blue') + fighter(red, x, 1, 'red') + hit, step: s, gap: bx - x, air };
}
/** Numbers for checking the drawing. */
export function measure(height: number) {
  const st = flying(W, REC, height), f = foot(st, 'far'); let worst = 0, under = 0, prev: any = null; const jump: Record<string, number[]> = {};
  for (let s = 0; s <= W + ACTIVE + REC; s++) { const p = flying(s, REC, height), low = lowestFootY(p) - GROUND; under = Math.max(under, low); if (s <= UP || s >= DOWN) worst = Math.max(worst, Math.abs(low));
    const l: any = { kicking: foot(p, 'far').ankle, tucked: foot(p, 'near').ankle, hip: { x: p.dx, y: p.dy } }; if (prev) for (const k in l) { const d = +Math.hypot(l[k].x - prev[k].x, l[k].y - prev[k].y).toFixed(1); if (!(jump[k]?.[0] >= d)) jump[k] = [d, s]; } prev = l; }
  return { sole: { x: (f.heel.x + f.toe.x) / 2, y: (f.heel.y + f.toe.y) / 2 }, underMat: +under.toFixed(1), offMatWhenStanding: +worst.toFixed(1), jump, feetAbove: +(GROUND - lowestFootY(st)).toFixed(1) };
}
Object.assign(globalThis, { tkd: { scene, length, measure, W, UP, DOWN } });
