cd /tmp/claude-0/s/999399459739/scratchpad/rece3-main
/home/user/bin/seki-heavy timeout 900 bash -c 'pnpm build > /tmp/claude-0/s/999399459739/scratchpad/rece3/build-main.log 2>&1 && E2E_PORT=4391 pnpm e2e --out /tmp/claude-0/s/999399459739/scratchpad/rece3/e2e-main e2e/models.spec.ts -g placeholder'
echo "KONIEC $?"
