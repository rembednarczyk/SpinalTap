O=/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob; cd /home/user/SpinalTap/.claude/worktrees/plaszcz
S='[["chód",0.8,2.356,[0,1.0,3.4],[0,0.72,0],0.46,424,640],["bieg",0.5,0,[0,1.0,3.4],[0,0.72,0],0.46,424,640],["kucanie",2.33,0,[0,1.15,3.4],[0,0.68,0],0.46,424,640],["siad",2,0,[0,1.15,3.4],[0,0.68,0],0.46,424,640]]'
for v in $1; do for f in fartuch; do SEAT=0.45 timeout 200 node $O/kadr.ts $O/r32mori-$f.vrm $O/r32-$v-$f- "$S" 2>&1 | tail -2; done; done
