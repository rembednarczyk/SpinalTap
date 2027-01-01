# porównanie testu na starym i nowym round-cars (wydruki console.log do pliku)
cd /home/user/SpinalTap/.claude/worktrees/obchodzenie
git show 5efac734e:packages/sim/src/systems/ai/round-cars.ts > packages/sim/src/systems/ai/round-cars-old.ts
for w in new old; do f=packages/sim/test/round-cars-$w.test.ts; sed -e 's#console.log(\(.*\));#appendFileSync("/dev/shm/obch.txt", \1 + "\\n");#' -e 's#^import { World }#import { appendFileSync } from "node:fs";\nimport { World }#' packages/sim/test/round-cars.test.ts > $f; [ $w = old ] && sed -i 's#systems/ai/round-cars"#systems/ai/round-cars-old"#' $f
echo $w >> /dev/shm/obch.txt; VITEST_MAX_WORKERS=2 timeout 200 pnpm exec vitest run $f 2>&1 | grep "Tests \|Error\|FAIL" ; done; cat /dev/shm/obch.txt;  rm /dev/shm/obch.txt; rm -f packages/sim/test/round-cars-{old,new}.test.ts packages/sim/src/systems/ai/round-cars-old.ts
