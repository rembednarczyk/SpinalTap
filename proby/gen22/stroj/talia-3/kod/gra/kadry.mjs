const v=(x,y,z)=>({x,y,z}),O=v(0,0,0),deg=Math.PI/180;
const app=()=>({weapons:{primary:null,secondary:null,melee:null,active:"melee"},garments:{},implants:["arms"]});
const c=(a,o={},steps=30,d=3.1,y=1.35,ty=0.86,fov=0.62)=>({label:"",pos:v(Math.sin(a*deg)*d,y,Math.cos(a*deg)*d),target:v(0,ty,0),fov,who:{heroine:{at:O,app:app(),activity:"talk",...o}},steps});

const W={speed:1.4,activity:null},R={speed:5.5,activity:null};
const PS={
 twarz:{w:600,h:600,cols:4,day:1,cells:[c(0,{},30,1.1,1.5,1.42),c(-35,{},30,1.1,1.5,1.42),c(20,{},30,1.8,1.5,1.2),c(-20,{},30,3.1,1.5,.86,.62)]},
 kat:{w:480,h:720,cols:4,day:1,cells:[-35,60,125,155,-125,-155,90,-60].map(a=>c(a))},
 noc:{w:480,h:720,cols:4,day:0,cells:[-35,125,-155,90].map(a=>c(a))},
 ruch2:{w:480,h:720,cols:4,day:1,cells:[c(20,W,25),c(-40,W,30),c(150,W,25),c(180,W,30),c(20,R,20),c(150,R,24),c(-150,R,28),c(0,R,26)]},
 gora:{w:480,h:720,cols:4,day:1,cells:[c(180,{},30,3.2,2.1,0.95),c(150,W,28,3.2,2.1,0.95),c(0,{activity:null},40),c(180,{activity:null},40)]},
 bliz:{w:640,h:800,cols:4,day:1,cells:[c(0,{},30,1.9,0.95,0.55),c(90,{},30,1.9,0.95,0.55),c(150,{},30,1.9,0.95,0.55),c(180,{},30,1.9,0.95,0.55)]},
 dal3:{w:320,h:480,cols:6,day:1,cells:[0,-60,150,180].map(a=>c(a,{},30,3,1.5,0.85,1.0)).concat([c(0,W,28,3,1.5,0.85,1.0),c(180,W,28,3,1.5,.85,1.0)])},
 dal10:{w:200,h:200,cols:6,day:1,cells:[0,-60,150,180].map(a=>c(a,{},30,10,1.6,0.85,.3)).concat([c(0,W,28,10,1.6,0.85,.3),c(180,W,28,10,1.6,.85,.3)])},
};
const S=(a,d,cols=a.length)=>({w:420,h:560,cols,day:d,cells:a.map(x=>c(x,{},30,1.9,0.85,0.66))});
PS.fr=S([-60,-35,20,35,60],1);PS.frn=S([-60,-35,20,35,60],0);PS.kat2={...PS.kat,cells:[0,-35,35,-60,60,90,-90,125,155,180].map(a=>c(a)),cols:5};
PS.tylb={w:640,h:800,cols:4,day:1,cells:[c(180,{},30,1.9,0.95,0.55),c(145,{},30,1.9,0.95,0.55),c(-145,{},30,1.9,0.95,0.55),c(-90,{},30,1.9,0.95,0.55)]};
PS.kr0={w:200,h:200,cols:1,day:1,cells:[c(180,{},40)]};PS.kr1={w:200,h:200,cols:1,day:1,cells:[c(180,{speed:1.4,activity:null},60)]};PS.kr2={w:200,h:200,cols:1,day:1,cells:[c(180,{speed:5.5,activity:null},50)]};PS.kr3={w:200,h:200,cols:1,day:1,cells:[c(180,{speed:1.5,crouch:1,activity:null},50)]};
PS.zbl={w:640,h:640,cols:4,day:1,cells:[c(180,{},30,1.2,1.1,0.85),c(135,{},30,1.2,1.1,0.85),c(90,{},30,1.2,.8,0.62),c(-90,{},30,1.2,.8,0.62),c(0,{},30,1.2,1.0,0.85),c(-35,{},30,1.2,1.0,0.85),c(180,{},30,1.2,.7,.52),c(160,R,20,1.3,1.0,.75)]};
export {PS};
