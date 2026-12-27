S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/nogi
NOGI_OUT=$S/nogi1-land-$1.txt $S/nogi1-t.sh probe3 packages/engine/test/nogi1-probe3.test.ts; cat $S/nogi1-land-$1.txt;  NOGI_OUT=$S/nogi1-mid-$1.txt $S/nogi1-t.sh probe2 packages/engine/test/nogi1-probe2.test.ts; echo; grep -- "5->0" $S/nogi1-mid-$1.txt
