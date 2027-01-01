set -e
cd /tmp/claude-0/s/999399459739/scratchpad/v-kafle-wt
git checkout -q --detach 90f332178
pnpm --filter @seki/app exec vite build --outDir /tmp/claude-0/s/999399459739/scratchpad/v-kafle-dist-po --emptyOutDir
git checkout -q --detach 459b36fc6
pnpm --filter @seki/app exec vite build --outDir /tmp/claude-0/s/999399459739/scratchpad/v-kafle-dist-przed --emptyOutDir
git checkout -q --detach 90f332178
echo GOTOWE
