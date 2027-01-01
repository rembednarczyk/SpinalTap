S=/tmp/claude-0/s/999399459739/scratchpad; cd $S
until [ -e v-ldw2-b.done ]; do sleep 3; done
for w in v-ldw2-main v-ldw2; do ./v-ldw2-run.sh $w v-ldw2-c.test.ts $S/$w-c.txt; done; echo ok > v-ldw2-c.done
