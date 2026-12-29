const fall=(d,r)=>d>=r?0:((1-(d/r)**3)**2)/(d*d*.55+.6);
const src=(wide,h,y,board,close,yc=y)=>{const nu=Math.max(1,Math.round(wide/1.7)),nv=Math.max(1,Math.round(h/1.7));const p=5.4*.42*Math.min(1.5,.5+.35*wide*h/(nu*nv));
 return Array.from({length:nu*nv},(_,i)=>{const a=((i%nu+.5)/nu-.5)*wide,u=((Math.floor(i/nu)+.5)/nv-.5)*h;return[{x:a,y:y+u,z:.75,p:p*board,r:11},{x:a,y:yc+u,z:.75,p:p*1.8*close,r:3.2}]}).flat()};
const at=(S,x,y,z)=>S.reduce((t,s)=>{const [dx,dy,dz]=[s.x-x,s.y-y,s.z-z],d=Math.hypot(dx,dy,dz);return t+fall(d,s.r)*s.p*Math.max(.12,.5-.5*dz/(d+.3))},0);
const V={dawna:src(6,1.2,3.5,1,1),dzis:src(7,.72,5.52,.55,.15),nisko1:src(7,.72,3.5,1,.15,5.52),nisko055:src(7,.72,3.5,.55,.15,5.52),nisko08:src(7,.72,3.5,.8,.15,5.52)};
for(const [n,S] of Object.entries(V)) console.log(n.padEnd(9),'bruk',[[0,1],[0,3],[3,1],[3,3],[5,2],[0,6],[0,9]].map(([x,z])=>at(S,x,0,z).toFixed(3)).join(' '),' ściana za literami',[[0,5.5],[3,5.5],[0,6.2],[0,4.6],[0,3.5]].map(([x,y])=>at(S,x,y,0).toFixed(2)).join(' '));
