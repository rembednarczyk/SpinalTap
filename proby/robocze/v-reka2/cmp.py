import json
R='/tmp/claude-0/s/999399459739/scratchpad/v-reka2/'
a=json.load(open(R+'przed.json'));b=json.load(open(R+'po.json'))
ways=[]
for k in a:
    w=k.split()[1]
    if w not in ways: ways.append(w)
d=lambda p,q:sum((x-y)**2 for x,y in zip(p,q))**.5
for w in ways:
    diff=0;segs={};nn=0
    for k in a:
        if k.split()[1]!=w: continue
        nn+=1
        A,B=a[k],b[k]
        if A!=B: diff+=1
        for n,X in enumerate((A,B)):
            for i,r in enumerate(X):
                s=segs.setdefault(r['seg'],[[9,'',0,0],[9,'',0,0]])[n]
                m=min(r['low'])-(0.4 if w=='slumpslope' and r['seg']==2 else 0)
                if m<s[0]: s[0]=m;s[1]=k.split()[0]+str(r['i'])
                if i and X[i-1]['seg']==r['seg']: s[2]=max(s[2],*(d(p,q) for p,q in zip(r['w'],X[i-1]['w'])))
        for i in range(len(A)):
            if A[i]!=B[i]: segs[A[i]['seg']][1][3]+=1
    print(w,f'rozne {diff}/{nn}')
    if diff:
        for s,(x,y) in segs.items(): print(f'   seg{s} przed {x[0]*100:.1f} {x[1]} krok {x[2]*100:.1f} | po {y[0]*100:.1f} {y[1]} krok {y[2]*100:.1f} rozne klatki {y[3]}')
