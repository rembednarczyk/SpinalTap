import sys
def load(p):
    K={};B={};O={};E={}
    for l in open(p):
        t,n,*r=l.rstrip('\n').split(' ',2); r=r[0] if r else ''
        {'K':K,'B':B,'O':O,'E':E}[t][int(n)]=r
    return K,B,O,E
a=load('v-dost-tr-przed.txt'); b=load('v-dost-tr-po.txt')
cars=lambda s:{c.split('|')[0]+'#'+c.split('|')[1]:c.split('|')[2:] for c in s.split(' ~ ') if c}
from collections import Counter
only=[Counter(),Counter()]; diff=Counter(); same=0
for n in a[0]:
    x,y=cars(a[0][n]),cars(b[0][n])
    for k in x.keys()-y.keys(): only[0][k]+=1
    for k in y.keys()-x.keys(): only[1][k]+=1
    for k in x.keys()&y.keys():
        if x[k]!=y[k]: diff[k]+=1
        else: same+=1
print('kroki',len(a[0]),len(b[0]),'identyczne pozycje',same); print('tylko przed',only[0]); print('tylko po',only[1]); print('różne',diff)
for i,nm in ((1,'ciała'),(2,'wyszły'),(3,'zdarzenia')):
    d=[n for n in a[i] if a[i][n]!=b[i][n]]; print(nm,'różne kroki',len(d),d[:5])
    if d:
        p,q=set(a[i][d[0]].split(' ')),set(b[i][d[0]].split(' ')); print('  ',list(p-q)[:6],list(q-p)[:6])
