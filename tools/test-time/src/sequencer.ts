import { existsSync, statSync } from "node:fs";
import { relative, resolve } from "node:path";
import { BaseSequencer, type TestSpecification } from "vitest/node";
import { type Known, estimateFile } from "./estimate.ts";
import { type Fresh, unpackFresh } from "./fresh.ts";
import { type SplitTimes, SPLIT_TIMES_PATH, WORKERS, evenOut, readSplitTimes, splitByTime, wallOf } from "./split.ts";

/**
 * Sequencer of the unit tests (ADR-0109): `--shard=i/n` takes the files of shard i from a split by
 * the recorded times (`split.ts`, LPT) instead of Vitest's hash of the path. The order inside the
 * shard is Vitest's but for the longest file of each project, which starts first (`sort`).
 *
 * The times: `tools/test-time/data/file-times.json`, committed and refreshed from the green runs of
 * main by `pnpm test-time:refresh`; `TEST_TIME_SPLIT` names another file, `off` turns the split off.
 * No file, or a broken one: Vitest's own split, with a line in the log.
 *
 * `TEST_TIME_FRESH` (`fresh.ts`, one value for all the shards of a CI run) corrects that split by the
 * newest times with a few moves (`evenOut`), a file no one has timed at its estimate (`estimate.ts`);
 * without it the committed split stands as it is.
 */
export default class TimeSequencer extends BaseSequencer {
  private loaded: { readonly times: SplitTimes } | { readonly reason: string } | undefined;

  private times(): SplitTimes | undefined {
    if (!this.loaded) {
      const choice = process.env.TEST_TIME_SPLIT;
      this.loaded =
        choice === "off" ? { reason: "TEST_TIME_SPLIT=off" } : readSplitTimes(resolve(this.ctx.config.root, choice || SPLIT_TIMES_PATH));
    }
    return "times" in this.loaded ? this.loaded.times : undefined;
  }

  private newest: Fresh | null | undefined;

  private fresh(): Fresh | null {
    return (this.newest ??= unpackFresh(process.env.TEST_TIME_FRESH));
  }

  /** Bytes of a file of the checkout, the same in every shard. */
  private bytes(path: string): number {
    return statSync(resolve(this.ctx.config.root, path), { throwIfNoEntry: false })?.size ?? 0;
  }

  /** The newest time of each path: fresh, else committed, else estimated from its neighbours. */
  private newestTimes(paths: readonly string[], times: Readonly<Record<string, number>>, fresh: Fresh): number[] {
    const all = { ...times, ...fresh.files };
    const missing = paths.some((p) => !(p in all));
    const known: Known[] = missing ? Object.entries(all).flatMap(([path, ms]) => (this.bytes(path) > 0 ? [{ path, ms, bytes: this.bytes(path) }] : [])) : [];
    return paths.map((p) => all[p] ?? estimateFile(p, this.bytes(p), known));
  }

  /** Path from the root with forward slashes, as the reporter writes it (`reporter.ts`). */
  private path(spec: TestSpecification): string {
    return relative(this.ctx.config.root, spec.moduleId).split("\\").join("/");
  }

  override async shard(files: TestSpecification[]): Promise<TestSpecification[]> {
    const times = this.times();
    const shard = this.ctx.config.shard;
    if (!times || !shard) {
      if (this.loaded && "reason" in this.loaded) this.ctx.logger.log(`Shards by Vitest's hash of the path (${this.loaded.reason}).`);
      return super.shard(files);
    }
    const items = files.map((spec) => ({ key: `${this.path(spec)}\0${spec.project.name}`, path: this.path(spec) }));
    // Removed files keep their place in the split (`splitByTime`): a time, not in this run and not on
    // the disk. A file left out of this run (`vitest related`, a filter) is still on the disk.
    const run = new Set(items.map((item) => item.path));
    const gone = Object.keys(times.files).filter((path) => !run.has(path) && !existsSync(resolve(this.ctx.config.root, path)));
    const split = splitByTime(items, times.files, shard.count, gone);
    // Without fresh times the split stays as committed: no file moves for an estimate alone.
    const fresh = this.fresh();
    const ms = fresh ? this.newestTimes(items.map((item) => item.path), times.files, fresh) : [];
    const even = fresh ? evenOut(split.shardOf, items.map((item, i) => ({ key: item.key, ms: ms[i]! })), shard.count) : { ...split, moved: [] };
    const mine = files.filter((_, i) => even.shardOf[i] === shard.index - 1);
    const s = (ms: number): string => (ms / 1000).toFixed(1);
    this.ctx.logger.log(
      `Shard ${shard.index}/${shard.count} by recorded times (ADR-0109): ${mine.length} of ${files.length} files, ` +
        `estimated ${s(even.loads[shard.index - 1]!)} s of file time (shards ${even.loads.map(s).join(" / ")} s); ` +
        `${split.unknown} file(s) without a time by the hash of the path; ` +
        `${fresh ? `${even.moved.length} moved by the newest times (runs ${fresh.runs.join(", ")})` : "no newest times"}; ` +
        `${split.gone} removed file(s) kept their place; times of ${times.runs.length} run(s) of main.`,
    );
    return mine;
  }

  /**
   * The projects as blocks, the one with the longest file by the recorded times first, and in each its
   * longest file first; the rest as Vitest has it (failed and longest from its cache, without one the
   * larger files first). A long file started late runs on alone after the others: `traffic-junction-drive`
   * began 10 min into its shard (22.12, 19.6 min of the job's 20), and with the block of the engine's
   * tests last (their names after the simulation's) its arms' files would (G-2248).
   *
   * Only the one of a project: longest first throughout started the heaviest files of a shard together
   * on its three workers: on #1109 they ran 10-15% slower than the rest of the shard and
   * `props-build.test.ts` 30%, over its limit of 240 s, with no shorter shard to show for it (ADR-0109).
   */
  override async sort(files: TestSpecification[]): Promise<TestSpecification[]> {
    const sorted = await super.sort(files);
    const times = this.times()?.files;
    if (!times) return sorted;
    const newest = { ...times, ...this.fresh()?.files };
    const ms = (spec: TestSpecification): number => newest[this.path(spec)] ?? 0;
    const blocks = [...new Set(sorted.map((spec) => spec.project.name))].map((name) => {
      const block = sorted.filter((spec) => spec.project.name === name);
      const longest = block.reduce((a, b) => (ms(b) > ms(a) ? b : a));
      return { longest: ms(longest), files: [longest, ...block.filter((spec) => spec !== longest)] };
    });
    const order = blocks.sort((a, b) => b.longest - a.longest).flatMap((block) => block.files);
    this.ctx.logger.log(`About ${(wallOf(order.map(ms)) / 60_000).toFixed(1)} min of tests on ${WORKERS} workers by the recorded times.`);
    return order;
  }
}
