sub('packages/engine/src/renderer/skin-under.ts',[
("""type Triangle = readonly [Vector3, Vector3, Vector3];
""","""/** A corner, the edges from it, and how far its other corners are from it at most (m, squared). */
interface Triangle {
  readonly a: Vector3;
  readonly ab: Vector3;
  readonly ac: Vector3;
  readonly reach: number;
}
"""),
("""const covers = ([a, ab, ac]: Triangle, from: Vector3, way: Vector3): boolean => {
""","""const covers = ({ a, ab, ac, reach }: Triangle, from: Vector3, way: Vector3): boolean => {
  // Most are nowhere near the line.
  const [x, y, z] = [a.x - from.x, a.y - from.y, a.z - from.z];
  const along = x * way.x + y * way.y + z * way.z;
  if (x * x + y * y + z * z - along * along > reach) return false;
"""),
("""cloth.push([a, b.subtractInPlace(a), c.subtractInPlace(a)]);""","""cloth.push({ a, ab: b.subtractInPlace(a), ac: c.subtractInPlace(a), reach: Math.max(b.lengthSquared(), c.lengthSquared()) });"""),
])
