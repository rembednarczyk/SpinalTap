S=/tmp/claude-0/s/999399459739/scratchpad; cd $S
until grep -q KONIEC v-ldw2-dowod.log; do sleep 3; done
for p in 1 2; do for w in v-ldw2-main v-ldw2; do PART=$p ./v-ldw2-run.sh $w v-ldw2-a.test.ts $S/$w-p$p.txt; done; done; echo ok > $S/v-ldw2-all.done
