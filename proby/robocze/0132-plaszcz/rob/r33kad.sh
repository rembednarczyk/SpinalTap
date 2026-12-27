# r33kad.sh N TAG : crouch, side kl. 40 70, front 45 80, both figures -> r33-TAG-*.png crops
O=/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob; cd /home/user/SpinalTap/.claude/worktrees/plaszcz
J='[["kucanie",2,1.5708,[0.15,1.15,3.4],[0.15,0.68,0],0.46,424,640],["kucanie",2,0,[0,1.15,3.4],[0,0.68,0],0.46,424,640],["kucanie",2,2.36,[0,1.15,3.4],[0,0.68,0],0.46,424,640],["kucanie",2,0.7,[0,1.15,3.4],[0,0.68,0],0.46,424,640]]'
for w in kuro ume; do h=$([ $w = kuro ] && echo 0.547 || echo 0.37); SEAT=$h /home/user/bin/seki-heavy timeout 560 node $O/r33kadr.ts $O/$w$1.vrm $O/r33-$2-$w- "$J" 2>&1 | grep -v "^\[\]" ; done
