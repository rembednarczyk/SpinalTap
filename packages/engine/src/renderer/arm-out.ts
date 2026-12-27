/**
 * The turn about z that opens an arm (left 0, right 1) `out` radians away from the body, or takes it in across it when
 * negative: the rig's left is -X, so the left's sign is the other way. Poses say how far out, not which way z goes:
 * set by hand, that sign was wrong in five of them (G-2011, G-2092, G-2093).
 */
export const outBy = (side: 0 | 1, out: number): number => (side === 0 ? -out : out);
