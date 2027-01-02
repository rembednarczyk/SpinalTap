import json,sys,math
K='/tmp/claude-0/s/999399459739/scratchpad/pm/upadki/'
J=json.load(open(K+sys.argv[1]+'.json'));v=J[sys.argv[2]];a,b=int(sys.argv[3]),int(sys.argv[4]);R=v['rows']
for i in range(a,b):
    r=R[i];s=''
    for j in(0,1):
        A,T=r['a'][j],r['t'][j];L=math.dist(A,T);s+=f"| yaw {math.degrees(math.atan2(T[0]-A[0],T[2]-A[2])):5.0f} poch {math.degrees(math.asin((T[1]-A[1])/L)):4.0f} but {r['but'][j]*100:3.0f} kost {[round(x*100) for x in A]} gol {round(r['k'][j][1]*100)} "
    if i: s+='| dlon '+' '.join(f"{math.dist(r['d'][j],R[i-1]['d'][j])*100:.0f} (bark {math.dist(r['glo'],R[i-1]['glo'])*100:.0f})" for j in(0,1))
    print(i,round(r['bio'][1]*100),s)
