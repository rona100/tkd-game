// Reference for the back kick's turn: the sample the user chose on 2026-12-18 (shapes, keys, draw order).
// It drew a comparison page from the game's parts; it is not code the game imports.
import { partSvg, SHAPES, TEAM, INK, circlePath, type PartKey } from '../../src/art/parts';
import { poseFor, POSES, type Pose } from '../../src/art/poses';
import { newFighter } from '../../src/logic/fighter';
const inner = (k: PartKey) => partSvg(k).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
const part = Object.fromEntries((['thigh-near','thigh-far','shin-near','shin-far','foot-near','foot-far','upper-near','upper-far','fore-near-red','fore-far-red','fore-near-blue','fore-far-blue','torso-red','torso-blue','torso-back-red','head-red','head-blue'] as PartKey[]).map((k) => [k, inner(k)])) as Record<string, string>;
const g = (t: string, c: string) => `<g transform="${t}">${c}</g>`;
const fill = (d: string, f: string, o = 1) => `<path d="${d}" fill="${f}" fill-opacity="${o}"/>`;
const ln = (d: string, w: number, s = INK, f = 'none') => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const S = 0.875, A = 68, B = 64, UA = 42;
const T = TEAM.red, skin = { b: '#f0c3a0', s: '#d29c78' }, cloth = { b: '#fbfcfe', s: '#cfd6e0' };

/* ---- new drawings: the torso part-way round, the head from behind and three-quarter behind, the heel ---- */
const mixPath = (a: string, b: string, u: number) => { const nb = b.match(/-?\d*\.?\d+/g)!.map(Number); let i = 0; return a.replace(/-?\d*\.?\d+/g, (n) => (+n + (nb[i++] - +n) * u).toFixed(2)); };
/** gap: where the protector's back opening is (0 = straight behind); u: 0 front outline, 1 back outline. */
function torsoMid(u: number, gap: number, knot: boolean): string {
  const o = mixPath(SHAPES.dobok.o, SHAPES.dobokBack.o, u), s = mixPath(SHAPES.dobok.s!, SHAPES.dobokBack.s!, u);
  const l = gap - 4, r = gap + 4;
  const R = `M24,-45 C24,-59 19,-69 12,-72 L${r},-72 C${r + 1},-50 ${r + 1},-26 ${r},-5 L22.5,-5 C23.5,-18 24,-32 24,-45 Z`;
  const L = l > -20 ? `M-23.5,-45 C-24,-58 -20,-68 ${Math.min(-12, l - 1)},-72 L${l},-72 C${l - 1},-50 ${l - 1},-26 ${l},-5 L-21.5,-5 C-22.5,-18 -23.5,-32 -23.5,-45 Z` : '';
  const strap = (y: number) => ln(`M${l - 3},${y} L${r + 3},${y} L${r + 3},${y + 5} L${l - 3},${y + 5} Z`, 1.2, INK, T.s);
  return fill(o, cloth.b) + fill(s, cloth.s) + ln(o, 2.2) +
    fill('M-7,-80 L-6,-102 L8,-102 L8,-80 Z', skin.b) + fill('M-7,-80 L-6,-102 L-1,-102 L-1,-80 Z', skin.s) + ln('M-7,-82 L-6,-102 M8,-82 L8,-102', 2.2) + ln('M-9,-84 C-3,-87 5,-87 10,-84', 4.5) +
    (L ? fill(L, T.s) + ln(L, 2.2) : '') + fill(R, T.b) + fill(`M${r},-72 L${r + 5},-72 C${r + 5},-50 ${r + 6},-26 ${r + 5},-5 L${r},-5 C${r + 1},-26 ${r + 1},-50 ${r},-72 Z`, T.s) + ln(R, 2.2) +
    strap(-61) + strap(-33) + ln(`M${r + 6},-72 C${r + 4},-78 4,-82 3,-85`, 3.5) +
    fill('M-21,-3 L23,-3 L23,6 L-21,6 Z', '#181818') + ln('M-21,-3 L23,-3 L23,6 L-21,6 Z', 2.2) + (knot ? fill('M20,-5 L27,-5 L27,7 L20,7 Z', '#181818') + fill('M22,7 L28,24 L32,22 L27,6 Z', '#181818') : '');
}
const torsoSide = torsoMid(0.35, -17, true), torsoQuarter = torsoMid(0.7, -8, false);
const headBack = (() => {
  const o = 'M-16.5,3 C-18,-11 -12,-23 0,-23 C12,-23 18,-11 16.5,3 C15.5,12 9,17 0,17 C-9,17 -15.5,12 -16.5,3 Z';
  return fill(o, T.b) + fill('M-16.5,3 C-18,-11 -12,-23 -3,-23 C-11,-14 -12,8 -5,16.5 C-11,15.5 -15.5,11 -16.5,3 Z', T.s) + fill('M5,-21 C12,-19 15,-12 15.5,-5 L13.5,-4 C12.5,-11 10,-17 4,-19 Z', T.h, 0.85) +
    ln('M-15.5,0 C-7,4 7,4 15.5,0', 1.4) + ln('M-14,8 C-6,12 6,12 14,8', 1.4) + ln('M0,-22 L0,2', 1.2) + ln('M-4,3.5 L4,3.5 L4,10.5 L-4,10.5 Z', 1.2, INK, T.s) + ln(o, 2.2);
})();
/** Seen from behind at three quarters, turned to the right: mostly guard, with a sliver of cheek and nose. */
const headQuarter = (() => {
  const face = 'M8,-11 C13,-12 16,-9 16.5,-4 C18,-1 19.5,1 18.5,3 C18.5,7 17.5,12 13,14.5 L6,14 Z';
  const o = 'M-16.5,5 C-18,-9 -13,-22 0,-23 C10,-24 16.5,-19 16.5,-11 C13,-11 11.5,-8 12,-3 C12.5,3 12.5,9 10.5,14.5 C7,17 2,17.5 -2,17 C-9,16.5 -15.5,12 -16.5,5 Z';
  return fill(face, skin.b) + ln(face, 2.2) + fill(o, T.b) + fill('M-16.5,5 C-18,-9 -13,-22 -4,-23 C-12,-14 -12,8 -5,16.5 C-11,15 -15.5,11 -16.5,5 Z', T.s) + ln('M-12,-13 C-5,-18 4,-19 11,-16', 1.2) +
    ln('M-15.5,0 C-11,3 -6,4 0,3', 1.4) + ln(circlePath(5.5, 2, 4), 1.4, INK, T.s) + fill(circlePath(5.5, 2, 1.6), INK) + ln(o, 2.2);
})();
const heel = (far: boolean) => { const o = 'M-8.5,-6 C-4,-9.5 4,-9.5 8.5,-6 C10.5,-1 11,5 9,9 L-9,9 C-11,5 -10.5,-1 -8.5,-6 Z'; return fill(o, far ? '#2b2f36' : '#3a3f48') + fill('M-10,3 L10,3 C10.3,6 10,8 9,9 L-9,9 C-10,8 -10.3,6 -10,3 Z', far ? '#1a1d22' : '#22262c') + ln(o, 2.2) + ln('M0,-8 L0,2', 1.2); };

/* ---- the motion: every joint in screen angles, so it moves evenly the whole way round ---- */
type K = number[];
/** Smooth curve through keys, with no overshoot and no stop at each key. */
function curve(xs: K, ys: K, x: number): number {
  const n = xs.length, d = xs.slice(1).map((_, i) => (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  const m = ys.map((_, i) => i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  let i = 0; while (i < n - 2 && x > xs[i + 1]) i++;
  const h = xs[i + 1] - xs[i], t = Math.min(1, Math.max(0, (x - xs[i]) / h)), t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
}
// Keys: guard, half-way round, round with the heel lifting, knee up, strike. R = the front leg and near arm at the start.
const C: Record<string, K> = {
  yaw: [0, 90, 165, 180, 180], t: [5, 1, -8, -24, -45], h: [-5, 0, 8, 14, 20], hx: [2, 0, 3, 9, 14], hy: [-108, -109, -110, -110, -110],
  RT: [-20, -11, 0, 8, 12], RS: [18, 8, -2, -10, -14], RF: [2, 2, 2, 2, 2], LT: [25, 18, 16, 38, -95], LS: [-10, -14, -52, -118, 4], LF: [-3, -2, 4, 8, 10],
  RU: [-40, -22, 18, 32, 35], Rf: [-100, -156, -223, -235, -235], LU: [-20, 16, 24, 15, 10], Lf: [-120, -199, -238, -240, -240], foot: [22.3, 21, 18, 14, 11.6],
};
const WX = [0, 0.27, 0.5, 0.72, 1], RX = [0, 0.2, 0.4, 0.68, 1];
const rad = Math.PI / 180;
function figure(step: number): string {
  const rec = step > 30, u = step <= 24 ? step / 24 : step <= 30 ? 1 : (step - 30) / 38;
  const v = (k: string) => rec ? curve(RX, [...C[k]].reverse(), u) : curve(WX, C[k], u);
  const yaw = v('yaw'), sin = Math.sin(yaw * rad), cos = Math.cos(yaw * rad), back = yaw >= 90, m = back ? -1 : 1;
  const img = (c: string, sx = 1, sy = 1) => g(`scale(${m * sx},${sy})`, c);
  const leg = (q: 'R' | 'L') => {
    const near = (q === 'R') !== back, c = near ? 'near' : 'far', w = Math.abs(cos);
    const foot = w > 0.5 ? g(`scale(${m * Math.max(0.6, w)},1)`, part[`foot-${c}`]) : heel(!near);
    return g(`translate(${(q === 'R' ? 7 : -7) * sin},0) rotate(${v(q + 'T')})`, img(part[`thigh-${c}`]) + g(`translate(0,${A}) rotate(${v(q + 'S')})`, g(`translate(0,${B}) rotate(${v(q + 'F')})`, foot) + img(part[`shin-${c}`])));
  };
  // as in the game, the foot is drawn over the shin
  const legs = (q: 'R' | 'L') => leg(q);
  const arm = (q: 'R' | 'L') => {
    const c = (q === 'R') !== back ? 'near' : 'far', ul = 1 - 0.15 * sin, fl = 1 - 0.45 * sin;
    return g(`translate(${2 * cos + (q === 'R' ? 15 : -15) * sin},-80) rotate(${v(q + 'U')})`, img(part[`upper-${c}`], 1, ul) + g(`translate(0,${UA * ul}) rotate(${v(q + 'f')})`, img(part[`fore-${c}-red`], 1, fl)));
  };
  const hy = yaw * 1.0;
  const head = g(`translate(${v('hx')},${v('hy')}) rotate(${v('h')})`, hy < 28 ? g(`scale(${1 - hy / 250},1)`, part['head-red']) : hy < 68 ? headQuarter : hy < 112 ? headBack : hy < 150 ? g('scale(-1,1)', headQuarter) : g('scale(-1,1)', part['head-red']));
  const tw = back ? 1 : 1 - 0.2 * Math.sin(2 * yaw * rad);
  const torso = g(`scale(${m * tw},1)`, yaw < 18 ? part['torso-red'] : yaw < 45 ? torsoSide : yaw < 72 ? torsoQuarter : part['torso-back-red']);
  const upper = g(`rotate(${v('t')})`, yaw < 50 ? arm('L') + torso + head + arm('R') : yaw < 118 ? arm('L') + arm('R') + torso + head : arm('R') + torso + arm('L') + head);
  // The front foot stays put on the mat and the hips move over it; the lower foot is on the mat.
  const ank = (q: 'R' | 'L') => { const a = v(q + 'T') * rad, b = a + v(q + 'S') * rad; return { x: (q === 'R' ? 7 : -7) * sin - A * Math.sin(a) - B * Math.sin(b), y: A * Math.cos(a) + B * Math.cos(b) }; };
  const R = ank('R'), x = v('foot') - S * R.x, y = 122 - S * (Math.max(R.y, ank('L').y) + 9);
  return g(`translate(${x},${y}) scale(${S})`, (back ? legs('R') + legs('L') : legs('L') + legs('R')) + upper);
}

/** The game's own drawing, for comparison. */
function puppet(p: Pose, team: 'red' | 'blue', flip = 1): string {
  const im = (k: string) => part[k], m = p.back ? -1 : 1;
  const leg = (T: number, Sh: number, F: number, c: string) => g(`rotate(${T})`, im(`thigh-${c}`) + g(`translate(0,${A}) rotate(${Sh})`, im(`shin-${c}`) + g(`translate(0,${B}) rotate(${F})`, im(`foot-${c}`))));
  const arm = (U: number, F: number, c: string) => g(`translate(2,-80) rotate(${U})`, im(`upper-${c}`) + g(`translate(0,${UA}) rotate(${F})`, im(`fore-${c}-${team}`)));
  const head = g(`translate(${p.back?.hx ?? 2},${p.back?.hy ?? -108}) rotate(${p.h})`, im(`head-${team}`)), near = arm(p.naU, p.naF, 'near');
  return g(`translate(${p.dx * flip},${p.dy}) scale(${S * m * (p.sq ?? 1) * flip},${S})`, leg(p.fT, p.fS, p.fF, 'far') + leg(p.nT, p.nS, p.nF, 'near') +
    g(`rotate(${p.t})`, arm(p.faU, p.faF, 'far') + im(p.back ? `torso-back-${team}` : `torso-${team}`) + (p.back ? near + head : head + near)));
}
const old = (step: number) => { const f = newFighter('red'); Object.assign(f, { action: 'attack', move: 'backKick', windup: 24, recovery: 38, frame: step }); return puppet(step >= 68 ? POSES.guard : poseFor(f, 0), 'red'); };
const bg = (w = true) => `<rect x="-400" y="-400" width="1000" height="800" fill="#f2f4f8"/><rect x="-400" y="112" width="1000" height="300" fill="#3b82d0"/><rect x="-400" y="110" width="1000" height="3" fill="#ffd43b"/><ellipse cx="0" cy="118" rx="46" ry="6" fill="#000" fill-opacity=".3"/>` + (w ? `<ellipse cx="150" cy="118" rx="46" ry="6" fill="#000" fill-opacity=".3"/>${g('translate(150,0)', puppet(POSES.guard, 'blue', -1))}` : '');
const $ = (id: string) => document.getElementById(id)!;
let speed = 0.35, t0 = performance.now();
const LOOP = 68 + 30;
const buttons = [...document.querySelectorAll('button')];
const pick = (s: number) => { speed = s; t0 = performance.now(); buttons.forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.s! === s))); };
buttons.forEach((b) => b.addEventListener('click', () => pick(+b.dataset.s!)));
pick(0.35);
const tick = () => { const step = Math.min(68, Math.max(0, Math.floor(((performance.now() - t0) / 1000) * 60 * speed) % LOOP - 12)); $('old').innerHTML = bg() + old(step); $('new').innerHTML = bg() + figure(step); if (!location.search.includes('still')) requestAnimationFrame(tick); };
const steps = [0, 3, 5, 6, 7, 9, 12, 15, 18, 21, 24, 34, 38, 42, 46, 50, 54, 60];
$('strip').innerHTML = steps.map((s) => `<svg viewBox="-85 -160 260 305">${bg(false)}${figure(s)}<text x="-78" y="-142" font-size="15">step ${s}</text></svg>`).join('');
tick();
