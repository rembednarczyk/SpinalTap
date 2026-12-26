const {S5,go,sel,A,MAST,cnt,px,inside,ground}=globalThis.api;
const fix=(p,n)=>[{q:{x:p[0],y:p[1],z:p[2],n},c:0}];
const mega=(lo,hi)=>c=>{const q=c.l.map(p=>px('mega',p)).filter(inside);if(q.some(v=>v[1]<lo))return null;return q.filter(v=>v[1]>hi).length*.3};
go('346/0',2,sel(A.N,352.79,6.4,.6,5.5,7),sel(A.S,349.1,6.3,1.6,5.4,8.5,2),{lam:10,extra:mega(195,330)});
go('346/1',0,sel(A.N,353.8,6.9,1.6,5.5,7.1),sel(A.S,352.8,6.3,1.4,5.3,8.5,1).filter(e=>e.q.x>S5['346/0'].b[0]+3.02),{lam:10,extra:mega(195,900)});
go('346/2',4,sel(A.N,355.1,6.2,.9,5.5,7.1).filter(e=>e.q.x-S5['346/0'].a[0]<3.1),sel(A.S,356.3,6,1.6,5.3,8.5,1).filter(e=>e.q.x>S5['346/1'].b[0]+3.02),{lam:10});
{const c=S5['333/2'];go('333/2',2,fix(c.a,c.na),sel(A.S,343.31,6.03,1.8,5.3,8.5,1).filter(e=>e.q.x>S5['333/1'].b[0]+3.02),{lam:10,extra:c=>cnt('mega',c)?null:0});}
// the sky over the crown, left of the clinic
const sky=c=>-2*cnt('zdobienia',c,q=>q[1]<290&&q[0]<500);
const up=(x,rx=2.2)=>sel(A.N,x,8.8,rx,7.7,9.3,1), sth=(x,rx=2)=>sel(A.S,x,8.8,rx,7.9,9.6,1);
const near=(id,L)=>L.filter(e=>Math.abs(e.q.x-S5[id].a[0])<3.1);
const past=(id,L)=>L.filter(e=>e.q.x>S5[id].b[0]+3.02);
go('313/2',3,up(313.6),sth(324.6,1.2),{lam:8,extra:sky});
go('313/1',4,near('313/2',up(313.6)),sth(318.6,2.4).filter(e=>e.q.x<S5['313/2'].b[0]-3.02),{lam:8,extra:sky});
go('313/0',1,near('313/2',near('313/1',up(312.8))),sth(312.5,2.4).filter(e=>e.q.x<S5['313/1'].b[0]-3.02),{lam:8,extra:sky});
go('304/2',1,up(305),sth(314.5,2),{lam:8,extra:sky});
go('304/1',2,near('304/2',up(305)),sth(308.5,2.5).filter(e=>e.q.x<S5['304/2'].b[0]-3.02),{lam:8,extra:sky});
go('304/0',4,near('304/2',near('304/1',up(304.3))),sth(302,3).filter(e=>e.q.x<S5['304/1'].b[0]-3.02),{lam:8,extra:sky});
go('313/3',null,sel(A.N,312.8,7.6,1.6,5.8,9.3,.3).filter(e=>Math.abs(e.q.x-S5['313/2'].a[0])<3.1&&Math.abs(e.q.x-S5['313/1'].a[0])<3.1&&Math.abs(e.q.x-S5['313/0'].a[0])<3.1),sel(A.S,306.5,8,3,6.5,9.3,.3),{lam:8});
go('304/3',null,sel(A.N,304.3,7.6,1.6,5.8,9.3,.3).filter(e=>Math.abs(e.q.x-S5['304/2'].a[0])<3.1&&Math.abs(e.q.x-S5['304/1'].a[0])<3.1&&Math.abs(e.q.x-S5['304/0'].a[0])<3.1),sel(A.S,297,8,3,6.5,9.3,.3),{lam:8});
// the house beside the church
go('369/0',0,sel(A.N,362.1,6.6,2.6,5.5,7),sel(A.S,368.3,8.2,1.8,6.5,9.4,.7),{lam:10});
go('369/1',3,sel(A.N,362.1,6.3,2.6,5.5,7).filter(e=>Math.abs(e.q.x-S5['369/0'].a[0])<3.1),sel(A.S,372,7.7,2.2,6.2,9.4,.7).filter(e=>e.q.x>S5['369/0'].b[0]+3.02),{lam:10});
go('369/2',2,sel(A.N,362.1,6,2.6,5.5,7),sel(A.S,376,7.6,2.6,6.2,9.4,.7).filter(e=>e.q.x>S5['369/1'].b[0]+3.02),{lam:10});
go('384/0',4,sel(A.N,362.1,6.6,2.6,5.5,7),sel(A.S,380,7.6,3,6.2,9.4,.7).filter(e=>e.q.x>S5['369/2'].b[0]+1),{lam:10});
go('384/1',2,sel(A.N,362.1,6.6,2.6,5.5,7),sel(A.S,383.5,7.6,3,6.2,9.4,.7).filter(e=>e.q.x>(S5['384/0']?.b[0]??0)+3.02),{lam:10});
go('384/2',1,sel(A.N,362.1,6.6,2.6,5.5,7),sel(A.S,388,8,3,6.2,9.4,.7).filter(e=>e.q.x>(S5['384/1']?.b[0]??0)+3.02),{lam:10});
const g=ground(MAST.x,MAST.z);
for(const i of [0,1,2]){const c=S5['402/'+i];go('402/'+i,c.k,fix([MAST.x,g+[8.4,9,7.1][i],MAST.z],[0,-1]),sel(A.S,c.b[0],c.b[1],2.2,5.3,9.4),{lam:10})}

// over the crown at 286: the south side has a street there, its walls end at 279 and begin at 293
S5['286/1']=null;S5['286/2']=null;
go('286/1',2,sel(A.N,286,8.6,2.6,8,9.6),sel(A.S,294.5,8.3,2.5,7,9.6),{lam:10});
go('286/2',3,sel(A.N,286,8.6,2.6,8,9.6),sel(A.S,273.5,8.3,3,7,9.6).filter(e=>e.q.x<S5['286/0'].b[0]-3.02),{lam:10});
