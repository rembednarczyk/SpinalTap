import sys; sys.path.insert(0,__file__.rsplit('/',1)[0]); from postac import *
n=sys.argv[-1]; s=setup(); arm,ms=load(n+'.vrm'); d=split(ms); print('REP',{k:(ntri(o)) for k,o in d.items()}); pose(arm,stoi(l=66,r=68))
r=[]
for z in (32,150): look(s,(0,0,.85),z,5,420,860,3,math.radians(21.5)); r.append(shot(s))
sheet([r],TMP+'ob-'+n+'.png')
