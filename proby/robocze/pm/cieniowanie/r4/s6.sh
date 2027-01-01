cd /tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie
while [ ! -f r4/o5.log ]; do sleep 3; done
export DIST=$PWD/dist-po
r4/runn.sh r4/o6-a.log cien nowe r4/w4 g-kaito-13,g-ganger-13,g-kaito-20,g-ganger-20,g-kaito-30,g-ganger-30
r4/runn.sh r4/o6-b.log kat nowe r4/w4 g-kaito-15,g-ganger-15
r4/runn.sh r4/o6-c.log kat dzis r4/wd g-kaito-15,g-ganger-15
r4/runn.sh r4/o6-d.log cien dzis r4/wd g-kaito-13,g-ganger-13
DIST=$PWD/dist-r3 r4/runn.sh r4/o6-e.log cien nowe r4/w3 g-ganger-30
node zl4.mjs stop; echo KONIEC > r4/o6.log
