import json,os
W='/home/user/SpinalTap/.claude/worktrees/mori-atlas/'; G='tools/blender/garments/'; C='tools/blender/characters/'
FIG='tools/blender/test/whole-figure.test.ts'; HEAD='tools/blender/test/characters.test.ts'
def m(f,a,b,tests=None,n=None):
    s=open(W+f).read(); rows=[l for l in s.split('\n') if a in l]
    assert len(rows)==1,(f,a,len(rows)); l=rows[0]; assert s.count(l)==1 and l.count(a)==1,(f,a,'wiersz')
    d={'nazwa':n or f"{os.path.basename(f)}: {a} -> {b}"[:110],'plik':f,'tekst':l,'zamiana':l.replace(a,b),'oczekiwanie':'pada'}
    if tests: d['testy']=tests
    return d
def two(f,name,v,lo,hi,t=None): return [m(f,name+v,name+x,t) for x in (lo,hi)]
A=G+'atlas.py'; D=G+'drawing.py'; H=G+'whole.py'; S=G+'shoes.py'; T=G+'tailor.py'
k=[]
k+=two(A,'GAP, BLEED = ','3','1','6')+[m(A,'GAP, BLEED = 3, 8','GAP, BLEED = 3, 4'),m(A,'GAP, BLEED = 3, 8','GAP, BLEED = 3, 24')]
k+=two(A,'SMALL = ','6','5','7')+[m(A,'(score.max(1) > .15)','(score.max(1) > .05)'),m(A,'(score.max(1) > .15)','(score.max(1) > .30)')]
k+=two(A,"'kolnierz': ",'1.95','1.0','3.0')+two(A,"'podeszwa_R': .6, 'gumka_L': 1.3, 'gumka_R': ",'1.3','.9','2.6')+two(A,"'podeszwa_L': ",'.6','.3','1.0')
k+=two(A,"FAINT = {'gumka_L': ",'.11','.02','.33')+two(A,"('kieszen', .315, ",'.060','.030','.120')+[m(A,"('kieszen', .315,","('kieszen', .16,"),m(A,"('kieszen', .315,","('kieszen', .60,")]
k+=two(A,'STRAIGHT = ','.8','.7','.9')+[m(A,'if level[x] + h > height','if level[x] + h >= height'),m(A,'if w > width','if w > 9 * width'),m(A,"sky[taken[0]:] = taken[1]","pass"),m(A,'turn = size[:, 1] > size[:, 0]','turn = size[:, 1] < 0')]
k+=[m(A,'tone = 1 - .38','tone = 1 - .10'),m(A,'tone = 1 - .38','tone = 1 - .60'),m(A,'tone = tone - .30','tone = tone - .15'),m(A,'tone = tone - .30','tone = tone - .60'),m(A,'max(layers.STITCH, 2 / (k * much))','max(layers.STITCH, 8 / (k * much))'),m(A,'if stitches.get(e.role):','if False:')]
k+=[m(A,"if (g['klucz'], e.name) in SOFT:",'if False:'),m(A,'a - gone' if 0 else "a, b = np.floor(a).astype(int) - 2, np.ceil(b).astype(int) + 2","a, b = np.floor(a).astype(int) - 1, np.ceil(b).astype(int) + 1"),m(A,"a, b = np.floor(a).astype(int) - 2, np.ceil(b).astype(int) + 2","a, b = np.floor(a).astype(int) - 40, np.ceil(b).astype(int) + 40"),m(A,'across &= box[:, 0] > 100','across &= box[:, 0] > 50'),m(A,'across &= box[:, 0] > 100','across &= box[:, 0] > 101.5'),m(A,'lossless=True','lossless=False')]
k+=two(D,'BEHIND = ','.008','.004','.024')+[m(D,'LEAST, MOST = .6, 1.4','LEAST, MOST = .3, 1.4'),m(D,'LEAST, MOST = .6, 1.4','LEAST, MOST = .7, 1.4'),m(D,'LEAST, MOST = .6, 1.4','LEAST, MOST = .6, 1.2'),m(D,'LEAST, MOST = .6, 1.4','LEAST, MOST = .6, 2.8')]
k+=[m(D,"w = np.maximum(0, n @ toward) ** 4","w = np.maximum(0, n @ toward) ** 2"),m(D,"w = np.maximum(0, n @ toward) ** 4","w = np.maximum(0, n @ toward) ** 8"),m(D,"if line.get('oba') else (1,)","if False else (1,)"),m(D,"wide * line.get('szer', 1)","wide"),m(D,"(detail - 1) * line.get('sila', 1)","(detail - 1)"),m(D,"RIVET = (3.4, .62)","RIVET = (2.5, .62)"),m(D,"RIVET = (3.4, .62)","RIVET = (4.4, .62)"),m(D,'def dense(q, step=.004)','def dense(q, step=.002)'),m(D,'def dense(q, step=.004)','def dense(q, step=.012)'),m(D,"if line['rodzaj'] == 'zagniecenie' else np.ones(len(way))","if False else np.ones(len(way))"),m(D,"at['UpperArm'][1] - .085","at['UpperArm'][1] - .04"),m(D,'if stitch:','if False:')]
k+=two(H,'STILL = ','2e-6','1e-6','6e-6')+[m(H,'.max() > 1e-4:  #','.max() > 5e-5:  #'),m(H,'.max() > 1e-4:  #','.max() > 3e-4:  #'),m(H,'GLARE = (.45, .53)','GLARE = (.45, .49)'),m(H,'(.58, .61)','(.58, .70)'),m(H,'out[np.arange(len(w)), w.argmax(1)] += 255 - out.sum(1)','pass'),m(H,"m['uv'].clip(0, 1) * 65535","m['uv'].clip(0, 1) * 32767")]
k+=[m(S,'(1.8, 11.5), (8.5, 25.0)','(1.8, 20.0), (8.5, 25.0)'),m(S,'(1.8, 11.5), (8.5, 25.0)','(1.8, 5.0), (8.5, 25.0)'),m(S,'if columns != 2 * (len(OUTER) - 1)','if columns > 2 * (len(OUTER) - 1)'),m(S,'(153, .99), (163, 1))','(153, .99), (155, 1))'),m(S,'(153, .99), (163, 1))','(153, .99), (180, 1))'),m(S,'walk = np.array([front[0], *walk[back], front[1]])','walk = np.array([*walk[back]])')]
k+=two(T,'OVER_SHIRT = ','.003','.0015','.009')+[m(T,'n[hem] = n[above]','pass'),m(T,'clear[hem] += (clear - on)[above]','pass'),m(T,'level, collar.FRONT)','level)',n='kołnierz innych postaci z luzem Moriego')]
k+=two(C+'collar.py','FRONT, FRONT_MORI = ','1.6','.8','4.8')+[m(C+'collar.py','FRONT_MORI = 1.6, 1.0','FRONT_MORI = 1.6, .5'),m(C+'collar.py','FRONT_MORI = 1.6, 1.0','FRONT_MORI = 1.6, 3.0')]
k+=[m(G+'finish.py',"('occlusionTexture', 'normalTexture', 'emissiveTexture')","('normalTexture', 'emissiveTexture')"),m(G+'finish.py',"get('EXT_texture_webp', x), 'source')","get('EXT', x), 'source')"),m(G+'garments/buty.json','"miejsce": "nogi"','"miejsce": "tors"'),m(C+'glb.py',"if a.get('normalized') else out","if False else out"),m(C+'neckseam.py','np.concatenate([calm, uv])','np.concatenate([calm * 0, uv])',n='pas UV szyi: zero zamiast teksela skóry')]
F=C+'face.py'; O=C+'openings.py'; hd=[HEAD]
k+=[m(F,"'u': (1.85, -.27","'u': (1.85, -.13",hd),m(F,"'u': (1.85, -.27","'u': (1.85, -.60",hd),m(F,"'o': (7.3, -.22, .22, 0, .18, 1)","'o': (3.0, -.22, .22, 0, .18, 1)",hd),m(F,"'o': (7.3, -.22, .22, 0, .18, 1)","'o': (7.3, -.22, .22, 0, .54, 1)",hd),m(F,"'o': (7.3, -.22, .22, 0, .18, 1)","'o': (7.3, -.22, .22, 0, .18, 0)",hd),m(F,"'e': (5.9","'e': (2.9",hd),m(O,"COVERED = 'u', 'o'","COVERED = 'u', 'a'",hd),m(O,'UP = .5','UP = .25',hd),m(O,'UP = .5','UP = 1.5',hd)]
ATL='tools/blender/test/figure-atlas.test.ts'
for x in k:
    if x['plik'] in (A,D,H,C+'glb.py'): x['testy']=[ATL]
k.sort(key=lambda x:x.get('testy',[FIG])!=[ATL])
def w(name,opis,tests,mm):
    names=[x['nazwa'] for x in mm]; assert len(set(names))==len(names),[n for n in names if names.count(n)>1]
    json.dump({'opis':opis,'testy':tests,'mutacje':mm},open(W+'docs/mutacje/'+name,'w'),ensure_ascii=False,indent=1); open(W+'docs/mutacje/'+name,'a').write('\n'); print(name,len(mm))
w('adr0132-e6-kroje.json','ADR-0132 E6: atlas, rysunek na ubraniu, liczby pliku, nosek, kołnierz i miny (Python z scipy), progi w obie strony i miejsca podłączenia. Lokalnie, bo maszyny GitHuba nie mają scipy: SEKI_GLOWA=<plik z head.py --hair A> pnpm mutate <ten plik> --czesc k/n',[FIG],k)
card='tools/blender/test/character-card.test.ts'; look='packages/engine/test/whole-figure-look.test.ts'
c=[]
c+=two(G+'elements/przyszwa.json','"dlugosc_mm": ','270','260','285')+two(G+'elements/podeszwa.json','"nad_podloga_mm": ','3','1','20')+two(G+'elements/przyszwa.json','"nosek_rzad": ','5','4','6')+[m(G+'garments/buty.json','"miejsce": "nogi"','"miejsce": "tors"')]
L='packages/engine/src/renderer/model-library.ts'; V='packages/engine/src/renderer/vrm-meta.ts'
c+=[m(L,'/tops|onepi/i.test(name) ? "torso"','/onepi/i.test(name) ? "torso"',[look]),m(L,'/bottoms/i.test(name) ? "legs"','/spodnie/i.test(name) ? "legs"',[look]),m('packages/engine/src/renderer/model-dress.ts','part === "torso" ? v.top : v.bottom','part === "torso" ? v.bottom : v.top',[look])]
w('adr0132-e6.json','ADR-0132 E6: karty butów i to, co gra czyta z pliku całej postaci (kolor góry, role materiałów). Krój, atlas i miny (Python z scipy): adr0132-e6-kroje.json',[card],c)
