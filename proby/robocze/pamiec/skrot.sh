cd /home/user/SpinalTap/.claude/worktrees/pamiec
# dowód: baza z liczbami siatek zaokrąglonymi do 32 bitów daje skrót 31374391
W=/tmp/claude-0/s/999399459739/scratchpad/pamiec/wt-baza
git worktree add -q --detach $W c935cb43 && ln -s $PWD/node_modules $W/node_modules && for p in packages/*/node_modules; do ln -s $PWD/$p $W/$p; done
sed -i 's/hash.add(m.getVerticesData(kind) ?? \[\]);/hash.add(Array.from(m.getVerticesData(kind) ?? [], Math.fround));/' $W/packages/engine/test/map-ground-golden.test.ts
git -C $W diff | grep '^[+-]'
cd $W && timeout 200 pnpm exec vitest run packages/engine/test/map-ground-golden.test.ts 2>&1 | grep -E "hash|Tests|cut|Error" | head
cd / && git -C /home/user/SpinalTap/.claude/worktrees/pamiec worktree remove --force $W
