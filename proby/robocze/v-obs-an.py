import json
S='/tmp/claude-0/s/999399459739/scratchpad/v-obs-'
a=json.load(open(S+'plain-main.json'));b=json.load(open(S+'plain-obsada.json'))
fr={'chod':25,'powalony':125,'stopbieg':30,'stopsprint':30}
for k in ['kaito chod','ganger chod','ganger stopbieg','kaito powalony','hina stopsprint','seki chod','mei chod']:
    n=fr[k.split()[1]]; x,y=a[k],b[k]; m=len(x)//n//3
    per=[max(abs(x[(f*m+i)*3+c]-y[(f*m+i)*3+c]) for f in range(n) for c in range(3)) for i in range(m)]
    print(k,m,[round(p*1000) for p in per])
    print('  klatki',[round(1000*max(abs(x[f*m*3+j]-y[f*m*3+j]) for j in range(m*3))) for f in range(n)])
