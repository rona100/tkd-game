// What the fighter looks like part-way round: which drawings show, and where the joints sit, by how
// far the body has turned. Pure numbers; Puppet draws them and the rig sums measure them.

/** The shoulder joint's x in torso space, seen from the side. */
export const SHOULDER_X = 2;
/** Half the distance between the hip joints, and between the shoulders, seen from straight behind. */
const HIP_HALF = 7;
const SHOULDER_HALF = 15;

export interface View {
  /** Past half-way the figure is drawn mirrored, so its angles are mirrored too (a pose's dx is still forward). */
  mirrored: boolean;
  torso: 'front' | 'side' | 'quarter' | 'back';
  head: 'side' | 'quarter' | 'back';
  foot: 'side' | 'heel';
  /** Drawn widths: a body part seen at an angle is a little narrower. */
  torsoWidth: number;
  headWidth: number;
  footWidth: number;
  /** The near leg's hip joint is this far forward in the figure's space, the far leg's as far back. */
  hip: number;
  /** Shoulder joints' x in torso space. */
  shoulder: { far: number; near: number };
  /** Drawn arm lengths: arms held in front of the body point away from the viewer half-way round. */
  upper: number;
  fore: number;
  /** Draw order: the torso between the arms; both arms behind it; or between them with the head in front. */
  arms: 'around' | 'behind' | 'back';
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
    shoulder: { far: SHOULDER_X * side - SHOULDER_HALF * sin, near: SHOULDER_X * side + SHOULDER_HALF * sin },
    upper: 1 - 0.15 * sin,
    fore: 1 - 0.45 * sin,
    arms: yaw < 50 ? 'around' : yaw < 118 ? 'behind' : 'back',
  };
}
