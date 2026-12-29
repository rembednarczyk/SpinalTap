import sim2
from sim2 import *
def polU(d,E,fill=.3,fillB=30,key='time',D=True):
    ch=set(d['chosen'])
    if D: ch|=dirs(d)
    s=0
    for f in sorted((f for f in d['tests'] if f not in ch),key=lambda f:(d['dist'][f],t(f)) if key=='time' else t(f)):
        if s+t(f)>E: continue
        s+=t(f); ch.add(f)
    ex=0
    for f in sorted(d['far'],key=lambda f:(t(f),d['far'][f])):
        if f in ch or t(f)>fill or ex+t(f)>fillB: continue
        ex+=t(f); ch.add(f)
    return ch
sim2.pol=polU
for E in (30,50,60,80,100,120,150,200): sim2.run(E); 
for E in (30,50,60,80,100,120,150,200): sim2.run(E,key='t')
