# r32v.sh TAG : (env LIFT LID EARLY) build, poses, crouch numbers
bash b.sh $1 >/dev/null; bash p.sh kuro$1 ume$1 | grep -E "FAIL|Error|failed"; echo "== $1 LIFT=$LIFT LID=$LID EARLY=$EARLY"; python3 -I r32k.py kuro$1 ume$1 | cut -d'|' -f2-5; python3 widac.py kucanie 15 kuro$1 ume$1 | cut -c1-200
