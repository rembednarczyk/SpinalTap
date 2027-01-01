# runda.sh <kat> <scena:kadry> ...: buduje, otwiera grę, robi kadry; log <kat>.log
cd /tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie; K=$1; shift; ./od-nowa.sh > $K.log 2>&1
for a in "$@"; do /home/user/bin/seki-heavy timeout 400 node zl.mjs ${a%%:*} nowe $K ${a#*:} >> $K.log 2>&1; done; echo KONIEC >> $K.log
