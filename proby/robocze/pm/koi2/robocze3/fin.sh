cd /tmp/claude-0/s/999399459739/scratchpad/pm/koi2/robocze3
bash ../bud.sh /tmp/claude-0/s/999399459739/scratchpad/pm/koi2/dist-po; git -C /home/user/SpinalTap/.claude/worktrees/karp rev-parse HEAD > ../dist-po.sha; cp ../dist-po.sha ../dist-po/sha.txt
F=full,elewacje
bash seria.sh ../dist-po full high m1 rain g30@1340.6,kl@1336.5,g30@1342,l40@1339.5,l80b@1340.5,l80b@1341.2
bash seria.sh ../dist-po $F high m2 rain kl@1336.5,g30@1342,l10@1335.5,l10@1338.5,l40@1335.5,l40@1339.5
film() { for k in 1 2 3 4 5 6; do [ -f ../$2/171.png ] || /home/user/bin/seki-heavy timeout 900 node film.mjs ../dist-po $1 ../$2 $3 1331 172 800 450; done; }
film full,elewacje f6 f3
bash seria.sh ../dist-po $F high m3 rain l10r@1345,l40@1345,l80b@1335.5,l80b@1338.5,l80b@1340.5,l80b@1344.5
bash seria.sh ../dist-po $F low m4 rain kl@1336.5,l10@1342,l40@1339.5,l80b@1340.5,f4@1342
film full,elewacje f7 f4
bash seria.sh ../dist-po $F high m5 clear l10@800,l80b@800
bash seria.sh ../dist-po full high m6 rain k10@1320,f4@1341,l10@1342
echo wszystko
