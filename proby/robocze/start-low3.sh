cp /tmp/claude-0/s/999399459739/scratchpad/start-low3.ts $1/packages/engine/test/start-low-sonda.test.ts
cd $1 && OUT=/tmp/claude-0/s/999399459739/scratchpad/start-low3-$2.json timeout 100 pnpm exec vitest run packages/engine/test/start-low-sonda.test.ts --maxWorkers=1 2>&1 | grep -E "Error|failed" | head -3
rm $1/packages/engine/test/start-low-sonda.test.ts
