S=/tmp/claude-0/s/999399459739/scratchpad; W=$S/r5a-mut
git -C /home/user/SpinalTap worktree add -q --detach $W 246323b86 && cd $W && pnpm install --offline --frozen-lockfile >/dev/null 2>&1
sed -i 's/\[speed, tipsOf(rig).w\]/[speed, 0]/' packages/engine/src/renderer/clips/cut-blow.ts
cd packages/engine/test; T=$(ls crouch-*.test.ts fists-stance.test.ts blow-*.test.ts npc-blows.test.ts stance-*.test.ts roll-*.test.ts stop-*.test.ts gait-*.test.ts full-motion-cuts.test.ts | sed 's|^|packages/engine/test/|'); cd $W
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 850 pnpm exec vitest run $T > $S/r5a/m3.log 2>&1; echo kod $? >> $S/r5a/m3.log
