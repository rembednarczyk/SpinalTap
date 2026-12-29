import sys
exec(open('/tmp/claude-0/s/999399459739/scratchpad/pm/koi1/ark-fin.py').read().split("y=tekst('Neon Koi")[0])
KOL=sys.argv[1]
y=tekst('Neon Koi: przed całą porcją, finisz i po poprawce koloru liter',34,1,(240,238,245),M,W-2*M,y)
y=tekst('Zdjęcia z gry (?look=full,elewacje), 1280 × 720. Rzeźba karpia nad dachem jest wstawiona tylko na zdjęciach z 40 m (poza „przed”). Szyld to wybrana wersja „fala”.',18,0,(196,190,210),M,W-2*M,y)
N=['przed całą porcją','finisz: litery zbielały','po kolorze: litery różowe']
D=['przed','fin',KOL]
Z=(320,270,970,400);ZP=(320,455,970,585)
for h,t in ((22,'22:00 w deszczu'),(13,'13:00')):
    nag('Z 10 m, '+t)
    nas={22:['','nasycenie liter 0,15','0,24'],13:['','nasycenie liter 0,15','0,24']}[h]
    rzad([(f'{d}/s10-{h}',n+('; '+s if s else '')) for d,n,s in zip(D,N,nas)])
    rzad([(f'{d}/s10-{h}',n+', wycinek',ZP if d=='przed' else Z) for d,n in zip(D,N)])
for h,t in ((22,'22:00 w deszczu'),(13,'13:00')):
    nag('Z 40 m, '+t)
    kon={22:['','litery do ściany 1,62','1,57'],13:['','litery do ściany 3,49','3,32']}[h]
    p=lambda d:f'{d}/k40-{h}' if d=='przed' else f'{d}/k40-karp-{h}'
    rzad([(p(d),n+('; '+s if s else '')) for d,n,s in zip(D,N,kon)])
    rzad([(p(d),n+', wycinek',(560,465,760,565) if d=='przed' else (560,400,760,500)) for d,n in zip(D,N)],0)
im.crop((0,0,W,y+10)).save('finisz-kolor.png',optimize=True);print(W,y+10)
