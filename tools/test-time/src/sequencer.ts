import { relative, resolve } from "node:path";
import { BaseSequencer, type TestSpecification } from "vitest/node";
import { type SplitTimes, SPLIT_TIMES_PATH, estimateMs, readSplitTimes, splitByTime } from "./split.ts";

/**
 * Sequencer of the unit tests (ADR-0109): `--shard=i/n` takes the files of shard i from a split by
 * the recorded times (`split.ts`, LPT) instead of Vitest's hash of the path, and each shard runs
 * its files longest first, so a heavy file does not start last and hold the shard after the rest
 * (in CI there is no cache of earlier runs, and Vitest falls back to the file size).
 *
 * The times: `tools/test-time/data/file-times.json`, committed and refreshed from the green runs of
 * main by `pnpm test-time:refresh`; `TEST_TIME_SPLIT` names another file, `off` turns the split off.
 * No file, or a broken one: Vitest's own split and order, with a line in the log.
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
    const split = splitByTime(items, times.files, shard.count);
    const mine = files.filter((_, i) => split.shardOf[i] === shard.index - 1);
    const s = (ms: number): string => (ms / 1000).toFixed(1);
    this.ctx.logger.log(
      `Shard ${shard.index}/${shard.count} by recorded times (ADR-0109): ${mine.length} of ${files.length} files, ` +
        `estimated ${s(split.loads[shard.index - 1]!)} s of file time (shards ${split.loads.map(s).join(" / ")} s); ` +
        `${split.unknown} file(s) without a time at the median ${s(split.estimateMs)} s; times of ${times.runs.length} run(s) of main.`,
    );
    return mine;
  }

  override async sort(files: TestSpecification[]): Promise<TestSpecification[]> {
    const times = this.times();
    if (!times) return super.sort(files);
    const estimate = estimateMs(times.files);
    const cache = this.ctx.cache;
    const ms = new Map(files.map((spec) => [spec, times.files[this.path(spec)] ?? estimate]));
    const failed = new Map(files.map((spec) => [spec, cache.getTestSpecificationResult(spec)?.failed === true]));
    // Vitest's order of groups and projects (`BaseSequencer.sort`), then failed first, then the
    // recorded time, longest first (LPT over the workers of the shard), then the path.
    return [...files].sort((a, b) => {
      const group = a.project.config.sequence.groupOrder - b.project.config.sequence.groupOrder;
      if (group !== 0) return group;
      if (a.project.name !== b.project.name) return a.project.name < b.project.name ? -1 : 1;
      if (a.project.config.isolate !== b.project.config.isolate) return a.project.config.isolate ? -1 : 1;
      if (failed.get(a) !== failed.get(b)) return failed.get(a) ? -1 : 1;
      const pa = this.path(a);
      const pb = this.path(b);
      return ms.get(b)! - ms.get(a)! || (pa < pb ? -1 : pa > pb ? 1 : 0);
    });
  }
}
