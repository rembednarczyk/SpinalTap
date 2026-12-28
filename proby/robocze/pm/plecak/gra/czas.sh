P=/tmp/claude-0/s/999399459739/scratchpad/pm/plecak; cd $P/gra; rm -f czas.done
for i in 1 2 3; do for d in przed po; do /home/user/bin/seki-heavy timeout 600 node scena.mjs $P/dist-$d $P/gra/czas-$d weather=clear 14 tlum 2>&1 | grep -E "tlum" | sed "s/^/$d $(cut -d' ' -f1 /proc/loadavg) /"; done; done > czas.txt
echo ok > czas.done
