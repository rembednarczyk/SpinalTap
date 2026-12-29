T=/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp; K=$T/k; N=m5
bash $T/r2/w.sh $K/$N.vrm kon a b > $K/kon.log 2>&1
mkdir -p $K/miny-$N; cd /home/user/SpinalTap/.claude/worktrees/mori-atlas; /home/user/bin/seki-heavy timeout 300 pnpm podglad:postac $K/$N.vrm --out $K/miny-$N --arkusze miny > $K/miny-$N.log 2>&1
cp --remove-destination $K/$N.vrm $T/dist-e6/models/mori-czesci.vrm
cd $T; /home/user/bin/seki-heavy timeout 800 node klinika.mjs dist-e6 $K/kl-$N 960x720 1.55 > $K/kl-$N.log 2>&1
echo k > $K/koncowe.koniec
