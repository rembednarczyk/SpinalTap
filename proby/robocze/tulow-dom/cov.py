import json,sys
d=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/tulow-dom/cov/coverage-final.json'))
for f,c in d.items():
    b=f.split('/')[-1]
    if not (b.startswith('arm-') or b.startswith('body-') or b in('hand-spots.ts','skirt-room.ts','rest-arms.ts')): continue
    un=[c['statementMap'][k] for k,v in c['s'].items() if v==0]
    fn=[c['fnMap'][k]['name']+':'+str(c['fnMap'][k]['loc']['start']['line']) for k,v in c['f'].items() if v==0]
    br=[(c['branchMap'][k]['loc']['start']['line'],[i for i,x in enumerate(v) if x==0]) for k,v in c['b'].items() if 0 in v]
    print(b,'instr',len(c['s']),'nieużyte linie',sorted({u['start']['line'] for u in un}),'funkcje',fn,'gałęzie',br)
