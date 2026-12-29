#!/bin/bash
# przej2.sh <plik.json>: przejścia, dziś > nowe, przy 60 kl./s: palce stóp, miednica, głowa, największa kość
cd /home/user/SpinalTap/.claude/worktrees/ruch; D=/tmp/claude-0/s/999399459739/scratchpad/ruch/seki
[ -n "$2" ] || PORO_OUT=$D/$1 VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run --config tools/animations/src/porownaj/vitest.config.ts przejscia 2>&1 | grep -E "Error|FAIL|failed" | head
node -e 'const d=JSON.parse(require("fs").readFileSync(process.argv[1]));for(const n of new Set(Object.keys(d).map(k=>k.split("|")[0])))console.log(n.padEnd(24),["dzis","nowe"].map(w=>{const x=d[`${n}|60|${w}`];return `pal ${x.toes.toFixed(0)}° ${x.toesAt.slice(-4)} mied ${x.hips.toFixed(1)} ${x.hipsAt.slice(-4)} glowa ${x.head.toFixed(1)} ${x.headAt.slice(-4)} max ${x.cm.toFixed(1)}cm ${x.cmAt}`}).join(" > "))' $D/$1
