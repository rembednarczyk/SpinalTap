S=/tmp/claude-0/s/999399459739/scratchpad; cd $S
until [ -e v-ldw2-sim.done ]; do sleep 3; done
F=v-ldw2/packages/engine/src/renderer/clips/cut-blow.ts
sed -i 's/calm < Infinity ? readyIn(sw, quick)/calm < Infinity ? readyIn(sw, (globalThis as any).VMUT === "MQ" ? !quick : quick)/; s/s.full = calmLeft(rig) > 0 ||/s.full = ((globalThis as any).VMUT !== "MC" \&\& calmLeft(rig) > 0) ||/' $F
git -C v-ldw2 diff --stat
./v-ldw2-run.sh v-ldw2 v-ldw2-b.test.ts $S/v-ldw2-b.txt; echo ok > v-ldw2-b.done
