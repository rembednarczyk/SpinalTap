import subprocess,sys,os
R='/tmp/claude-0/s/999399459739/scratchpad/v-e6/'; G='tools/blender/garments/'; O='/tmp/claude-0/s/999399459739/scratchpad/v-e6-out/'
E={**os.environ,'OMP_NUM_THREADS':'2','SEKI_GLOWA':O+'po/glowa.vrm'}
def build(): 
    d=subprocess.run([sys.executable,'-I',R+G+'garmentbuild.py','--card',R+'tools/blender/characters/chars/mori/karta.json','--ubrania','koszula,buty,spodnie,fartuch','--cale','--baza',O+'po/glowa.vrm','--out',O+'m.vrm'],capture_output=True,text=True,env=E)
    return 'budowa odmawia' if d.returncode else 'bajty rowne' if open(O+'m.vrm','rb').read()==open(R+'packages/engine/test/whole-figure.glb','rb').read() else 'bajty inne'
print('baza',build(),flush=True)
for f,a,b in [(G+'atlas.py','LEAST, ROUNDS = .34, 6','LEAST, ROUNDS = .34, 0'),(G+'atlas.py','LEAST, ROUNDS = .34, 6','LEAST, ROUNDS = .60, 6'),(G+'atlas.py','FINE = 2  #','FINE = 1  #'),(G+'whole.py','on = on if len(on) else np.array([0])','pass'),(G+'whole.py',"im[-4:, -4:] = atlas.GLARE",'pass'),(G+'apron.py',"].ahead = sum(len(e.t) for e in ahead)","].ahead = 0")]:
    s=open(R+f).read(); r=[l for l in s.split('\n') if a in l]; assert len(r)==1,a
    open(R+f,'w').write(s.replace(r[0],r[0].replace(a,b)))
    try: x=build()
    finally: open(R+f,'w').write(s)
    print(x,f.split('/')[-1],a[:40],'->',b[:40],flush=True)
import time; t=time.time(); d=subprocess.run([sys.executable,'-I',R+G+'test/test_built.py'],capture_output=True,text=True,env=E); print('test_built po',d.returncode,round(time.time()-t),d.stderr[-60:])
R2=R.replace('v-e6/','v-e6-main/'); t=time.time(); d=subprocess.run([sys.executable,'-I',R2+G+'test/test_built.py'],capture_output=True,text=True,env={**E,'SEKI_GLOWA':O+'przed/glowa.vrm'}); print('test_built main',d.returncode,round(time.time()-t),d.stderr[-60:])
f=R+G+'garmentbuild.py'; s=open(f).read(); a="wrong = said.pop('zle_wagi') + wrong"; assert s.count(a)==1; open(f,'w').write(s.replace(a,"said.pop('zle_wagi')")); d=subprocess.run([sys.executable,'-I',R+G+'test/test_built.py'],capture_output=True,text=True,env=E); open(f,'w').write(s); print('zle_wagi pominiete:','pada' if d.returncode else 'PRZECHODZI')
print('KONIEC')
