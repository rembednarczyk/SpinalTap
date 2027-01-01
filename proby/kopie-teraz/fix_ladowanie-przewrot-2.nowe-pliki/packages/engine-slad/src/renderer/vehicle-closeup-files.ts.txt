import { FileGone, FileRetries, fetchFile } from "../file-retry";
import { type CityProps, parseCityProps } from "./city-props";

/** Fetches a file's bytes (the browser's `fetch`; tests give their own). */
export type FetchBytes = (url: string) => Promise<ArrayBuffer>;

type State = { readonly kind: "loading" } | { readonly kind: "failed" } | { readonly kind: "loaded"; readonly props: CityProps };

/**
 * The close-up files of the vehicles' looks (`city/vehicles/<look>-hi.glb`, ADR-0058, 4.12): each
 * look's close-up and its skin in a file of its own, loaded when the first vehicle of that look comes
 * within reach of a close-up and let go when no fleet wears it any more. Lazy Load (Fowler,
 * "Patterns of Enterprise Application Architecture", the virtual proxy's variant): the first ask
 * starts the load and answers null, the asks after it the file once it is in. Unlike the pattern,
 * a file can go again (its users released, the next ask loads it anew), and one that is not there or
 * cannot be read is not asked for again: its vehicles keep their near version. One lost to the
 * connection is asked for by the next ask its clock lets through (G-2130).
 */
export class CloseUpFiles {
  private readonly files = new Map<string, State>();
  private readonly users = new Map<string, Set<object>>();

  constructor(
    /** The URL of a close-up file by its name (`veh-porsche-hi`). */
    private readonly url: (name: string) => string,
    /** A file let go: what it brought (its skins' materials) goes with it. */
    private readonly onLetGo: (name: string, props: CityProps) => void = () => undefined,
    private readonly fetch: FetchBytes = fetchFile,
    private readonly retries: FileRetries = new FileRetries(),
  ) {}

  /** The file `name` for `user` once it is in; null while it loads (the first ask starts it), when it failed or while its next try waits. */
  get(name: string, user: object): CityProps | null {
    const users = this.users.get(name) ?? new Set<object>();
    users.add(user);
    this.users.set(name, users);
    const state = this.files.get(name);
    if (state) return state.kind === "loaded" ? state.props : null;
    const url = this.url(name);
    if (this.retries.waits(url)) return null;
    // This load's own state: the answer to a load let go while it came (released, then asked for anew) is
    // nobody's and must not overwrite the newer load's state (the verifier of PR #1347).
    const loading: State = { kind: "loading" };
    this.files.set(name, loading);
    let came = false;
    this.fetch(url)
      .then((bytes) => {
        came = true;
        if (this.files.get(name) !== loading) return;
        this.retries.loaded(url);
        this.files.set(name, { kind: "loaded", props: parseCityProps(bytes) });
      })
      .catch((err: unknown) => {
        const lost = !came && !(err instanceof FileGone);
        const now = this.files.get(name);
        // A lost load nobody has replaced counts, let go or not: the next ask waits for the clock.
        if (lost && (now === loading || now === undefined)) this.retries.failed(url);
        if (now !== loading) return;
        console.warn(`[vehicles] ${name} failed to load, keeping the near versions`, err);
        if (lost) this.files.delete(name);
        else this.files.set(name, { kind: "failed" });
      });
    return null;
  }

  /** `user` needs `name` no more: with no user left the file goes (a failed one stays failed). */
  release(name: string, user: object): void {
    const users = this.users.get(name);
    users?.delete(user);
    if (users && users.size > 0) return;
    this.users.delete(name);
    const state = this.files.get(name);
    if (state?.kind === "failed") return;
    this.files.delete(name);
    if (state?.kind === "loaded") this.onLetGo(name, state.props);
  }

  /** Files in memory now (stats, tests). */
  get loaded(): readonly string[] {
    return [...this.files].filter(([, s]) => s.kind === "loaded").map(([n]) => n);
  }

  /** Settles once no file is loading (tests). */
  async settled(): Promise<void> {
    while ([...this.files.values()].some((s) => s.kind === "loading")) await new Promise((ok) => setTimeout(ok, 0));
  }
}
