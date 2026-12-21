import * as THREE from 'three';
import {woodTexture,keyboardTexture,screenTexture,windowTexture,paperEdgeTexture} from './textures.js';

/* units are centimetres; the desk top is y = 0, +z points at the player */

function shadowed(m){ m.castShadow=true; m.receiveShadow=true; return m; }

export function buildOffice(scene){
  const colliders=[];
  const box=(w,h,d,x,y,z,mat,{ry=0,collide=true}={})=>{
    const m=shadowed(new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat));
    m.position.set(x,y,z); m.rotation.y=ry; scene.add(m);
    if(collide) colliders.push({shape:'box',half:[w/2,h/2,d/2],pos:[x,y,z],ry});
    return m;
  };

  /* wall and window */
  const wall=new THREE.Mesh(new THREE.PlaneGeometry(600,320),new THREE.MeshStandardMaterial({color:'#d8dcdf',roughness:.95}));
  wall.position.set(0,90,-110); wall.receiveShadow=true; scene.add(wall);
  const win=new THREE.Mesh(new THREE.PlaneGeometry(130,96),new THREE.MeshBasicMaterial({map:windowTexture(),toneMapped:false}));
  win.position.set(62,74,-109.6); scene.add(win);
  const sill=new THREE.Mesh(new THREE.BoxGeometry(138,3,6),new THREE.MeshStandardMaterial({color:'#eceff1',roughness:.8}));
  sill.position.set(62,24.5,-107); scene.add(sill);

  /* desk */
  const woodTex=woodTexture(5);
  const deskMat=new THREE.MeshPhysicalMaterial({map:woodTex,bumpMap:woodTex,bumpScale:.35,roughness:.5,clearcoat:.35,clearcoatRoughness:.4});
  const desk=new THREE.Mesh(new THREE.BoxGeometry(260,4,190),[deskMat,deskMat,deskMat,deskMat,deskMat,deskMat]);
  desk.position.set(0,-2,-13); desk.receiveShadow=true; scene.add(desk);

  /* monitor */
  const black=new THREE.MeshStandardMaterial({color:'#15171a',roughness:.45,metalness:.3});
  const silver=new THREE.MeshStandardMaterial({color:'#aeb3b9',roughness:.35,metalness:.9});
  box(22,1.2,15,34,.6,-70,silver);
  box(4,20,2.2,34,11,-72,silver);
  box(58,34,2.4,34,31,-73,black,{collide:false});
  const scr=new THREE.Mesh(new THREE.PlaneGeometry(54.5,30.5),new THREE.MeshStandardMaterial({color:'#000',emissive:'#fff',emissiveMap:screenTexture(),emissiveIntensity:.55,roughness:.25}));
  scr.position.set(34,31,-71.75); scene.add(scr);

  /* keyboard + mouse */
  const kbTex=keyboardTexture();
  const kbSide=new THREE.MeshStandardMaterial({color:'#2a2d33',roughness:.5});
  const kbTop=new THREE.MeshStandardMaterial({map:kbTex,roughness:.55});
  const kb=shadowed(new THREE.Mesh(new THREE.BoxGeometry(44,1.8,14.5),[kbSide,kbSide,kbTop,kbSide,kbSide,kbSide]));
  kb.position.set(-47,.9,-2); kb.rotation.y=.14; scene.add(kb);
  colliders.push({shape:'box',half:[22,.9,7.25],pos:[-47,.9,-2],ry:.14});
  box(24,.3,20,46,.15,5,new THREE.MeshStandardMaterial({color:'#2b3038',roughness:.95}),{collide:false});
  const mouse=shadowed(new THREE.Mesh(new THREE.SphereGeometry(1,32,20),new THREE.MeshStandardMaterial({color:'#e6e8ea',roughness:.35,metalness:.1})));
  mouse.scale.set(3,1.7,5); mouse.position.set(46,1.1,5); mouse.rotation.y=-.12; scene.add(mouse);
  colliders.push({shape:'box',half:[2.6,1.4,4.4],pos:[46,1.4,5],ry:-.12});

  /* mug */
  const ceramic=new THREE.MeshPhysicalMaterial({color:'#f3f1ec',roughness:.22,clearcoat:.8,clearcoatRoughness:.1,side:THREE.DoubleSide});
  const mugGeo=new THREE.LatheGeometry([[0,0],[3.6,0],[4,.4],[4.1,9.4],[3.75,9.5],[3.7,9.3],[3.7,1.0],[0,1.0]].map(([r,y])=>new THREE.Vector2(r,y)),48);
  const mug=shadowed(new THREE.Mesh(mugGeo,ceramic)); mug.position.set(-52,0,-36); scene.add(mug);
  const coffee=new THREE.Mesh(new THREE.CircleGeometry(3.7,40),new THREE.MeshStandardMaterial({color:'#2a1710',roughness:.2}));
  coffee.rotation.x=-Math.PI/2; coffee.position.set(-52,7.6,-36); scene.add(coffee);
  const handle=shadowed(new THREE.Mesh(new THREE.TorusGeometry(2.3,.45,14,32,Math.PI),ceramic));
  handle.position.set(-52+4.0,5,-36); handle.rotation.z=-Math.PI/2; scene.add(handle);
  colliders.push({shape:'cyl',r:4.1,h:9.4,pos:[-52,4.7,-36]});

  /* notebook, sticky notes, paper stack */
  const cover=new THREE.MeshStandardMaterial({color:'#1d2a3a',roughness:.7});
  box(21,1.7,29,52,.85,-26,cover,{ry:-.22});
  box(.8,1.72,29,52-9.4,.86,-26-.2,new THREE.MeshStandardMaterial({color:'#b3262e',roughness:.6}),{ry:-.22,collide:false});
  box(7.6,1.2,7.6,30,.6,-48,new THREE.MeshStandardMaterial({color:'#f6d84a',roughness:.9}),{ry:.35});
  const paperMat=new THREE.MeshStandardMaterial({map:paperEdgeTexture(),color:'#f4f4f0',roughness:.92});
  box(21.5,4.2,30,-70,2.1,-18,paperMat,{ry:.2});

  /* desk lamp */
  const lampMat=new THREE.MeshStandardMaterial({color:'#2d3238',roughness:.4,metalness:.7});
  const lb=shadowed(new THREE.Mesh(new THREE.CylinderGeometry(9,9.5,1.8,40),lampMat)); lb.position.set(-76,.9,-60); scene.add(lb);
  const arm=(x0,y0,z0,x1,y1,z1)=>{
    const a=new THREE.Vector3(x0,y0,z0),b=new THREE.Vector3(x1,y1,z1),len=a.distanceTo(b);
    const m=shadowed(new THREE.Mesh(new THREE.CylinderGeometry(.7,.7,len,16),lampMat));
    m.position.copy(a).add(b).multiplyScalar(.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());
    scene.add(m);
  };
  arm(-76,1.5,-60,-70,36,-56);
  arm(-70,36,-56,-56,52,-46);
  const shade=shadowed(new THREE.Mesh(new THREE.ConeGeometry(9,10,40,1,true),new THREE.MeshStandardMaterial({color:'#e9ecef',roughness:.5,metalness:.4,side:THREE.DoubleSide})));
  shade.position.set(-52,53,-42); shade.rotation.set(-2.4,0,.2); scene.add(shade);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(2.2,20,14),new THREE.MeshBasicMaterial({color:'#fff2d0',toneMapped:false}));
  bulb.position.set(-53.5,51,-44); scene.add(bulb);

  return {colliders};
}
