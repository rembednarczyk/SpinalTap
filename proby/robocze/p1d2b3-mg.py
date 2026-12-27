import sys,os,runpy
exec(open('/tmp/claude-0/s/999399459739/scratchpad/p1d2b2-mg2.py').read().split('for k,r in')[0])
# szyby i okna
B['prog']=[('BUKS szyba 1p',(98,412,132,448)),('BUKS szyba parter',(94,492,130,540)),('BUKS mur',(150,440,190,465)),('KOI szyba 2p',(385,355,412,410)),('prawo od KOI szyba',(1012,495,1055,555)),('prawo mur',(960,560,1000,578))]
for k,r in B.items():
    for n,b in r:
        o=[]
        for d in sys.argv[1:]:
            p=next((p for p in(f'{d}/{k}.png',f'{d}/{k}-22.png') if os.path.exists(p)),None); o.append(q(p,b) if p else '-')
        w=S+'wizja/shots/mrok/'+{'mega':'deptak','zdobienia':'klinika'}.get(k,'')+'-szkic-mrok1.png'
        print(k[:4],f'{n:18}',(q(w,b)[:22] if os.path.exists(w) else '      wzór: -        '),'|',' | '.join(o))
