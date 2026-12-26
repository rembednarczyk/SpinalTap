import re,sys
def load(f):
    d={}
    for l in open(f):
        m=re.match(r'(\w+) (\d+) (\S+)\s+L skok (\d+)@(\d+) \((\d+)\) dlon (\d+)@\d+ \((\d+)/(\d+)\) przedr (\d+)@\d+ odst (\d+)/(\d+).*?\| P skok (\d+)@(\d+) \((\d+)\) dlon (\d+)@\d+ \((\d+)/(\d+)\) przedr (\d+)@\d+ odst (\d+)/(\d+)',l)
        if m: d[(m[3],m[1],m[2])]=m.groups()[3:]
    return d

for f in sys.argv[2].split(','): a.update(load(f)) if False else None
import itertools
A={}
for f in sys.argv[1].split(','): A.update(load(f))
B={}
for f in sys.argv[2].split(','): B.update(load(f))
flt=sys.argv[3] if len(sys.argv)>3 else ''
print("poza kto z | skok L main>po  P main>po | dlon L P | przedr L P | odst L P (po)")
for k in sorted(B):
    if flt and not re.search(flt,k[0]): continue
    b=B[k]; m=A.get(k)
    f=lambda i: f"{m[i] if m else '-'}>{b[i]}"
    warn=''
    if m:
        for i in (0,9):
            if int(b[i])>max(int(m[i])*1.05+6,30): warn+=' SKOK'+('L' if i==0 else 'P')
    if int(b[3])>5 or int(b[12])>5: warn+=' DLON'
    if int(b[6])>10 or int(b[15])>10: warn+=' FORE'
    print(f"{k[0]:18}{k[1]:9}{k[2]:2}| {f(0):8}{f(9):8}| {f(3):7}{f(12):7}| {f(6):7}{f(15):7}| {f(7):8}{f(16):8}{warn}")
