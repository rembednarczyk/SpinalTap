from pokaz import *
P={n:laduj(n) for n in('dzis','v2','A','B','C')}
for n,ps in P.items():
    al=np.concatenate([p.P for p in ps]);print(n,'wzrost',al[:,1].max()-al[:,1].min())
    if n in('dzis','v2'):
        f=[p for p in ps if 'Face_00_SKIN' in p.name][0].P;e=[p for p in ps if 'EyeWhite' in p.name][0].P
        L=e[e[:,0]>0];ew=np.ptp(L[:,0]);eh=np.ptp(L[:,1]);ey=e[:,1].mean();fr=f[(abs(f[:,1]-ey)<.01)&(f[:,2]<0.02)]
        chin=f[f[:,1].argmin()]
        print(' oko szer',ew,'wys',eh,'rozstaw środków',2*(L[:,0].max()+L[:,0].min())/2,'szer. twarzy przy oczach',np.ptp(fr[:,0]),'oko y',ey,'nos',f[f[:,2].argmin()],f[f[:,2].argmax()],'min y',chin)
    else:
        for p in ps:
            if 'CLOTH' in p.name: print('  ',p.name,len(p.T),'y',p.P[:,1].min().round(3),p.P[:,1].max().round(3))
