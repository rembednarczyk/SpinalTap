R=/home/user/SpinalTap/.claude/worktrees/narzedzie; N=/tmp/claude-0/s/999399459739/scratchpad/gen22/katalog/partia1/tmp/silnik
k(){ timeout 900 nice -n 5 node /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-partia1a-r2/kadry.ts "$1" "$2" "$3" "$4"; }
cd $R
k $R /tmp/claude-0/s/999399459739/scratchpad/gen22/katalog/partia1/podglad/noga-ploza-seryjny-m.vrm /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-partia1a-r2/kl/ser-m-dzis noga
cd $N; k $N /tmp/claude-0/s/999399459739/scratchpad/gen22/katalog/partia1/podglad/noga-ploza-seryjny-m.vrm /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-partia1a-r2/kl/ser-m-latka noga
cd $R
k $R /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-partia1a-r2/vrm/noga-ploza-na-miare-m.vrm /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-partia1a-r2/kl/miara-m-dzis noga
k $R /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-partia1a-r2/vrm/noga-ploza-odzysk-k.vrm /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-partia1a-r2/kl/odz-k-dzis noga
for x in pokrywa-ciemienia-odzysk-m pokrywa-ciemienia-seryjny-m pokrywa-ciemienia-sluzbowy-k pokrywa-ciemienia-na-miare-m; do k $R /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-partia1a-r2/vrm/$x.vrm /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-partia1a-r2/kl/$x glowa; done
for x in stelaz-plecowy-na-miare-m stelaz-plecowy-na-miare-k stelaz-plecowy-odzysk-k stelaz-plecowy-seryjny-m; do k $R /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-partia1a-r2/vrm/$x.vrm /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-partia1a-r2/kl/$x plecy; done
echo KONIEC
