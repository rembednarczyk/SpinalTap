import type { FigureShape } from "@seki/engine";

const FOOT = /foot|toe|shoe/;

/**
 * How high the lower foot stands over the floor (y = 0), cm; below it negative. On a file without foot bones the
 * lowest point of the whole figure.
 */
export const feetOver = ({ parts, boneNames }: FigureShape): number => {
  let [foot, any] = [Infinity, Infinity];
  for (const { positions, bones } of parts)
    bones.forEach((b, v) => {
      const y = positions[v * 3 + 1]!;
      any = Math.min(any, y);
      if (b >= 0 && FOOT.test(boneNames[b]!)) foot = Math.min(foot, y);
    });
  return (Number.isFinite(foot) ? foot : any) * 100;
};
