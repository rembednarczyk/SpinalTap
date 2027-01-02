#!/bin/bash
# seria.sh: dist-po z HEAD i kadry przed/po; wyniki w a/, c/, e/, log seria.log
P=/tmp/claude-0/s/999399459739/scratchpad/pm/postacie-swiatlo; cd $P; rm -rf dist-po1
bash buduj.sh $P/dist-po || exit 1
node zywa.mjs 8797 > zywa.log 2>&1 & Z=$!; echo $Z > zywa.pid; sleep 2
GL='"warianty":{"XX-bez":"window.__kamera.getScene().effectLayers[0].isEnabled=false","XX-zn":"window.__kamera.getScene().effectLayers[0].isEnabled=true"}'
BL='(()=>{const e=window.__kamera.getScene().getEngine(),c=Object.values(e._compiledEffects);return {programy:c.length,bledy:c.filter(x=>x.getCompilationError()).map(x=>String(x.name?.fragment??x.name)+x.getCompilationError().slice(0,200)),wyw:e._drawCalls.lastSecAverage}})()'
j(){ echo "== $*"; bash z.sh "{\"dist\":\"$P/dist-$1\",\"out\":\"$P/$2\",\"przyr\":\"-$1\",\"nazwa\":\"$3\",\"q\":\"$4\",\"par\":\"$5\",\"lista\":\"$6\"${7:+,$7}}"; }
for d in przed po; do
 j $d a cien-D high look=full,elewacje mori-l-13 "\"akt\":\"talk\",${GL//XX/$d}"
 j $d a cien-D high look=full,elewacje "" "\"eval\":\"$BL\""
 j $d c slonce-D high "" mori-l-20+kaito-r-20+hana-l-20+rzad-32-40
 j $d c nocr-D high look=full hana-l-16+kaito-p-20+mori-p-20
 j $d e cien-D low look=full mori-l-13; j $d e cien-D low look=full "" "\"eval\":\"$BL\""
done
for p in "high shading=dawne" "medium look=full" "medium shading=dawne&look=full" "low shading=dawne"; do set -- $p; j po e cien-D $1 "$2" mori-l-13; j po e cien-D $1 "$2" "" "\"eval\":\"$BL\""; done
kill $Z; echo KONIEC-SERII
