# r33w.sh TAG CREASE MOST
C=/home/user/SpinalTap/.claude/worktrees/plaszcz/packages/engine/src/renderer/sheet-crease.ts
sed -i "s/^const CREASE = .*/const CREASE = [$2];/; s/^const MOST = .*/const MOST = $3;/" $C; for w in kuro ume; do ln -sf ${w}40.vrm ${w}$1.vrm; ln -sf ${w}40.json ${w}$1.json; done; bash p.sh ume$1 kuro$1 | grep -E "FAIL|rror"; echo "== $1 $2 $3"; python3 r33seria.py ume$1 kuro$1
