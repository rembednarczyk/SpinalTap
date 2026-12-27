import subprocess
R='/tmp/claude-0/s/999399459739/scratchpad/plaszcz-dom/mut/tools/blender/garments/'
M=[('coat.py','SEEN = .004','SEEN = .012'),('coat.py','SEEN = .004','SEEN = -.012'),('coat.py','UNDER = .008','UNDER = .002'),('coat.py','WIDEST = .034','WIDEST = .017'),
('coat.py','LAPS_FROM = .10','LAPS_FROM = .30'),('garments/plaszcz.json','"zaklad_rozciecia_mm": 45','"zaklad_rozciecia_mm": 22'),('garments/plaszcz.json','"zaklad_rozciecia_mm": 45','"zaklad_rozciecia_mm": 90'),
('garments/plaszcz.json','"limit_trojkatow": 6600','"limit_trojkatow": 6400'),
('coatchains.py','LAP = .010','LAP = .005'),('coatchains.py','LAP = .010','LAP = .030'),('coatchains.py','SHIN = .3','SHIN = .9'),('coatchains.py','ROOM = .018, .016','ROOM = .009, .016'),('coatchains.py','SUNK = .012','SUNK = .036'),('coatchains.py','LIFT = .030','LIFT = .015'),('coatchains.py','BEHIND = .10','BEHIND = .30'),
('coatchains.py',"'turn': .88","'turn': .44"),('coatchains.py','{0,1}' ,None),('coatchains.py','**({\'over\': {\'sheet\': 0, \'by\': LAP}} if side > 0 else {})',"**({'over': {'sheet': 0, 'by': LAP}} if side < 0 else {})"),
('chains.py','m[3, :3] = b[2], m[3, :3] @ b[2]','m[3, :3] = b[2], m[3, :3]'),('garmentbuild.py',"{'fartuch', 'plaszcz'} & set(names)","{'fartuch'} & set(names)")]
for f,a,b in M:
    if b is None: continue
    p=R+f; s=open(p).read(); assert s.count(a)==1,(f,a,s.count(a)); open(p,'w').write(s.replace(a,b))
    r=subprocess.run(['timeout','200','python3','-I',R+'test/test_coat.py'],capture_output=True,text=True); open(p,'w').write(s)
    bad=sorted({l.split()[1] for l in r.stderr.splitlines() if l.startswith(('FAIL:','ERROR:'))})
    print('PADA' if r.returncode else 'PRZECHODZI',f,b[:50],bad,flush=True)
print('KONIEC')
