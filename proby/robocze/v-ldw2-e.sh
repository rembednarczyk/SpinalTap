S=/tmp/claude-0/s/999399459739/scratchpad; cd $S
until grep -q KONIEC v-ldw2-main-d.txt.log; do sleep 2; done
for w in v-ldw2 v-ldw2-main; do ./v-ldw2-run.sh $w v-ldw2-e.test.ts $S/$w-e.txt; done
