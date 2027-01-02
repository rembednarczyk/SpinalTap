#!/bin/bash
# w.sh plik kto strona od do [co]: skrót z gotowego pliku
python3 - "$@" <<'P'
import sys,re
F,kto,st,a,b=sys.argv[1:6];n=int(sys.argv[6]) if len(sys.argv)>6 else 1;on=False;pb=None;i=0
print('  k   K      v  bark   hz | L kol z  but  palz | P kol z  but  palz | tu no min')
for l in open(F):
    if l[0]=='=': on=l.split()[1:3]==[kto,st]; pb=None; i=0; continue
    if not on: continue
    g=lambda p:[int(x) for x in re.findall(r'-?\d+',re.search(p,l)[1])]
    k=int(l[:3]);K=g(r'KOSC(.{8})');bk=g(r'bark(.{4})')[0];z=g(r'z(.{4}) x')[0]
    f=[[int(x) for x in re.search(r'kol(.{4}) z(.{4}) but(.{4}) pal (.{4})(.{4})(.{4})',s).groups()] for s in l.split('|')[1:3]]
    v=(pb-sum(K)/2)/2*.6 if pb is not None else 0;pb=sum(K)/2
    i+=1
    if (i-1)%n==0 and int(a)<=k<=int(b): print(f"{k:3} {K[0]:3}{K[1]:4} {v:5.1f} {bk:4} {z:4} | {f[0][0]:4}{f[0][1]:4}{f[0][2]:4} {f[0][5]:4} | {f[1][0]:4}{f[1][1]:4}{f[1][2]:4} {f[1][5]:4} | {g(r'tu(.{4})')[0]:3}{g(r'no(.{4})')[0]:4}{g(r'min(.{4})')[0]:4}")
P
