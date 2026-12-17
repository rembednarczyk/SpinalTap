/**
 * v65 -> v66 (ADR-0119 E4): a body put into a hiding place leaves the world for good and its place
 * is taken for good. Until v66 a hidden body stayed an entity (`downed.hidden`) at its spot's floor
 * centre, and that body was what took the spot; now a flag does, `stowed:<x,y,z>` of that centre
 * (two decimals). So every hidden body of an older save is dropped and its spot's flag raised; one
 * knocked out (not dead) dies of it as it would now: `dead:<key>` raised, `down:<key>` lowered (M0's
 * courier also `killed:hebi_courier`, its tag's), with
 * no reputation, XP nor crime (nobody saw it then). Bodies lie in the saved entities, in the heat's
 * reinforcements and in the muggers' stray bodies (keyed by their place in the list, so keyed
 * anew, and with no `dead:` flag of such a key). Spelled out: a migration describes the schema
 * of its time.
 */
type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/**
 * The flags a hidden body's state leaves (its spot's, and `dead:` of one knocked out, unless its key
 * is only its place in a list, `keyed` false); null if not hidden.
 */
const leftBy = (state: unknown, keyed: boolean): { raise: string[]; lower: string[] } | null => {
  if (!isObject(state) || !isObject(state.downed) || state.downed.hidden !== true) return null;
  const raise: string[] = [];
  const lower: string[] = [];
  const p = state.position;
  if (isObject(p) && isNum(p.x) && isNum(p.y) && isNum(p.z)) raise.push(`stowed:${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`);
  if (keyed && state.downed.dead !== true && typeof state.key === "string") {
    raise.push(`dead:${state.key}`);
    lower.push(`down:${state.key}`);
    // M0's courier (key `courier`, tag `hebi_courier`): the death system raises its tag's flag too,
    // which the main story's `eliminate_courier` step and the metro's scenes wait on.
    if (state.key === "courier") raise.push("killed:hebi_courier");
  }
  return { raise, lower };
};

export const stowHiddenBodies = (old: Json): Json => {
  const raise: string[] = [];
  const lower: string[] = [];
  /** Keeps the entries whose state (`of`) is not a hidden body; notes the flags of the rest. */
  const keep = (list: unknown[], of: (entry: unknown) => unknown, keyed = true): unknown[] =>
    list.filter((entry) => {
      const left = leftBy(of(entry), keyed);
      if (left) {
        raise.push(...left.raise);
        lower.push(...left.lower);
      }
      return !left;
    });
  const stateOf = (entry: unknown): unknown => (isObject(entry) ? entry.state : undefined);
  const out: Json = { ...old, version: 66 };
  if (Array.isArray(old.entities)) out.entities = keep(old.entities, (e) => e);
  const r = old.reinforcements;
  if (isObject(r) && Array.isArray(r.people)) out.reinforcements = { ...r, people: keep(r.people, stateOf) };
  // A stray body's key is its place in the list (`stray:<i>`): those left are keyed anew.
  if (Array.isArray(old.strayBodies)) out.strayBodies = keep(old.strayBodies, stateOf, false).map((b, i) => (isObject(b) && isObject(b.state) ? { ...b, state: { ...b.state, key: `stray:${i}` } } : b));
  if (raise.length === 0 && lower.length === 0) return out;
  const domain = isObject(old.domain) ? old.domain : {};
  const flags = Array.isArray(domain.flags) ? domain.flags.filter((f): f is string => typeof f === "string") : [];
  const next = [...new Set([...flags.filter((f) => !lower.includes(f)), ...raise])].sort();
  return { ...out, domain: { ...domain, flags: next } };
};
