H=/home/user/bin/seki-heavy; R="bash /tmp/claude-0/s/999399459739/scratchpad/v3-run.sh"
while pgrep -f "v3-run.sh v3-main v3-pelny" >/dev/null; do sleep 4; done
echo main gotowe
$H $R v3-fix v3-pelny v3-pelny-fix.txt seki,mei,hina,hana ume,tetsu,kaito,kurosawa V_SEEDS=1,7; echo fix-pelny
$H bash -c "cd /tmp/claude-0/s/999399459739/scratchpad/v3-fix && VITEST_MAX_WORKERS=2 timeout 880 npx vitest run packages/engine/test/arm-rest.test.ts packages/engine/test/arm-poses.test.ts packages/engine/test/arm-flung.test.ts packages/engine/test/arm-close.test.ts packages/engine/test/arm-load.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v3-fix-testy.log 2>&1"; echo fix-testy
$H $R v3-po v-rece-bron v3-bron-po.json seki "" V_X=1; echo bron
$H $R v3-po v-rece-kurtki v3-kurtki-po.txt seki "" V_X=1; echo kurtki
$H timeout 890 python3 -u /tmp/claude-0/s/999399459739/scratchpad/v3-mut.py 0,1,3,4,5,6
$H timeout 890 python3 -u /tmp/claude-0/s/999399459739/scratchpad/v3-mut.py 7,8,9,14,17,18
for w in po main; do $H $R v3-$w v-rece-nogi v3-nogi-$w.txt seki,hana ume,kurosawa V_X=1; done; echo nogi
$H $R v3-po v-rece-pomiar v3-reszta-po.jsonl mori,genzo,ren,fumiko,kenta,goro,oyaji,sachiko,hideo,sabu,takumi,wrog:0,wrog:1 shiro,tomo,nobu,koji,daigo,riko,kiku,akane,barman,koi-regular-1,koi-regular-2,setsuko,nao,archivist,salaryman V_WHAT=stanie,chod,rannystoi; echo reszta
for k in 1 2 3; do for co in chod stanie ranny; do $H bash -c "for w in main po; do cd /tmp/claude-0/s/999399459739/scratchpad/v3-\$w; V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v3-koszt.txt V_NAZWA=\$w V_CO=$co timeout 400 npx vitest run packages/engine/test/v-rece-koszt.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v3-koszt.log 2>&1; done"; done; done
echo KONIEC4
