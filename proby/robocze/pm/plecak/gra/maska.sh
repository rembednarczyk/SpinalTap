P=/tmp/claude-0/s/999399459739/scratchpad/pm/plecak; B=/home/user/SpinalTap/.claude/worktrees/plecak/packages/app/public/garments/backpack.glb
cp $B $P/bp.glb; python3 $P/gra/przod.py maska x $P/bm.glb; cp $P/bm.glb $B; bash $P/gra/runda.sh $1 $P/gra/zm.json; cp $P/bp.glb $B
