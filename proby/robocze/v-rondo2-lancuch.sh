S=/tmp/claude-0/s/999399459739/scratchpad; H=/home/user/bin/seki-heavy
$H bash $S/v-rondo2-para.sh blok2 102 150 1 $S/v-rondo2-blok2.json
$H bash $S/v-rondo2-para.sh dlugo 101,102,103,104,105,106 180 1 $S/v-rondo2-dlugo.json
$H bash $S/v-rondo2-para.sh nowe 101,102,103 60 1 $S/v-rondo2-miejsca.json
cd $S/v-rondo2; $H timeout 880 pnpm mutate $S/v-rondo2-mut.json --no-lock --out $S/v-rondo2-mut > $S/v-rondo2-mut.log 2>&1
$H bash $S/v-rondo2-para.sh gesto 201,202 80 1.8 $S/v-rondo2-miejsca.json
