import * as THREE from 'three';

/* Every instrument is built upright: base at y=0, writing tip at y=L. */

const PALETTE=['#d7263d','#1b7fd1','#2e9d5b','#f28f1c','#7b3fa0','#ee5fa7','#16a2a6','#8a5a3b'];

const lacquer=(color,rough=.3)=>new THREE.MeshPhysicalMaterial({color,roughness:rough,metalness:0,clearcoat:1,clearcoatRoughness:.12});
const metal=(color='#c9ced4',rough=.28)=>new THREE.MeshStandardMaterial({color,metalness:1,roughness:rough});
const plastic=(color,rough=.5)=>new THREE.MeshStandardMaterial({color,metalness:0,roughness:rough});
const matte=(color)=>plastic(color,.85);
const wood=()=>new THREE.MeshStandardMaterial({color:'#e9c995',roughness:.8});
const lead=(color='#2b2e33')=>new THREE.MeshStandardMaterial({color,roughness:.45,metalness:.25});

function shadowed(m){ m.castShadow=true; m.receiveShadow=true; return m; }
function lathe(pts,mat,seg=36){
  const g=new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),seg);
  return shadowed(new THREE.Mesh(g,mat));
}
function tube(r,y0,y1,mat,seg=36,r1=r){
  const g=new THREE.CylinderGeometry(r1,r,y1-y0,seg,1);
  g.translate(0,(y0+y1)/2,0);
  return shadowed(new THREE.Mesh(g,mat));
}
function hexTube(r,y0,y1,mat){
  const g=new THREE.CylinderGeometry(r,r,y1-y0,6,1);
  g.rotateY(Math.PI/6); g.translate(0,(y0+y1)/2,0);
  const m=shadowed(new THREE.Mesh(g,mat));
  mat.flatShading=true;
  return m;
}
function box(w,h,d,x,y,z,mat){
  const m=shadowed(new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat));
  m.position.set(x,y,z); return m;
}

const BUILDERS={
  hb(L){
    const r=.38,g=new THREE.Group();
    g.add(hexTube(r,.2,L-2.1,lacquer('#f2b60a',.34)));
    g.add(hexTube(r*1.003,.2,1.5,lacquer('#16181b',.4)));
    g.add(hexTube(r*1.003,L-4.6,L-4.3,lacquer('#16181b',.4)));
    g.add(lathe([[r*.9,L-2.1],[r*.55,L-1.0],[.12,L-.5]],wood(),24));
    g.add(lathe([[.12,L-.5],[.07,L-.22],[.012,L]],lead(),16));
    return {group:g,r,name:'HB 연필'};
  },
  color(L,rand){
    const col=PALETTE[Math.floor(rand()*PALETTE.length)], r=.37,g=new THREE.Group();
    g.add(tube(r,.2,L-2.0,lacquer(col,.3),36));
    g.add(tube(r*1.004,.2,1.4,lacquer('#f1efe8',.4),36));
    g.add(lathe([[r*.95,L-2.0],[r*.5,L-.95],[.1,L-.55]],wood(),28));
    g.add(lathe([[.1,L-.55],[.06,L-.2],[.012,L]],lead(col),16));
    return {group:g,r,name:'색연필'};
  },
  ball(L,rand){
    const col=['#1b5fd1','#c4263a','#17151a','#157a52'][Math.floor(rand()*4)], r=.5,g=new THREE.Group();
    const barrel=new THREE.MeshPhysicalMaterial({color:col,roughness:.18,metalness:0,clearcoat:1,transparent:true,opacity:.86});
    g.add(tube(r,.3,L-3.4,barrel,36));
    g.add(lathe([[r,L-3.4],[r*.96,L-3.2],[r*.82,L-2.2],[r*.7,L-1.5]],plastic('#1c1d20',.7),36));
    for(let i=0;i<4;i++) g.add(tube(r*.97-i*.001,L-3.1+i*.4,L-2.95+i*.4,plastic('#2a2b2f',.6),36));
    g.add(lathe([[r*.7,L-1.5],[.34,L-.9],[.1,L-.2],[.055,L]],metal('#d4d8dd',.2),28));
    g.add(box(.55,6.2,.12,0,L-7.2,r+.08,metal('#d9dde2',.22)));
    g.add(box(.55,.5,.2,0,L-4.1,r+.1,metal('#d9dde2',.22)));
    return {group:g,r,name:'볼펜'};
  },
  mech(L){
    const r=.4,g=new THREE.Group();
    g.add(tube(r,.3,L-3.3,plastic('#1b1d22',.35),36));
    const grip=[[r,L-3.3]];
    for(let i=0;i<10;i++){ const y=L-3.3+i*.19; grip.push([r*.82,y+.06],[r*.9,y+.1],[r*.82,y+.16]); }
    grip.push([r*.82,L-1.35],[.3,L-1.1]);
    g.add(lathe(grip,metal('#aeb4bb',.35),40));
    g.add(lathe([[.3,L-1.1],[.18,L-.55],[.11,L-.4]],metal('#c8cdd3',.22),28));
    g.add(tube(.09,L-.55,L,metal('#b5bac0',.3),16));
    g.add(box(.5,5.6,.1,0,L-7.4,r+.07,metal('#c8cdd3',.22)));
    return {group:g,r,name:'샤프'};
  },
  hilite(L,rand){
    const col=['#e8ff2a','#ff7ac8','#3fe0ff','#ffb21e'][Math.floor(rand()*4)], r=.72,g=new THREE.Group();
    const body=new THREE.MeshPhysicalMaterial({color:col,roughness:.35,clearcoat:.6,transparent:true,opacity:.92,emissive:col,emissiveIntensity:.08});
    g.add(tube(r,.3,L-3.6,body,40));
    g.add(lathe([[r,L-3.6],[r*1.02,L-3.4],[r*1.02,L-.6],[r*.9,L-.15],[r*.55,L]],plastic(col,.4),40));
    g.add(tube(r*1.025,L-3.55,L-3.3,plastic('#26282c',.5),40));
    g.add(box(.6,4.2,.14,0,L-2.1,r*1.02+.07,plastic('#26282c',.4)));
    return {group:g,r,name:'형광펜'};
  },
  marker(L,rand){
    const col=['#c4263a','#17151a','#1b5fd1','#157a52'][Math.floor(rand()*4)], r=.64,g=new THREE.Group();
    g.add(tube(r,.3,L-4.6,plastic('#1b1d22',.42),40));
    g.add(tube(r*1.01,3.2,L-6.4,plastic('#f0f0ec',.5),40));
    g.add(tube(r*1.012,3.4,3.9,plastic(col,.4),40));
    g.add(lathe([[r*1.02,L-4.6],[r*1.02,L-1.6],[r*.7,L-.7],[r*.45,L-.15],[.26,L]],plastic(col,.38),40));
    g.add(tube(r*1.03,L-4.7,L-4.45,plastic('#1b1d22',.4),40));
    return {group:g,r,name:'매직'};
  },
  fountain(L){
    const r=.55,g=new THREE.Group();
    g.add(tube(r,.3,L-3.6,lacquer('#5b0f23',.22),40));
    g.add(tube(r*1.02,L-3.6,L-3.25,metal('#d4b05a',.25),40));
    g.add(lathe([[r*.96,L-3.25],[r*.8,L-2.4],[.34,L-1.4]],plastic('#15161a',.3),36));
    g.add(lathe([[.34,L-1.4],[.3,L-1.35],[.12,L-.3],[.03,L]],metal('#e1c574',.2),24));
    g.add(box(.02,.55,.012,0,L-.35,.0,plastic('#201a10',.6)));
    g.add(box(.5,5.4,.1,0,L-6.7,r+.06,metal('#d4b05a',.25)));
    return {group:g,r,name:'만년필'};
  }
};

export const KINDS=Object.keys(BUILDERS);

export function buildInstrument(kind,rand,L){
  const out=BUILDERS[kind](L,rand);
  out.kind=kind; out.L=L;
  return out;
}
