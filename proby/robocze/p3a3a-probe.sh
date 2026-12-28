#!/bin/bash
# użycie: p3a3a-probe.sh < ciało testu (funkcja p(nazwa, wartość) pisze do pliku)
cd /home/user/SpinalTap/.claude/worktrees/malunek
{ echo 'import { it } from "vitest"; import { appendFileSync } from "node:fs"; import * as WW from "./worn-wall"; import * as MK from "../src/npr/worn-mark"; import { WALL_WEAR as W } from "../src/npr/wall-wear"; const { wall, wear, tileOf, seenOf, HOUSE, PLASTER } = WW as any; const r=(x:any):any=>typeof x==="number"?Math.round(x*1e4)/1e4:Array.isArray(x)?x.map(r):x; const p=(n:string,x:unknown)=>appendFileSync("/tmp/claude-0/s/999399459739/scratchpad/p3a3a-probe.txt", n+" "+JSON.stringify(r(x))+"\n"); it("p", () => {'; cat; echo '}, 100000);'; } > packages/engine/test/zz-p.test.ts
: > /tmp/claude-0/s/999399459739/scratchpad/p3a3a-probe.txt
VITEST_MAX_WORKERS=2 timeout 200 pnpm exec vitest run packages/engine/test/zz-p.test.ts 2>&1 | grep -E "Error|error|✗|FAIL|❯ .*ts:" | head -12
cat /tmp/claude-0/s/999399459739/scratchpad/p3a3a-probe.txt; rm packages/engine/test/zz-p.test.ts
