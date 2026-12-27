import json,sys,math
# droga stopy, gdy kostka jest niżej niż 11 cm nad korzeniem, w świecie, od zatrzymania
for d in sys.argv[1:]:
  for f,steps in (('stop',(85,253)),('sprint-stop',(91,))):
    R=[r for r in json.load(open(f'{d}/{f}.json'))['rows'] if r['her']]
    for s in steps:
      for a in ('ankL','ankR'):
        slide=0
        for p,q in zip(R,R[1:]):
            if s<=q['step']<=s+40:
                h=math.hypot(q['w'+a][0]-p['w'+a][0],q['w'+a][2]-p['w'+a][2])
                if q[a][1]<.1 and p[a][1]<.1: slide+=h
        print(d.split('/')[-1],f,s,a,'slizg cm %.1f'%(slide*100))
R=[r for r in json.load(open(sys.argv[-1]+'/stop.json'))['rows'] if r['her']]
for r in R:
    if 83<=r['step']<=112: print(r['step'],[round(v,2) for v in r['ankL']],[round(v,2) for v in r['ankR']],'kn',[round(v,2) for v in r['kneeL']],[round(v,2) for v in r['kneeR']],'hip',round(r['hips'][1],2),round(r['hips'][2],2),'head',round(r['head'][1],2))
