cd /home/user/SpinalTap/.claude/worktrees/dostawy
D=/tmp/claude-0/s/999399459739/scratchpad/dostawy-piesi
/home/user/bin/seki-heavy timeout 880 pnpm podglad --arena zz-van zz-dostawa --godzina 9 --rozmiar 760x420 --out $D/arkusz/koziol
/home/user/bin/seki-heavy timeout 600 pnpm podglad --arena zz-van zz-dostawa --godzina 9 --rozmiar 760x420 --parametry zzkit=1 --out $D/arkusz/kit
pnpm podglad --stop
echo KONIEC
