import json,sys,math
# obr.py plik: obrot: najszybsze stopy/kolana, uniesienie stop i kolana P, ile s obie w ruchu, biodra
d=json.load(open(sys.argv[1]));J="Hips LKn RKn LAn RAn LTo RTo Head".split()
for k in d:
  if 'obrot' in k and 'stoj' not in k:
    v=d[k]['rows'];s=lambda j:[100*math.dist(v[i][2+j*3:5+j*3],v[i-1][2+j*3:5+j*3]) for i in range(1,len(v))]
    L,R=s(3),s(4);y=lambda j:[100*r[3+j*3] for r in v]
    print(k,*["%s %.1f"%(J[j],max(s(j))) for j in (1,2,3,4,5,6)],"| w gore",*["%s %.1f"%(J[j],max(y(j))-y(j)[0]) for j in (3,4,2,0)],"| obie %.2f s"%(sum(a>1 and b>1 for a,b in zip(L,R))/60),d[k]['deep'])
