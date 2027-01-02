S=/tmp/claude-0/s/999399459739/scratchpad
bash $S/v-rondo2-run.sh blok 101,102 90 1 $S/v-rondo2-blok.json
bash $S/v-rondo2-run.sh auta2 101,102 80 1 $S/v-rondo2-auta2.json
bash $S/v-rondo2-run.sh nowe 101,102,103,104 60 1 $S/v-rondo2-miejsca.json
cd $S/v-rondo2; /home/user/bin/seki-heavy timeout 880 pnpm mutate $S/v-rondo2-mut.json --no-lock --out $S/v-rondo2-mut > $S/v-rondo2-mut.log 2>&1
bash $S/v-rondo2-run.sh gesto 201,202 80 1.8 $S/v-rondo2-miejsca.json
