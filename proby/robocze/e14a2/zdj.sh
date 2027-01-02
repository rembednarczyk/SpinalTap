S=/tmp/claude-0/s/999399459739/scratchpad/e14a2; W=/home/user/SpinalTap/.claude/worktrees/rysunek; H=/home/user/bin/seki-heavy; E=/root/wzor-seki/e14a2
cd $W; $H timeout 600 pnpm build > $S/dist.log 2>&1; echo "build $?"; rm -rf $E/dist-po; cp -r packages/app/dist $E/dist-po; git rev-parse HEAD > $E/dist-po.sha
cd $S; python3 plik.py po.vrm $E/pod-po.vrm; cp dlonie.vrm $E/dlonie.vrm
for n in pod-po pod-przed dlonie; do rm -rf d-$n; cp -rs $E/dist-po d-$n; rm d-$n/models/seki.vrm; cp $E/$n.vrm d-$n/models/seki.vrm; done
bash orto.sh pod-po; cd $W; $H timeout 400 node tools/character-preview/src/podglad-tmp.ts $E/pod-po.vrm --out $E/pozy --arkusze pozy --skala 1.04 --bez-raportu | tail -1; cd $S
$H timeout 280 node gra.mjs d-pod-po po dlon,kolano,stopa,bark; $H timeout 280 node gra.mjs d-pod-po po przod,ukos,bok,tyl; $H timeout 280 node gra.mjs d-pod-po po noc-przod,noc-ukos,noc-bok,noc-tyl; $H timeout 280 node gra.mjs d-dlonie dlonie ubrana,ubranabok
echo KONIEC
