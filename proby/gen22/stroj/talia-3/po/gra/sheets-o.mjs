const v=(x,y,z)=>({x,y,z}),O=v(0,0,0),deg=Math.PI/180;
const app=(g={},w={})=>({weapons:{primary:null,secondary:null,melee:null,active:"melee",...w},garments:g,implants:["arms"]});
const c=(a,o={},steps=30,d=3.1,y=1.2,ty=0.86,fov=0.62)=>({label:"",pos:v(Math.sin(a*deg)*d,y,Math.cos(a*deg)*d),target:v(0,ty,0),fov,who:{heroine:{at:O,app:app(),activity:null,...o}},steps});
const W={speed:1.4},R={speed:5.5},T={activity:"talk"};
const J={torso:{tint:"jacket-hebi",attachments:[{point:"chest",mesh:"jacket-techwear"}]}},K={torso:{tint:"vest",attachments:[{point:"chest",mesh:"vest-plate"}]}},H={head:{attachments:[{point:"head",mesh:"helmet"}]}};
const K8=[0,45,90,135,180,225,270,315];
const st=(day)=>({w:400,h:640,cols:8,day,cells:K8.map(a=>c(a,{},40))});
const far=(day,d,w=360,crop)=>({w:270,h:480,cols:6,day,rw:1280,rh:720,crop,cells:[0,35,90,180].map(a=>({...c(a,T,30,d,1.5,0.86),fov:undefined})).concat([{...c(30,W,28,d,1.5,.86),fov:undefined},{...c(180,W,28,d,1.5,.86),fov:undefined}])});
const zb=(day)=>({w:560,h:560,cols:6,day,cells:[0,40,90,180,-140,-90].map(a=>c(a,{},40,1.5,1.15,1.03,.5))});
const nogi=(day)=>({w:420,h:600,cols:6,day,cells:[0,35,-35,90,180,150].map(a=>c(a,{},40,1.9,.8,.52,.62))});
const gl=(day)=>({w:480,h:480,cols:6,day,cells:[0,35,-60,90,180,-140].map(a=>c(a,T,30,.8,1.52,1.45,.62))});
export const far_=[];
export {far_ as far};
const PI={app:app({},{secondary:"pistol",active:"secondary"}),drawn:true,aim:1};
export const sheets={
 bokz:{w:560,h:560,cols:6,day:1,cells:[70,110,140,-70,-110,-140].map(a=>c(a,PI,40,1.25,1.1,1.03,.42))},
 bieg2:{w:560,h:560,cols:6,day:1,cells:[[80,20],[120,28],[-120,24],[-80,30],[180,26],[45,18]].map(([a,n])=>c(a,R,n,1.6,1.15,1.0,.55))},
 helg:{w:460,h:460,cols:5,day:1,cells:[0,45,90,180,-90].map(a=>c(a,{app:app(H)},40,.85,1.60,1.50,.62))},
 st:st(1),stn:st(0),zb:zb(1),zbn:zb(0),nogi:nogi(1),nogin:nogi(0),gl:gl(1),gln:gl(0),
 roz:{w:400,h:640,cols:8,day:1,cells:K8.map(a=>c(a,T,30))},
 chod:{w:400,h:640,cols:8,day:1,cells:[[0,24],[90,28],[180,32],[-90,36],[35,26],[145,30],[-35,34],[-145,38]].map(([a,n])=>c(a,W,n))},
 bieg:{w:400,h:640,cols:8,day:1,cells:[[0,24],[90,19],[180,22],[-90,25],[35,28],[145,31],[-35,16],[-145,20]].map(([a,n])=>c(a,R,n))},
 biegt:{w:480,h:480,cols:8,day:1,cells:[16,18,20,22,24,26,28,30].map((n,i)=>c(i%2?150:60,R,n,1.7,1.2,1.08,.5))},
 d3:far(1,3,0,480),d3n:far(0,3,0,480),d10:far(1,10,0,150),d10n:far(0,10,0,150),
 ekw:{w:460,h:560,cols:8,day:1,cells:[J,K].flatMap(g=>[0,60,180,-90].map(a=>({...c(a,{app:app(g)},40,1.6,1.25,1.08,.6)})))},
 hel:{w:460,h:460,cols:5,day:1,cells:[0,45,90,180,-90].map(a=>c(a,{app:app(H)},40,.85,1.55,1.46,.62))},
 cel:{w:460,h:640,cols:4,day:1,cells:[35,-60,180,140].map(a=>c(a,{app:app({},{secondary:"pistol",active:"secondary"}),drawn:true,aim:1},40,2.4,1.3,.95,.75))},
 kuc:{w:460,h:560,cols:5,day:1,cells:[35,-90,180].map(a=>c(a,{crouch:1},40,2.2,1.0,.55,.6)).concat([35,-120].map(a=>c(a,{activity:"sit"},40,2.2,1.1,.6,.7)))},
};
