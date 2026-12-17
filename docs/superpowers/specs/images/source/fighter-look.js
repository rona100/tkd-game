// The approved fighter look (style A, "clean ink, realistic"), from the 2026-12-17 look samples.
// Reference for src/art/: body-part shapes (R), colors, lighting (LOOKS.a), rig sizes (RIGS.real)
// and the sample poses, including the back-kick back view for stage 4. Written for a design
// canvas component (DCLogic), so it is a reference, not code the game imports.
const INK = '#151515';
const circle = (cx, cy, r) => `M${cx - r},${cy} a${r},${r} 0 1 0 ${2 * r},0 a${r},${r} 0 1 0 ${-2 * r},0 Z`;
const raw = (d, s, w, f) => ({ d: d, f: f || 'none', s: s || 'none', w: w || 0, o: 1 });

/* ---------- Today's comic-ink parts, as in src/art/parts.ts ---------- */
const T_SKIN = '#f2c7a2', T_SKIN_S = '#d9a47c';
const T_CLOTH = { near: { b: '#ffffff', s: '#d0d8e3' }, far: { b: '#e6eaf0', s: '#bcc6d3' } };
const T_TEAM = { red: { b: '#e8322f', s: '#b01d1d' }, blue: { b: '#2f62d9', s: '#1c3d9a' } };
const tPart = (o, fill, extras) => [{ d: o, f: fill }].concat(extras, [{ d: o, f: 'none', s: INK, w: 2.4 }]);
const fold = (d, w) => ({ d: d, f: 'none', s: INK, w: w || 1.3 });

function todayParts(team) {
  const t = T_TEAM[team];
  const thigh = (c) => tPart('M-15,0 A15,15 0 0 1 15,0 C16,20 14,40 12,58 A12,12 0 0 1 -12,58 C-14,40 -17,20 -15,0 Z', c.b,
    [{ d: 'M-15,0 C-17,20 -14,40 -12,58 L-4,60 C-7,40 -8,20 -6,2 Z', f: c.s }, fold('M3,12 C7,20 8,28 5,36'), fold('M-1,40 C2,46 3,51 1,56', 1.1)]);
  const shin = (c) => tPart('M-12,0 A12,12 0 0 1 12,0 C13,20 14,38 17,55 L-17,55 C-14,38 -13,20 -12,0 Z', c.b,
    [{ d: 'M-12,0 C-13,20 -14,38 -17,55 L-7,55 C-7,38 -6,20 -4,2 Z', f: c.s }, fold('M4,10 C8,20 9,30 6,40'), fold('M-1,30 C1,38 2,46 0,52', 1.1)]);
  const foot = (far) => tPart('M-9,-7 C-2,-10 9,-8 15,-5 C21,-3 28,-2 31,1 C33,4 31,8 27,8 L-7,8 C-12,8 -13,2 -12,-1 C-11,-4 -10,-6 -9,-7 Z',
    far ? '#2b2f36' : '#3a3f48',
    [{ d: 'M22,-2.6 C27,-2 30,-1 31,1 C33,4 31,8 27,8 L22,8 Z', f: far ? T_SKIN_S : T_SKIN }, raw('M4,-8 L6,8', '#8a929c', 2)]);
  const upper = (c) => tPart('M-11,0 A11,11 0 0 1 11,0 C12,15 12,30 11,40 A11,11 0 0 1 -11,40 C-12,30 -12,15 -11,0 Z', c.b,
    [{ d: 'M-11,0 C-12,15 -12,30 -11,40 L-4,42 C-5,30 -5,15 -3,2 Z', f: c.s }, fold('M3,10 C5,18 5,26 3,32')]);
  const fore = (c, far) => [raw('M-5,28 L5,28 L5,36 L-5,36 Z', INK, 1.5, far ? T_SKIN_S : T_SKIN)]
    .concat(tPart('M-10,0 A10,10 0 0 1 10,0 C10,12 11,22 13,30 L-13,30 C-11,22 -10,12 -10,0 Z', c.b,
      [{ d: 'M-10,0 C-10,12 -11,22 -13,30 L-5,30 C-5,22 -4,12 -3,2 Z', f: c.s }, fold('M2,8 C4,14 4,20 3,25', 1.1)]))
    .concat(tPart('M-9,36 C-9,33 -6,32 0,32 C6,32 9,33 9,37 L9,48 C9,52 6,53 0,53 C-6,53 -9,52 -9,48 Z', far ? t.s : t.b,
      [raw('M-9,37 L9,37', '#ffffff', 2.2), fold('M-6,43 L7,43 M-6,47 L7,47', 1.1)]));
  const torso = [raw('M-2,-89 L4,-89 A4,4 0 0 1 8,-85 L8,-72 A4,4 0 0 1 4,-68 L-2,-68 A4,4 0 0 1 -6,-72 L-6,-85 A4,4 0 0 1 -2,-89 Z', INK, 1.8, T_SKIN)]
    .concat(tPart('M-20,9 L22,9 C23,-10 24,-30 24,-40 C25,-63 11,-73 10,-74 L-12,-74 C-26,-67 -25,-50 -24,-38 C-23,-20 -21,-5 -20,9 Z', '#ffffff',
      [{ d: 'M-24,-38 C-25,-50 -26,-67 -12,-74 L-8,-72 C-16,-60 -16,-40 -14,-20 L-12,9 L-20,9 C-21,-5 -23,-20 -24,-38 Z', f: T_CLOTH.near.s }]))
    .concat([raw('M10,-74 L1,-56 L-7,-74', INK, 4.5)])
    .concat(tPart('M-18,-5 L22,-5 C23,-15 23,-28 23,-38 C23,-57 12,-64 9,-65 L-11,-65 C-21,-59 -22,-50 -22,-38 C-22,-26 -20,-14 -18,-5 Z', t.b,
      [{ d: 'M-22,-38 C-22,-50 -21,-59 -11,-65 L-6,-64 C-13,-55 -13,-38 -12,-24 L-10,-5 L-18,-5 C-20,-14 -22,-26 -22,-38 Z', f: t.s },
       raw('M-17,-22 C0,-20 10,-20 22,-22', t.s, 2), raw(circle(8, -40, 7), t.s, 2)]))
    .concat([raw('M-8,-65 C-7,-69 -5,-72 -3,-75', INK, 3.5)])
    .concat(tPart('M-21,-3 L23,-3 L23,5 L-21,5 Z', '#161616', []))
    .concat(tPart('M15,-5 L25,-5 L25,6 L15,6 Z', '#161616', []))
    .concat(tPart('M18,6 C19,13 20,19 22,25 L27,24 C26,18 24,12 23,6 Z', '#161616', []))
    .concat(tPart('M21,6 C24,12 27,16 31,21 L35,19 C32,14 28,10 25,5 Z', '#161616', []));
  const head = tPart(circle(0, 0, 18), t.b,
      [{ d: 'M-4,-17.5 C-14,-14 -18,-4 -16,6 C-14,12 -9,16 -4,17.5 C-12,10 -13,-8 -4,-17.5 Z', f: t.s }, fold('M-14,-9 C-6,-17 4,-19 11,-15', 1.5)])
    .concat([raw(circle(-3, 2, 5.5), INK, 1.6, t.s), raw(circle(-3, 2, 2.2), 'none', 0, INK)])
    .concat(tPart('M1,-12 C8,-14 14,-12 16,-6 C17,-3 17,-1 20,2 C21,3 20,4 18,4.5 C18,6 18,7 17,8 C17,10 16,12 14,14 C10,17 5,17 2,15 C-1,8 -1,-4 1,-12 Z', T_SKIN,
      [{ d: 'M1,-12 C-1,-4 -1,8 2,15 C4,8 4,-4 5,-12 Z', f: T_SKIN_S }]))
    .concat([fold('M8,-7.5 L14.5,-7', 2.2), fold('M10,-3.2 L14,-3', 1.8), fold('M12,9.5 L16,9', 1.3), fold('M2,14 C6,18 10,19 13,17', 2.6)]);
  return {
    thighF: thigh(T_CLOTH.far), thighN: thigh(T_CLOTH.near), shinF: shin(T_CLOTH.far), shinN: shin(T_CLOTH.near),
    footF: foot(true), footN: foot(false), upperF: upper(T_CLOTH.far), upperN: upper(T_CLOTH.near),
    foreF: fore(T_CLOTH.far, true), foreN: fore(T_CLOTH.near, false), torso: torso, torsoBack: torso, head: head,
  };
}

/* ---------- The new, realistic figure: one set of shapes, three ways of lighting it ---------- */
const R = {
  thigh: { o: 'M-17,0 C-17,-10 17,-10 17,0 C18,22 15,46 12,68 C12,76 -12,76 -12,68 C-15,46 -19,22 -17,0 Z', s: 'M-17,0 C-19,22 -15,46 -12,68 C-10,72 -7,73 -5,73 C-8,50 -9,24 -7,2 Z', h: 'M17,2 C18,22 15,46 12,66 L9,66 C12,46 14,22 13,4 Z', l: 'M4,14 C8,24 8,34 5,42 M-2,48 C1,54 2,60 0,66' },
  shin: { o: 'M-12,0 C-12,-8 12,-8 12,0 C13,22 13,44 15,62 L-15,62 C-13,44 -13,22 -12,0 Z', s: 'M-12,0 C-13,22 -13,44 -15,62 L-7,62 C-6,44 -6,22 -5,2 Z', h: 'M12,4 C13,24 13,44 14,60 L11,60 C10,44 10,24 9,6 Z', l: 'M3,12 C6,20 6,30 4,38' },
  foot: { o: 'M-10,-6 C-4,-10 8,-9 16,-6 C24,-4 32,-3 35,1 C37,5 34,9 29,9 L-8,9 C-13,9 -14,2 -13,-1 C-12,-4 -11,-5 -10,-6 Z', s: 'M-13,3 L35,3 C36,6 33,9 29,9 L-8,9 C-12,9 -13,6 -13,3 Z', h: 'M-8,-6 C0,-9 10,-8 16,-5 L15,-3 C8,-6 0,-7 -8,-4 Z', l: 'M4,-8 L6,2' },
  upper: { o: 'M-11,0 C-11,-9 11,-9 11,0 C12,14 12,30 10,42 C10,49 -10,49 -10,42 C-12,30 -12,14 -11,0 Z', s: 'M-11,0 C-12,14 -12,30 -10,42 C-9,46 -6,47 -4,47 C-5,30 -5,14 -3,2 Z', h: 'M11,4 C12,16 12,30 10,40 L8,40 C9,30 9,16 8,6 Z', l: 'M3,12 C5,20 5,28 3,34' },
  sleeve: { o: 'M-9,0 C-9,-8 9,-8 9,0 C10,12 11,22 12,30 L-12,30 C-11,22 -10,12 -9,0 Z', s: 'M-9,0 C-10,12 -11,22 -12,30 L-5,30 C-5,22 -4,12 -3,2 Z', h: 'M9,3 C10,13 10,22 11,28 L8,28 C8,22 7,13 7,5 Z', l: 'M2,8 C4,14 4,20 3,25' },
  wrist: { o: 'M-5,28 L5,28 L5,35 L-5,35 Z' },
  glove: { o: 'M-9,36 C-9,33 -6,32 0,32 C6,32 9,33 9,37 L9,48 C9,52 6,53 0,53 C-6,53 -9,52 -9,48 Z', s: 'M-9,37 L-9,48 C-9,52 -6,53 0,53 L-2,53 C-4,49 -4,40 -3,32 C-7,32 -9,34 -9,37 Z', h: 'M9,39 L9,47 C9,50 8,51 6,52 L6,39 Z', l: 'M-6,44 L7,44 M-6,48 L7,48' },
  neck: { o: 'M-6,-100 L7,-100 L8,-78 L-6,-78 Z', s: 'M-6,-100 L-1,-100 L-1,-78 L-6,-78 Z' },
  dobok: { o: 'M-19,8 L21,8 C22,-10 23,-30 24,-46 C25,-66 15,-80 8,-84 L-12,-84 C-24,-78 -26,-62 -25,-46 C-24,-26 -21,-8 -19,8 Z', s: 'M-25,-46 C-26,-62 -24,-78 -12,-84 L-8,-82 C-16,-70 -17,-50 -15,-26 L-13,8 L-19,8 C-21,-8 -24,-26 -25,-46 Z', h: 'M22,-48 C23,-62 15,-76 8,-82 C17,-78 25,-66 24,-46 L23,-20 L21,-20 Z' },
  hogu: { o: 'M-21,-4 L23,-4 C24,-16 24,-30 24,-44 C24,-60 15,-70 10,-72 L-12,-72 C-22,-66 -23,-56 -23,-44 C-23,-30 -22,-16 -21,-4 Z', s: 'M-23,-44 C-23,-56 -22,-66 -12,-72 L-6,-71 C-13,-60 -14,-44 -13,-28 L-11,-4 L-21,-4 C-22,-16 -23,-30 -23,-44 Z', h: 'M24,-44 C24,-30 24,-16 23,-6 L20,-6 C21,-16 21,-30 21,-44 C21,-56 16,-64 11,-68 C16,-66 24,-58 24,-44 Z' },
  dobokBack: { o: 'M-21,8 L22,8 C23,-10 25,-30 26,-48 C27,-68 17,-82 8,-86 L-10,-86 C-22,-82 -27,-68 -26,-48 C-25,-30 -23,-10 -21,8 Z', s: 'M-26,-48 C-27,-68 -22,-82 -10,-86 L-6,-84 C-15,-72 -17,-52 -15,-28 L-13,8 L-21,8 C-23,-10 -25,-30 -26,-48 Z', h: 'M24,-50 C25,-66 16,-80 8,-84 C18,-80 27,-68 26,-48 L25,-22 L23,-22 Z', l: 'M-14,-66 C-8,-60 -6,-54 -7,-48 M16,-66 C10,-60 9,-54 10,-48' },
  hoguBackL: { o: 'M-24,-46 C-24,-58 -20,-68 -12,-72 L-4,-72 C-5,-50 -5,-26 -4,-4 L-22,-4 C-23,-18 -24,-32 -24,-46 Z', s: 'M-24,-46 C-24,-58 -20,-68 -12,-72 L-9,-71 C-15,-60 -16,-44 -15,-28 L-14,-4 L-22,-4 C-23,-18 -24,-32 -24,-46 Z' },
  hoguBackR: { o: 'M24,-46 C24,-58 20,-68 12,-72 L4,-72 C5,-50 5,-26 4,-4 L22,-4 C23,-18 24,-32 24,-46 Z', h: 'M24,-46 C24,-58 20,-68 12,-72 L15,-71 C19,-64 21,-56 21,-46 L20,-6 L22,-4 C23,-18 24,-32 24,-46 Z' },

  belt: { o: 'M-21,-3 L24,-3 L24,6 L-21,6 Z', h: 'M-19,-2 L23,-2 L23,0 L-19,0 Z' },
  beltBack: { o: 'M-22,-3 L23,-3 L23,6 L-22,6 Z', h: 'M-20,-2 L22,-2 L22,0 L-20,0 Z' },
  knot: { o: 'M15,-5 L25,-5 L25,7 L15,7 Z' },
  tail1: { o: 'M18,7 C19,14 20,20 22,27 L27,26 C26,19 24,13 23,7 Z' },
  tail2: { o: 'M21,7 C24,13 27,17 31,22 L35,20 C32,15 28,11 25,6 Z' },
  guard: { o: 'M-16,6 C-18,-6 -14,-21 0,-23 C9,-24 16,-20 17,-12 L16,-9 C11,-11 7,-10 5,-6 C3.5,-2 4.5,4 6.5,10 C6.5,13.5 4.5,15.5 1,16.5 C-6,17.5 -13,14 -16,6 Z', s: 'M-6,-22 C-15,-18 -18,-6 -16,4 C-14,11 -9,15.5 -3,17 C-11,10 -12,-8 -6,-22 Z', h: 'M-6,-21 C2,-24 11,-22 15,-15 L13,-13.5 C9,-19 1,-21 -5,-19 Z', l: 'M-10,-14 C-4,-19 4,-20 10,-17' },
  skull: { o: 'M-14,8 C-16,-4 -12,-17 0,-19 C9,-20 15,-15 16,-8 C17,-5 17,-3 17,-2 C18,0 20,2 21,4 C21.5,5 20.5,5.8 19,6 C19,7.5 19.5,8.5 18.5,9.5 C19,10.5 18.5,11.5 17.5,12 C17.5,14 16,16.5 12,17 C8,17.5 4,16 2,14 C-2,15 -8,14 -14,8 Z', s: 'M2,14 C4,16 8,17.5 12,17 C10,15 7,13 6,10 Z', h: 'M16.5,-7 C17,-4 17,-2.5 17.5,-1.5 L16.5,-1.2 C16,-3 15.8,-5 15.5,-7 Z' },
};

const BASE_TONES = {
  cloth: { k: 'cloth', b: '#fbfcfe', s: '#cfd6e0', h: '#ffffff' },
  clothF: { k: 'clothF', b: '#e4e8ee', s: '#b8c2cf', h: '#f3f5f8' },
  red: { k: 'red', b: '#e3302d', s: '#a91b1b', h: '#ff7a6b' },
  blue: { k: 'blue', b: '#2f62d9', s: '#1b3c94', h: '#79a0ff' },
  skin: { k: 'skin', b: '#f0c3a0', s: '#d29c78', h: '#ffe2cc' },
  foot: { k: 'foot', b: '#3a3f48', s: '#22262c', h: '#6b737f' },
  footF: { k: 'footF', b: '#2b2f36', s: '#1a1d22', h: '#555c66' },
  belt: { k: 'belt', b: '#181818', s: '#0b0b0b', h: '#4a4a4a' },
};
const C_SHADES = { cloth: '#9eabbd', clothF: '#8c99ac', red: '#851111', blue: '#122a6e', skin: '#b5805e', foot: '#15181c', footF: '#101215' };

const LOOKS = {
  a: { ow: 2.2, oc: INK, lw: 1.2, line: 'ink', shO: 1, hiO: 0.85 },
  b: { ow: 1, oc: 'rgba(20,24,32,0.45)', lw: 1.4, line: 'tone', shO: 0.5, hiO: 0.6, grad: true },
  c: { ow: 1.6, oc: INK, lw: 1.1, line: 'ink', shO: 1, hiO: 1, rim: '#fff1cc' },
};

function realParts(look, team, hb) {
  const L = LOOKS[look];
  const T = {};
  Object.keys(BASE_TONES).forEach((k) => {
    T[k] = Object.assign({}, BASE_TONES[k]);
    if (look === 'c' && C_SHADES[k]) T[k].s = C_SHADES[k];
  });
  const tm = T[team];
  const shp = (sh, tone) => {
    const out = [{ d: sh.o, f: L.grad ? `url(#gb-${tone.k})` : tone.b }];
    if (sh.s) out.push({ d: sh.s, f: tone.s, o: L.shO });
    if (sh.h) out.push({ d: sh.h, f: L.rim || tone.h, o: L.hiO });
    if (sh.l) out.push({ d: sh.l, f: 'none', s: L.line === 'tone' ? tone.s : INK, w: L.lw });
    out.push({ d: sh.o, f: 'none', s: L.oc, w: L.ow });
    return out;
  };
  const softInk = L.grad ? 'rgba(20,24,32,0.55)' : INK;
  const fore = (cloth) => shp(R.wrist, T.skin).concat(shp(R.sleeve, cloth), shp(R.glove, tm), [raw('M-9,38 L9,38', '#ffffff', 2.2)]);
  const torso = shp(R.neck, T.skin)
    .concat(shp(R.dobok, T.cloth), [raw('M8,-84 L0,-66 L-8,-84', INK, 4.5)])
    .concat(shp(R.hogu, tm), [raw('M-21,-26 C0,-24 12,-24 24,-26', tm.s, 2), raw(circle(8, -46, 8), tm.s, 2), raw('M-7,-71 C-6,-76 -4,-80 -2,-84', softInk, 3.5)])
    .concat(shp(R.belt, T.belt), shp(R.knot, T.belt), shp(R.tail1, T.belt), shp(R.tail2, T.belt));
  const hx = hb[0], hy = hb[1];
  const neckBack = { o: `M-9,-80 C-9,-88 ${hx - 8},${hy + 18} ${hx - 8},${hy + 8} L${hx + 7},${hy + 8} C${hx + 7},${hy + 18} 9,-88 9,-80 Z`, s: `M-9,-80 C-9,-88 ${hx - 8},${hy + 18} ${hx - 8},${hy + 8} L${hx - 2},${hy + 8} C${hx - 2},${hy + 18} -3,-88 -3,-80 Z` };
  const torsoBack = shp(R.dobokBack, T.cloth)
    .concat(shp(neckBack, T.skin), [raw('M-9,-85 C-3,-88 5,-88 9,-85', INK, 4.5)])
    .concat(shp(R.hoguBackL, tm), shp(R.hoguBackR, tm), [raw('M-7,-61 L7,-61 L7,-56 L-7,-56 Z', softInk, 1.2, tm.s), raw('M-7,-33 L7,-33 L7,-28 L-7,-28 Z', softInk, 1.2, tm.s), raw('M-10,-72 C-8,-78 -6,-82 -4,-85 M10,-72 C8,-78 6,-82 4,-85', softInk, 3.5)])
    .concat(shp(R.beltBack, T.belt));

  const head = shp(R.skull, T.skin)
    .concat([{ d: 'M5,-6 C3.5,-2 4.5,4 6.5,10 L8.5,9.5 C7,4 6.5,-2 7.5,-6.5 Z', f: T.skin.s, o: L.shO }], shp(R.guard, tm), [raw(circle(-3, 2, 4.5), softInk, 1.4, tm.s), raw(circle(-3, 2, 1.8), 'none', 0, INK)])
    .concat([raw('M10.5,-2.5 C12,-3.8 14,-3.8 15.2,-2.6 C14,-1.6 12,-1.5 10.5,-2.5 Z', INK, 1, '#ffffff'), raw(circle(13.8, -2.7, 1.1), 'none', 0, INK)])
    .concat([raw('M10,-6.2 C12,-7.2 14.5,-7.2 16.3,-6.2', INK, 1.8), raw('M18,4.6 C18.6,5.2 19.2,5.3 19.6,5', INK, 1), raw('M17,9.6 L18.7,9.4', INK, 1.2), raw('M4,14.5 C8,18.5 12,19 15.5,17', '#222222', 2.5)]);
  return {
    thighF: shp(R.thigh, T.clothF), thighN: shp(R.thigh, T.cloth), shinF: shp(R.shin, T.clothF), shinN: shp(R.shin, T.cloth),
    footF: shp(R.foot, T.footF), footN: shp(R.foot, T.foot), upperF: shp(R.upper, T.clothF), upperN: shp(R.upper, T.cloth),
    foreF: fore(T.clothF), foreN: fore(T.cloth), torso: torso, torsoBack: torsoBack, head: head,
  };
}

/* ---------- Rig sizes, poses and backgrounds ---------- */
const RIGS = {
  today: { L1: 58, L2: 57, sh: [2, -66], hd: [2, -100], UA: 40, sole: [-12, 31, 8] },
  real: { L1: 68, L2: 64, sh: [2, -80], hd: [3, -108], UA: 42, sole: [-13, 35, 9] },
};
const POSES = {
  guard: { dx: 0, t: 5, h: -5, fT: 25, fS: -10, fF: -3, nT: -20, nS: 18, nF: 2, faU: -20, faF: -120, naU: -40, naF: -100 },
  body: { dx: -20, t: -25, h: 20, fT: 8, fS: 0, fF: -8, nT: -100, nS: -5, nF: 90, faU: 15, faF: -130, naU: 55, naF: -60 },
  back: { dx: -30, t: 45, h: -20, hm: false, hx: -14, hy: -110, fT: -12, fS: 14, fF: -2, nT: 90, nS: -4, nF: -10, faU: -35, faF: -125, naU: -10, naF: -120, back: true },
};
const BGS = {
  light: { wall: '#eef1f6', spot: 'none', floor: '#3b82d0', line: '#ffd43b', sh: 0.3, motion: INK },
  soft: { wall: 'url(#gb-wall)', spot: 'none', floor: 'url(#gb-floor)', line: '#ffd43b', sh: 0.2, motion: '#5b6472' },
  arena: { wall: '#0e131b', spot: 'url(#gc-spot)', floor: '#1b355a', line: '#ffd43b', sh: 0.55, motion: '#fff1cc' },
};
const NAMES = { today: "Today's look", a: 'Clean ink', b: 'Soft shaded', c: 'Bold sports look' };
const POSE_NAMES = { guard: 'guard', body: 'body kick', back: 'back kick' };

const rad = (a) => (a * Math.PI) / 180;
const rot = (a, x, y) => [x * Math.cos(rad(a)) - y * Math.sin(rad(a)), x * Math.sin(rad(a)) + y * Math.cos(rad(a))];
/** Where a leg's ankle is, and how low its sole reaches, with the hip at (0,0). */
function leg(rig, T, S, F) {
  const k = rot(T, 0, rig.L1);
  const a2 = rot(T + S, 0, rig.L2);
  const ankle = [k[0] + a2[0], k[1] + a2[1]];
  let low = -1e9;
  [rig.sole[0], rig.sole[1]].forEach((x) => {
    const p = rot(T + S + F, x, rig.sole[2]);
    low = Math.max(low, ankle[1] + p[1]);
  });
  return { ankle: ankle, low: low };
}
const tidy = (list) => list.map((e) => ({ d: e.d, f: e.f || 'none', s: e.s || 'none', w: e.w || 0, o: e.o == null ? 1 : e.o }));

class Component extends DCLogic {
  renderVals() {
    const look = NAMES[this.props.look] ? this.props.look : 'a';
    const team = this.props.team === 'blue' ? 'blue' : 'red';
    const poseId = POSES[this.props.pose] ? this.props.pose : 'guard';
    const p = POSES[poseId];
    const rig = look === 'today' ? RIGS.today : RIGS.real;
    const hb = p.back && look !== 'today' && p.hx != null ? [p.hx, p.hy] : rig.hd;
    const parts = look === 'today' ? todayParts(team) : realParts(look, team, hb);
    const facing = team === 'red' ? 1 : -1;
    const sx = p.back ? -facing : facing;

    const far = leg(rig, p.fT, p.fS, p.fF);
    const near = leg(rig, p.nT, p.nS, p.nF);
    const hipX = p.dx * facing;
    const hipY = -Math.max(far.low, near.low);

    let motion = '';
    if (poseId === 'body') {
      const fx = hipX + sx * near.ankle[0], fy = hipY + near.ankle[1];
      motion = `M${hipX + sx * 20},${hipY + 115} Q${hipX + sx * 70},${hipY + 70} ${fx - sx * 6},${fy + 22} M${hipX + sx * 2},${hipY + 100} Q${hipX + sx * 50},${hipY + 50} ${fx - sx * 22},${fy + 30}`;
    } else if (poseId === 'back') {
      motion = `M${hipX + 75 * facing},${hipY - 50} A100,22 0 1 ${facing > 0 ? 0 : 1} ${hipX - 70 * facing},${hipY - 32}`;
    }

    const P = {};
    Object.keys(parts).forEach((k) => { P[k] = tidy(parts[k]); });
    if (p.back) P.torso = P.torsoBack;
    P.headUnder = p.back ? [] : P.head;
    P.headOver = p.back ? P.head : [];

    const r = (a) => `rotate(${a})`;
    const j = {
      root: `translate(${hipX},${hipY}) scale(${sx},1)`,
      fT: r(p.fT), fS: `translate(0,${rig.L1}) ${r(p.fS)}`, fF: `translate(0,${rig.L2}) ${r(p.fF)}`,
      nT: r(p.nT), nS: `translate(0,${rig.L1}) ${r(p.nS)}`, nF: `translate(0,${rig.L2}) ${r(p.nF)}`,
      t: r(p.t),
      faU: `translate(${rig.sh[0]},${rig.sh[1]}) ${r(p.faU)}`, faF: `translate(0,${rig.UA}) ${r(p.faF)}`,
      naU: `translate(${rig.sh[0]},${rig.sh[1]}) ${r(p.naU)}`, naF: `translate(0,${rig.UA}) ${r(p.naF)}`,
      h: `translate(${hb[0]},${hb[1]}) ${r(p.h)}${p.back && p.hm !== false ? ' scale(-1,1)' : ''}`,
    };
    const bg = BGS[look === 'b' ? 'soft' : look === 'c' ? 'arena' : 'light'];
    return {
      P: P, j: j, bg: bg, shx: hipX, motion: motion,
      label: `${NAMES[look]}: ${team} fighter, ${POSE_NAMES[poseId]}`,
    };
  }
}
