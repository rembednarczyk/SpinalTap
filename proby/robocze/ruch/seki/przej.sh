#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/ruch; D=/tmp/claude-0/s/999399459739/scratchpad/ruch/seki
PORO_OUT=$D/$1 VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run --config tools/animations/src/porownaj/vitest.config.ts przejscia 2>&1 | grep -E "Error|FAIL|passed|failed" | head
node -e 'const d=JSON.parse(require("fs").readFileSync(process.argv[1]));for(const n of new Set(Object.keys(d).map(k=>k.split("|")[0])))console.log(n.padEnd(24),[30,60].map(f=>["dzis","nowe"].map(w=>{const x=d[`${n}|${f}|${w}`];return `${x.deg.toFixed(0)}° ${x.degAt}, ${x.cm.toFixed(1)}cm ${x.cmAt} T${x.toes.toFixed(0)}° ${x.toesAt.slice(-4)}`}).join(" > ")).join(" || "))' $D/$1
