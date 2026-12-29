# runda.sh nazwa
N=$1; K=/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/k
bash $K/stale.sh $N
mkdir -p $K/miny-$N; cd /home/user/SpinalTap/.claude/worktrees/mori-atlas; /home/user/bin/seki-heavy timeout 300 pnpm podglad:postac $K/$N.vrm --out $K/miny-$N --arkusze miny > $K/miny-$N.log 2>&1
cp --remove-destination $K/$N.vrm /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/dist-e6/models/mori-czesci.vrm
cd /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp; /home/user/bin/seki-heavy timeout 600 node klinika.mjs dist-e6 $K/kl-$N 960x720 1.55 k06,k12 > $K/kl-$N.log 2>&1
echo k > $K/$N.koniec
