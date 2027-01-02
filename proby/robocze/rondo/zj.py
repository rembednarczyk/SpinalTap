import re,sys,statistics as st
def rd(ps):
    o={}
    for p in ps.split(','):
        for l in open(p):
            m=re.match(r'(\d+) od .*wjazd (\S+) zjazd (\S+) s, sta. (\S+)',l)
            if m: o[int(m[1])]=(float(m[2]),float(m[3]),float(m[4]))
    return o
a=rd(sys.argv[1])
for q in sys.argv[2:]:
    b=rd(q); S=sorted(set(a)&set(b)); f=lambda x:45 if x!=x else x
    d=[f(b[s][1])-f(a[s][1]) for s in S]; n=len(d)
    ok=[s for s in S if a[s][1]==a[s][1] and b[s][1]==b[s][1]]
    print(q.split('/')[-1],'n',n,'zjazd od wezwania (cap45)',round(st.mean(f(a[s][1]) for s in S),1),'>',round(st.mean(f(b[s][1]) for s in S),1),'d',round(st.mean(d),2),'se',round(st.stdev(d)/n**.5,2) if n>1 else '',
     '| bez utkniec n',len(ok),round(st.mean(b[s][1]-a[s][1] for s in ok),2),'| utknal',[s for s in S if a[s][1]!=a[s][1]],[s for s in S if b[s][1]!=b[s][1]],'| postoj',round(st.mean(a[s][2] for s in S),1),round(st.mean(b[s][2] for s in S),1))
    print('   ',' '.join(f"{s}:{x:+.0f}" for s,x in zip(S,d)))
