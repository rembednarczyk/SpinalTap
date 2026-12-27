# rad2-all.sh <tag>: tables n p n2 q on worktree rad2-po
S=/tmp/claude-0/s/999399459739/scratchpad
for k in n p n2 q; do bash $S/rad2.sh $S/rad2-po $S/rad2-$k.in $S/rad2-$k-$1.out; done; echo KONIEC
