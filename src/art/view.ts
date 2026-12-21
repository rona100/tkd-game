// What the fighter looks like part-way round: which drawings show, and where the joints sit, by how
// far the body has turned, or how far the chest has come round towards us. Pure numbers; Puppet draws them and the rig sums measure them.

/** The shoulder joint's x in torso space, seen from the side. */
export const SHOULDER_X = 2;
/** Half the distance between the hip joints, and between the shoulders, seen from straight behind. */
const HIP_HALF = 7;
const SHOULDER_HALF = 15;

/** What a pose says about the side of the body we see. */
export interface Turned {
  /** 0 (when absent) faces the opponent, 90 shows the whole back, 180 faces away from the opponent. */
  yaw?: number;
  /** 0 (when absent) is the side view, 1 has the chest fully towards us. Never used with a yaw. */
  open?: number;
}

export interface View {
  /** Past half-way the figure is drawn mirrored, so its angles are mirrored too (a pose's dx is still forward). */
  mirrored: boolean;
  /** 'half' and 'chest' have the chest half-way and fully towards us. */
  torso: 'front' | 'side' | 'quarter' | 'back' | 'half' | 'chest';
  head: 'side' | 'quarter' | 'back';
  foot: 'side' | 'heel';
  /** Drawn widths: a body part seen at an angle is a little narrower. */
  torsoWidth: number;
  headWidth: number;
  footWidth: number;
  /** The near leg's hip joint is this far forward in the figure's space, the far leg's as far back. */
  hip: number;
  /** Drawn thigh lengths: a leg folded under the body comes towards us a little. */
  thigh: { far: number; near: number };
  /** The far leg is the one nearer to us: drawn on top, in the near leg's tones, and the far arm with it. */
  swapped: boolean;
  /** Shoulder joints' x in torso space, and how far down they come. */
  shoulder: { far: number; near: number };
  shoulderDrop: number;
  /** Drawn arm lengths: arms held in front of the body point away from the viewer half-way round. */
  upper: number;
  fore: number;
  /** Draw order: the torso between the arms; both arms behind it; between them with the head in front; or both in front. */
  arms: 'around' | 'behind' | 'back' | 'front';
}

/** The view of a pose. */
export const viewOf = (p: Turned): View => (p.open ? openView(p.open) : viewAt(p.yaw ?? 0));

/** The chest coming round towards us (the jumping side kick's reference: images/source/jumping-side-kick.ts). */
function openView(open: number): View {
  const swapped = open > 0.45;
  return {
    ...viewAt(0),
    torso: open < 0.2 ? 'front' : open < 0.75 ? 'half' : 'chest',
    hip: -HIP_HALF * open,
    thigh: { far: 1, near: 1 - 0.14 * open },
    swapped,
    shoulder: { far: SHOULDER_X + 13 * open, near: SHOULDER_X - 17 * open },
    shoulderDrop: 4 * open,
    arms: swapped ? 'front' : 'around',
  };
}

/** `yaw`: 0 faces the opponent, 90 shows the whole back, 180 faces away from the opponent. */
export function viewAt(yaw: number): View {
  const rad = (yaw * Math.PI) / 180;
  const sin = Math.sin(rad);
  const side = Math.abs(Math.cos(rad));
  const fromSide = Math.min(yaw, 180 - yaw);
  const head = fromSide < 28 ? 'side' : fromSide < 68 ? 'quarter' : 'back';
  const foot = side > 0.5 ? 'side' : 'heel';
  return {
    mirrored: yaw >= 90,
    torso: yaw < 18 ? 'front' : yaw < 45 ? 'side' : yaw < 72 ? 'quarter' : 'back',
    head,
    foot,
    torsoWidth: yaw < 90 ? 1 - 0.2 * Math.sin(2 * rad) : 1,
    headWidth: head === 'side' ? 1 - fromSide / 250 : 1,
    footWidth: foot === 'side' ? Math.max(0.6, side) : 1,
    hip: HIP_HALF * sin,
    thigh: { far: 1, near: 1 },
    swapped: false,
    shoulderDrop: 0,
    shoulder: { far: SHOULDER_X * side - SHOULDER_HALF * sin, near: SHOULDER_X * side + SHOULDER_HALF * sin },
    upper: 1 - 0.15 * sin,
    fore: 1 - 0.45 * sin,
    arms: yaw < 50 ? 'around' : yaw < 118 ? 'behind' : 'back',
  };
}
