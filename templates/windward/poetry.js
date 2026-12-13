import * as T from './three.module.js';

const {sin, cos, PI, min, max, abs, sqrt, floor, exp} = Math;
const tau = 2*PI;
const fract = x => x-floor(x);
const bound = x => min(1,max(0,x));
const wrap = (x, span) => x-span*floor(x/span+.5);
const fade = (x, a, b) => { const q = bound((x-a)/(b-a)); return q*q*(3-2*q); };
function seed(n) {
  return () => (n = (Math.imul(n,1664525)+1013904223)>>>0)/4294967296;
}

// A folded blade, with the near and far halves taking different shades of light.
function falling(pink) {
  const outline = pink
    ? [[0,-1],[-.47,-.5],[-.75,.24],[-.59,.74],[-.29,.93],[0,.68],[.3,.98],[.6,.74],[.76,.18],[.46,-.53]]
    : [[0,-.5],[-.75,-.59],[-.53,-.22],[-1.06,.17],[-.55,.24],[-.74,.76],[-.25,.45],
       [0,1.15],[.22,.43],[.75,.76],[.56,.21],[1.07,.14],[.57,-.18],[.75,-.6]];
  const coords = [0,0,.19], colors = [1,.54,.56], indices = [];
  outline.forEach(([x,y], i)=>{
    coords.push(x,y,-.12*x*x+.15*y*y);
    colors.push(x<0?.88:1, x<0?.46:.98, x<0?.61:.91);
    indices.push(0, i+1, (i+1)%outline.length+1);
  });
  if (!pink) {
    const n = coords.length/3;
    coords.push(-.039,-.48,.02,.04,-.48,.02,-.1,-1.27,-.02);
    colors.push(.59,.33,.11, .69,.37,.16, .48,.12,.11);
    indices.push(n,n+1,n+2);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  const count = pink ? 178 : 67, random = seed(pink?173:2937);
  const mesh = new T.InstancedMesh(geometry,new T.MeshBasicMaterial({
    side:T.DoubleSide,vertexColors:true
  }),count);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const shape = new T.Object3D(), dye = new T.Color();
  const palette = pink ? [0xffe6f3,0xffdfcf,0xffabe5,0xffefe7] : [0xff7814,0xed461e,0xffab24,0xc72d14];
  const seeds = Array.from({length:count},(_,i)=>{
    mesh.setColorAt(i,dye.set(palette[i%4]));
    return [random()*36,random()*18,random()*38,random()*tau,.76+.67*random(),.53+.65*random()];
  });
  function animate(t, e) {
    for(let i=0;i<count;i++) {
      const [a,b,c,phase,speed,size] = seeds[i], f = phase+speed*t;
      const x=wrap(a-e.x-f*.81+sin(.81*f)*.66,36);
      const y=wrap(b-e.y-f*(pink?.56:.79)+.18*cos(1.39*f),18);
      const z=wrap(c-e.z+.45*cos(.86*f)+.13*f,38);
      const k = min(1,18-abs(x),9-abs(y),19-abs(z))*fade(x*x+y*y+z*z,3,16);
      shape.position.set(e.x+x,e.y+y,e.z+z);
      shape.rotation.set(.35+.92*sin(1.42*f),f*1.24+phase,.76*f+sin(2*f)*.47);
      shape.scale.setScalar(k*size*(pink?.062:.109));
      shape.updateMatrix();mesh.setMatrixAt(i,shape.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  return {mesh,animate};
}

// One reusable line buffer for each effect. Per-vertex alpha lets the tails
// taper off, avoiding a separate draw call per droplet or firework trail.
function ribbons(count, luminous = false) {
  const geo = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(count*6),3).setUsage(T.DynamicDrawUsage);
  const col = new T.BufferAttribute(new Float32Array(count*8),4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',pos);geo.setAttribute('color',col);
  const mat = new T.LineBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false,fog:false,
    blending:luminous?T.AdditiveBlending:T.NormalBlending
  });
  const mesh = new T.LineSegments(geo,mat);
  let n = 0;
  function vertex(x,y,z,color,alpha) {
    pos.setXYZ(n,x,y,z);
    col.setXYZW(n++,color.r,color.g,color.b,alpha);
  }
  function finish() {
    geo.setDrawRange(0,n);mesh.visible=n>0;
    pos.needsUpdate=col.needsUpdate=true;n=0;
  }
  return {mesh,vertex,finish};
}

function drizzle() {
  const random=seed(73493),count=1270,segments=16,wet=-1.425;
  const line = ribbons(count+100*segments), tint = new T.Color(0xd2f2f3);
  const circles = Array.from({length:segments+1},(_,i)=>[cos(i*tau/segments),sin(i*tau/segments)]);
  const rain = Array.from({length:count},()=>[random()*36,random()*19,random()*36,7+random()*4,.17+random()*.31,.09+random()*.17]);
  function animate(t,e) {
    for(let i=0;i<count;i++) {
      const [a,b,c,s,h,opacity]=rain[i];
      const y = e.y + wrap(b-s*t-e.y,19);
      const dx = wrap(a+(y-wet)*.165-e.x,36), dz = wrap(c-e.z,36);
      const x=e.x+dx,z=e.z+dz;
      const r2 = dx*dx+dz*dz;
      const alpha=opacity*fade(r2,1,11)*(1-fade(r2,155,316));
      if(y>wet && alpha>.002) {
        line.vertex(x,y,z,tint,alpha);
        line.vertex(x+h*.165,y+h,z,tint,.012);
      }
      if(i>=100 || e.y>22) continue;
      // Solve the time since the same drop passed the height of the river.
      const u=fract((wet-b+s*t)/19)*19/s/.96;
      if(u>=1)continue;
      const X=e.x+wrap(a-e.x,36),rad=.027+.33*sqrt(u);
      const strength=(1-u)*.55*fade(u,0,.084);
      for(let j=0;j<segments;j++){
        const k=strength*(.6+.32*sin(j*2.9+i));
        line.vertex(X+rad*circles[j][0],wet,z+rad*circles[j][1],tint,k);
        line.vertex(X+rad*circles[j+1][0],wet,z+rad*circles[j+1][1],tint,k);
      }
    }
    line.finish();
  }
  return {mesh:line.mesh,animate};
}

// Build a red-crowned crane along +X. Each longitudinal ring describes the
// cross section of a body part, including the trailing legs and curved neck.
function cranes() {
  const points=[],colors=[],index=[];
  const col = new T.Color();
  function vertex(x,y,z,color,shade=1) {
    points.push(x,y,z);col.set(color).multiplyScalar(shade);
    colors.push(col.r,col.g,col.b);return points.length/3-1;
  }
  function strip(a,b,c,d){index.push(a,b,c,c,d,a)}
  function body(rings,color,z=0,steps=6){
    const start=points.length/3;
    for(let i=0;i<rings.length;i++){
      const [x,y,h,w=h]=rings[i];
      for(let k=0;k<steps;k++){
        const a=tau*k/steps;
        vertex(x,y+h*cos(a),z+w*sin(a),color,.78+.22*cos(a));
        if(!i)continue;
        const first=start+steps*i, p=first+k, q=first+(k+1)%steps;
        strip(p-steps,p,q,q-steps);
      }
    }
  }
  const feather=0xfff9ef, dark=0x283945;
  body([[-.7,.026,.003],[-.31,.014,.127,.154],[.08,0,.163,.175],[.3,.018,.13],[.47,.045,.056]],feather,0,8);
  body([[.35,.04,.087],[.57,.025,.069],[.82,.056,.05],[1.04,.129,.052],[1.18,.153,.04]],dark);
  body([[.32,.074,.06],[.6,.061,.036],[.81,.082,.027],[1.13,.179,.033]],feather);
  body([[.99,.155,.04],[1.09,.175,.084],[1.174,.179,.071],[1.23,.174,.043]],feather);
  body([[1.013,.214,.028],[1.098,.231,.056,.067],[1.189,.209,.022]],0xed3823);
  body([[1.17,.174,.036],[1.23,.175,.034],[1.53,.128,.002]],0x63423c);
  for (const side of [-1,1]) {
    body([[-1.36+side*.033,-.087+side*.031,.003],[-1.19,-.084+side*.026,.014],[-.89,-.074+side*.012,.014],[-.24,-.062,.021]],dark,side*.045,4);
    body([[1.04,.17,.006],[1.11,.171,.024],[1.18,.174,.011]],dark,side*.071,4);
  }
  const wingStart=points.length/3;
  for(const s of [-1,1]){
    const joints=[
      // Span, leading edge, trailing edge, camber
      [.11,.25,-.36,.033],[.38,.22,-.48,.085],[.75,.27,-.44,.091],
      [1.05,.32,-.33,.063],[1.24,.21,-.21,.019],[1.44,.05,-.11,-.041]
    ];
    let last;
    for(const [span,front,back,camber] of joints){
      const p=vertex(front,camber,s*span,feather);
      vertex(front*.49+back*.51,camber+.033,s*span,feather,.95);
      vertex(back,camber-.048,s*span,0xc4d8dc,.98);
      if(last!==undefined)for(let i=0;i<2;i++)strip(last+i,p+i,p+i+1,last+i+1);
      last=p;
    }
    for(let i=0;i<13;i++) {
      const u=i/12, span=.22+u*1.11, x=-.24+.402*u**3;
      const delta=.13+.33*u**3;
      const p=vertex(x,.047-u*.106,span*s,dark);
      vertex(x-.21,-.039,(span+.11+u**4*.16)*s,dark);
      vertex(x-.368+.131*u,-.107,(span+delta)*s,dark,.84);
      vertex(x-.383+.123*u,-.121,(span+delta-.056)*s,dark,.76);
      vertex(x-.17,-.046,(span-.11)*s,dark);
      strip(p,p+1,p+2,p+3);index.push(p,p+3,p+4);
    }
  }
  const count=3, single=points.length/3;
  const geo=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(points.length*count),3).setUsage(T.DynamicDrawUsage);
  const ix=[],rgb=[];
  for(let i=0;i<count;i++){ix.push(...index.map(k=>k+i*single));rgb.push(...colors)}
  geo.setIndex(ix);geo.setAttribute('position',pos);geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  function animate(t,e,style){
    mesh.material.color.set(style===4?0x203638:0xffffff);
    const progress=fract(.414+t*.0405);
    const origin=progress*84-42, dim=bound(min(progress,1-progress)*9);
    for(let i=0;i<count;i++){
      const f=t*3.61+2*i;
      const x=origin-4.62*i, z=-13.9-.118*x-(i===1?5.8:i*1.31);
      const y=12+.39*sin(t*.94+i)-.073*x+.112*sin(f)+(i===1?2.42:i*.4);
      const energy=.19+.72*fade(cos(.88*t+2.06*i),-.42,.67);
      const beat=.15+energy*.68*sin(f);
      const bend=-.11+energy*.54*sin(f-.97);
      const bank=.2*sin(.74*t+1.21*i)-.19;
      const size=dim*(i? .925:1.14);
      for(let j=0;j<single;j++){
        const k=j*3, a=points[k];
        let b=points[k+1], c=points[k+2];
        if(j>=wingStart) {
          // Upper wing leads the downstroke. Primaries flex, then follow.
          const side=c<0?-1:1,span=abs(c)-.1;
          const inner=min(span,.71), outer=max(0,span-.71), angle=beat+bank*side;
          b+=inner*sin(angle)+outer*sin(angle+bend);
          c=side*(.1+inner*cos(angle)+outer*cos(angle+bend));
        }
        pos.setXYZ(i*single+j,x+size*(a*.993+c*.118),y+size*b,z+size*(c*.993-a*.118));
      }
    }
    pos.needsUpdate=true;
  }
  return {mesh,animate};
}

function festival(){
  const root=new T.Group(), random=seed(4143);
  const burst=ribbons(3*76*6,true);root.add(burst.mesh);
  const embers=Array.from({length:162},()=>[random()*32,random()*18,random()*33,random()*tau,.33+random()*.46]);
  const geo=new T.BufferGeometry(), pos=new T.BufferAttribute(new Float32Array(embers.length*3),3);
  const col=new T.BufferAttribute(new Float32Array(embers.length*4),4);
  geo.setAttribute('position',pos);geo.setAttribute('color',col);
  const sparks=new T.Points(geo,new T.PointsMaterial({
    vertexColors:true,color:0xffd781,size:.089,transparent:true,fog:false,
    depthWrite:false,blending:T.AdditiveBlending
  }));
  sparks.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float d=length(gl_PointCoord-.5);
      diffuseColor.a*=exp(-17.*d*d);
    `);
  };
  root.add(sparks);
  const tints=[0xffc167,0xff925e,0xffd783,0xff7392,0xffdf96,0xffb070].map(x=>new T.Color(x));
  const stars=Array.from({length:76},(_,i)=>{
    const a=i*2.39996, h=(i/75-.5)*1.93, r=sqrt(1-h*h), v=.67+.47*random();
    return [v*r*sin(a),v*h,v*r*cos(a),random(),random()];
  });
  const origins=[[17,25.4,-54,1.14,6.96],[-26,23.6,-55,10.83,5.49],[.38,23.8,-50,6.03,5.14]];
  function animate(t,e){
    for(let i=0;i<embers.length;i++){
      const [a,b,c,p,s]=embers[i], f=t*s+p;
      const x=wrap(a-e.x+.32*sin(f*1.3)-t*.21,32);
      const y=wrap(b-e.y+f,18),z=wrap(c-e.z+.28*sin(.9*f),33);
      const k=min(1,16-abs(x),9-abs(y),16.5-abs(z))*fade(x*x+y*y+z*z,4,15);
      pos.setXYZ(i,e.x+x,e.y+y,e.z+z);
      col.setXYZW(i,1,.61+.29*sin(f),.36,k*(.48+.3*sin(t*1.79+p)));
    }
    pos.needsUpdate=col.needsUpdate=true;
    for(let i=0;i<origins.length;i++){
      const [x,y,z,offset,rad]=origins[i];
      const u=(t+offset)%14.6;
      if(u>4.2)continue;
      for(const [a,b,c,phase,glow] of stars){
        const age=u-.22*phase;
        const life=fade(age,0,.4)*(1-fade(age,1.43+phase,3.3+phase*.59));
        if(life<.01) continue;
        const color=tints[i*2+(glow>.58?1:0)];
        const strength=life*(.57+.33*glow+.071*sin(phase*20+t*4.5));
        for(let n=0;n<6;n++){
          for(let j=0;j<=1;j++){
            const f=(n+j)/6, v=max(0,age-f*.34);
            const radius=rad*(1-exp(-1.55*v));
            const alpha=strength*(1-f)*(n===0?1:.73);
            burst.vertex(x+a*radius-.23*v,y+b*radius-.62*v*v,z+c*radius,color,alpha);
          }
        }
      }
    }
    burst.finish();
  }
  return {mesh:root,animate};
}

export function poetry(scene){
  const all = [falling(false),drizzle(),falling(true),cranes(),festival()];
  for(const {mesh} of all) {
    mesh.visible=false;mesh.traverse(o=>{o.frustumCulled=false});
    scene.add(mesh);
  }
  const groups=[[0],[1],[2,3],[4],[3]];
  return function tick(t,camera,style,level){
    const active=level===5 ? groups[style] : null;
    for(let i=0;i<all.length;i++){
      const effect=all[i];
      effect.mesh.visible=!!active?.includes(i);
      if(effect.mesh.visible)effect.animate(t,camera.position,style);
    }
  };
}
