cd /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp; R=$PWD/r2
/home/user/bin/seki-heavy timeout 600 node klinika.mjs dist-e6 $R/kl-e6 960x720 > $R/kl.log 2>&1; echo kod $? >> $R/kl.log
bash $R/w.sh $R/m5.vrm v5 a b > $R/v5.log 2>&1
cd /home/user/SpinalTap/.claude/worktrees/mori-atlas; /home/user/bin/seki-heavy timeout 300 pnpm podglad:postac $R/m5.vrm --out $R/miny --arkusze miny > $R/miny.log 2>&1
echo k > $R/seria.koniec
