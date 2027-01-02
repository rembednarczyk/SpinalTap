# pok.py plik kto strona od do [co ile wierszy]
import sys
f,k,w,a,b=sys.argv[1:6]; n=int(sys.argv[6]) if len(sys.argv)>6 else 1; on=False; i=0
for l in open(f):
    if l.startswith('=='): on=l.split()[1:3]==[k,w]; 
    if l.startswith('=='):
        if on and '-q' not in sys.argv: print(l.strip())
        continue
    if on and int(a)<=int(l[:3])<=int(b):
        i+=1
        if i%n==0: print(l.rstrip().replace(' skora','').replace('KOSC','K'))
