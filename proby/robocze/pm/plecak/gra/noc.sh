P=/tmp/claude-0/s/999399459739/scratchpad/pm/plecak; cd $P/gra
r() { /home/user/bin/seki-heavy timeout 900 node scena.mjs $P/dist-$1 $P/gra/$2 "$3" $4 $5 > $P/gra/$2-$4-${5%%,*}.log 2>&1; }
r przed przed weather=clear 13 blisko,chod,siad,kuca,pada
r po po weather=clear 13 tyl,przod,bok,bieg,m10,m30
r przed przed weather=clear 13 tyl,przod,bok,bieg,m10,m30
r po po weather=clear 22 tyl,przod,bok,chod,blisko,m10
r przed przed weather=clear 22 tyl,przod,bok,chod,blisko,m10
r po po weather=clear 14 tlum
r przed przed weather=clear 14 tlum
r po full "weather=clear&look=full" 13 tyl,przod
r po low "weather=clear&quality=low" 13 tyl,przod
r po ktx "weather=clear&tekstury=ktx2" 13 blisko
echo koniec > noc.done
