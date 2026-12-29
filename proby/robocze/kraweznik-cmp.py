import sys
S='/tmp/claude-0/s/999399459739/scratchpad/kraweznik-'; new=sys.argv[1]; allr='-a' in sys.argv
import os
J=lambda s: sum(float(x.strip().split('J')[0]) for x in s.split(';') if 'J' in x)/1000
for k in ['krawez','n-krawez','cicha','zwykle']:
    pa=S+('przed-n-krawez' if k=='n-krawez' else 'przed-'+k)+'.txt'; pb=S+(new+'-n-krawez' if k=='n-krawez' else new+'-'+k)+'.txt'
    if not os.path.exists(pb): print('brak',pb); continue
    a=[l.rstrip().split('|') for l in open(pa)]; b={tuple(x.split('|')[1:4]):x.rstrip().split('|') for x in open(pb)}
    ta=tb=n=0; ea=eb=0; ha=hb=0
    for r in a:
        q=b.get(tuple(r[1:4]))
        if not q: continue
        ja,jb=J(r[9]),J(q[9]); ea+=ja; eb+=jb; ha+=ja>0; hb+=jb>0
        if int(r[4])>0 and int(q[4])>0: ta+=int(r[4]); tb+=int(q[4]); n+=1
        d=int(q[4])-int(r[4])
        if allr or jb>0 or (int(r[4])>0)!=(int(q[4])>0) or abs(d)>60: print(' ',r[0][:10],*r[1:4],'przyjazd',r[4],'->',q[4],q[6],q[7].split('pasa')[-1],'|',r[9][:70],'->',q[9][:110])
    print(k,'przejazdow',len(a),'z uderzeniem',ha,'->',hb,'kJ %.1f -> %.1f'%(ea,eb),'czas',ta,'->',tb,'%.1f%%'%(100*(tb/ta-1) if ta else 0),'n',n)
p=S+new+'-lacz.txt'
if os.path.exists(p): L=open(p).read().split('\n'); print('laczniki',len(L)-1); print('\n'.join(l[:200] for l in L if 'J' in l))
