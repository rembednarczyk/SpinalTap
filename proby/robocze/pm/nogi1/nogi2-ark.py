import re
P='/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1'
s=open(P+'/ark.py').read()
s=s.replace("/ark1.png","/ark2.png").replace("P+'/f'","P+'/f2'").replace("{P}/f/","{P}/f2/")
a=s.index("S=[("); b=s.index("rows=[]")
s=s[:a]+'''HEAD=(.2,.08,.8,.38); FIGHT=(.02,.12,.98,.95)
S=[('Zatrzymanie z biegu, 8 kolejnych klatek (1/60 s), z boku','stop','bok',range(84,92),ALL),
('Zatrzymanie z biegu, kolejne 8 klatek, wysokość butów','stop','bok',range(88,96),BOOT),
('Zatrzymanie z biegu, z przodu, co 4 klatki (dosuw butów po dostawieniu)','stop','przod',range(84,113,4),ALL),
('Bieg do sprintu, co druga klatka','chod','bok',range(179,195,2),ALL),
('Sprint do biegu, co trzecia klatka','chod','bok',range(251,273,3),ALL),
('Sprint do biegu, głowa i włosy, co druga klatka','chod','bok',range(252,268,2),HEAD),
('Pierwszy cios Seki z opuszczonych rąk, 8 kolejnych klatek (trafienie 0,750 s)','cios','bok',range(38,46),(.05,.15,.75,.9)),
('NOWE: Seki, pałka, drugi cios, 8 kolejnych klatek (trafienie 1,417 s)','palka-seki','bok',range(77,85),FIGHT),
('NOWE: Seki, pałka, cios w biegu, 8 kolejnych klatek (trafienie 1,37 s)','palka-bieg','bok',range(74,82),FIGHT),
('NOWE: Seki, pięść w biegu, 8 kolejnych klatek','cios-bieg','bok',range(73,81),FIGHT),
('Pałka Hebi: zamach, trafienie, powrót, co 7 klatek','cios','przod',range(139,195,7),(.1,.1,.95,.9)),
('Strzelec trafiony za niską osłoną, co 3 klatki (arena: to ujęcie nie skakało też przed)','oslona','bok',range(84,108,3),(.5,.2,1,.95)),
('Ranny strzelec chowa się za niską osłonę, co 3 klatki (przed też bez skoku)','oslona-ranny','bok',range(352,376,3),(.05,.15,1,.95))]
'''+s[b:]
a=s.index("for t,s,v,a,b in ["); b=s.index("]:",a)
s=s[:a]+'''for t,s,v,a,b in [('Zatrzymanie z biegu, z boku','stop','bok',80,112),('Zatrzymanie z biegu, buty','stop','buty',80,112),('Zatrzymanie z biegu, z przodu','stop','przod',80,112),('Bieg do sprintu','chod','bok',176,212),('Sprint do biegu','chod','bok',244,272),('Sprint do biegu, głowa','chod','glowa',244,272),('Cios Seki','cios','bok',34,80),('Pałka Seki, dwa ciosy','palka-seki','bok',46,85),('Pałka Seki w biegu','palka-bieg','bok',68,108),('Pięść Seki w biegu','cios-bieg','bok',68,104),('Pałka Hebi','cios','przod',138,200),('Trafiony za osłoną','oslona','bok',83,113),('Ranny za osłonę','oslona-ranny','bok',345,384)'''+s[b:]
s=s.replace('''"bok" if v=="buty" else v''','''"bok" if v in ("buty","glowa") else v''')
s=s.replace('''            z=min(''','''            if v=='glowa': w,h=im.size; im=im.crop((int(w*.2),int(h*.08),int(w*.8),int(h*.38)))
            z=min(''')
open(P+'/nogi2-ark2.py','w').write(s)
