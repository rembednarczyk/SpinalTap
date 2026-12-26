S=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad; cd $S/v4-p3b2
while kill -0 19120 2>/dev/null; do sleep 3; done
bash seria2.sh > seria2.log 2>&1
cd wt; export VITEST_MAX_WORKERS=2
for i in 0 1 2; do /home/user/bin/seki-heavy node tools/dowod/src/mutate.ts ../mut$i.json --out ../mutout$i > ../mut$i.log 2>&1; done
echo KONIEC > ../lancuch.done
