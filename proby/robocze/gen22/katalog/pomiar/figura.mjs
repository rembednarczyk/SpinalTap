// Liczba trójkątów i wierzchołków figury tłumu, policzona z crowd-puppet.ts (wzory przepisane: taper/box 12 trójkątów i 24 wierzchołki, elipsoida rings*segs*2 i (rings+1)*(segs+1)).
const box=[12,24], ell=(r,s)=>[r*s*2,(r+1)*(s+1)], canopy=s=>[2*s,6*s], band=s=>[4*s,8*s];
const add=(...a)=>a.reduce((x,y)=>[x[0]+y[0],x[1]+y[1]],[0,0]); const n=(k,b)=>[k*b[0],k*b[1]];
const legs=n(6,box), torso=n(3,box), arms=n(6,box), head=add(box,ell(5,8),n(2,box));
const hair={short:ell(3,8),long:add(ell(3,8),box),bun:add(ell(3,8),ell(3,6)),hood:ell(4,8),cap:add(ell(3,8),box)};
const base=add(legs,torso,arms,head);
for(const [k,v] of Object.entries(hair)) console.log(k,add(base,v));
console.log('dodatki: spódnica',box,'lamówka',n(3,box),'torba',box,'parasol',add(box,canopy(10)),'LED',band(10));
console.log('najwięcej',add(base,hair.bun,box,n(3,box),box,box,canopy(10),band(10)));
