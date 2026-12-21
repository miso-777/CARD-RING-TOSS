import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import * as CANNON from 'cannon-es';
import {buildOffice} from './office.js';
import {buildInstrument} from './instruments.js';
import {mulberry,perforationAlpha,dotTexture} from './textures.js';
import {makeLayout,HOLDER} from './layout.js';

/* ---------- constants (centimetres) ---------- */
const HX=0, HZ=-26, HOLDER_H=HOLDER.H, RIM_R=HOLDER.RIM_R, FOOT_R=HOLDER.FOOT_R, BASE_Y=HOLDER.BASE_Y;
const RING_R=2.7, RING_T=.2, RING_SEGS=26, TOTAL=10;
const HELD=new THREE.Vector3(0,15,18);
const STEP=1/720, EL=.70, UP=new THREE.Vector3(0,1,0);

const $=id=>document.getElementById(id);
const scoreEl=$('score'),bestEl=$('best'),dotsEl=$('dots'),overEl=$('over'),finalEl=$('finalScore'),noteEl=$('finalNote'),newBestEl=$('newBest'),tagsEl=$('tags'),popsEl=$('pops'),hintEl=$('hint'),meterEl=$('meter');

/* ---------- renderer / scene ---------- */
let renderer;
try{
  renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true});
}catch(err){
  $('fail').hidden=false; throw err;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.0;

const scene=new THREE.Scene();
scene.background=new THREE.Color('#c4cacf');
const pmrem=new THREE.PMREMGenerator(renderer);
scene.environment=pmrem.fromScene(new RoomEnvironment(),.04).texture;

const camera=new THREE.PerspectiveCamera(40,1,2,700);

const key=new THREE.DirectionalLight('#fff0dc',2.6);
key.position.set(-70,125,70); key.target.position.set(0,0,-20);
key.castShadow=true;
key.shadow.mapSize.set(2048,2048);
Object.assign(key.shadow.camera,{left:-75,right:75,top:75,bottom:-75,near:20,far:330});
key.shadow.bias=-.0004; key.shadow.normalBias=.25; key.shadow.radius=3.5;
scene.add(key,key.target);
const fill=new THREE.DirectionalLight('#cfe2ff',.7);
fill.position.set(90,60,-10); scene.add(fill);

/* ---------- physics ---------- */
const world=new CANNON.World({gravity:new CANNON.Vec3(0,-981,0)});
world.allowSleep=true;
world.solver.iterations=18;
const deskM=new CANNON.Material('desk'),propM=new CANNON.Material('prop'),ringM=new CANNON.Material('ring');
world.addContactMaterial(new CANNON.ContactMaterial(ringM,deskM,{friction:.5,restitution:.22}));
world.addContactMaterial(new CANNON.ContactMaterial(ringM,propM,{friction:.32,restitution:.14}));
world.addContactMaterial(new CANNON.ContactMaterial(ringM,ringM,{friction:.4,restitution:.1}));

function staticBody(shape,pos,quat){
  const b=new CANNON.Body({mass:0,material:propM});
  b.addShape(shape); b.position.set(...pos);
  if(quat) b.quaternion.copy(quat);
  world.addBody(b); return b;
}
{
  const floor=new CANNON.Body({mass:0,material:deskM});
  floor.addShape(new CANNON.Plane());
  floor.quaternion.setFromEuler(-Math.PI/2,0,0);
  world.addBody(floor);
}
const office=buildOffice(scene);
office.colliders.forEach(c=>{
  if(c.shape==='box'){
    const q=new CANNON.Quaternion(); q.setFromEuler(0,c.ry||0,0);
    staticBody(new CANNON.Box(new CANNON.Vec3(...c.half)),c.pos,q);
  } else {
    staticBody(new CANNON.Cylinder(c.r,c.r,c.h,20),c.pos);
  }
});

/* ---------- pencil holder ---------- */
{
  const alpha=perforationAlpha(); alpha.repeat.set(22,7);
  const mesh=new THREE.MeshStandardMaterial({color:'#1a1c20',metalness:.75,roughness:.42,alphaMap:alpha,alphaTest:.5,side:THREE.DoubleSide});
  const solid=new THREE.MeshStandardMaterial({color:'#202328',metalness:.7,roughness:.4});
  const holder=new THREE.Group(); holder.position.set(HX,0,HZ);
  const wall=new THREE.Mesh(new THREE.CylinderGeometry(RIM_R,FOOT_R,HOLDER_H,64,1,true),mesh);
  wall.position.y=HOLDER_H/2; wall.castShadow=wall.receiveShadow=true;
  const floor=new THREE.Mesh(new THREE.CylinderGeometry(FOOT_R,FOOT_R,.5,48),solid);
  floor.position.y=.25; floor.castShadow=floor.receiveShadow=true;
  const rim=new THREE.Mesh(new THREE.TorusGeometry(RIM_R,.14,14,64),solid);
  rim.rotation.x=Math.PI/2; rim.position.y=HOLDER_H; rim.castShadow=true;
  const foot=new THREE.Mesh(new THREE.TorusGeometry(FOOT_R,.14,14,64),solid);
  foot.rotation.x=Math.PI/2; foot.position.y=.2;
  const inner=new THREE.Mesh(new THREE.CircleGeometry(FOOT_R-.1,40),new THREE.MeshStandardMaterial({color:'#0b0c0e',roughness:.9}));
  inner.rotation.x=-Math.PI/2; inner.position.y=.52;
  holder.add(wall,floor,rim,foot,inner); scene.add(holder);
  staticBody(new CANNON.Cylinder(RIM_R,FOOT_R,HOLDER_H,32),[HX,HOLDER_H/2,HZ]);
}

/* ---------- random layout of writing instruments ---------- */
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

let insts=[],instBodies=[],instGroup=new THREE.Group();
scene.add(instGroup);

function clearLayout(){
  instBodies.forEach(b=>world.removeBody(b)); instBodies=[];
  while(instGroup.children.length) instGroup.remove(instGroup.children[0]);
  insts.forEach(i=>i.tag.remove()); insts=[];
}
function buildLayout(seed){
  clearLayout();
  const {items,rand}=makeLayout(seed);
  items.forEach(it=>{
    const built=buildInstrument(it.kind,rand,it.L);
    const Bw=it.B.clone().add(new THREE.Vector3(HX,0,HZ)), Tw=it.T.clone().add(new THREE.Vector3(HX,0,HZ));
    built.group.position.copy(Bw);
    built.group.quaternion.setFromUnitVectors(UP,it.d);
    instGroup.add(built.group);
    const mid=Bw.clone().add(Tw).multiplyScalar(.5);
    const q=new CANNON.Quaternion(); q.setFromVectors(new CANNON.Vec3(0,1,0),new CANNON.Vec3(it.d.x,it.d.y,it.d.z));
    instBodies.push(staticBody(new CANNON.Cylinder(built.r,built.r,it.L,14),[mid.x,mid.y,mid.z],q));
    const tag=document.createElement('div');
    tag.className='tag '+(it.pts>=50?'t-hi':it.pts>=30?'t-mid':'t-lo');
    tag.textContent=it.pts; tagsEl.appendChild(tag);
    insts.push({...it,Bw,Tw,r:built.r,name:built.name,tag,hit:0});
  });
}

/* ---------- rings ---------- */
const ringGeo=new THREE.TorusGeometry(RING_R,RING_T,22,80); ringGeo.rotateX(Math.PI/2);
const ringMat=new THREE.MeshStandardMaterial({color:'#d6dbe1',metalness:1,roughness:.2});
function makeRingMesh(){
  const m=new THREE.Mesh(ringGeo,ringMat); m.castShadow=true; m.receiveShadow=true; scene.add(m); return m;
}
const rings=[];  /* {mesh,body} */
function spawnBody(mesh,pos,vel,spin){
  const b=new CANNON.Body({mass:1,material:ringM,linearDamping:.02,angularDamping:.12});
  for(let i=0;i<RING_SEGS;i++){
    const a=i/RING_SEGS*Math.PI*2;
    b.addShape(new CANNON.Sphere(RING_T),new CANNON.Vec3(Math.cos(a)*RING_R,0,Math.sin(a)*RING_R));
  }
  b.position.set(pos.x,pos.y,pos.z);
  b.velocity.set(vel.x,vel.y,vel.z);
  b.angularVelocity.set(spin.x,spin.y,spin.z);
  b.allowSleep=true; b.sleepSpeedLimit=1.2; b.sleepTimeLimit=.6;
  world.addBody(b);
  return b;
}
function clearRings(){
  rings.forEach(r=>{ scene.remove(r.mesh); if(r.body) world.removeBody(r.body); });
  rings.length=0;
}

/* ---------- aim preview dots ---------- */
const DOTS=16;
const dotGeo=new THREE.BufferGeometry();
dotGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(DOTS*3),3));
const dots=new THREE.Points(dotGeo,new THREE.PointsMaterial({size:.9,map:dotTexture(),color:'#ffffff',transparent:true,opacity:.75,depthWrite:false,sizeAttenuation:true}));
dots.frustumCulled=false; dots.visible=false; scene.add(dots);

/* ---------- game state ---------- */
let seed=(Math.random()*1e9)|0, score=0, left=TOTAL, best=0, phase='ready', timer=0;
let held=null, cur=null, pending=null, flightT=0, quiet=0, firstThrow=true;
try{best=+localStorage.getItem('cardring3d-best')||0;}catch(e){}
for(let i=0;i<TOTAL;i++){const d=document.createElement('span');d.className='dot';dotsEl.appendChild(d);}
function hud(){
  scoreEl.textContent=score; bestEl.textContent=best;
  [...dotsEl.children].forEach((d,i)=>d.classList.toggle('used',i>=left));
}
window.claude?.hot?.snapshot?.(()=>({seed,score,left,best}));

function newHeld(){
  held=makeRingMesh();
  held.position.copy(HELD);
  held.rotation.set(0,0,0);
}

/* ---------- input: swipe up to throw ---------- */
const view=$('c');
let aim=null;
const M=()=>Math.min(window.innerWidth,window.innerHeight);
const SWIPE_MIN=.5, SWIPE_MAX=6.6;   /* screen-heights per second; a flick a little under a hard one lands on the pencils */
function swipe(now){
  const out={vx:0,vy:0,power:0,yaw:0};
  if(!aim) return out;
  const S=aim.samples.filter(p=>now-p.t<=110);
  if(S.length<2||now-S[S.length-1].t>80) return out;
  const f=S[0],l=S[S.length-1], dt=Math.max(.03,(l.t-f.t)/1000);
  out.vx=(l.x-f.x)/dt; out.vy=(l.y-f.y)/dt;
  const up=-out.vy/window.innerHeight;
  if(up<=0) return out;
  out.power=clamp((up-SWIPE_MIN)/(SWIPE_MAX-SWIPE_MIN),0,1);
  out.yaw=clamp(Math.atan2(out.vx,-out.vy)*.6,-.4,.4);
  return out;
}
function launchVelocity(yaw,power){
  const v=140+power*160, ce=Math.cos(EL);
  return new THREE.Vector3(Math.sin(yaw)*ce,Math.sin(EL),-Math.cos(yaw)*ce).multiplyScalar(v);
}
/* the ring rides along with the finger while it is down */
function fingerPos(){
  if(!aim) return HELD.clone();
  const m=M();
  return HELD.clone().add(new THREE.Vector3(
    clamp(aim.dx/m,-.5,.5)*14,
    clamp(-aim.dy/m,0,.6)*4,
    clamp(aim.dy/m,-.6,.15)*8));
}
view.addEventListener('pointerdown',e=>{
  if(phase!=='ready') return;
  try{view.setPointerCapture(e.pointerId);}catch(_){}
  aim={sx:e.clientX,sy:e.clientY,dx:0,dy:0,id:e.pointerId,samples:[{x:e.clientX,y:e.clientY,t:e.timeStamp}]};
  phase='aim'; e.preventDefault();
});
view.addEventListener('pointermove',e=>{
  if(phase!=='aim'||e.pointerId!==aim.id) return;
  aim.dx=e.clientX-aim.sx; aim.dy=e.clientY-aim.sy;
  const evs=e.getCoalescedEvents?e.getCoalescedEvents():[];
  (evs.length?evs:[e]).forEach(p=>aim.samples.push({x:p.clientX,y:p.clientY,t:p.timeStamp||e.timeStamp}));
  if(aim.samples.length>40) aim.samples.splice(0,aim.samples.length-40);
});
view.addEventListener('pointerup',e=>{
  if(phase!=='aim'||e.pointerId!==aim.id) return;
  aim.samples.push({x:e.clientX,y:e.clientY,t:e.timeStamp});
  const sw=swipe(e.timeStamp), pos=fingerPos();
  pos.y=HELD.y; pos.z=HELD.z;
  aim=null;
  if(sw.power<.03){
    phase='ready';
    pop('위로 휙 밀어 보세요',pos.clone().add(new THREE.Vector3(0,5,0)),'miss');
    return;
  }
  throwRing(sw.yaw,sw.power,pos);
});
view.addEventListener('pointercancel',()=>{ if(phase==='aim'){phase='ready';aim=null;} });

function throwRing(yaw,power,pos){
  pos=pos||HELD.clone();
  const vel=launchVelocity(yaw,power);
  const rnd=mulberry((seed+left*77)|0);
  const body=spawnBody(held,pos,vel,{x:(rnd()-.5)*1.2,y:10+rnd()*3,z:(rnd()-.5)*1.2});
  body.quaternion.setFromEuler((rnd()-.5)*.1,rnd()*6.28,(rnd()-.5)*.1);
  rings.push({mesh:held,body}); cur=rings[rings.length-1];
  held=null; left--; firstThrow=false; flightT=0; quiet=0; phase='flight';
  hintEl.classList.add('gone'); meterEl.style.setProperty('--p',0); hud();
}

/* ---------- scoring ---------- */
function threadedBy(body){
  const C=new THREE.Vector3(body.position.x,body.position.y,body.position.z);
  const n=new THREE.Vector3(0,1,0).applyQuaternion(new THREE.Quaternion(body.quaternion.x,body.quaternion.y,body.quaternion.z,body.quaternion.w));
  const hits=[];
  for(const it of insts){
    const d=it.Tw.clone().sub(it.Bw), den=n.dot(d);
    if(Math.abs(den)<1e-3) continue;
    const s=n.dot(C.clone().sub(it.Bw))/den;
    if(s<.04||s>.985) continue;
    const P=it.Bw.clone().addScaledVector(d,s);
    if(P.distanceTo(C)<RING_R-RING_T-it.r+.18) hits.push(it);
  }
  return hits;
}
function pop(text,world3,cls=''){
  const el=document.createElement('div'); el.className='pop '+cls; el.textContent=text; popsEl.appendChild(el);
  const rec={el,pos:world3.clone(),t:0}; pops.push(rec);
}
const pops=[];
function settleRing(){
  pending=cur; cur=null; phase='judge'; timer=1.1;
}
function judgeRing(){
  const r=pending, hits=threadedBy(r.body);
  const p=new THREE.Vector3(r.body.position.x,r.body.position.y+5,r.body.position.z);
  if(hits.length){
    const sum=hits.reduce((a,h)=>a+h.pts,0);
    score+=sum; hits.forEach(h=>h.hit=1);
    pop((hits.length>1?'더블 ':'')+'+'+sum,p,'good');
  } else {
    pop('아쉬워!',p,'miss'); r.fade=.7;
  }
  pending=null; phase='between'; timer=.7; hud();
}
function nextOrEnd(){
  if(left<=0){
    const isNew=score>best&&score>0;
    if(isNew){best=score;try{localStorage.setItem('cardring3d-best',String(best));}catch(e){}}
    hud(); finalEl.textContent=score;
    noteEl.textContent=score>=250?'연필꽂이 달인이에요.':score>=120?'손이 풀렸어요. 한 판 더 해 볼까요?':'다음엔 더 높은 점수의 필기구를 노려 봐요.';
    newBestEl.hidden=!isNew; overEl.hidden=false; phase='over';
  } else { newHeld(); phase='ready'; }
}
function restart(){
  clearRings(); score=0; left=TOTAL; seed=(Math.random()*1e9)|0;
  buildLayout(seed); overEl.hidden=true; hud(); newHeld(); phase='ready';
}
$('again').addEventListener('click',restart);

/* ---------- camera ---------- */
const LOOK_BASE=new THREE.Vector3(0,6,-20), LOOK_FLY=new THREE.Vector3(0,8,-24);
const camLook=LOOK_BASE.clone(), camPos=new THREE.Vector3();
function camTargets(){
  const zoom=clamp(1+(1.3-camera.aspect)*.35,1,1.3);
  const base=LOOK_BASE.clone().add(new THREE.Vector3(0,34,72).multiplyScalar(zoom));
  const fly=LOOK_FLY.clone().add(new THREE.Vector3(0,20,52).multiplyScalar(1+(zoom-1)*.6));
  return {base,fly};
}
function resize(){
  const w=window.innerWidth,h=window.innerHeight;
  renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix();
  camPos.copy(camTargets().base);
}
window.addEventListener('resize',resize);

function updateCamera(dt){
  const t=camTargets(), flying=(phase==='flight'||phase==='judge'||phase==='between');
  const k=1-Math.exp(-dt*(flying?3.2:2.2));
  camPos.lerp(flying?t.fly:t.base,k);
  camLook.lerp(flying?LOOK_FLY:LOOK_BASE,k);
  camera.position.copy(camPos); camera.lookAt(camLook);
}

/* ---------- per-frame ---------- */
const tmp=new THREE.Vector3();
function toScreen(v){
  tmp.copy(v).project(camera);
  return {x:(tmp.x+1)/2*window.innerWidth,y:(1-tmp.y)/2*window.innerHeight,vis:tmp.z<1};
}
function updateOverlays(dt){
  const placed=[];
  [...insts].sort((a,b)=>b.Tw.y-a.Tw.y).forEach(it=>{
    const s=toScreen(it.Tw.clone().add(new THREE.Vector3(0,2.2,0)));
    let y=s.y;
    for(let k=0;k<6;k++){
      const hit=placed.find(p=>Math.abs(p.x-s.x)<30&&Math.abs(p.y-y)<21);
      if(!hit) break; y=hit.y-22;
    }
    placed.push({x:s.x,y});
    it.tag.style.transform=`translate(${s.x}px,${y}px) translate(-50%,-100%)`;
    it.tag.style.display=s.vis?'':'none';
    it.hit=Math.max(0,it.hit-dt*1.4);
    it.tag.classList.toggle('hit',it.hit>0);
  });
  for(let i=pops.length-1;i>=0;i--){
    const p=pops[i]; p.t+=dt;
    const s=toScreen(p.pos);
    p.el.style.transform=`translate(${s.x}px,${s.y-p.t*38}px) translate(-50%,-100%)`;
    p.el.style.opacity=String(Math.max(0,1-Math.pow(p.t/1.5,2)));
    if(p.t>1.5){p.el.remove();pops.splice(i,1);}
  }
}

function updateState(dt){
  if(phase==='ready'&&held){
    held.position.set(HELD.x,HELD.y+Math.sin(performance.now()/520)*.35,HELD.z);
    held.rotation.y+=dt*2.4;
    dots.visible=false;
  } else if(phase==='aim'&&held){
    const p=fingerPos(), sw=swipe(performance.now());
    held.position.copy(p); held.rotation.y+=dt*2.4;
    meterEl.style.setProperty('--p',sw.power.toFixed(3));
    const arr=dotGeo.attributes.position.array; let n=0;
    if(sw.power>.03){
      const v=launchVelocity(sw.yaw,sw.power);
      for(let k=1;k<=DOTS;k++){
        const t=k*.045, x=p.x+v.x*t, y=p.y+v.y*t-.5*981*t*t, z=p.z+v.z*t;
        if(y<.4) break;
        arr[n*3]=x;arr[n*3+1]=y;arr[n*3+2]=z;n++;
      }
    }
    for(let k=n;k<DOTS;k++){arr[k*3]=0;arr[k*3+1]=-50;arr[k*3+2]=0;}
    dotGeo.attributes.position.needsUpdate=true; dots.visible=n>0;
  } else {
    dots.visible=false; meterEl.style.setProperty('--p',0);
  }
  if(phase==='flight'&&cur){
    flightT+=dt;
    const b=cur.body, sp=b.velocity.length(), w=b.angularVelocity.length();
    quiet=(flightT>.8&&sp<6&&w<1.6)?quiet+dt:0;
    if(quiet>.5||flightT>9||b.position.y<-12||b.sleepState===CANNON.Body.SLEEPING) settleRing();
  } else if(phase==='judge'){
    timer-=dt; if(timer<=0) judgeRing();
  } else if(phase==='between'){
    timer-=dt; if(timer<=0) nextOrEnd();
  }
}

let last=performance.now(),acc=0;
function frame(now){
  const dt=Math.min((now-last)/1000,1/20); last=now; acc+=dt;
  let n=0;
  while(acc>=STEP&&n<16){world.step(STEP);acc-=STEP;n++;}
  if(n>=16) acc=0;
  for(let i=rings.length-1;i>=0;i--){
    const r=rings[i];
    if(r.fade!==undefined){
      r.fade-=dt; r.mesh.scale.setScalar(Math.max(.001,r.fade/.7));
      if(r.fade<=0){ scene.remove(r.mesh); world.removeBody(r.body); rings.splice(i,1); continue; }
    }
  }
  for(const r of rings) if(r.body){
    r.mesh.position.set(r.body.position.x,r.body.position.y,r.body.position.z);
    r.mesh.quaternion.set(r.body.quaternion.x,r.body.quaternion.y,r.body.quaternion.z,r.body.quaternion.w);
  }
  updateState(dt); updateCamera(dt); updateOverlays(dt);
  renderer.render(scene,camera);
  requestAnimationFrame(frame);
}

/* ---------- boot ---------- */
function start(d){
  if(d&&typeof d.seed==='number'){ seed=d.seed; score=d.score|0; left=typeof d.left==='number'?d.left:TOTAL; if(typeof d.best==='number') best=Math.max(best,d.best); }
  resize(); buildLayout(seed); hud();
  if(left>0) newHeld(); else { phase='between'; timer=0; }
  $('loading').hidden=true;
  requestAnimationFrame(frame);
}
window.__game={throwRing:(y,p)=>{ if(phase==='ready') throwRing(y,p); },fling:null,get state(){return {phase,score,left,seed,rings:rings.map(r=>r.body?[r.body.position.x,r.body.position.y,r.body.position.z].map(v=>+v.toFixed(1)):null),insts:insts.map(i=>({kind:i.kind,pts:i.pts,T:i.Tw.toArray()}))};}};
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
