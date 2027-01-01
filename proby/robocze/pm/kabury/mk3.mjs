import { readFileSync, writeFileSync } from "node:fs";
const f=new URL("shots.json",import.meta.url); const S=JSON.parse(readFileSync(f));
const J = (tint, mesh) => ({ torso: { tint, attachments: [{ point: "chest", mesh }] } });
const A = (primary, secondary, melee, active, garments = {}) => ({ weapons: { primary, secondary, melee, active }, garments, implants: [] });
const hebi = { ...J("jacket-hebi", "jacket-techwear"), legs: { tint: "cargo" } };
const seed=(name)=>{let h=0x811c9dc5;for(const c of name)h=Math.imul(h^c.charCodeAt(0),0x01000193);h=Math.imul(h^(h>>>16),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35);return((h^(h>>>16))>>>0)/4294967296;};
const PRE=process.argv[2]??"npc-"; const IDS=[0,1,2,3,4].map(k=>{for(let i=1000;;i++)if(Math.floor(seed(PRE+i)*5)===k)return i;}); console.log(IDS,PRE,Math.floor(seed(PRE+262580162)*5));
const e={ kind:"enemy", preset:"ganger", enforcer:true, look:735142254 };
const fig=(look,yaw,i,n,o={})=>({view:e,look,yaw,drawn:true,at:[((n-1)/2-i)*.85,0,0],...o});
const pmY=[1.57,2.3,2.9,-1.57,0.4,-0.8];
S.straz={figs:pmY.map((y,i)=>fig(A("smg",null,null,"primary",hebi),y,i,6,i?{id:1000+i}:{id:262580162})),from:[0,1.35,6.2],to:[0,1.05,0],fov:.2,w:1800,h:560,steps:150};
const five=(look)=>({figs:[0,1,2,3,4].map(i=>fig(look,1.57,i,5,{id:IDS[i]})),from:[0,1.35,6.2],to:[0,1.05,0],fov:.2,w:1800,h:640,steps:150});
S.idle5=five(A("smg",null,null,"primary",hebi)); S.idle5b={...five(A(null,"pistol","baton","secondary",hebi))}; S.idle5b.figs=S.idle5b.figs.map(x=>({...x,drawn:false}));
const gra=(k,o)=>{S[k]={figs:[fig(A("smg",null,null,"primary",hebi),o.yaw??-1.57,0,1,{id:262580162,...o})],from:[0,1.35,6.2],to:[0,1.2,0],fov:.13,w:900,h:900,steps:o.steps??5};};
gra("s1",{silent:true,yaw:-1.0});gra("s2",{silent:true,yaw:-1.57});gra("s3",{silent:true,yaw:-2.35});gra("s4",{silent:true,yaw:3.14});S.lup={...S.s3,to:[-.25,1.15,0],fov:.035};gra("t1",{silent:true,steps:1});gra("t5",{silent:true,steps:5});gra("t150",{silent:true,steps:150});gra("t5d",{steps:5});gra("t600",{silent:true,steps:600});
writeFileSync(f,JSON.stringify(S));
{ const S=JSON.parse(readFileSync(f)); const tess = { ...J("jacket-tessen", "vest-plate"), head: { attachments: [{ point: "head", mesh: "helmet" }] }, legs: { tint: "kevlar" } };
const P=[...IDS.map(id=>({id})),{id:1100,speed:1.5},{id:1101,speed:4.5},{id:1102,crouch:1},{id:1103,extra:{aim:1}},{id:1104,extra:{hurt:.8}}];
const sw=(view,look,drawn)=>({figs:P.map((o,i)=>({view,look,yaw:0,drawn,at:[i-4.5,0,0],...o})),from:[0,1.35,9],to:[0,1,0],fov:.3,w:96,h:96,steps:47});
const c={kind:"enemy",preset:"corpo",look:1},H={kind:"heroine"};
S.m_smg=sw(e,A("smg",null,null,"primary",hebi),true); S.m_pas=sw(e,A(null,"pistol","baton","secondary",hebi),false);
S.m_tess=sw(c,A("rifle",null,null,"primary",tess),true); S.m_sekiA=sw(H,A("rifle","pistol","blade","secondary"),false); S.m_sekiB=sw(H,A("shotgun","pistol","baton","secondary"),false);
writeFileSync(f,JSON.stringify(S)); }
{ const S=JSON.parse(readFileSync(f)); const H={kind:"heroine"}; const a=A("rifle","pistol","blade","secondary"),b=A("shotgun","pistol","baton","secondary");
const P=[["stoiA",a,{}],["biegA",a,{speed:4.5}],["kucA",a,{crouch:1}],["ranA",a,{extra:{hurt:.8}}],["stoiB",b,{}],["kucB",b,{crouch:1}]];
S.sw={figs:P.map(([n,look,o],i)=>({n,view:H,look,yaw:-1.57,at:[(2.5-i)*1.1,0,0],...o})),from:[0,1.15,6.2],to:[0,.8,0],fov:.32,w:1800,h:600,steps:47};
writeFileSync(f,JSON.stringify(S)); }

{ const S=JSON.parse(readFileSync(f)); const e1={kind:"enemy",preset:"ganger",look:3}; const pb=A(null,"pistol","baton","secondary",hebi);
S.hebi2={figs:[[0,1001],[.6,1000],[1.57,1003],[3.14,1012],[-1.57,1011],[-2.2,262580162]].map(([yaw,id],i)=>({view:i%2?e:e1,look:pb,yaw,id,at:[(2.5-i)*.85,0,0]})),from:[0,1.25,6.2],to:[0,.95,0],fov:.24,w:1800,h:560};
S.pochyl={figs:[-1,-1.57,-2.35,3.14,2.2].map((yaw,i)=>({view:e,look:A("smg",null,null,"primary",hebi),yaw,id:262580162+i*0,silent:true,at:[(2-i)*1.05,0,0]})).map((x,i)=>({...x,id:i===1?262580162:[1003,0,1006,1011,1028][i]||1003})),from:[0,1.35,6.2],to:[0,1.05,0],fov:.2,w:1800,h:640,steps:5};
writeFileSync(f,JSON.stringify(S)); }
{ const S=JSON.parse(readFileSync(f)); [1,30,60,90,120,160,200,250,300].forEach((st,i)=>{ S['f'+i]={figs:[{view:e,look:A("smg",null,null,"primary",hebi),yaw:-2.35,id:262580162,silent:true,at:[0,0,0]}],from:[0,1.4,2.12],to:[0,1.0,0],fov:.8,w:800,h:600,steps:st}; }); writeFileSync(f,JSON.stringify(S)); }
