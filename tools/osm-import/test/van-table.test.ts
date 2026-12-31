import { readFileSync } from "node:fs";
import { relative } from "node:path";
import { describe, expect, it } from "vitest";
import { VAN_LINES } from "../../../packages/sim/src/content/lublin/van-lines.generated.ts";
import { REPO } from "../src/paths.ts";
import { TABLES } from "../src/table-inputs.ts";
import { VANS_OUT, emitVans } from "../src/van-table.ts";

describe("the table of the delivery vans' lines as `pnpm osm:props` writes it (G-2224)", () => {
  it("is the committed text for the lines it holds, their numbers as they are", () => {
    expect(readFileSync(VANS_OUT, "utf8") === emitVans(VAN_LINES)).toBe(true);
  });

  it("is one of the tables of `pnpm osm:props`, so CI's \"Map tables\" job makes it again", () => {
    expect(TABLES.props.outputs).toContain(relative(REPO, VANS_OUT));
    expect(readFileSync(`${REPO}/tools/osm-import/src/props.ts`, "utf8")).toContain("writeTable(VANS_OUT, emitVans(vans));");
  });
});
