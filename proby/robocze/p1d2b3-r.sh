S=/tmp/claude-0/s/999399459739/scratchpad; P=$S/pm/p1d2b/pod; bash $S/p1d2b-run.sh $1 ${3:-p1d2b2-l.json} $4 | grep -i "rc=\|err\|błąd" ; cd $S; [ -f $P/$1/zach.png ] && [ -f $P/$1/klin.png ] && python3 -I p1d2b2-a.py $1
python3 p1d2b2-g.py $P/$2 $P/$1 | cut -c1-110; python3 p1d2b3-mg.py $P/$2 $P/$1; python3 p1d2b3-tex.py $S/pm/p1d2b/przed/full $P/$2 $P/$1; python3 p1d2b-m.py $P/$1 | grep cień
echo GOTOWE
