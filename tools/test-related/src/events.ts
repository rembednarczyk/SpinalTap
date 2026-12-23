/**
 * The tests of a domain event (G-1721): most tests of the simulation drive it whole through its
 * index, a hub the import walk stops at, and watch the bus for an event (`record(sim, "VehicleHit")`).
 * No import leads from the system that emits it, nor from the core's `DomainEvents` that defines it,
 * to them, so a change to either ran none of them. A changed event is one the changed file emits, or
 * one whose entry in `DomainEvents` (or a type it names) differs from the base; it stands for the
 * tests and test helpers that name it in a string and for the sources that listen to it.
 */

/** The core's contract of the events (ADR-0001): `export interface DomainEvents { Name: {…}; … }`. */
export const EVENTS_FILE = "packages/core/src/events/domain-events.ts";

const COMMENT = /^\s*(?:\/\*\*?|\*|\/\/)/;
const ENTRY = /^ {2}(\w+)\??:/;
const DECLARATION = /^export\s+(?:type|interface|enum|const)\s+(\w+)/;

interface Definitions {
  /** Each event's entry, its doc comments left out, whitespace folded. */
  readonly events: Map<string, string>;
  /** The other declarations of the file (the payloads' types), the same way. */
  readonly types: Map<string, string>;
}

const fold = (lines: readonly string[]): string => lines.join(" ").replace(/\s+/g, " ").trim();

/** The events of `DomainEvents` and the file's other declarations, as text to compare. */
export const definitionsOf = (text: string): Definitions => {
  const events = new Map<string, string>();
  const types = new Map<string, string>();
  let inEvents = false;
  let current: { readonly to: Map<string, string>; readonly name: string; readonly lines: string[] } | null = null;
  const close = (): void => {
    if (current) current.to.set(current.name, fold(current.lines));
    current = null;
  };
  for (const line of text.split("\n")) {
    if (COMMENT.test(line)) continue;
    const declared = DECLARATION.exec(line);
    if (declared?.[1] === "DomainEvents") {
      close();
      inEvents = true;
      continue;
    }
    if (inEvents && /^}/.test(line)) {
      close();
      inEvents = false;
      continue;
    }
    const entry = inEvents ? ENTRY.exec(line) : null;
    const name = entry?.[1] ?? (inEvents ? undefined : declared?.[1]);
    if (name) {
      close();
      current = { to: inEvents ? events : types, name, lines: [] };
    }
    current?.lines.push(line);
  }
  close();
  return { events, types };
};

/**
 * The events whose definition differs between `before` and `after` (the texts of `EVENTS_FILE`):
 * an entry added, removed or changed, or one that names a declaration of the file that changed
 * (`TakedownBroken` with `TakedownBreak`). With no `before` (a new file) every event.
 */
export const changedEvents = (before: string | null, after: string): string[] => {
  const now = definitionsOf(after);
  if (before === null) return [...now.events.keys()].sort();
  const was = definitionsOf(before);
  const differs = (a: ReadonlyMap<string, string>, b: ReadonlyMap<string, string>): string[] =>
    [...new Set([...a.keys(), ...b.keys()])].filter((k) => a.get(k) !== b.get(k));
  const types = differs(was.types, now.types);
  const names = (entry: string): boolean => types.some((t) => new RegExp(`\\b${t}\\b`).test(entry));
  const events = new Set(differs(was.events, now.events));
  for (const [name, entry] of now.events) if (names(entry)) events.add(name);
  return [...events].sort();
};

const EMIT = /\.emit\(\s*["'](\w+)["']/g;
const LISTEN = /\.(?:on|once)\(\s*["'](\w+)["']/g;

const namesBy = (text: string, pattern: RegExp, known: ReadonlySet<string>): string[] =>
  [...new Set([...text.matchAll(pattern)].map((m) => m[1] ?? ""))].filter((n) => known.has(n));

/** The known events a source emits on its bus (`ctx.bus.emit("VehicleHit", …)`). */
export const emittedEvents = (text: string, known: ReadonlySet<string>): string[] => namesBy(text, EMIT, known);

/** The known events a source listens to (`bus.on("VehicleHit", …)`). */
export const heardEvents = (text: string, known: ReadonlySet<string>): string[] => namesBy(text, LISTEN, known);

/** A test or a test helper: a file of a `test` folder or a `*.test.ts`. An audit's (`test/audit/`) is neither: no suite runs it, so it counts for no watcher of an event. */
const isTestSide = (file: string): boolean => (/(?:^|\/)test\//.test(file) || /\.test\.tsx?$/.test(file)) && !/(?:^|\/)test\/audit\//.test(file);

/** A string naming the event, outside a comment line: `"VehicleHit"`. */
const namesEvent = (text: string, event: string): boolean =>
  text.split("\n").some((line) => !COMMENT.test(line) && new RegExp(`["'\`]${event}["'\`]`).test(line));

/**
 * What the changed `events` stand for: the tests and test helpers that name one in a string (they
 * watch the bus for it; the walk goes on from a helper) and the packages' sources that listen to one.
 * An event more than `hub` of them name (`ShotFired`, `DamageDealt`) is `crowded`: like a hub module
 * it stands for most of a package's tests, which the full suite runs.
 */
export const eventDependents = (
  sources: ReadonlyMap<string, string>,
  events: readonly string[],
  hub: number,
): { readers: string[]; listeners: string[]; crowded: string[] } => {
  const readers = new Set<string>();
  const listeners = new Set<string>();
  const crowded: string[] = [];
  for (const event of events) {
    const by: string[] = [];
    const heard: string[] = [];
    for (const [f, text] of sources) {
      if (!text.includes(event)) continue;
      if (isTestSide(f)) {
        if (namesEvent(text, event)) by.push(f);
      } else if (/^packages\/[^/]+\/src\//.test(f) && heardEvents(text, new Set([event])).length > 0) heard.push(f);
    }
    if (by.length > hub) crowded.push(event);
    else for (const f of by) readers.add(f);
    for (const f of heard) listeners.add(f);
  }
  return { readers: [...readers].sort(), listeners: [...listeners].sort(), crowded };
};
