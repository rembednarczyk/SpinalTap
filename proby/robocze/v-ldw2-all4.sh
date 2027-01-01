S=/tmp/claude-0/s/999399459739/scratchpad; cd $S
until grep -q KONIEC v-ldw2-p2.txt.log; do sleep 2; done
for w in v-ldw2 v-ldw2-main; do ./v-ldw2-run.sh $w v-ldw2-f.test.ts $S/$w-f.txt; done; echo ok > v-ldw2-f.done
for w in v-ldw2 v-ldw2-main; do ./v-ldw2-run.sh $w v-ldw2-s.test.ts $S/$w-s.txt; done; echo ok > v-ldw2-s.done
