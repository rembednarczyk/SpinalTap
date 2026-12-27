import sys; exec(open(__file__.replace('tel3','telefon')).read().split("if __name__")[0])
H=np.unique(R); dom=np.array([names[j[i][w[i].argmax()]] for i in H]); ok=np.array([('Index1' in n) for n in dom])
for c in ('telefon','telefon20s'):
    m=[]
    for fr in d[c]:
        l=look(fr)[H]; k=ok&(np.abs(l[:,0])<37)&(np.abs(l[:,1])<72); m.append(l[k,2].max() if k.any() else -99)
    print(c,'nasada palca wskazujacego nad srodkiem telefonu (ekran na 6 mm): max',round(max(m),1),'mediana',round(float(np.median(m)),1),'klatek nad 6:',sum(x>6 for x in m),'z',len(m))
jj=b.joints; print({k[8:]:v.round(3).tolist() for k,v in jj.items() if k in('J_Bip_R_Hand','J_Bip_R_Index1','J_Bip_R_Little1','J_Bip_R_Thumb1')})
