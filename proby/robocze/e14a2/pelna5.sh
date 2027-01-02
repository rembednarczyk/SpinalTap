S=/tmp/claude-0/s/999399459739/scratchpad/e14a2; cd /home/user/SpinalTap/.claude/worktrees/rysunek
(time /home/user/bin/seki-heavy timeout 500 python3 -I tools/blender/characters/seki/build.py --out $S/po5.vrm) > $S/build5.log 2>&1
bash $S/r5.sh; cd $S; python3 okno.py s2.png pod-po 2,-.13,.07,.98,1.30,1900 2,-.12,.14,-.01,.20,1900 1,-.12,.16,-.01,.14,1900 0,-.16,.0,-.01,.14,1900 3,-.34,.02,.98,1.30,1500
