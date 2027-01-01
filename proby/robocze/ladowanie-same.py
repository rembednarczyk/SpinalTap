import json,math,sys
def rd(f):
    d={}
    for l in open(f):
        o=json.loads(l); d[(o['full'],o['who'],o['sp'],round(o['t'],3))]=o
    return d
A,B=rd(sys.argv[1]),rd(sys.argv[2]); m={}
for k in B:
    if k in A:
        for j in A[k]['pos']:
            if j in B[k]['pos']: m[k[:3]]=max(m.get(k[:3],(0,)),(round(math.dist(A[k]['pos'][j],B[k]['pos'][j]),4),j,k[3]))
print(m)
