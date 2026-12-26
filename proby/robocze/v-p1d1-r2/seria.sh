cd /tmp/claude-0/s/999399459739/scratchpad/v-p1d1-r2
H=/home/user/bin/seki-heavy
for z in A B C; do for w in po przed; do $H timeout 900 node s.mjs $w $z > out/$w-$z.log 2>&1; done; done
$H timeout 600 node ref.mjs > out/ref.log 2>&1
echo koniec > out/koniec
