cd /tmp/claude-0/s/999399459739/scratchpad/e3f3; F=mori/n2.vrm
for k in 1 2 3 4 5; do python3 -I szybko.py $k ost:$PWD/$F | cut -c1-124 | sed "s/^/$k /"; done
for k in 1 2 3 4 5; do python3 -I widac.py $k 1 zwrot ost:$PWD/$F; done
for k in 1 2 3; do python3 -I widac.py $k 1 "stanie,chod,bieg,zwrot w biegu,siad,kucanie" ost:$PWD/$F; done; echo KONIEC
