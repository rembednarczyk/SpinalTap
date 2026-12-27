set -e
cd /home/user/SpinalTap/.claude/worktrees/oslona
b() { NODE_ENV=production pnpm --filter @seki/app exec vite build --logLevel error --outDir $1 --emptyOutDir; }
git show origin/main:packages/sim/src/world/vehicle/car-seat.ts > packages/sim/src/world/vehicle/car-seat.ts
b /tmp/claude-0/s/999399459739/scratchpad/oslona/dist-przed || true
git show HEAD:packages/sim/src/world/vehicle/car-seat.ts > packages/sim/src/world/vehicle/car-seat.ts
b /tmp/claude-0/s/999399459739/scratchpad/oslona/dist-po
timeout 250 node /tmp/claude-0/s/999399459739/scratchpad/oslona-polowki.mjs /tmp/claude-0/s/999399459739/scratchpad/oslona/dist-przed /tmp/claude-0/s/999399459739/scratchpad/oslona/przed/auto-polowki.png
timeout 250 node /tmp/claude-0/s/999399459739/scratchpad/oslona-polowki.mjs /tmp/claude-0/s/999399459739/scratchpad/oslona/dist-po /tmp/claude-0/s/999399459739/scratchpad/oslona/po/auto-polowki.png
timeout 600 pnpm podglad --arena oslona oslona-ranny auto --out /tmp/claude-0/s/999399459739/scratchpad/oslona/po
pnpm podglad --stop
