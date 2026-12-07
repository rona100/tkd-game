// Body parts in the comic-ink style, ported from the approved mockup
// (docs/superpowers/specs/images/source/parts.js). Each part has its joint at
// (0,0) with the limb pointing down +y. Colors and paths are kept exactly.
import { WORLD_SCALE } from '../logic/constants';
import type { Side } from '../logic/types';
import { RENDER_SCALE } from '../ui/renderScale';

export const INK = '#151515';
const W = 2.4;
const SKIN = '#f2c7a2';
const SKIN_S = '#d9a47c';
interface Tone { b: string; s: string }
const CLOTH: Record<'near' | 'far', Tone> = { near: { b: '#ffffff', s: '#d0d8e3' }, far: { b: '#e6eaf0', s: '#bcc6d3' } };
export const TEAM: Record<Side, Tone> = { red: { b: '#e8322f', s: '#b01d1d' }, blue: { b: '#2f62d9', s: '#1c3d9a' } };

const part = (outline: string, fill: string, extras: string) =>
  `<path d="${outline}" fill="${fill}"/>${extras}<path d="${outline}" fill="none" stroke="${INK}" stroke-width="${W}" stroke-linejoin="round"/>`;
const fold = (d: string, w = 1.3) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round"/>`;

const thigh = (c: Tone) => part(
  'M-15,0 A15,15 0 0 1 15,0 C16,20 14,40 12,58 A12,12 0 0 1 -12,58 C-14,40 -17,20 -15,0 Z', c.b,
  `<path d="M-15,0 C-17,20 -14,40 -12,58 L-4,60 C-7,40 -8,20 -6,2 Z" fill="${c.s}"/>` +
  fold('M3,12 C7,20 8,28 5,36') + fold('M-1,40 C2,46 3,51 1,56', 1.1));
const shin = (c: Tone) => part(
  'M-12,0 A12,12 0 0 1 12,0 C13,20 14,38 17,55 L-17,55 C-14,38 -13,20 -12,0 Z', c.b,
  `<path d="M-12,0 C-13,20 -14,38 -17,55 L-7,55 C-7,38 -6,20 -4,2 Z" fill="${c.s}"/>` +
  fold('M4,10 C8,20 9,30 6,40') + fold('M-1,30 C1,38 2,46 0,52', 1.1));
const foot = (far: boolean) => part(
  'M-9,-7 C-2,-10 9,-8 15,-5 C21,-3 28,-2 31,1 C33,4 31,8 27,8 L-7,8 C-12,8 -13,2 -12,-1 C-11,-4 -10,-6 -9,-7 Z',
  far ? '#2b2f36' : '#3a3f48',
  `<path d="M22,-2.6 C27,-2 30,-1 31,1 C33,4 31,8 27,8 L22,8 Z" fill="${far ? SKIN_S : SKIN}"/>` +
  `<path d="M4,-8 L6,8" stroke="#8a929c" stroke-width="2"/>`);
const upper = (c: Tone) => part(
  'M-11,0 A11,11 0 0 1 11,0 C12,15 12,30 11,40 A11,11 0 0 1 -11,40 C-12,30 -12,15 -11,0 Z', c.b,
  `<path d="M-11,0 C-12,15 -12,30 -11,40 L-4,42 C-5,30 -5,15 -3,2 Z" fill="${c.s}"/>` + fold('M3,10 C5,18 5,26 3,32'));
const fore = (c: Tone, team: Side, far: boolean) =>
  `<rect x="-5" y="28" width="10" height="8" fill="${far ? SKIN_S : SKIN}" stroke="${INK}" stroke-width="1.5"/>` +
  part('M-10,0 A10,10 0 0 1 10,0 C10,12 11,22 13,30 L-13,30 C-11,22 -10,12 -10,0 Z', c.b,
    `<path d="M-10,0 C-10,12 -11,22 -13,30 L-5,30 C-5,22 -4,12 -3,2 Z" fill="${c.s}"/>` + fold('M2,8 C4,14 4,20 3,25', 1.1)) +
  `<g transform="translate(0,42)">` +
    part('M-9,-6 C-9,-9 -6,-10 0,-10 C6,-10 9,-9 9,-5 L9,6 C9,10 6,11 0,11 C-6,11 -9,10 -9,6 Z', far ? TEAM[team].s : TEAM[team].b,
      `<path d="M-9,-5 L9,-5" stroke="#fff" stroke-width="2.2"/>` + fold('M-6,1 L7,1 M-6,5 L7,5', 1.1)) +
  `</g>`;
const torso = (team: Side) => {
  const t = TEAM[team];
  return `<rect x="-6" y="-89" width="14" height="21" rx="4" fill="${SKIN}" stroke="${INK}" stroke-width="1.8"/>` +
    part('M-20,9 L22,9 C23,-10 24,-30 24,-40 C25,-63 11,-73 10,-74 L-12,-74 C-26,-67 -25,-50 -24,-38 C-23,-20 -21,-5 -20,9 Z', '#ffffff',
      `<path d="M-24,-38 C-25,-50 -26,-67 -12,-74 L-8,-72 C-16,-60 -16,-40 -14,-20 L-12,9 L-20,9 C-21,-5 -23,-20 -24,-38 Z" fill="${CLOTH.near.s}"/>`) +
    `<path d="M10,-74 L1,-56 L-7,-74" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>` +
    part('M-18,-5 L22,-5 C23,-15 23,-28 23,-38 C23,-57 12,-64 9,-65 L-11,-65 C-21,-59 -22,-50 -22,-38 C-22,-26 -20,-14 -18,-5 Z', t.b,
      `<path d="M-22,-38 C-22,-50 -21,-59 -11,-65 L-6,-64 C-13,-55 -13,-38 -12,-24 L-10,-5 L-18,-5 C-20,-14 -22,-26 -22,-38 Z" fill="${t.s}"/>` +
      `<path d="M-17,-22 C0,-20 10,-20 22,-22" fill="none" stroke="${t.s}" stroke-width="2"/>` +
      `<circle cx="8" cy="-40" r="7" fill="none" stroke="${t.s}" stroke-width="2"/>`) +
    `<path d="M-8,-65 C-7,-69 -5,-72 -3,-75" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>` +
    part('M-21,-3 L23,-3 L23,5 L-21,5 Z', '#161616', '') +
    part('M15,-5 L25,-5 L25,6 L15,6 Z', '#161616', '') +
    part('M18,6 C19,13 20,19 22,25 L27,24 C26,18 24,12 23,6 Z', '#161616', '') +
    part('M21,6 C24,12 27,16 31,21 L35,19 C32,14 28,10 25,5 Z', '#161616', '');
};
const head = (team: Side) => {
  const t = TEAM[team];
  return part('M18,0 A18,18 0 1 1 -18,0 A18,18 0 1 1 18,0 Z', t.b,
      `<path d="M-4,-17.5 C-14,-14 -18,-4 -16,6 C-14,12 -9,16 -4,17.5 C-12,10 -13,-8 -4,-17.5 Z" fill="${t.s}"/>` +
      fold('M-14,-9 C-6,-17 4,-19 11,-15', 1.5)) +
    `<circle cx="-3" cy="2" r="5.5" fill="${t.s}" stroke="${INK}" stroke-width="1.6"/><circle cx="-3" cy="2" r="2.2" fill="${INK}"/>` +
    part('M1,-12 C8,-14 14,-12 16,-6 C17,-3 17,-1 20,2 C21,3 20,4 18,4.5 C18,6 18,7 17,8 C17,10 16,12 14,14 C10,17 5,17 2,15 C-1,8 -1,-4 1,-12 Z', SKIN,
      `<path d="M1,-12 C-1,-4 -1,8 2,15 C4,8 4,-4 5,-12 Z" fill="${SKIN_S}"/>`) +
    fold('M8,-7.5 L14.5,-7', 2.2) + fold('M10,-3.2 L14,-3', 1.8) + fold('M12,9.5 L16,9', 1.3) +
    fold('M2,14 C6,18 10,19 13,17', 2.6);
};

export type PartKey =
  | 'thigh-near' | 'thigh-far' | 'shin-near' | 'shin-far' | 'foot-near' | 'foot-far' | 'upper-near' | 'upper-far'
  | 'fore-near-red' | 'fore-far-red' | 'fore-near-blue' | 'fore-far-blue'
  | 'torso-red' | 'torso-blue' | 'head-red' | 'head-blue';

type Shape = 'thigh' | 'shin' | 'foot' | 'upper' | 'fore' | 'torso' | 'head';

/** [x, y, w, h] around each joint at (0,0), stroke padding included. */
export const PART_BOXES: Record<Shape, [number, number, number, number]> = {
  thigh: [-20, -18, 40, 92],
  shin: [-20, -15, 40, 73],
  foot: [-16, -13, 52, 24],
  upper: [-15, -14, 30, 68],
  fore: [-16, -13, 32, 70],
  torso: [-29, -92, 68, 120],
  head: [-21, -21, 44, 44],
};

/**
 * Textures are rasterized at this multiple of world units, then drawn at 1/TEX_SCALE: enough
 * detail for the largest puppet (WORLD_SCALE) at the render scale, so parts are never stretched.
 */
export const TEX_SCALE = Math.max(3, Math.ceil(WORLD_SCALE * RENDER_SCALE));

const FRAGMENTS: Record<PartKey, () => string> = {
  'thigh-near': () => thigh(CLOTH.near),
  'thigh-far': () => thigh(CLOTH.far),
  'shin-near': () => shin(CLOTH.near),
  'shin-far': () => shin(CLOTH.far),
  'foot-near': () => foot(false),
  'foot-far': () => foot(true),
  'upper-near': () => upper(CLOTH.near),
  'upper-far': () => upper(CLOTH.far),
  'fore-near-red': () => fore(CLOTH.near, 'red', false),
  'fore-far-red': () => fore(CLOTH.far, 'red', true),
  'fore-near-blue': () => fore(CLOTH.near, 'blue', false),
  'fore-far-blue': () => fore(CLOTH.far, 'blue', true),
  'torso-red': () => torso('red'),
  'torso-blue': () => torso('blue'),
  'head-red': () => head('red'),
  'head-blue': () => head('blue'),
};

export const ALL_PART_KEYS = Object.keys(FRAGMENTS) as PartKey[];

export const shapeOf = (key: PartKey): Shape => key.split('-')[0] as Shape;

export function partSvg(key: PartKey): string {
  const [x, y, w, h] = PART_BOXES[shapeOf(key)];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w * TEX_SCALE}" height="${h * TEX_SCALE}" viewBox="${x} ${y} ${w} ${h}">${FRAGMENTS[key]()}</svg>`;
}
