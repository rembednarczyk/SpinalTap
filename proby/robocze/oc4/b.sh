cd /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pm
while ! grep -q KONIEC ../oc4/a.log; do sleep 5; done
/home/user/bin/seki-heavy timeout 900 node zdj.mjs p3b2/dist-r4 ../oc4/po "weather=clear&look=full,elewacje" 13 klin,wodociag,jarzmo,kurt20 ../oc4/b.json
/home/user/bin/seki-heavy timeout 900 node zdj.mjs p3b2/dist-r4 ../oc4/po "weather=rain&look=full,elewacje" 22 szczyt,ulica ../oc4/b.json
echo KONIEC $?
