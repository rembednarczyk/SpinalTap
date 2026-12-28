import json,os
R='/home/user/SpinalTap/.claude/worktrees/mori-cialo/'
C,G='tools/blender/characters/','tools/blender/garments/'
def line(f,start):
    own=[l for l in open(R+f,encoding='utf-8').read().split('\n') if l.lstrip().startswith(start) or start in l]
    assert len(own)==1,(f,start,len(own)); return own[0]
def m(name,f,start,old,new,exp='pada',tests=None):
    l=line(f,start); assert l.count(old)>=1,(name,l,old); out=l.replace(old,new,1); assert out!=l
    text=open(R+f,encoding='utf-8').read(); assert text.count(l)==1,(name,text.count(l))
    d={'nazwa':name,'plik':f,'tekst':l,'zamiana':out,'oczekiwanie':exp}
    if tests: d['testy']=tests
    return d
def both(name,f,start,olds):  # olds: (old, down, up)
    return [x for o,d,u in olds for x in (m(f'{name} {o} -> {d}',f,start,o,d),m(f'{name} {o} -> {u}',f,start,o,u))]
H,N,S,B,F=C+'hands.py',C+'neckseam.py',G+'shoes.py',G+'garmentbuild.py',G+'finish.py'
py=[]
py+=both('LENGTH',H,'LENGTH, BREADTH',[('.108','.054','.324'),('.0453','.02265','.1359')])
py+=both('WRIST',H,'WRIST = ',[('-.030','-.015','-.090'),('.006','.003','.018')])
py+=both('PALM',H,'PALM = ',[('.085','.0425','.255')])+both('ASIDE',H,'ASIDE = ',[('.004','.002','.012')])+both('SEAM',H,'SEAM = ',[('.012','.006','.036')])
py+=both('BENT',H,'BENT = ',[('5, 9, 6','2.5, 9, 6','15, 9, 6'),('9, 6','4.5, 6','27, 6'),(' 6  #',' 3  #',' 18  #')])
py+=both('MORE',H,'MORE = ',[("'Index': .7","'Index': .35","'Index': 2.1"),("'Middle': 1.0","'Middle': .5","'Middle': 3.0"),("'Ring': 1.15","'Ring': .575","'Ring': 3.45"),("'Little': 1.3","'Little': .65","'Little': 3.9")])
py+=both('knykiec',H,"knuckle = body.joints",[('.016','.008','.048')])
py+=both('nadgarstek',H,"return at, long, broad, min(",[('1.19','.595','3.57'),('.035','.0175','.105')])
py+=[m('nadgarstek bez granicy 1',H,"return at, long, broad, min(",', 1.0)',', 9.0)'),m('nadgarstek granica 0,5',H,"return at, long, broad, min(",', 1.0)',', .5)')]
py+=both('szew nadgarstka',H,'q, m = welded(',[('.02)','.01)','.06)')])
py+=both('TOP',N,'TOP = ',[('1.409','1.399','1.419')])+both('SAG',N,'SAG = ',[('.016','.008','.048')])
py+=both('STRAIGHT',N,'STRAIGHT, DOWN',[('.2,','.1,','.6,'),('.013','.0065','.039')])+both('REACH',N,'REACH = ',[('.72','.36','1.0')])
py+=both('WIDE',N,'WIDE = ',[('.115','.0575','.345')])+both('CLEAR',N,'CLEAR = ',[('.005','.0025','.015')])
py+=both('THROAT',N,'THROAT = ',[('.046','.023','.0600'),('.06325','.0500','.18975')])+both('PLAIN',N,'PLAIN = ',[('.8','.4','1.0')])
py+=both('front',N,'front = ss(',[('.15','.075','.45'),('.55','.275','.95')])
py+=both('daleka tkanina',N,"p = p - n * np.maximum",[('< .05','< .025','< .15')])
py+=both('SHAFT buta',S,'SHAFT = ',[('-.0385','-.01925','-.1155'),('.0785','.03925','.2355'),('.0355','.01775','.1065')])
py+=both('SIDES',S,'SIDES = ',[('.002','.001','.006')])+both('PLAIN gumki',S,'PLAIN = ',[('.02','.01','.06')])+both('CALM',S,'CALM = ',[('3','2','9')])
py+=both('OFF_SKIN',S,'OFF_SKIN, FROM',[('.005','.0025','.015'),('.100','.050','.300')])
py+=both('WAIST',S,'WAIST = ',[('.42','.21','.60'),('.64','.45','.95')])
py+=both('palce buta',S,"toes = ss(",[('+ .022','+ .011','+ .066'),('- .018','- .009','- .054')])+both('golen buta',S,"shin = ss(",[('- .012','- .006','- .036'),('+ .045','+ .0225','+ .135')])
py+=both('uniesienie',S,"lift = SIDES * ss(",[('.025','.0125','.075'),('.35, .55','.175, .55','.50, .55'),('.55, along','.40, along','.95, along')])
py+=both('SHAFT ciecia',B,'SHAFT = ',[('.02 ','.01 ','.06 ')])+both('WHOLE',B,'WHOLE = ',[('20000','19000','60000')])+both('suma wag',F,"if 'WEIGHTS_1' not in",[('1e-4','5e-5','3e-4')])
py+=[m('lewa dlon zgina sie w gore',H,"for side, way in (",'-1','1'),m('pas bez granicy barkow',N,'belt = belt[np.abs(points[belt]','.max(1) < WIDE','.max(1) < 9'),
     m('szew nie bierze tych samych punktow',N,"points = np.concatenate([out[ring]",'out[ring]','out[ring] + .001'),
     m('stopa zostaje w bucie',B,"left = [t[(p[t][:, :, 1] > max(",'- SHAFT','- 9'),
     m('--cale bez butow',B,"if a.cale and not (",'and \'buty\' in names ',''),m('--cale bez koszuli',B,"if a.cale and not (",' and \'koszula\' in names',''),m('--cale bez glowy',B,"if a.cale and not (",'a.baza and ',''),m('--cale na karcie bez glowy',B,"if a.cale and not (","card.get('glowa') and ",'')]
json.dump({'opis':'ADR-0132 E4, krój szyi, dłoni i butów (Python z scipy): progi w obie strony i miejsca podłączenia. Lokalnie, bo maszyny GitHuba nie mają scipy: SEKI_GLOWA=<plik z head.py --hair A> pnpm mutate <ten plik>','testy':['tools/blender/test/whole-figure.test.ts'],'mutacje':py},open(R+'docs/mutacje/adr0132-e4-kroje.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
CT=['tools/blender/test/character-card.test.ts']; ET=['packages/engine/test/whole-figure.test.ts']
E=G+'elements/'; gh=[]
def jb(f,key,old,d,u):
    s=f'"{key}": {old}'; return [dict(m(f'{os.path.basename(f)[:-5]} {key} {old} -> {v}',f,s,f': {old}',f': {v}'),testy=CT) for v in (d,u)]
for k,o,d,u in (('nad_podloga_mm','20','10','60'),('rant_mm','4','2','12'),('grubosc_mm','20','10','60'),('obcas_mm','25','12.5','75'),('nad_obcasem_mm','9','4.5','27'),('obcas_od_piety','0.32','0.16','0.96')): gh+=jb(E+'podeszwa.json',k,o,d,u)
for k,o,d,u in (('dlugosc_mm','285','142.5','855'),('pieta_za_kostka_mm','48','24','144'),('kolumny','22','12','66'),('kolumn_od_nosa','6','3','18'),('nosek_rzad','4','2','12')): gh+=jb(E+'przyszwa.json',k,o,d,u)
for k,o,d,u in (('od_rzedu','3','2','9'),('kolumn','2','1','6')): gh+=jb(E+'gumka.json',k,o,d,u)
gh+=jb(G+'garments/buty.json','limit_trojkatow','1400','700','4200')+jb(G+'garments/buty.json','warstwa','15','8','45')
gc=G+'gcard.py'
gh+=[m('KINDS bez przyszwy',gc,"KINDS = ("," 'przyszwa',",'',tests=CT),m('BODY bez stopy',gc,"BODY = (",", 'stopa'",'',tests=CT),m('MATERIALS bez butow',gc,"MATERIALS = (",", 'Shoes'",'',tests=CT)]
for field,known in (('rodzaj','KINDS'),('czesc','BODY'),('material','MATERIALS')):
    gh.append(m(f'{field} dowolny',gc,"for name, own, known in (",f"e['{field}'], {known})",f"e['{field}'], (e['{field}'],))",tests=CT))
rg='packages/engine/src/renderer/'
gh+=[m('silnik: przedramie bez nazwy VRM',rg+'model-rig.ts','lowerArmR: ["rlowerarm"','"rlowerarm", ','',tests=ET),
     m('silnik: nazwy J_Bip nieobciete',rg+'bone-names.ts','.replace(/^(jbip','jbip|','',tests=ET)]
json.dump({'opis':'ADR-0132 E4, całe ciało Moriego: karty butów, karty przyjmowane przez generator i kości znajdowane przez silnik. Krój szyi, dłoni i butów (Python z scipy) jest w adr0132-e4-kroje.json','testy':CT,'mutacje':gh},open(R+'docs/mutacje/adr0132-e4-cialo.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print(len(py),len(gh))
