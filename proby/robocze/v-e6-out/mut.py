import subprocess,sys,os,time
R='/tmp/claude-0/s/999399459739/scratchpad/v-e6-mut/'; G='tools/blender/garments/'; C='tools/blender/characters/'
at=[G+'test/test_atlas.py']; ch=[G+'test/test_chains.py','Numbers']; lips=[C+'test/test_head.py','Lips']
O=[  # osiem przezywajacych autora
(G+'atlas.py','across &= box[:, 0] > 100','across &= box[:, 0] > 101.5',at),(G+'atlas.py',"FAINT = {'gumka_L': .11","FAINT = {'gumka_L': .33",at),
(C+'face.py',"'u': (1.85, -.27","'u': (1.85, -.13",lips),(C+'face.py',"'u': (1.85, -.27","'u': (1.85, -.60",lips),(C+'face.py',"'o': (7.3,","'o': (3.0,",lips),
(C+'openings.py',"COVERED = 'u', 'o'","COVERED = 'u', 'a'",lips),(C+'openings.py','UP = .5','UP = .25',lips),(C+'openings.py','UP = .5','UP = 1.5',lips)]
W=[(G+'atlas.py','LEAST, ROUNDS = .34, 6','LEAST, ROUNDS = .34, 0',at),(G+'atlas.py','LEAST, ROUNDS = .34, 6','LEAST, ROUNDS = .60, 6',at),(G+'atlas.py','FINE = 2  #','FINE = 1  #',at),
(G+'whole.py','on = on if len(on) else np.array([0])','pass',at),(G+'drawing.py',"'lewy': (90, 0)","'lewy': (270, 0)",at),(G+'atlas.py','count[y[free], x[free]] = tint(g, e, q[free], s[free]), 1','count[y[free], x[free]] = 0, 0',at),
(G+'pieces.py','POCKET = .002','POCKET = .004',ch),(G+'chains.py','pocket.p += (sheet.p - was)[pocket.on]','pass',ch)]
def run(t): 
    d=subprocess.run([sys.executable,'-I',R+t[0],*t[1:]],capture_output=True,text=True,env={**os.environ,'OMP_NUM_THREADS':'2'}); return d
for t in (at,ch,lips): print('baza',t[-1],run(t).returncode,flush=True)
for who,L in (('autor-8',O),('wlasne',W)):
    for f,a,b,t in L:
        s=open(R+f).read(); r=[l for l in s.split('\n') if a in l]; assert len(r)==1,(a,len(r))
        open(R+f,'w').write(s.replace(r[0],r[0].replace(a,b)))
        try: d=run(t)
        finally: open(R+f,'w').write(s)
        print(who,'pada' if d.returncode else 'PRZECHODZI',f.split('/')[-1],a[:45],'->',b[:45],'|',([l for l in d.stderr.split('\n') if l.startswith(('FAIL','ERROR'))] or [''])[0][:90],flush=True)
print('KONIEC')
