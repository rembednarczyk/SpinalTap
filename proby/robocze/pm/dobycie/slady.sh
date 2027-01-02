#!/bin/bash
while [ ! -e film.ok ]; do sleep 3; done
python3 - <<'P'
import json
for a,b in(('zmiana.json','zm2.json'),('przerw.json','pr2.json')):
    S=json.load(open(a)); [q.pop('body',None) for q in S.values()]; json.dump(S,open(b,'w'))
P
./run2.sh sl3.json t2; ./run2.sh zm2.json t3; ./run2.sh pr2.json t4
