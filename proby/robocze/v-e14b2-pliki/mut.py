import subprocess,sys,re
W='/tmp/claude-0/s/999399459739/scratchpad/v-e14b2/tools/blender/characters/'
M=[
('LEG_BACK +5 mm','seki/baselayer.py','(LEG_FRONT, LEG_BACK, CUP','(LEG_FRONT, [(x, y + .005) for x, y in LEG_BACK], CUP','test_base_layer.py',[]),
('LEG_BACK -5 mm','seki/baselayer.py','(LEG_FRONT, LEG_BACK, CUP','(LEG_FRONT, [(x, y - .005) for x, y in LEG_BACK], CUP','test_base_layer.py',[]),
('dół bluzki -1,5 mm','seki/wardrobe.py','SLEEVE, HEM = .262, .892','SLEEVE, HEM = .262, .8905','test_wardrobe.py',['Shirt']),
('dół bluzki +1,5 mm','seki/wardrobe.py','SLEEVE, HEM = .262, .892','SLEEVE, HEM = .262, .8935','test_wardrobe.py',['Shirt']),
('część jednostronna','seki/wardrobe.py','part.two = True','part.two = False','test_wardrobe.py',['Shirt']),
('kieszeń nie idzie ze spodniami','seki/wardrobe.py','for q in (pouch, pads):','for q in (pads,):','test_wardrobe.py',['Trousers']),
('spodnie bliżej skóry','seki/wardrobe.py',"'spodnie': .0018","'spodnie': -.0060",'test_wardrobe.py',['Trousers']),
('wnętrze cholewki 10 zamiast 50 mm','seki/wardrobe.py','else .0014, .050)','else .0014, .010)','test_wardrobe.py',['Boots']),
('krok za głęboko +25 mm','seki/wardrobe.py','deeper(trousers, body, .004)','deeper(trousers, body, .029)','test_wardrobe.py',['Trousers']),
('kurtka: linia dołu bez koloru tuszu','seki/wardrobe.py','np.array([34., 30., 41.])','np.array([150., 140., 150.])','test_wardrobe.py',['Jacket']),
]
def run(t,a):
    r=subprocess.run(['python3','-I',W+'test/'+t,*a],capture_output=True,text=True,timeout=250)
    return r.returncode,re.findall(r'^(?:FAIL|ERROR): (\w+)',r.stderr,re.M),[l for l in r.stderr.splitlines() if 'Error:' in l][:2]
for n,f,a,b,t,c in M:
    s=open(W+f).read(); assert s.count(a)==1,(n,s.count(a))
    try: open(W+f,'w').write(s.replace(a,b)); k,who,why=run(t,c)
    finally: open(W+f,'w').write(s)
    print('PADA' if k else 'PRZEŻYWA',n,who,why,flush=True)
