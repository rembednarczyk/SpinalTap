S=/tmp/claude-0/s/999399459739/scratchpad; cd $S
until grep -q KONIEC v-ldw2-p1.txt.log; do sleep 2; done
for w in v-ldw2 v-ldw2-main; do ./v-ldw2-run.sh $w v-ldw2-d.test.ts $S/$w-d.txt; done; echo ok > v-ldw2-d.done
for w in v-ldw2-main v-ldw2; do PART=2 ./v-ldw2-run.sh $w v-ldw2-a.test.ts $S/$w-p2.txt; done; echo ok > v-ldw2-all.done
