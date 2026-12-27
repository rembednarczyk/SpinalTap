import sys; A=sys.argv; exec(open(__file__.replace('tel2','telefon')).read().split("if __name__")[0])
def cross(l,z):
    out=[];own=[]
    for i,k in ((0,1),(1,2),(2,0)):
        a,c=R[:,i],R[:,k]; m=(l[a,2]>z)!=(l[c,2]>z); a,c=a[m],c[m]; s=((z-l[a,2])/(l[c,2]-l[a,2]))[:,None]; out.append(l[a]*(1-s)+l[c]*s); own.append(j[a,w[a].argmax(1)])
    o=np.concatenate(out);own=np.concatenate(own); m=(np.abs(o[:,0])<35)&(np.abs(o[:,1])<70); return o[m],own[m]
for c in ('telefon','telefon20s'):
    for fr in d[c][::30]:
        l=look(fr); s=[]
        for z in (6,-6):
            o,own=cross(l,z)
            parts={}
            for n in set(own): 
                k=o[own==n]; parts[names[n].replace('J_Bip_','')]=[k[:,0].min().round(),k[:,0].max().round(),k[:,1].min().round(),k[:,1].max().round()]
            s.append((z,{k:[int(x) for x in v] for k,v in parts.items()}))
        print(c,s)
        ph=np.array(fr['PHONE']).reshape(4,4); print('   normal ekranu +z w swiecie',(ph[2,:3]).round(2),'os dluga y',ph[1,:3].round(2))
