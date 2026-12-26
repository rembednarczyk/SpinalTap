S=/tmp/claude-0/s/999399459739/scratchpad/rece3; rm -f $S/fz-main.txt $S/fz-po.txt
(cd $S-main; V_OUT=$S/fz-main.txt V_CAST=seki,mei,hina,hana,ume,tetsu,kaito,kurosawa pnpm exec vitest run packages/engine/test/zz-f.test.ts > $S/fz-main.log 2>&1) &
(cd /home/user/SpinalTap/.claude/worktrees/rece; V_OUT=$S/fz-po.txt V_CAST=seki,mei,hina,hana,ume,tetsu,kaito,kurosawa pnpm exec vitest run packages/engine/test/zz-f.test.ts > $S/fz-po.log 2>&1)
wait; echo KONIEC >> $S/fz-po.log
