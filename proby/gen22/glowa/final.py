import subprocess,sys
# A i B w osobnych procesach (B zmienia rozmiar płótna)
if sys.argv[1]=='A':
    from Ab import *
    ps=build();[render(ps,y,size=560).save(D+f'f_A{y}.png') for y in(0,35,90)]
    tr={k:sum(len(p.T) for p in ps if f(p.name)) for k,f in {'twarz+uszy':lambda n:'Face_00' in n,'oczy/usta/powieki':lambda n:any(q in n for q in('Eye','Mouth','yeline')),'wlosy podklad':lambda n:'HAIR' in n,'kosmyki':lambda n:n=='kosmyki','okulary':lambda n:n in('okulary','szklo','zausznik','mostek','odblask')}.items()};print('A',tr,sum(tr.values()))
    for n,m in(('spokoj',None),('mrugniecie',{0:1.}),('a',{1:.8})):
        q=build(morph=m);render(q,0,size=560,h=.26,target=(0,1.6,-.02)).save(D+f'f_A_{n}.png');render(q,35,size=560,h=.26,target=(0,1.6,-.02)).save(D+f'f_A_{n}35.png')
    BLINK_LIMIT[0]=False
    for n,mo in(('spokoj',None),('mrugniecie',{0:1.}),('a',{1:.8})): render(ganger(morph=mo)+glasses_game(),0,size=560,h=.26,target=(0,1.6,-.02)).save(D+f'f_M_{n}.png')
    g=ganger(raw=True);m=ganger()+glasses_game()
    for y in(0,35,90): render(g,y,size=560).save(D+f'f_G{y}.png');render(m,y,size=560).save(D+f'f_M{y}.png')
if sys.argv[1]=='B':
    from B import *
    ps=build();[render(ps,y,size=560).save(D+f'f_B{y}.png') for y in(0,35,90)]
    nm=('twarz','oko','jama ust','kosmyki','ucho','okulary','szklo','zausznik','mostek','odblask');tr={k:sum(len(p.T) for p in ps if p.name==k) for k in nm};print('B',tr,sum(tr.values()))
    for n,k in(('spokoj',{}),('mrugniecie',dict(blink=1)),('a',dict(a=.8))):
        q=build(**k);render(q,0,size=560,h=.26,target=(0,1.6,-.02)).save(D+f'f_B_{n}.png');render(q,35,size=560,h=.26,target=(0,1.6,-.02)).save(D+f'f_B_{n}35.png')
if sys.argv[1]=='S':
    from scene import *
    I=lambda n:Image.open(D+n)
    sheet([I(f'f_{k}{y}.png') for k in 'GMAB' for y in(0,35,90)],3,D+'arkusz_porownanie.png',[f'{a}, {b}' for a in('ganger.vrm surowy','Mori dzis (ganger.vrm + kolory + okulary gry)','droga A: szablon odksztalcony','droga B: od zera') for b in('przod','3/4','bok')])
    for k in 'AB': sheet([I(f'f_{k}_{n}{s}.png') for s in('','35') for n in('spokoj','mrugniecie','a')],3,D+f'miny_{k}.png',[f'droga {k}: {n}' for _ in(0,1) for n in('spokoj','mrugniecie','usta a')])
    sheet([I(f'f_{k}_{n}.png') for k in 'MAB' for n in('spokoj','mrugniecie','a')],3,D+'arkusz_miny.png',[f'{k}: {n}' for k in('Mori dzis','droga A','droga B') for n in('spokoj','mrugniecie','usta a')])
