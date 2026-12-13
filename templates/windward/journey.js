import * as T from './three.module.js';

const route=[
 [ .3,3.25,16.8, -.4,1.32,-10],
 [ .53,2.32,8.9, 1.15,1.22,-10],
 [-4.35,2.4,1.28, 2.85,2.87,-8.65],
 [-3.28,11.55,-7.4, -9.8,9.04,-27],
 [-12.1,6.7,6.3, 3,1.44,-13],
 [ .3,3.25,16.8, -.4,1.32,-10]
];
function curve(k){return new T.CatmullRomCurve3(route.map(a=>new T.Vector3(...a.slice(k,k+3))),false,'catmullrom',.38)}
const path=curve(0),look=curve(3),target=new T.Vector3();
export function shot(cam,p){
  p=Math.min(1,Math.max(0,p/5));path.getPoint(p,cam.position);look.getPoint(p,target);
  cam.position.y+=2.04*Math.exp(-(((p*5-1.53)/.26)**2))+4.84*Math.exp(-(((p*5-4.39)/.248)**2));
  // Return along the river before pulling back through the opening in the maples.
  const bend=2.94*Math.sin(Math.PI*Math.max(0,p*5-4))**2;
  cam.position.x+=bend;cam.position.z-=.84*bend;
  cam.lookAt(target)
}
export const vistas=[
 ['bridge','桥头',.3,3.25,16.8,-.4,1.32,-10],
 ['lotus','荷塘',-5.48,-.34,5.64,-5.36,-.84,3.48],
 ['boat','乌篷',-4.98,.86,3.98,-8.9,-.54,-2.72],
 ['inn','客栈',4.76,4.6,-5.3,9.8,5.3,-19.6],
 ['peak','云端',-20.14,16.3,9.9,1.5,3.27,-19.3]
];
export function lookout(camera,index){
 const [,,x,y,z,a,b,c]=vistas[index];
 camera.position.set(x,y,z);camera.lookAt(a,b,c)
}
export function weather(scene){
  const num=470,buf=new Float32Array(num*3),color=new Float32Array(num*3),points=new T.BufferGeometry();
  const a=new T.BufferAttribute(buf,3);
  for(let i=0;i<num;i++){
    const c=new T.Color([0xffec94,0xf58122,0xffbf55,0xffecb4,0xe65019][i%5]);
    color.set(c.toArray(),i*3)
  }
  points.setAttribute('position',a);points.setAttribute('color',new T.BufferAttribute(color,3));
  const motes=new T.Points(points,new T.PointsMaterial({vertexColors:true,size:.096,transparent:true,opacity:.88,depthWrite:false}));
  motes.material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n if (-mvPosition.z < 1.9) gl_Position.z=gl_Position.w*2.;')
  };
  motes.frustumCulled=false;scene.add(motes);
  const flight=new T.BufferGeometry(),b=new Float32Array(8*18),attr=new T.BufferAttribute(b,3);
  flight.setAttribute('position',attr);
  const birds=new T.Mesh(flight,new T.MeshBasicMaterial({color:0x23303c,side:T.DoubleSide,fog:false}));
  birds.frustumCulled=false;scene.add(birds);
  const rays=new T.Group();scene.add(rays);
  let cloud=document.createElement('canvas');cloud.width=128;cloud.height=128;const brush=cloud.getContext('2d'),q=brush.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'#ffeca7dc');q.addColorStop(.28,'#ffc17080');q.addColorStop(1,'#ffd37700');brush.fillStyle=q;brush.fillRect(0,0,128,128);
  const map=new T.CanvasTexture(cloud);
  for(let i=0;i<10;i++){
    const fog=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.12,fog:false}));
    fog.scale.set(43,(i%4)*1.7+4,1);rays.add(fog)
  }
  const lanterns=new T.Group();scene.add(lanterns);
  const shell=new T.CylinderGeometry(.27,.19,.68,6,4),dye=[];
  for(let i=0;i<shell.attributes.position.count;i++){
    const h=shell.attributes.position.getY(i);
    const col=new T.Color(h>.1?0xef4c1b:h<-.26?0xff8a20:0xffc242);
    dye.push(col.r,col.g,col.b)
  }
  shell.setAttribute('color',new T.Float32BufferAttribute(dye,3));
  const lamp=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false});
  const halo=new T.SpriteMaterial({map,transparent:true,opacity:.7,depthWrite:false,blending:T.AdditiveBlending,fog:false});
  for(let i=0;i<31;i++){
    const core=new T.Mesh(shell,lamp),glow=new T.Sprite(halo);
    glow.scale.set(1.91,1.91,1);core.add(glow);lanterns.add(core)
  }
  return function tick(t,camera,stage,level,style=0){
    lanterns.visible=level>=5&&(style===3||stage===5&&style===0);
    if(lanterns.visible){
      lanterns.children.forEach((o,i)=>{
        let u=(t*.017+i*.729)%1;
        o.position.set((i*12.76)%48-25+Math.sin(2.7*i+t*.34)*.81,1.8+u*21,-12-(i*7.31)%27);
        o.rotation.z=.17*Math.sin(t*.9+i);o.scale.setScalar((.57+.4*Math.sin(i*.331))*Math.min(1,u*7,(1-u)*8))
      })
    }
  
    rays.visible=level>=5&&style!==3;birds.visible=motes.visible=level>=5&&style===0;
    if(level<5)return;
    const e=camera.position;
    for(let i=0;i<num;i++){
      let x=((i*15.918-t*.8)%46+46)%46-23,y=19-((i*1.945+t*.46)%24),z=(i*23.713)%39-20;
      buf[3*i]=x+Math.sin(i+t*1.3)*.45;
      buf[3*i+1]=y+Math.cos(i*.05+t*1.9)*.12;buf[3*i+2]=z+Math.sin(t+i*.3)*.5;
    }
    motes.position.set(Math.round(e.x/24)*24,Math.round(e.y/15)*15,Math.round((e.z-8)/18)*18);a.needsUpdate=true;
    for(let i=0;i<8;i++){
      const x=((t*.063+2.72)%8-4)*17-1.27*i,y=16.7+i*.95+Math.cos(t*.61+i)*1.5,z=-58-i*3.82;
      let w=.62+i*.027,v=.3*Math.sin(t*4+i);
      b.set([x,y,z,x-w,y+v,z+.21,x-.39*w,y+.24,z+.16, x,y,z,x+w,y+v,z-.3,x+.4*w,y+.22,z-.16],i*18)
    }
    birds.position.copy(e);attr.needsUpdate=true;
    rays.children.forEach((sp,i)=>{
      sp.position.set(e.x+Math.sin(i*4.17)*42+Math.sin(t*.09+i)*4,3+Math.cos(i*1.5)*3,e.z-40+Math.sin(i*3.32)*21);
      sp.material.opacity=stage===5?.19:stage===4?.18:stage===3?.16:.034;
    });
  }
}
