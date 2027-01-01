S=/tmp/claude-0/s/999399459739/scratchpad; cd $S
until grep -q KONIEC v-ldw2-main-p2.txt.log; do sleep 2; done
touch v-ldw2-sim.done; bash v-ldw2-mutloc.sh > v-ldw2-mutloc.log 2>&1
PART=2 ./v-ldw2-run.sh v-ldw2 v-ldw2-a.test.ts $S/v-ldw2-p2.txt; echo ok > v-ldw2-all.done
for w in v-ldw2 v-ldw2-main; do ./v-ldw2-run.sh $w v-ldw2-s.test.ts $S/$w-s.txt; done; echo ok > v-ldw2-s.done
