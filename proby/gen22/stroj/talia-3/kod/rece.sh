# rece.sh <model.vrm, pełna ścieżka> <nazwa> [stopnie=12]: przenikanie rąk, rękawów i ubrań (narzędzie podgląd postaci z kopii silnika w spodnie-2/po)
K=/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/talia-3/kod; cd $K/../../spodnie-2/po/silnik/repo
ARMS=${3:-12} timeout 250 nice -n 10 node tools/character-preview/src/podglad.ts $1 --out $K/rece-$2 --arkusze szybki > $K/_t/rece-$2.log 2>&1; echo kod $?
python3 - $K/rece-$2/raport.json <<'P'
import json,sys
r=json.load(open(sys.argv[1]))['reports']['badany'];print({k:round(v,1) for k,v in r['size']['over'].items()})
for p in r['poses']:
    print(p['name'],'stopy',round(p['feetCm'],1),*[f"{b['part'][11:19]}>{b['into'][11:19]} {b['mm']:.0f}mm/{b['points']} {b['bone']}" for b in p['breaches']],sep=' | ')
P
