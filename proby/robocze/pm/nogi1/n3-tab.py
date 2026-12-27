import json,math,sys
P='/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1'
d,f,who,a,b=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5])
J=['head','hips','kneeL','kneeR','ankL','ankR','elbL','elbR','wriL','wriR']
R=[r for r in json.load(open(f'{P}/{d}/{f}.json'))['rows'] if r['her']==(who=='s')]
print('k   '+' '.join('%5s'%j for j in J),' hipsY headY ankLy ankRy | ankL xz ankR xz')
for p,q in zip(R,R[1:]):
    if a<=q['step']<=b: print(q['step'],' '.join('%5.1f'%(math.dist(p['w'+j],q['w'+j])*100) for j in J),' %.0f %.0f %.0f %.0f'%tuple(q[k][1]*100 for k in ('hips','head','ankL','ankR')),'|',[round(q[k][i]*100) for k in ('ankL','ankR') for i in (0,2)],q['act'],'st%.2f'%q['stag'])
