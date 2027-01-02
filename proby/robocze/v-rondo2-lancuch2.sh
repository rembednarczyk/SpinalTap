S=/tmp/claude-0/s/999399459739/scratchpad; H=/home/user/bin/seki-heavy
until [ "$(grep -c '^nowe ' $S/v-rondo2-run.txt)" -ge 2 ]; do sleep 2; done
$H bash $S/v-rondo2-para.sh seki 101,102 90 1 $S/v-rondo2-seki.json
$H bash $S/v-rondo2-para.sh auta3 101,102 90 1 $S/v-rondo2-auta3.json
cd $S/v-rondo2; $H timeout 880 pnpm mutate $S/v-rondo2-mut.json --no-lock --out $S/v-rondo2-mut > $S/v-rondo2-mut.log 2>&1
$H bash $S/v-rondo2-para.sh gesto 201,202 80 1.8 $S/v-rondo2-miejsca.json; echo koniec >> $S/v-rondo2-run.txt
