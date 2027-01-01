cd /tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie
export DIST=$PWD/dist-po
r4/runn.sh r4/o8-a.log cien nowe r4/wl g-kaito-13,g-ganger-13 quality=low
r4/runn.sh r4/o8-b.log kat nowe r4/wl g-kaito-15,g-ganger-15 quality=low
r4/runn.sh r4/o8-c.log cien dzis r4/wd m15b quality=high
node zl4.mjs stop; echo KONIEC > r4/o8.log
