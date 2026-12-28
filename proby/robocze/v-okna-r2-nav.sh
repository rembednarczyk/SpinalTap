cd /tmp/claude-0/s/999399459739/scratchpad/v-okna-r2 || exit 1
WERSJA=po E2E_PORT=4418 /home/user/bin/seki-heavy timeout 300 pnpm exec playwright test e2e/v-okna-sonda.spec.ts --reporter=line --output=/dev/shm/v-okna-r2 > /tmp/claude-0/s/999399459739/scratchpad/v-okna-r2-nav-po.log 2>&1
git checkout 164f458eb -- packages/ui/src/menus/use-screen-nav.ts packages/ui/src/menus/settings-panel.tsx
/home/user/bin/seki-heavy timeout 900 pnpm --filter @seki/app build > /tmp/claude-0/s/999399459739/scratchpad/v-okna-r2-build2.log 2>&1
WERSJA=przed E2E_PORT=4419 /home/user/bin/seki-heavy timeout 300 pnpm exec playwright test e2e/v-okna-sonda.spec.ts --reporter=line --output=/dev/shm/v-okna-r2 > /tmp/claude-0/s/999399459739/scratchpad/v-okna-r2-nav-przed.log 2>&1
git checkout HEAD -- packages/ui/src/menus/use-screen-nav.ts packages/ui/src/menus/settings-panel.tsx
echo koniec > /tmp/claude-0/s/999399459739/scratchpad/v-okna-r2-nav.koniec
