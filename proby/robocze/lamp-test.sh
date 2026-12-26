cd /home/user/SpinalTap/.claude/worktrees/lampiony; F=packages/engine/src/renderer/mapcity/cell-builder.ts; T=packages/engine/test/lantern-wiring.test.ts
node_modules/.bin/eslint $T && echo lint ok; node_modules/.bin/tsc --noEmit -p packages/engine | head -5
r(){ timeout 250 node_modules/.bin/vitest run $T 2>&1 | grep -E "×|Tests |Error:|ms$" | head -8; }
echo "== z kodem"; r; cp $F /tmp/cell-builder.zapas
for a in "lite, entries.drawnGround)" "lite, this.deps.entries.drawnGround)"; do python3 -I - "$F" "$a" <<'P'
import sys
p,a=sys.argv[1:]; t=open(p).read(); assert t.count(a)==1,(t.count(a),a); open(p,'w').write(t.replace(a,'lite, () => null)'))
P
echo "== mutacja $a"; r; cp /tmp/cell-builder.zapas $F; done; git status -s
