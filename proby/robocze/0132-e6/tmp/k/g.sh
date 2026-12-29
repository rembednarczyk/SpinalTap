cd /home/user/SpinalTap/.claude/worktrees/mori-atlas; K=/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/k
timeout 3000 python3 -I tools/blender/garments/test/test_garments.py > $K/t/test_garments-c.log 2>&1; echo "test_garments $?" > $K/t/garments-c.txt
