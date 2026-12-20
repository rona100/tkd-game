/** A smooth curve through (xs, ys) that neither overshoots a key nor stops at it. */
export function curve(xs: number[], ys: number[], x: number): number {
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
