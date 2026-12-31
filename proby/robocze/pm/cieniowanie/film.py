import json,re,sys
S='/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie/'
src=open(S+'sceny.py').read(); ns={}; exec(src[src.index("V={"):src.index("ORD=")],ns)
t=open(S+'film-ci.szablon.mjs').read().replace('__V__',json.dumps(ns['V'])).replace('__BRON__','"pistol"')
open(S+'film-ci.mjs','w').write(t)
SC=['obrot','cien','rozmowa','noc','tlum','strzal']
# proba: rzadkie klatki w nowym; pelny: kazda klatka w obu
json.dump({'skrypty':[{'nazwa':f'f-{n}','plik':'film-ci.mjs','argumenty':[n,'nowe','12']} for n in SC]},open(S+'f0.json','w'))
json.dump({'skrypty':[{'nazwa':f'f-{n}-{w}','plik':'film-ci.mjs','argumenty':[n,w,'1']} for n in SC for w in ('dzis','nowe')]},open(S+'f1.json','w'))
