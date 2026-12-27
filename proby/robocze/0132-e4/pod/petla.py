pre=open('/tmp/claude-0/s/999399459739/scratchpad/0132-e4/pod/szew.py').read().split("for k in range(-6,6)")[0]
exec(pre)
P=body.points; A=places(P); O=np.zeros((A.max()+1,3)); O[A]=P
T=A[body.t]; T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]
for l in loops(T):
    r=O[l]; print(len(l),r.min(0).round(3),r.max(0).round(3))
l=[l for l in loops(T) if O[l,1].mean()>1.3 and abs(O[l,0].mean())<.05][0]
r=O[l]; a=np.degrees(np.arctan2(r[:,0],r[:,2]-.012)); print([(int(x),round(np.hypot(q[0],q[2]-.012),3),round(q[1],3)) for x,q in zip(a,r)])
