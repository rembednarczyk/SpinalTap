cd /home/user/SpinalTap/.claude/worktrees/dobycie; R=packages/engine/src/renderer
t() { VITEST_MAX_WORKERS=1 timeout 90 pnpm exec vitest run packages/engine/test/{weapon-hands,drop-on-way}.test.ts 2>&1 | grep -E "×|Tests " | cut -c1-120; }
echo baza; t
echo M1; sed -i '16s/this.next.delete(rig);//' $R/weapon-hands.ts; git diff --stat $R | tail -1; t; git checkout -q $R/weapon-hands.ts
echo M2; sed -i '19s/if (waits) //' $R/weapon-hands.ts; git diff --stat $R | tail -1; t; git checkout -q $R/weapon-hands.ts
echo M3; sed -i '138s/onWay ?/true ?/' $R/dropped-weapons.ts; git diff --stat $R | tail -1; t; git checkout -q $R/dropped-weapons.ts; git status -s
