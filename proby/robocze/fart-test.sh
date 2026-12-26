cd /home/user/SpinalTap/.claude/worktrees/gen-fartuch; node_modules/.bin/eslint packages/engine/test/sheet-parts.test.ts && echo lint ok
r(){ timeout 200 node_modules/.bin/vitest run packages/engine/test/sheet-parts.test.ts 2>&1 | grep -E "✗|×|FAIL|Tests |Error:" | head -6; }
echo "== z kodem"; r
cp packages/engine/src/renderer/sheet-legs.ts /tmp/sheet-legs.zapas
python3 -I - <<'P'
p='packages/engine/src/renderer/sheet-legs.ts'; t=open(p).read(); a='const u = now[b]! * px + now[b + 1]! * py + now[b + 2]! * pz;'; assert t.count(a)==1; open(p,'w').write(t.replace(a,'const u = 0;'))
P
echo "== z mutacją"; r
cp /tmp/sheet-legs.zapas packages/engine/src/renderer/sheet-legs.ts; git status -s
