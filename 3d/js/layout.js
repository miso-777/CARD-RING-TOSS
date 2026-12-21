import * as THREE from 'three';
import {mulberry} from './textures.js';
import {KINDS} from './instruments.js';

export const HOLDER={H:10,RIM_R:5.0,FOOT_R:4.5,BASE_Y:1.2};
export const LENGTH={hb:18,color:18,ball:15,mech:15.5,hilite:14,marker:14.5,fountain:15};
export const RADIUS={hb:.38,color:.37,ball:.5,mech:.4,hilite:.72,marker:.64,fountain:.55};

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

function segSegDist(p1,q1,p2,q2){
  const d1=q1.clone().sub(p1),d2=q2.clone().sub(p2),r=p1.clone().sub(p2);
  const a=d1.dot(d1),e=d2.dot(d2),f=d2.dot(r);
  const c=d1.dot(r),b=d1.dot(d2),den=a*e-b*b;
  let s=den>1e-8?clamp((b*f-c*e)/den,0,1):0;
  let t=(b*s+f)/e;
  if(t<0){t=0;s=clamp(-c/a,0,1);} else if(t>1){t=1;s=clamp((b-c)/a,0,1);}
  return p1.clone().addScaledVector(d1,s).distanceTo(p2.clone().addScaledVector(d2,t));
}

/* positions are relative to the holder's centre on the desk */
export function makeLayout(seed){
  const {H,RIM_R,BASE_Y}=HOLDER;
  const rand=mulberry(seed), want=6+(rand()<.5?1:0), items=[];
  let tries=0;
  while(items.length<want&&tries<4000){
    tries++;
    const kind=KINDS[Math.floor(rand()*KINDS.length)];
    if(items.filter(i=>i.kind===kind).length>=2) continue;
    const L=LENGTH[kind]*(.94+rand()*.1), r=RADIUS[kind];
    const rho=Math.sqrt(rand())*3.8, pb=rand()*Math.PI*2;
    const th=rho>1.2?pb+(rand()-.5)*1.9:rand()*Math.PI*2;
    const al=(4+rand()*25)*Math.PI/180;
    const B=new THREE.Vector3(rho*Math.cos(pb),BASE_Y,rho*Math.sin(pb));
    const d=new THREE.Vector3(Math.sin(al)*Math.cos(th),Math.cos(al),Math.sin(al)*Math.sin(th));
    const T=B.clone().addScaledVector(d,L);
    const rim=B.clone().addScaledVector(d,(H-BASE_Y)/Math.cos(al));
    if(Math.hypot(rim.x,rim.z)>RIM_R-r-.2) continue;
    if(Math.hypot(T.x,T.z)>11.5) continue;
    let ok=true;
    for(const o of items){
      if(Math.hypot(T.x-o.T.x,T.z-o.T.z)<3.7){ok=false;break;}
      if(segSegDist(B,T,o.B,o.T)<r+o.r+.08){ok=false;break;}
    }
    if(ok) items.push({kind,L,r,B,d,T});
  }
  const maxY=Math.max(...items.map(i=>i.T.y));
  items.forEach(it=>{
    let clutter=0;
    for(const o of items) if(o!==it&&o.T.y>it.T.y+.4&&Math.hypot(o.T.x-it.T.x,o.T.z-it.T.z)<5.2) clutter++;
    const far=clamp((6-it.T.z)/12,0,1), low=(maxY-it.T.y)>4.5?1:0;
    it.pts=Math.min(100,10*(1+clutter+Math.round(far*2)+low));
  });
  return {items,rand};
}
