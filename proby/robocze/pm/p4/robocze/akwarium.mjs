import { Siatka, hex } from './siatka.mjs';
export const OKNA=[[.42,5.0],[5.69,9.42],[12.2,15.66]],Y0=1.07,Y1=3.95;
export const akwarium=(noc=true)=>{const d={p:[],n:[],i:[],uv:[],uv2:[]},r=new Siatka('koi');let t=0;const f=new Siatka('koi');
 for(const [a,b] of OKNA){const W=b-a,H=Y1-Y0,k=d.p.length/3;for(const [x,y] of [[0,0],[1,0],[1,1],[0,1]]){d.p.push(...f.swiat([a+x*W,Y0+y*H,.02]));d.n.push(0,0,1);d.uv.push((x-.5)*W,(y-.5)*H);d.uv2.push(W,H);}d.i.push(k,k+1,k+2,k,k+2,k+3);t+=2;
  const S=hex('#2a2f44').map((x)=>x*(noc?2:1.2));r.czesc('rama');r.pud(a-.06,b+.06,Y0-.10,Y0,.0,.09,S,{sc:'flrt'});r.pud(a-.06,b+.06,Y1,Y1+.07,.0,.045,S,{sc:'flrd'});for(const u of [a-.06,(a+b)/2-.03,b])r.pud(u,u+.06,Y0,Y1,.0,.045,S,{sc:'flr'});}
 return{d,r,pole:OKNA.reduce((s,[a,b])=>s+(b-a)*(Y1-Y0),0),t};};
