"""gdzie3.py KTO PLIK nazwa klip klatki,"""
import sys; A=sys.argv[:]; sys.argv=['m',A[1],A[2],A[3],'-k',A[4]]
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/f4')
import miara, inspect, numpy as np; from miara import gc, load
src=inspect.getsource(gc.patches).replace("            for k in np.unique(label[low[lay]]):","            for k in np.unique(label[low[lay]]):\n                z=label[low]==k\n                if k=='spodnie' and label[high[0]]=='fartuch': z&=lay; print(look,z.sum(),'spoczynek cm',np.round(q[z].mean(0)*100,1),'przed mm',np.round(((depth(low,s)-depth(high,part2))[z].min()*1000,(depth(low,s)-depth(high,part2))[z].max()*1000),1),'arkusz',np.round(np.einsum('nk,nkc->nc',part2,body.p[body.t[high]])[z].mean(0)*100,1))")
src=src.replace("low, high, s = (x[(ahead > SHOWS) & (ahead < UNDER)] for x in (low, high, s))","low, high, s, part2 = (x[(ahead > SHOWS) & (ahead < UNDER)] for x in (low, high, s, part[on]))")
exec(src,gc.__dict__)
P,b=load(A[3],A[1])
for k in A[5].split(','): print(k,gc.__dict__['patches'](b,P[A[4]][int(k)]).get(('spodnie','fartuch')))
