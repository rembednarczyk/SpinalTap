cd /tmp/claude-0/s/999399459739/scratchpad/v-lzejsza-wt; export VITEST_MAX_WORKERS=2
pnpm mutate /tmp/claude-0/s/999399459739/scratchpad/v-lzejsza-mut.json --out /tmp/claude-0/s/999399459739/scratchpad/v-lzejsza-mut > /tmp/claude-0/s/999399459739/scratchpad/v-lzejsza-mut.log 2>&1
D() { n=$1; shift; pnpm dowod "$@" --base origin/main --out /tmp/claude-0/s/999399459739/scratchpad/v-lzejsza-dow-$n > /tmp/claude-0/s/999399459739/scratchpad/v-lzejsza-dow-$n.log 2>&1; }
E=packages/engine
D ink $E/test/painted-ink.test.ts $E/test/ink-reads.test.ts --files $E/src/npr/contact-shade-pass.ts $E/src/npr/contact-shade.ts $E/src/npr/ink-reach-pass.ts $E/src/npr/ink-reach.ts $E/src/npr/line-art.ts $E/src/npr/painted-ink.ts $E/src/npr/gbuffer-formats.ts
D trzecia $E/test/gpu-pacer.test.ts packages/app/test/frames-in-flight.test.ts --files $E/src/renderer/gpu-pacer.ts $E/src/renderer/trial/city-cost.ts
D moc packages/app/test/city-cost-start.test.ts packages/app/test/city-cost.test.ts --files $(cd /tmp/claude-0/s/999399459739/scratchpad/v-lzejsza-wt; git diff --name-only 392acacee..HEAD -- packages/app/src packages/ui/src)
