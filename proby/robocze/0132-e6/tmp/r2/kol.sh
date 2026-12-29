cd /home/user/SpinalTap/.claude/worktrees/mori-atlas; R=/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/r2
sed -i "s/^FRONT = [0-9.]*/FRONT = $1/" tools/blender/characters/collar.py; bash $R/buduj.sh > $R/kol.log 2>&1; cp $R/mori.vrm $R/m-$1.vrm
rm -rf /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/dist-e6/models/mori-czesci.vrm; cp $R/mori.vrm /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/dist-e6/models/mori-czesci.vrm
cd /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp; /home/user/bin/seki-heavy timeout 600 node klinika.mjs dist-e6 $R/kl-$1 960x720 1.55 k06 > $R/kl-$1.log 2>&1; echo kod $? >> $R/kl-$1.log
