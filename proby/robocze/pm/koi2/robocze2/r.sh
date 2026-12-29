cd /tmp/claude-0/s/999399459739/scratchpad/pm/koi2; O=robocze2; R="bash $O/seria.sh ../dist-po"; F=full,elewacje
until grep -q filmy $O/f.log; do sleep 5; done
$R $F high n6 rain k10@1320,k40@1320,dach@1320,k10@1332,pod@1330,pod@1338.5
$R $F high n4 clear k10@780,k40@780,dach@780,l10@800,l40@800,l80b@800
$R $F low n5 rain k10@1320,l10@1335.5,l10@1338.5,l10r@1345,l80b@1338.5,dach@1320
echo reszta
