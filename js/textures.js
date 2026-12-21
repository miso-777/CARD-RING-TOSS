import * as THREE from 'three';

export function mulberry(a){
  return function(){
    a|=0; a=a+0x6D2B79F5|0;
    let t=Math.imul(a^a>>>15,1|a);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return ((t^t>>>14)>>>0)/4294967296;
  };
}

function canvas(w,h){
  const c=document.createElement('canvas'); c.width=w; c.height=h;
  return [c,c.getContext('2d')];
}
function toTex(c,{srgb=true,repeat=false,aniso=8}={}){
  const t=new THREE.CanvasTexture(c);
  if(srgb) t.colorSpace=THREE.SRGBColorSpace;
  if(repeat){ t.wrapS=t.wrapT=THREE.RepeatWrapping; }
  t.anisotropy=aniso;
  return t;
}

/* desk laminate: warm oak with long grain along x */
export function woodTexture(seed=3){
  const w=2048,h=1024,[c,g]=canvas(w,h),r=mulberry(seed);
  g.fillStyle='rgb(176,132,90)'; g.fillRect(0,0,w,h);
  for(let i=0;i<70;i++){
    const y=r()*h, hh=12+r()*70, dark=r()<.5;
    g.fillStyle=dark?`rgba(98,62,32,${.03+r()*.06})`:`rgba(226,182,128,${.03+r()*.06})`;
    g.fillRect(0,y,w,hh);
  }
  for(let i=0;i<1400;i++){
    const y0=r()*h, amp=2+r()*7, f1=.0015+r()*.003, f2=.008+r()*.02, p1=r()*6.28, p2=r()*6.28;
    const dark=r()<.72;
    g.strokeStyle=dark?`rgba(84,50,24,${.04+r()*.11})`:`rgba(238,196,142,${.04+r()*.1})`;
    g.lineWidth=.5+r()*1.5;
    g.beginPath();
    for(let x=0;x<=w;x+=10){
      const y=y0+Math.sin(x*f1+p1)*amp+Math.sin(x*f2+p2)*amp*.35;
      if(x) g.lineTo(x,y); else g.moveTo(x,y);
    }
    g.stroke();
  }
  for(let i=0;i<2600;i++){
    const x=r()*w,y=r()*h;
    g.fillStyle=`rgba(70,40,18,${.05+r()*.12})`;
    g.fillRect(x,y,2+r()*9,.6+r()*.8);
  }
  return toTex(c,{aniso:16});
}

/* perforated sheet metal: white = metal, black = hole */
export function perforationAlpha(){
  const s=64,[c,g]=canvas(s,s);
  g.fillStyle='#fff'; g.fillRect(0,0,s,s);
  g.fillStyle='#000';
  for(const [x,y] of [[16,16],[48,48]]){
    g.beginPath(); g.arc(x,y,10.5,0,Math.PI*2); g.fill();
  }
  const t=toTex(c,{srgb:false,repeat:true,aniso:4});
  return t;
}

export function keyboardTexture(){
  const w=1024,h=340,[c,g]=canvas(w,h);
  g.fillStyle='#2a2d33'; g.fillRect(0,0,w,h);
  const rows=[14,14,13,12,10];
  const kw=64,kh=56,gap=6,x0=22,y0=26;
  rows.forEach((n,ri)=>{
    let x=x0+(ri===1?10:ri===2?22:ri===3?36:0);
    for(let i=0;i<n;i++){
      const wide=(ri===4&&i===3)?kw*5.2:kw;
      g.fillStyle='#14161a'; g.fillRect(x-2,y0+ri*(kh+gap)-2,wide+4,kh+4);
      const grd=g.createLinearGradient(0,y0+ri*(kh+gap),0,y0+ri*(kh+gap)+kh);
      grd.addColorStop(0,'#e4e6ea'); grd.addColorStop(1,'#c4c8ce');
      g.fillStyle=grd;
      g.beginPath(); g.roundRect(x,y0+ri*(kh+gap),wide,kh,6); g.fill();
      g.fillStyle='rgba(30,33,40,.8)'; g.font='20px sans-serif'; g.textAlign='center';
      g.fillText('ABCDEFGHJKLMNOPQRSTUVWXYZ'[(ri*7+i)%25],x+wide/2,y0+ri*(kh+gap)+kh/2+7);
      x+=wide+gap;
    }
  });
  return toTex(c);
}

export function screenTexture(){
  const w=1024,h=600,[c,g]=canvas(w,h);
  g.fillStyle='#dfe6ee'; g.fillRect(0,0,w,h);
  g.fillStyle='#f6f8fb'; g.fillRect(40,34,944,532);
  g.fillStyle='#2f5fb0'; g.fillRect(40,34,944,46);
  g.fillStyle='#fff'; g.fillRect(60,48,18,18);
  g.fillRect(90,52,120,10);
  g.fillStyle='#e8edf4'; g.fillRect(40,80,200,486);
  for(let i=0;i<9;i++){ g.fillStyle=i===2?'#c7d8f2':'#d3dbe6'; g.fillRect(56,100+i*40,150,22); }
  const r=mulberry(7);
  for(let i=0;i<20;i++){
    g.fillStyle='#b7c0cc'; g.fillRect(270,106+i*22,260+r()*420,9);
  }
  g.fillStyle='#4b8f6b'; g.fillRect(270,550-120,150,110);
  g.fillStyle='#e0a84a'; g.fillRect(440,550-80,150,70);
  g.fillStyle='#d36a5f'; g.fillRect(610,550-150,150,140);
  return toTex(c);
}

export function windowTexture(){
  const w=512,h=512,[c,g]=canvas(w,h);
  const grd=g.createLinearGradient(0,0,0,h);
  grd.addColorStop(0,'#f6fbff'); grd.addColorStop(1,'#cfe3f2');
  g.fillStyle=grd; g.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=26){
    g.fillStyle='rgba(120,140,160,.38)'; g.fillRect(0,y,w,5);
    g.fillStyle='rgba(255,255,255,.5)'; g.fillRect(0,y+5,w,3);
  }
  g.strokeStyle='#e9eef2'; g.lineWidth=14; g.strokeRect(0,0,w,h);
  g.fillRect(w/2-4,0,8,h);
  return toTex(c);
}

export function dotTexture(){
  const s=64,[c,g]=canvas(s,s);
  const grd=g.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);
  grd.addColorStop(0,'rgba(255,255,255,1)'); grd.addColorStop(.55,'rgba(255,255,255,.9)'); grd.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=grd; g.fillRect(0,0,s,s);
  return toTex(c);
}

export function paperEdgeTexture(){
  const w=64,h=256,[c,g]=canvas(w,h);
  g.fillStyle='#f3f3ef'; g.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=3){ g.fillStyle=`rgba(0,0,0,${.05+((y*7)%5)*.012})`; g.fillRect(0,y,w,1); }
  return toTex(c,{repeat:true});
}
