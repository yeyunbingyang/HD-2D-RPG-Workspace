import {district} from './district.js';
import {bamboo,lotus} from './garden.js';
import * as riverside from './riverlife.js';
import * as T from './three.module.js';
import {treeAssets} from './trees.js';
import {building} from './architecture.js';
import {sky} from './sky.js';


const SIZE=48,RADIUS=3,{sin,cos,floor,abs,sqrt,max,min,PI}=Math;
const smooth=u=>{u=min(1,max(0,u));return u*u*(3-2*u)};
function hash(x,z){
 let n=Math.imul(x,1597334677)^Math.imul(z,3812015801);
 n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
 return ((n^(n>>>16))>>>0)/4294967296;
}
function noise(x,z){
 const i=floor(x),j=floor(z),a=smooth(x-i),b=smooth(z-j);
 return (hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b;
}
const outer=(x,z)=>smooth((Math.hypot(x,z)-35)/65);
const pathX=z=>-1.9*sin((z+10)*.158);
export function elevation(x,z){
 // Continuous samples straddle tile edges. The carved estuary opens to the west.
 const t=outer(x,z),d=abs(z+max(0,-x-3)*.83),n=noise(x*.095,z*.095);
 let h=(smooth((d-6.8+n*1.3)/3.7)-1)*3.95;
 h+=smooth((d-10)/12)*(.18+2.2*n+.63*sin(z*.23))*smooth((abs(x-pathX(z))-.7)/7);
 h+=smooth((abs(x)-22)/18)*(n*6+sin(x*.17)*3);
 if(x<-5) h-=smooth((-x-5)/11)*smooth((z+27)/17)*smooth((15-z)/8)*3.7;
 if(x>4)h+=smooth((x-4)/16)*smooth((8-z)/18)*1.9;
 if(z<-10)h+=smooth((-z-18)/20)*.95;
 const plateau=(a,b,r,height)=>{let s=smooth((r+3-Math.hypot(x-a,z-b))/3);h=h*(1-s)+height*s};
 plateau(10,-19,6.5,1.48);plateau(20,-32,5.2,3.3);plateau(-8.5,-25,4.6,1.2);plateau(-18,-34,5,2.9);plateau(-10,-19.8,3.1,.52);
 plateau(-5.8,11.8,2,.4);plateau(6,12,2,.15);
 if(t===0)return h;
 const continent=noise(x*.007+4,z*.007+7),edge=noise(x*.049+8,z*.049-12);
 let valley=1-Math.abs(noise(x*.012+3,z*.012+8)*2-1);
 let mountain=continent*30-11+edge*3+noise(x*.149,z*.149)*.75+noise(x*.37,z*.37)*.35;
 mountain+=smooth((continent-.45)*3)*valley*18;
 const channel=z*.037+sin(x*.041)*1.34;
 mountain-=smooth((cos(channel)-.57)/.4)*min(16,max(mountain+4,0));
 mountain*=.22+.78*smooth((Math.hypot(x,z)-92)/66);return h*(1-t)+mountain*t
}
function localHeight(x,z,stage){
 let h=elevation(x,z);
 if(stage===1)h=Math.round(h*1.88)/1.88;
 return h
}
function assetSet(stage){
 const trees=treeAssets(stage);
 const buildings={};
 function place(kind,x,y,z,yaw,size){
    if(!buildings[kind])buildings[kind]=building(kind,stage);
    const obj=buildings[kind].clone();obj.position.set(x,y,z);obj.rotation.y=yaw;obj.scale.setScalar(size);return obj
 }
 const specials=new T.Group(),soft=[],waterGarden=new T.Group(),plants=new T.Group(),villages=new T.Group();
 specials.add(waterGarden,plants,villages);
 const boat=riverside.riverCraft(stage);boat.position.set(-8.2,-1.45,-1.35);boat.scale.setScalar(1.16);boat.rotation.y=.31;waterGarden.add(boat);
 {let gate=riverside.arch(stage);gate.position.set(.78,0,-14.9);gate.rotation.y=-.07;villages.add(gate)}
 for(let [x,z,h] of [[-5.1,4,1.33],[-3.3,4.6,.97],[-6.6,2.8,.8],[4.6,4,1.1],[6.5,4.3,.95],[8.2,2.7,.91],[5.2,-6,.75],[7.1,-6,1.2],[10.1,-5.8,1.05],[-6,-7.6,1.14]]){
    const pad=lotus(stage);pad.position.set(x,-1.45,z);pad.rotation.y=z*x;pad.scale.setScalar(h);soft.push(pad);waterGarden.add(pad)
 }
 for(let [x,z,h] of [[-6.14,10.3,1.05],[5.32,11.6,.92],[4.72,12.7,1.1],[14,-11,1.23],[12.5,-12.2,.9],[17,-10.7,.93],[-13.5,-21.2,1.04],[-11.3,-22,1.31],[-4.42,-18.3,1.05],[5.2,-21.5,.8],[8,-26,1.22],[9,-27.1,1.15]]){
   let stem=bamboo(stage);stem.position.set(x,localHeight(x,z,stage)-.4,z);stem.scale.setScalar(h);stem.rotation.y=x*.21;soft.push(stem);plants.add(stem)
 }
 function animate(t,level){
   plants.visible=level>=2;villages.visible=level>=3;waterGarden.visible=level>=4;
   boat.position.y=-1.46+.047*sin(t*1.35);boat.rotation.z=.018*cos(t*1.4);boat.rotation.x=.023*sin(.84*t);
   for(let o of soft)o.userData.animate(t)
 }
 return {trees,place,specials,animate};
}
function groundTile(ix,iz,stage,near){
 const res=near?(stage===2?24:48):16,N=res+1,step=SIZE/res;
 const pos=[],rgb=[],indices=[],col=new T.Color();
 const x0=(ix-.5)*SIZE,z0=(iz-.5)*SIZE;
 for(let j=0;j<=res;j++){
  const z=z0+j*step;
  for(let i=0;i<=res;i++){
   const x=x0+i*step,y=localHeight(x,z,stage),dx=localHeight(x+.5,z,stage)-y,dz=localHeight(x,z+.5,stage)-y;
   let t=noise(x*.22,z*.22),v=noise(.06*x+4,.06*z+9),bright=.65+min(.36,max(-.34,(dx+dz)*.69))+.2*t;
   let color=y<-1.08?0x31535a:y<-.12?0x595254:y>22?0x48716c:abs(dx)+abs(dz)>.64?0x44585a:v>.64?0xb99242:v>.43?0x6c8a4b:v>.27?0x4a763c:0x215441;
   if(abs(z)>7&&abs(z)<39&&abs(x-pathX(z))<1.94+.48*t)color=0xe0a45e;
   if(abs(z+17)<2.1&&x>0&&x<12)color=0xd49958;
   col.set(color).multiplyScalar(bright);
   if(stage===3)col.lerp(new T.Color(0x397f74),.18);
   pos.push(x,y,z);rgb.push(col.r,col.g,col.b);
   if(i&&j){let k=j*N+i;indices.push(k-N-1,k-1,k,k-N-1,k,k-N)}
  }
 }
 // A short skirt conceals cracks between different sample densities.
 function skirt(k){
   for(let i=1;i<k.length;i++){
    const a=k[i-1],b=k[i],s=pos.length/3;
    for(let id of [a,b]){pos.push(pos[3*id],pos[3*id+1]-4,pos[3*id+2]);rgb.push(...rgb.slice(3*id,3*id+3))}
    indices.push(a,b,s,s,b,s+1)
   }
 }
 for(let e of [i=>i,i=>i*N,i=>res*N+i,i=>i*N+res])skirt(Array.from({length:N},(_,i)=>e(i)));
 const geo=new T.BufferGeometry();geo.setIndex(indices);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 if(stage===2){let flat=geo.toNonIndexed();geo.dispose();let colors=flat.attributes.color;for(let i=0;i<colors.count;i+=3)for(let j=1;j<=2;j++)colors.setXYZ(i+j,colors.getX(i),colors.getY(i),colors.getZ(i));return flat}
 return geo
}
const treeKeys=['pine','willow','maple'];
function scatterTile(ix,iz,stage,near,assets,terrain,wire,leaves){
 const tile=new T.Group(),g=new T.Mesh(groundTile(ix,iz,stage,near),terrain);
 tile.add(g);tile.ground=g;
 let seed=1+floor(hash(ix-21,iz+872)*0x7fffffff);
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),x0=(ix-.5)*SIZE,z0=(iz-.5)*SIZE;
 const groups=[[],[],[]],base=[];
 function plant(k,x,z,h,ang=0){let y=localHeight(x,z,stage)-.15;groups[k].push({x,y,z,h,ang});base.push([x,y,z,h])}
 if(!ix&&!iz){
  for(let a of [[2,-7.8,10.65,8.1],[1,7.64,11.5,8.3],[0,8,11.35,8],[2,13.2,9.6,10],[0,-10,11,10],
   [1,-5.5,-14.4,5.5],[2,-10.5,-19.8,7.6],[0,-15,-27,10],[1,15.4,-13,7.7],[2,17,-16,11.8],
   [0,6,-25,7],[2,4.7,-23.5,6.1],[0,-14,-26,10.4],[1,-23,-28,9],[2,21,-24,7.2],[0,-28,-19,13],
   [1,-19,-28,8],[0,3.7,-30,8],[0,-6,-32,10],[2,-5.3,-36,7],[0,-10,-30,7]])plant(...a)
  for(let [kind,x,y,z,yaw,size] of [['bridge',0,0,0,0,1],['inn',10,1.48,-19,-.45,.95],['house',-8.5,1.2,-25,.44,1.08],['house',20,3.3,-32,-.65,1],['pagoda',-18,2.9,-34,.34,.87]]){
    const a=assets.place(kind,x,y,z,yaw,size);a.userData.home=true;tile.add(a)
  }
 }
 if((ix!==0||iz!==0)&&near&&hash(ix+10,iz+991)>.6){
   const x=x0+24,z=z0+24,y=localHeight(x,z,stage);
   if(y>0&&Math.abs(y-localHeight(x+2,z+1,stage))<1.5){const a=assets.place(hash(ix,iz)>.7?'pagoda':'house',x,y-.37,z,r()*2,1.06);a.userData.home=true;tile.add(a)}
 }
 for(let i=0;i<88;i++){
   let x=x0+SIZE*r(),z=z0+SIZE*r(),size=r(),k=r(),a=r();
   if(x*x+z*z<1369||Math.abs(x+18)<5&&Math.abs(z+34)<5||abs(x)<6&&abs(z)<51)continue;
   const y=localHeight(x,z,stage);
   if(y<-.33||y>30||noise(x*.087,z*.087)>.77||Math.abs(y-localHeight(x-1,z+.7,stage))>2)continue;
   if(!near&&i>13)continue;
   let type=(k<.67||y>17)?0:(k<.81?1:2);
   plant(type,x,z,(type===0?5.25:3.4)+size*(type===0?7:5),a*6)
 }
 tile.batches=[];
 const dummy=new T.Object3D();
 for(let k=0;k<3;k++){
  const arr=groups[k];if(!arr.length)continue;
  const m=assets.trees[treeKeys[k]];
  const batch=new T.InstancedMesh(m.geometry,m.material,arr.length);
  arr.forEach(({x,y,z,h,ang},i)=>{
    dummy.position.set(x,y,z);dummy.scale.setScalar(h);dummy.rotation.y=stage?ang:0;dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix)
    let tone=.78+.37*hash(floor(x*2.4),floor(z));batch.setColorAt(i,new T.Color(tone,tone*.97,tone*.95))
  });
  batch.userData.forest=true;tile.add(batch);tile.batches.push([batch,arr]);
 }
 if(near){
   let xyz=[],rgb=[],tone=new T.Color();
   const tri=(x,y,z,a,b,c,d,e,f,color,bri=1)=>{xyz.push(x,y,z,a,b,c,d,e,f);tone.set(color).multiplyScalar(bri);rgb.push(tone.r*.63,tone.g*.59,tone.b*.62,tone.r*.7,tone.g*.69,tone.b*.74,tone.r,tone.g,tone.b)};
   for(let i=0;i<3100;i++){
    let x=x0+SIZE*r(),z=z0+SIZE*r(),y=localHeight(x,z,stage);
    if(y<-1.18||abs(x)<2.65&&abs(z)<11||abs(x-pathX(z))<1.94&&abs(z)<41||y>22)continue;
    let f=noise(x*.49,z*.49),h=.13+f*.42;
    for(let k=0;k<(stage===2?1:4);k++){
      let u=x+(r()-.5)*.62,v=z+(r()-.5)*.54,t=h*(.5+r());
      let color=f>.61?0xffcb43:f>.3?0x9ca837:0x448553;
      tri(u-.08,y-.18,v,u+.07,y-.17,v+.04,u-.09,y+t,v-.04,color,.6+r()*.47)
      if(r()>.946)tri(u-.07,y+t-.04,v,u+.05,y+t-.057,v,u+.014,y+t+.086,v,r()<.5?0xfff7c0:0xff661b)
    }
   }
   for(let [x,y,z,h] of base){
    if(y<-1.3)continue;const rad=h*.184;
    for(let i=0;i<9;i++){
      let a=i*PI*2/9,b=(i+1)*PI*2/9;
      tri(x,y+.2,z,x+rad*sin(a),y+.18,z+rad*cos(a),x+rad*sin(b),y+.179,z+rad*cos(b),0x413523,.74)
    }
   }
   // Cobbles, rushes and small wildflowers break up the waterline.
   for(let j=0;j<1250;j++){
     let x=x0+SIZE*r(),z=z0+SIZE*r(),y=localHeight(x,z,stage),rock=y<-.4;
     if(y<-2.2||y>.9||abs(x)<2.72||(!rock&&r()>.66))continue;
     let rad=rock?.14+.86*r():.08+.34*r(),h=rad*(.26+r()*.44);
     for(let k=0;k<6;k++){
       let a=k*PI/3,b=a+PI/3;
       tri(x+cos(a)*rad,y-.15,z+sin(a)*rad,x+cos(b)*rad,y-.15,z+sin(b)*rad,x+rad*.16,y+h,z+.09,rock?0x615455:0x848332,(k>2?.56:.94)+r()*.25)
     }
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
   tile.grass=new T.Mesh(geo,leaves);tile.grass.userData.forest=true;tile.add(tile.grass)
 }
 tile.free=()=>{g.geometry.dispose();tile.grass?.geometry.dispose();for(let [b] of tile.batches)b.dispose()};
 return tile
}
// Distant geometry sinks under the painted horizon, leaving room to stream the next ring.
function recede(mat,ground=false){
 mat.onBeforeCompile=program=>{
   if(ground){
     program.vertexShader='varying vec3 fieldPoint;\n'+program.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n fieldPoint=position;');
     program.fragmentShader=`varying vec3 fieldPoint;
       float scatter2d(vec2 c){return fract(52.982*fract(dot(c,vec2(.06711056,.00583715))));}
     `+program.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       vec2 st=fieldPoint.xz;
       float z=abs(st.y);
       if(z>9.8 && z<38. && abs(st.x+1.9*sin((st.y+10.)*.158))<1.8){
         vec2 q=st*vec2(1.15,1.86);q.x+=.5*mod(floor(q.y),2.);
         vec2 edge=min(fract(q),1.-fract(q));
         float stone=1.-smoothstep(.012,.058,min(edge.x,edge.y));
         vec3 base=vec3(.37,.278,.183)*(.74+.4*scatter2d(floor(q)));
         diffuseColor.rgb=mix(diffuseColor.rgb,base*(1.-.49*stone),.88);
       }
       float shadow=0.;
       for(int j=0;j<4;j++){
         vec2 trunk=j==0?vec2(-9.,-18.):j==1?vec2(14.,-11.):j==2?vec2(9.,-15.):vec2(-6.,-11.);
         vec2 d=(st-trunk)/vec2(j==2?6.:4.,3.);
         shadow+=.56*max(0.,1.-dot(d,d));
       }
       diffuseColor.rgb*=1.-min(.58,shadow);
       diffuseColor.rgb*=.92+.17*scatter2d(floor(st*11.));
     `);
   }
   program.vertexShader=program.vertexShader.replace('#include <project_vertex>', `
     vec4 objPosition = vec4(transformed,1.);
     #ifdef USE_INSTANCING
       objPosition = instanceMatrix * objPosition;
     #endif
     float rangeXZ=distance((modelMatrix*objPosition).xz,cameraPosition.xz);
     transformed.y-=smoothstep(63.,113.,rangeXZ)*57.
     #ifdef USE_INSTANCING
       /max(.01,length(instanceMatrix[1].xyz))
     #endif
     ;
     #include <project_vertex>
   `)
 }
 mat.customProgramCacheKey=()=>ground?'valley':'horizon';return mat;
}
export function world(scene){
 const terrain=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 const wire=new T.MeshBasicMaterial({wireframe:true,color:0xf4d18c,side:T.DoubleSide});
 const leaf=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 recede(terrain,true);recede(wire);recede(leaf);
 let assets,back,stage=-1,level=5,tiles=new Map(),center='',yaw=NaN;
 let assetsByStage=[],skies=[],settlements={},town=null,style=0;
 function setStyle(next){
   if(town)scene.remove(town.root);
   style=next;town=null;
   if(next){
     const name=['autumn','rain','immortal','tang','ink'][next];
     town=settlements[name]??=district(name);scene.add(town.root)
   }
   if(stage>=0)atmosphere()
 }
 function atmosphere(){
   if(back)scene.remove(back);
   const mode=style?5+style:[0,0,0,3,4,5][stage];
   back=skies[mode]??=sky(mode);scene.add(back);
   const tint=[0xd9e4ce,0xa4c6c7,0xb7e1e2,0x243158,0xe6e5d8][style];
   scene.background=new T.Color(level===0?0x112735:tint);
   scene.fog=new T.FogExp2(style?tint:[0xc5dacc,0xd9ddbf,0xe4dabe,0xd7e3d6,0xb9d7cc,0xe2b8a2][stage],
     style?[.014,.022,.0105,.013,.0182][style]:[.013,.014,.012,.017,.012,.014][stage]);
   const tones=[[0xffffff,0xffffff,0xffffff],[0x6eb9a4,0x559e80,0x669f82],[0x89d9ca,0xf1aadc,0xffbade],[0x4d5288,0xb45448,0xcc5441],[0x74998f,0x7e9f8c,0xbd7763]];
   treeKeys.forEach((k,i)=>assets.trees[k].material.color.set(tones[style][i]));
   terrain.color.set([0xffffff,0x98c4b4,0xaadfd4,0x735889,0xbacdc9][style]);
   leaf.color.copy(terrain.color)
 }
 function setStage(n){
   if(n===stage)return;
   for(let o of tiles.values()){scene.remove(o);o.free()}tiles.clear();center='';
   stage=n;if(back)scene.remove(back);if(assets)scene.remove(assets.specials);
   
   assets=assetsByStage[n]??=assetSet(n);scene.add(assets.specials);for(let m of Object.values(assets.trees))recede(m.material);
   atmosphere();
 }
 function layers(tile){
    tile.ground.material=level===0?wire:terrain;
    for(let a of tile.children){if(a.userData.home)a.visible=level>=3;if(a.userData.forest)a.visible=level>=2}
 }
 function setLevel(n){
   level=n;for(let tile of tiles.values())layers(tile);
   scene.background?.set(level===0?0x112735:0xffe2b4);
 }
 function update(cam,t){
    const pos=cam.position;back.position.copy(pos);back.visible=level>0;
    const ix=Math.round(pos.x/SIZE),iz=Math.round(pos.z/SIZE);
    const loc=ix+','+iz;
    if(center!==loc){
      center=loc;let next=new Map();
      for(let i=-RADIUS;i<=RADIUS;i++)for(let j=-RADIUS;j<=RADIUS;j++){
        if(i*i+j*j>RADIUS*RADIUS+1)continue;
        const x=ix+i,z=iz+j,near=Math.max(Math.abs(i),Math.abs(j))<=1,key=x+':'+z+':'+near;
        let group=tiles.get(key);
        if(!group){group=scatterTile(x,z,stage,near,assets,terrain,wire,leaf);layers(group);scene.add(group)}
        next.set(key,group)
      }
      for(let [k,old] of tiles)if(!next.has(k)){scene.remove(old);old.free()}
      tiles=next;yaw=NaN
    }
    if(stage===0){
      const aim=cam.getWorldDirection(new T.Vector3()),a=Math.atan2(-aim.x,-aim.z);
      if(!Number.isFinite(yaw)||Math.abs(yaw-a)>.008){
        yaw=a;const obj=new T.Object3D();obj.rotation.y=a;
        for(const tile of tiles.values())for(const [batch,arr] of tile.batches){
          arr.forEach(({x,y,z,h},i)=>{obj.position.set(x,y,z);obj.scale.setScalar(h);obj.updateMatrix();batch.setMatrixAt(i,obj.matrix)});
          batch.instanceMatrix.needsUpdate=true
        }
      }
    }
    if(town){town.root.visible=level>=3&&pos.length()<130;if(town.root.visible)town.update(t)}
    assets.specials.visible=pos.length()<105;if(assets.specials.visible)assets.animate(t,level);
 }
 return {setStage,setStyle,update,setLevel,get count(){return tiles.size}}
}
