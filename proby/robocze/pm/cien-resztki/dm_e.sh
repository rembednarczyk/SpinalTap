P=/tmp/claude-0/s/999399459739/scratchpad/pm/cien-resztki
python3 -c "
import json,sys
print(json.dumps(dict(dist='$P/dist-po',out='$P/$1',q='high',swap=1,akt='talk',nazwa='$2',lista='$3',par='',eval=sys.argv[1])))" "$4" > $P/dm_e.json
bash $P/z.sh "$(cat $P/dm_e.json)" 2>&1 | tail -8
