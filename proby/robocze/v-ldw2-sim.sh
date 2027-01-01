S=/tmp/claude-0/s/999399459739/scratchpad; cd $S
until [ -e v-ldw2-all.done ]; do sleep 3; done
for w in v-ldw2-main v-ldw2; do ./v-ldw2-run.sh $w v-ldw2-s.test.ts $S/$w-s.txt; done; echo ok > $S/v-ldw2-sim.done
