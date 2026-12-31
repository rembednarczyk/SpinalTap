cd /home/user/SpinalTap && git worktree add --detach /tmp/claude-0/s/999399459739/scratchpad/v-gp-wt2 da9830254 >/dev/null 2>&1; cd /tmp/claude-0/s/999399459739/scratchpad/v-gp-wt2 || exit 1
timeout 220 pnpm install --offline --frozen-lockfile --ignore-scripts >/dev/null 2>&1
/home/user/bin/seki-heavy timeout 880 python3 tools/graffiti/graffiti.py --procesy 2; echo "kod $?"; git status --short; echo ATLAS_KONIEC
/home/user/bin/seki-heavy timeout 1500 pnpm -s osm:props | tail -30; echo "kod $?"; git status --short; echo KONIEC
