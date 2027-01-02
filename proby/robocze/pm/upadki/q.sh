#!/bin/bash
# q.sh plik strony kto klatki: pomiar i skrót co 4 klatki
K=/tmp/claude-0/s/999399459739/scratchpad/pm/upadki; $K/d.sh $1 $2 $3 $4 2 | grep -iE "error|fail"
python3 - $K/$1 ${5:-1} ${6:-0} ${7:-999} <<'P'
import sys,re
n=int(sys.argv[2]);a,b=int(sys.argv[3]),int(sys.argv[4])
pb=pz=None;i=0
for l in open(sys.argv[1]):
    if l[0]=='=': print(l.strip()[:150]); print('  k   K      v  bark   hz | L kol z  but  palz | P kol z  but  palz | tu no min'); pb=None;i=0;continue
    g=lambda p:[int(x) for x in re.findall(r'-?\d+',re.search(p,l)[1])]
    k=int(l[:3]);K=g(r'KOSC(.{8})');bk=g(r'bark(.{4})')[0];z=g(r'z(.{4}) x')[0]
    f=[]
    for s in l.split('|')[1:3]:
        m=re.search(r'kol(.{4}) z(.{4}) but(.{4}) pal (.{4})(.{4})(.{4})',s);f.append([int(x) for x in m.groups()])
    v=(pb-sum(K)/2)/2*.6 if pb is not None else 0;pb=sum(K)/2
    i+=1
    if (i-1)%n==0 and a<=k<=b: print(f"{k:3} {K[0]:3}{K[1]:4} {v:5.1f} {bk:4} {z:4} | {f[0][0]:4}{f[0][1]:4}{f[0][2]:4} {f[0][5]:4} | {f[1][0]:4}{f[1][1]:4}{f[1][2]:4} {f[1][5]:4} | {g(r'tu(.{4})')[0]:3}{g(r'no(.{4})')[0]:4}{g(r'min(.{4})')[0]:4}")
P
