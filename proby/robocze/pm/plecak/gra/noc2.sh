P=/tmp/claude-0/s/999399459739/scratchpad/pm/plecak; cd $P/gra; rm -f noc2.done
r() { /home/user/bin/seki-heavy timeout 900 node scena.mjs $P/dist-$1 $P/gra/$2 "$3" $4 $5 > $P/gra/n-$2-$4-${5%%,*}.log 2>&1; }
r po po weather=clear 13 tyl,przod,bok,bieg,m10,m30
r po po weather=clear 13 blisko,chod,siad,kuca,pada
r po po weather=clear 22 tyl,przod,bok,chod,blisko,m10
r po full "weather=clear&look=full" 13 tyl,przod
r po low "weather=clear&quality=low" 13 tyl,przod
r po ktx "weather=clear&tekstury=ktx2" 13 blisko
for i in 1 2 3; do for d in po przed; do r $d $([ $d = po ] && echo po || echo czas-przed) weather=clear 14 tlum; echo "$d $(cut -d' ' -f1 /proc/loadavg) $(tail -1 n-$([ $d = po ] && echo po || echo czas-przed)-14-tlum.log)" >> czas2.txt; done; done
echo ok > noc2.done
