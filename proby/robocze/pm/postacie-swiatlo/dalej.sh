#!/bin/bash
# po koszcie: mutacje zmiany lokalnie, wynik w mut/ i mut.log
P=/tmp/claude-0/s/999399459739/scratchpad/pm/postacie-swiatlo; cd /home/user/SpinalTap/.claude/worktrees/postacie-swiatlo
while ! grep -q KONIEC-KOSZTU $P/koszt.log; do sleep 15; done
/home/user/bin/seki-heavy timeout 860 node $P/kosztab.mjs low > $P/kosztab.log 2>&1
/home/user/bin/seki-heavy timeout 860 node $P/koszt21.mjs low > $P/koszt21.log 2>&1
bash $P/seria3.sh > $P/seria3.log 2>&1
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout  880 pnpm -s mutate docs/mutacje/postacie-swiatlo.json --out $P/mutw > $P/mutw.log 2>&1
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 880 pnpm -s mutate --auto-progi --auto-linie --base origin/main --out $P/mut > $P/mut.log 2>&1; echo KONIEC-MUTACJI >> $P/mut.log
