"""Buduje docs/mutacje/adr0132-e14a2.json i puszcza mutacje szybko w kopii (bez Vitesta)."""
import json,os,re,shutil,subprocess,sys
from concurrent.futures import ThreadPoolExecutor
W='/home/user/SpinalTap/.claude/worktrees/rysunek'; C='tools/blender/characters/'
L,B,H='seki/bodylines.py','seki/baselayer.py','seki/wholebody.py'
M=[]
def m(name,f,a,b): M.append((name,f,a,b))
def two(name,f,a,lo,hi): m(name+' w dół',f,a,lo); m(name+' w górę',f,a,hi)
def num(name,f,ctx,old,lo,hi):
    assert ctx.count(old)==1,(ctx,old); two(name,f,ctx,ctx.replace(old,lo),ctx.replace(old,hi))
num('płat mapy węższy od koloru',L,'NARROWER = .0005 ','.0005','.0002','.0012')
m('ton płatu niepełny',L,'DRAWN = 255 ','DRAWN = 240 ')
num('cień między palcami',L,'AWAY = -40 ','-40','-60','-20')
num('cień od wewnątrz nogi',L,'INSIDE = -34 ','-34','-50','-20')
num('dłużej w świetle',L,'LIT = 13 ','13','7','20')
num('przód uda w świetle',L,'THIGH = 18 ','18','9','27')
num('bok nogi, ile',L,'FALL = 16, 42, 28 ','16','8','24')
num('bok nogi, początek',L,'FALL = 16, 42, 28 ','42','36','50')
num('bok nogi, koniec',L,'FALL = 16, 42, 28 ','28','20','36')
num('obrót światła',L,'TURN, KEY_UP, KEY_FLAT = 80, .43, .90 ','80','50','120')
num('światło z góry',L,'TURN, KEY_UP, KEY_FLAT = 80, .43, .90 ','.43','.20','.80')
num('światło w poziomie',L,'TURN, KEY_UP, KEY_FLAT = 80, .43, .90 ','.90','.60','1.30')
num('wyrównanie dookoła',L,'EVEN = 72, .01, (2, 4) ','(2, 4)','(0, 0)','(6, 4)')
m('wyrównanie wzdłuż w górę',L,'EVEN = 72, .01, (2, 4) ','EVEN = 72, .01, (2, 12) ')
num('pięta w świetle',L,'HEEL = 110 ','110','70','150')
num('bok dłoni',L,'HAND = 30 ','30','15','45')
num('brzuch',L,'BELLY = 14 ','14','7','21')
num('linia miękka',L,'SOFT = .60, .57, .53 ','.60','.40','.90')
num('linia ciemna',L,'DARK = .32, .27, .25\n','.32','.10','.62')
num('kolor płatu',L,'SHADE = .615, .61, .60 ','.615','.50','.75')
num('ciepłe miejsca',L,'WARM = 1.0, .965, .955 ','.965','.930','.985')
num('oś ręki',L,'ARM = 1.261 ','1.261','1.257','1.265')
num('obrót skóry w cień',L,'SKIN_EDGE, HELD, OVER = .1, 6, .0045 ','.1','.05','.2')
num('przypięcie, ile',L,'SKIN_EDGE, HELD, OVER = .1, 6, .0045 ',' 6',' 3',' 12')
num('przypięcie, szerokość',L,'SKIN_EDGE, HELD, OVER = .1, 6, .0045 ','.0045','.0020','.0100')
num('światło arkusza do oka',L,'KEY = .64, .60 * .83, .42 ','.64','.40','.90')
num('światło arkusza z boku',L,'KEY = .64, .60 * .83, .42 ','.83','.50','1.20')
num('światło arkusza z góry',L,'KEY = .64, .60 * .83, .42 ','.42','.20','.70')
num('obwódka paznokcia',L,'NAIL_RIM = .0011\n','.0011','.0005','.0020')
num('podeszwa',L,'SOLE_UP = .027 ','.027','.024','.030')
num('palce od',L,'FINGERS = .628,','.628','.622','.634')
num('paznokcie od',L,'NAILS = (320, 382), 808 ','320','316','324')
num('paznokcie do',L,'NAILS = (320, 382), 808 ','382','378','386')
num('paznokcie, wiersz',L,'NAILS = (320, 382), 808 ','808','804','812')
num('palce stóp od',L,'TOES = (.082, .100), .050,','.082','.078','.088')
num('palce stóp do',L,'TOES = (.082, .100), .050,','.100','.090','.120')
num('palce stóp, wysokość',L,'TOES = (.082, .100), .050,','.050','.046','.054')
num('palec od',L,'FLAT = (.620, .634), -.062, 1.2655 ','.620','.616','.626')
num('palec do',L,'FLAT = (.620, .634), -.062, 1.2655 ','.634','.628','.660')
num('kciuk',L,'FLAT = (.620, .634), -.062, 1.2655 ','-.062','-.066','-.058')
num('środek palca',L,'FLAT = (.620, .634), -.062, 1.2655 ','1.2655','1.2635','1.2675')
num('normalna palca',L,'(.0042, 80)',' 80',' 60',' 88')
num('cień pod ręką, od',L,"('x', 'y', .150, .566, -1)",'.150','.146','.155')
num('cień pod ręką, do',L,"('x', 'y', .150, .566, -1)",'.566','.562','.570')
num('cień pod ręką, brzeg',L,'(.200, 1.236)','1.236','1.233','1.239')
num('cień wewnątrz nogi, od',L,"('y', 'x', .130, .770, -1)",'.130','.126','.134')
num('cień wewnątrz nogi, do',L,"('y', 'x', .130, .770, -1)",'.770','.766','.774')
num('cień wewnątrz nogi, brzeg',L,'(.190, .0405)','.0405','.0385','.0425')
num('bok tułowia, przód',L,'(.960, .022, .1240)','.022','.015','.029')
num('bok tułowia, tył',L,'(.960, .022, .1240)','.1240','.1200','.1280')
num('oś nogi',L,'(.30, .087, .042)','.087','.082','.092')
# miejsca rysunku
num('rzepka, dół',L,'(.0780, .405), (.0680, .410)','.405','.396','.414')
num('pod obojczykiem',L,'(.0120, 1.275), (.0200','.0120','.0080','.0180')
num('środek pleców, góra',L,'(-.01, .944), (-.01, 1.210)','1.210','1.190','1.230')
num('fałd pod pośladkiem, bok',L,'((.1230, .7620), (.1120, .7680)','.1230','.1150','.1310')
num('bark z boku, koniec',L,'(.226, .0085), (.254, .0000)','.254','.246','.262')
num('kostka, góra',L,"('side', ((.0570, .146)",'.146','.138','.154')
num('linia obojczyka, koniec',L,'(.124, 1.2955)','.124','.118','.130')
num('linia palca stopy, przód',L,'((a, -.1330)','-.1330','-.1380','-.1280')
num('linia fałdu, koniec',L,'(.094, .7505), (.104, .7540)','.104','.096','.112')
num('linia kręgosłupa, góra',L,'((0, 1.180), (0, 1.140)','1.180','1.170','1.190')
num('linia nadgarstka',L,"('over', ((.5520, -.0190)",'.5520','.5440','.5600')
# przypięcia: brzeg
num('pas tyłu nogi',L,'(.300, .0974, .018)','.018','.014','.022')
num('pas dalszej nogi',L,'(.300, .0253, .018)','.018','.014','.022')
num('pas uda z tyłu',L,'(.700, .1610, .014)','.014','.010','.018')
num('pas ramienia',L,'(.280, .0332, .0210)','.0210','.0170','.0250')
num('ramię z tyłu',L,'(.220, 1.2977, 0)','1.2977','1.2950','1.3000')
num('zasięg przypięcia',L,"(0, 0, 1), .035, ((.078","035","030","040")
# klatki
for name,ctx,old,lo,hi in (
 ('przód, normalna','front, back = m[:, 2] < .25,','.25','.24','.26'),('przód, bok',"front & (x < .175)), 'back'",'.175','.170','.180'),('tył, bok',"back & (x < .175))",'.175','.170','.180'),
 ('pacha, bok','(x < .30) & (y > 1.1)','.30','.29','.31'),('pacha, wysokość','(x < .30) & (y > 1.1)','1.1','1.09','1.11'),('środek przodu',"'middle': (p[:, 0], y, front & (x < .03))",'.03','.02','.04'),('środek tyłu',"back & (x < .03))",'.03','.02','.04'),
 ('bok stopy',"'side': (z, y, (x > .070) & (m[:, 0] > .2)",'.070','.066','.074'),('bok stopy, normalna',"'side': (z, y, (x > .070) & (m[:, 0] > .2)",' .2',' .1',' .3'),
 ('kostka',"'ankle': (z, y, (x > .070) & (m[:, 0] > .2)",'.070','.066','.074'),('kostka, normalna',"'ankle': (z, y, (x > .070) & (m[:, 0] > .2)",' .2',' .1',' .3'),
 ('wnętrze stopy','(x < .060) & (y < .2)','.060','.056','.064'),('dół podkolanowy','(m[:, 2] > .6) & (x < .175)','.6','.5','.7'),('bok tułowia, normalna',"'flank': (z, y, (m[:, 0] > .5)",'.5','.4','.6'),('bok tułowia, wysokość','(y > .9) & (x < .15)','.9','.89','.91'),
 ('palce stóp, normalna','(m[:, 1] > -.6)','-.6','-.7','-.5'),('palce stóp, dół','(y > .021) & (y < .07)','.021','.018','.024'),('palce stóp, góra','(y > .021) & (y < .07)','.07','.066','.074'),('pięta','(m[:, 2] > .35)','.35','.25','.45'),
 ('ścięgno, tył','(m[:, 2] > .55) & (m[:, 0] < .6)','.55','.45','.65'),('ścięgno, bok','(m[:, 2] > .55) & (m[:, 0] < .6)',' .6',' .5',' .7'),('mięsień barku','arm & (m[:, 2] < .62)','.62','.52','.72'),
 ('ręka z góry','(m[:, 1] > .1) & (x > .13)',' .1)',' .05)',' .2)'),('ręka z góry, od','(m[:, 1] > .1) & (x > .13)','.13','.12','.14'),('dłoń od spodu','(m[:, 1] < -.1) & (x > .6)','-.1','-.2','-.05'),('dłoń od spodu, od','(m[:, 1] < -.1) & (x > .6)',' .6)',' .59)',' .61)'),
 ('ręka, od','arm = (x > .150) &','.150','.146','.154'),('ręka, do','(y > 1.15) & (x < .60)\n','.60','.59','.61')):
    num('klatka: '+name,L,ctx,old,lo,hi)
# logika
m('lewa połowa bez lustra',L,'np.where(p[:, 0] < 0, -1., 1.)[:, None] * [1, 0, 0]','np.ones(len(p))[:, None] * [1, 0, 0]')
m('wnętrze płatu na odwrót',L,'np.where(inside, far, -far)','np.where(inside, -far, far)')
m('miejsce na linii bez odcinków przed',L,'before + k * size, at)','k * size, at)')
m('linia bez zwężonych końców',L,'.clip(0) * 4) ** .7','.clip(0) * 400) ** .7')
m('płat bez koloru',L,'out *= 1 - painted(p, n, texel)[:, None]','out *= 1 - 0 * painted(p, n, texel)[:, None]')
m('płat w mapie tak szeroki jak w kolorze',L,'painted(p, n, texel, NARROWER)','painted(p, n, texel)')
m('płat bez mapy',L,'out += (DRAWN - out) *','out += 0 * (DRAWN - out) *')
m('mapa bez przypięć',L,'out = pinned(p, n, NEUTRAL + lit * (1 - away) + level * away)','out = NEUTRAL + lit * (1 - away) + level * away')
m('przypięcie rozjaśnia głębszy cień',L,'np.where(behind > 0, np.minimum(level[k], edge)','np.where(behind > 0, edge')
m('przypięcie ściemnia światło',L,'np.where(behind > -reach, np.maximum(level[k], edge), level[k])','np.where(behind > -reach, edge, level[k])')
m('przypięcie pisze w podanej tablicy',L,'    level = level.copy()\n','')
m('przypięcie bez strony patrzącego',L,' & (m @ np.array(eye) > 0))',')')
m('palec skrajny też w cieniu',L,' * ~out * (y > 1.15)',' * (y > 1.15)')
m('obrys: palce stóp bez zmiany',L,'((share, toe), (tip, finger))','((0 * share, toe), (tip, finger))')
m('obrys: palce dłoni bez zmiany',L,'((share, toe), (tip, finger))','((share, toe), (0 * tip, finger))')
m('wyrównanie tylko z boku',L,'return leg * (lit + evened(p, n, turn, leg > 0))','return leg * lit')
m('paznokieć: także wewnętrzne krawędzie',L,'e[first[many == 1]]','e[first[many >= 1]]')
m('cień boku tułowia bez koloru',L,'np.maximum(((ribs(p) - less)','np.maximum(0 * ((ribs(p) - less)')
m('cień pod ręką bez koloru',L,'* (level == DRAWN))','* (level != DRAWN))')
# warstwa
num('granat, ciemny koniec',B,'RAMP, RIM = (.78, 1.10), 4 ','.78','.70','.86'); num('granat, jasny koniec',B,'RAMP, RIM = (.78, 1.10), 4 ','1.10','1.04','1.18'); num('granat, brzeg',B,'RAMP, RIM = (.78, 1.10), 4 ',' 4 ',' 1 ',' 8 ')
num('granat, jaśniej',B,'LIGHTER, DARKER = 1.08, .84\n','1.08','1.03','1.13'); num('granat, ciemniej',B,'LIGHTER, DARKER = 1.08, .84\n','.84','.79','.89')
num('granat, jasne miejsce w bok',B,'ROUND_AT, ROUND_BY = (.070, .868), (.088, .078)','.070','.050','.090'); num('granat, jasne miejsce w górę',B,'ROUND_AT, ROUND_BY = (.070, .868), (.088, .078)','.868','.850','.886')
num('granat, jasne miejsce, szerokość',B,'ROUND_AT, ROUND_BY = (.070, .868), (.088, .078)','.088','.070','.110'); num('granat, jasne miejsce, wysokość',B,'ROUND_AT, ROUND_BY = (.070, .868), (.088, .078)','.078','.060','.095')
m('granat cieniowany też z przodu',B,'behind = soft(p[:, 2], .0, .03) * ','behind = ')
m('fiolet z przejściem',B,'if k == NAVY else','if k != BLACK else')
# ciało
num('krągłość z tyłu',H,'.765: (90, 154, -92, 89.5)','89.5','86.5','92.5'); num('krągłość z przodu',H,'.765: (90, 154, -92, 89.5)','-92','-95','-89')
num('krągłość przy talii',H,'.815: (167, -94, 111.5)','111.5','108.5','114.5'); num('tułów nad udem',H,'{.79: (168, -93, 101.5)','101.5','98.5','104.5')
num('skala obrazu ciała',H,'METRES = 1.35 ','1.35','1.15','1.60')
m('dłonie bez obrazu z gry',H,'    c.lay(mine, old[c.row[mine], c.col[mine]])\n','')
m('mapa cienia z poziomem obojętnym',H,"np.repeat(bodylines.levels(c.p, unit(c.n), METRES / MAP)[:, None], 3, 1))\n    c.done()\n    return","np.repeat(0 * bodylines.levels(c.p, unit(c.n), METRES / MAP)[:, None] + 128, 3, 1))\n    c.done()\n    return")
for n,f,a,b in M:
    k=open(f'{W}/{C}{f}').read().count(a)
    assert k==1,(n,a,k)
assert len({n for n,*_ in M})==len(M)
TE=['tools/blender/test/body-lines.test.ts']; BASE={'krągłość','tułów n'}
rows=[{'nazwa':n,'plik':C+f,'tekst':a,'zamiana':b,'oczekiwanie':'pada'} for n,f,a,b in M]
own=lambda n: n[:7] in ('krągłoś','tułów n')
def quick(row):
    i,(n,f,a,b)=row; at=f'/dev/shm/e14a2-mut2/{i}'
    shutil.rmtree(at,ignore_errors=True); os.makedirs(at+'/tools/blender'); os.symlink(W+'/packages',at+'/packages')
    for d in ('characters','garments'): shutil.copytree(f'{W}/tools/blender/{d}',f'{at}/tools/blender/{d}',ignore=shutil.ignore_patterns('__pycache__','chars','*.png','*.vrm','*.glb'))
    p=f'{at}/{C}{f}'; s=open(p).read(); open(p,'w').write(s.replace(a,b))
    bad=[]; code=0
    for t in ([['test_base_layer.py','Body']] if own(n) else [['test_body_light.py'],['test_body_lines.py']]):
        r=subprocess.run(['python3','-I',f'{at}/{C}test/{t[0]}',*t[1:]],capture_output=True,text=True); code|=r.returncode; bad+=[l for l in r.stderr.splitlines() if l.startswith(('FAIL','ERROR'))]
        if code: break
    shutil.rmtree(at)
    return n,code,bad
if sys.argv[1]=='lista':
    print(len(M)); want={'opis':sys.argv[2],'testy':TE,'mutacje':[{**r,**({'testy':['tools/blender/test/base-layer.test.ts']} if own(r['nazwa']) else {})} for r in rows]}
    open(W+'/docs/mutacje/adr0132-e14a2.json','w').write(json.dumps(want,ensure_ascii=False,indent=2)+'\n')
else:
    print(quick((999,('ok',L,'DRAWN = 255 ','DRAWN = 255 '))),flush=True)
    with ThreadPoolExecutor(2) as ex:
        for n,c,bad in ex.map(quick,[(i,x) for i,x in enumerate(M) if len(sys.argv)<3 or any(w in x[0] for w in sys.argv[2].split(','))]):
            if c==0 or any('ERROR' in x for x in bad): print('PRZEŻYWA' if c==0 else 'BŁĄD',n,bad,flush=True)
    print('KONIEC',len(M))
