O=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/rece-r3
L="stanie,chod,sprint,torba idzie,skrz idzie,kucki idzie,kucki siada,bok +,bok -,siad,pali,tel>chod,ranny stoi,zostaje ranny,wstaje,trucht,ranny idzie"
cd $O/w$1; rm -f $O/c$1.jsonl
WHO=hana,kaito,tetsu,kurosawa,seki,mei,ume,hina NAMES="$L" OUT=$O/c$1.jsonl VITEST_MAX_WORKERS=1 timeout 3000 pnpm exec vitest run packages/engine/test/zz-r3.test.ts > $O/c$1.log 2>&1
echo koniec $? >> $O/c$1.log
