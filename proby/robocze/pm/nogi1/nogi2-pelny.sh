P=/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1; n=$1
bash $P/nogi2-krok.sh $n > $P/k$n.out 2>&1
bash $P/nogi2-nowe.sh po > /dev/null 2>&1
bash $P/nogi2-testy.sh $n
