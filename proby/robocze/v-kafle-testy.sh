cd /tmp/claude-0/s/999399459739/scratchpad/v-kafle-wt
F="packages/app/src/controllers/metro-controller.ts packages/app/src/controllers/start-save-controller.ts packages/app/src/debug-api.ts packages/app/src/start-save.ts"
timeout 300 pnpm dowod packages/app/test/tiles-jump-session.test.ts --files $F --base origin/main --out /tmp/claude-0/s/999399459739/scratchpad/v-kafle-dowod1
timeout 300 pnpm dowod packages/app/test/late-ticket-session.test.ts --files $F --base origin/main --out /tmp/claude-0/s/999399459739/scratchpad/v-kafle-dowod2
timeout 300 pnpm dowod packages/app/test/w3-start-save-session.test.ts --files $F --base origin/main --out /tmp/claude-0/s/999399459739/scratchpad/v-kafle-dowod3
