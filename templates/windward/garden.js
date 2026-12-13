import * as T from './three.module.js';

// Both plants are built directly into a single unlit vertex-colour mesh.
// The botanical strokes stay legible against the sun and under the canopy.
const {cos,sin,PI}=Math, tau=2*PI;
const p=(x,y,z)=>[x,y,z];
const mul=(a,t)=>a.map(x=>x*t);
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const radial=(a,d,y=0)=>[d*cos(a),y,d*sin(a)];
const h=(v)=>new T.Color(v);
const tone=(v,k)=>v.clone().multiplyScalar(k);
const mix=(a,b,t)=>a.clone().lerp(b,t);
const random=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);

function batch(){
  const pts=[],colors=[];
  function vertex(x,c){pts.push(...x);colors.push(c.r,c.g,c.b)}
  function tri(a,b,c,x,y=x,z=x){vertex(a,x);vertex(b,y);vertex(c,z)}
  function quad(a,b,c,d,x,y=x,z=x,w=x){tri(a,b,c,x,y,z);tri(a,c,d,x,z,w)}
  // Narrow strokes are ruled ribbons, broader stalks have round profiles.
  function stroke(a,b,w,t,x,y=x){
    const dir=sub(b,a);
    const n=Math.hypot(dir[0],dir[1])||1;
    const v=[-dir[1]/n,dir[0]/n,.27];
    quad(add(a,mul(v,w)),add(b,mul(v,t)),sub(b,mul(v,t)),sub(a,mul(v,w)),x,y,y,x)
  }
  function pole(a,b,w,t,color,lit,steps=6){
    const point=(o,d,i)=>add(o,radial(tau*i/steps,d));
    const side=i=>mix(color,lit,Math.pow(Math.max(0,-cos(i*tau/steps+.64)),3));
    for(let i=0;i<steps;i++){
      const lo=side(i),hi=side(i+1);
      quad(point(a,w,i),point(a,w,i+1),point(b,t,i+1),point(b,t,i),lo,hi,hi,lo)
    }
  }
  function done(name){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.computeBoundingBox();
    const group=new T.Group();
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
    group.name=name;group.add(mesh);
    group.userData.animate=function(time){
      const base=(group.position.x+group.position.z)*.81;
      if(name==='bamboo'){
        mesh.rotation.z=.009*sin(time*1.27+base)+.002*sin(time*3.17);
        mesh.rotation.x=.005*cos(time*.99+base)
      }else{
        mesh.position.y=.008*sin(time*1.58+base);
        mesh.rotation.z=.007*sin(time*.87+base);
        mesh.rotation.x=.009*cos(time*1.12+base);
      }
    };
    return group
  }
  return {tri,quad,stroke,pole,done};
}

export function bamboo(stage=0){
  const {tri,quad,stroke,pole,done}=batch(),r=random(1769);
  const fine=stage>=4;
  const ink=h('#0e302b'),shadow=h('#12382f'),jade=h('#247134');
  const light=h('#97b248'),yellow=h('#dfa94b');
  const joints=h('#416632'),edge=h('#87a84d');
  function blade(origin,angle,length,width,azimuth,c){
    const x=cos(angle),y=sin(angle),z=azimuth;
    const center=t=>add(origin,[t*length*x,length*(y*t-.51*t*t),t*length*z]);
    const side=p(-y*width,x*width,width*(r()-.5));
    const mid=center(.38),left=add(mid,side),right=sub(mid,side),end=center(1);
    const glint=tone(c,1.5);
    const foot=mix(c,ink,.43);
    tri(origin,left,mid,foot,c,glint);
    tri(origin,mid,right,foot,glint,c);
    if(fine){
      const L=add(center(.69),mul(side,.61)),R=sub(center(.69),mul(side,.61));
      quad(left,L,R,right,c,glint,c,c);
      tri(L,end,R,glint,tone(c,1.32),c)
    }else tri(left,end,right,c,glint,c)
  }
  function fan(a,sign,size,depth,value){
    const rise=(.21+.53*r())*size;
    const axis=t=>add(a,[t*sign*size,rise*t+.123*size*sin(t*PI),t*depth]);
    let from=a;
    const dark=tone(shadow,value);
    for(let j=1;j<=4;j++){
      const to=axis(j*.25);
      stroke(from,to,.009-.0016*j,.007-.0014*j,dark,tone(dark,1.7));
      from=to;
      if(j===1)continue;
      const direction=j%2?1:-1;
      const spur=add(to,[sign*(.12+r()*.12)*size, (.21*direction+r()*.07)*size, .34*(r()-.5)]);
      stroke(to,spur,.005,.002,dark);
      for(let n=0;n<3;n++){
        const theta=(n-1)*.71+.32*direction+(r()-.5)*.4;
        const stem=add(to,mul(sub(spur,to),.65+n*.16));
        let c=mix(ink,jade,.18+r()*.68);
        c=mix(c,light,(r()**3)*.34);
        blade(stem,sign>0?theta:PI-theta,(.24+r()*.42)*size+.127,.023+.022*r(),(r()-.5)*1.5,tone(c,value))
      }
    }
  }
  // Staggering and the slight outward bend give negative space to the leaves.
  const shoots=[
    [-.40,-.27,5.72,-.62,.075],[.47,-.35,5.14,.60,.068],
    [.24,-.12,6.61,.27,.087],[-.25,.11,6.91,.22,.087],
    [-.18,.33,4.86,-.49,.065],[.37,.42,3.77,.64,.048]
  ];
  for(const [x,z,H,lean,width] of shoots){
    const jointsCount=Math.round(H/.64)+1;
    const twist=r()*.42-.21;
    const at=t=>[x+lean*(t*.56+t*t*.44),t*H,z+twist*t];
    const base=tone(ink,.66+r()*.38),lit=mix(light,jade,r()*.4);
    for(let j=0;j<jointsCount;j++){
      const t=j/jointsCount,u=(j+1)/jointsCount;
      const w=width*(1-.81*t*t);
      const a=at(t),b=at(u);
      const shade=mix(base,jade,.33*t),sun=mix(lit,light,t*.51);
      pole(a,b,w,w*.92,shade,sun);
      if(j>0) {
        pole(add(a,p(0,-.025,0)),a,w*1.08,w*1.12,shadow,joints);
        pole(a,add(a,p(0,.024,0)),w*1.12,w*1.04,joints,edge);
        if(fine)stroke(add(a,p(-w*.68,.03,w*.8)),add(b,p(-w*.62,-.03,w*.75)),.004,.001,edge,joints);
        const sign=r()>.5?1:-1;
        if(j>1&&r()>.3)fan(a,sign,(.38+r()*.43)*(1-.36*t),.61*(r()-.5),.47+r()*.88+t*.35);
        if(j>4&&r()>.55)fan(a,-sign,.4+r()*.24,r()-.5,.62+r()*.97);
        if(j<4){
          const sheath=add(a,p(w*.42,.025,w));
          tri(sheath,add(sheath,p(-w,.01,0)),add(sheath,p(-w*.19,.142,.02)),shade,joints,yellow)
        }
      }
    }
    fan(at(.956),lean<0?-1:1,.35,.08,1.34)
  }
  const group=done('bamboo');
  const geo=group.children[0].geometry;
  const bound=geo.boundingBox;
  const sx=1.61/Math.max(bound.max.x,-bound.min.x);
  geo.scale(sx,7/bound.max.y,sx);
  return group
}

export function lotus(stage=0){
  const {tri,quad,pole,done}=batch(),r=random(104);
  const fine=stage>=3,sections=stage===2?12:fine?26:18;
  const deep=h('#123f3c'),leaf=h('#45883d'),stem=h('#347347'),rim=h('#c8d646');
  const pink=h('#ed427d'),tip=h('#fa7e9f'),silk=h('#fff6e6'),warm=h('#ffd172');
  function pad(x,z,w,y){
    const a=r()*tau,c=p(x,y,z);
    const value=.53+r()*.5;
    const inside=tone(mix(deep,leaf,r()*.7),value),outer=tone(mix(leaf,rim,r()*.43),value);
    const vertex=(t,s)=>{
      const angle=a+t*(tau-.31);
      const d=s*w*(1+.053*sin(angle*6+z)+.024*sin(t*35));
      return add(c,radial(angle,d,s*(.025+.015*cos(angle*4+z)-.039*cos(angle))))
    };
    for(let j=0;j<sections;j++){
      const A=vertex(j/sections,1),B=vertex((j+1)/sections,1);
      const light=.85+r()*.31-.25*cos(a+j/sections*tau);
      const edge=tone(outer,light);
      const near=vertex(j/sections,.31),far=vertex((j+1)/sections,.31);
      tri(c,near,far,mix(rim,inside,.74),inside,inside);
      quad(near,far,B,A,inside,inside,edge,edge);
      if(fine&&j%2===0){
        const X=add(c,p(0,.002,0));
        tri(X,add(A,p(0,.002,0)),add(add(A,mul(sub(B,A),.078)),p(0,.002,0)),rim,edge,rim)
      }
    }
  }
  const pads=[
    [-1.01,-.12,.213,.04],[-.71,-.42,.32,.05],[-.31,-.48,.185,.03],
    [.12,-.43,.29,.035],[.46,-.39,.167,.09],[.75,-.26,.282,.035],
    [1.04,.15,.166,.035],[.69,.21,.243,.055],[.47,.5,.164,.038],
    [.21,.13,.304,.055],[-.09,.482,.234,.049],[-.48,.315,.308,.052],
    [-.84,.31,.118,.048],[-.52,-.065,.211,.067],[-.06,-.032,.202,.10]
  ];
  for(const item of pads)pad(...item);
  function blossom(x,z,y,size,open){
    const c=p(x,y,z);
    pole(p(x+.058,-.04,z+.026),c,.011,.008,deep,rim,5);
    const tiers=open?3:1;
    for(let j=0;j<tiers;j++){
      const theta=r()*tau, N=open?9-2*j:6;
      for(let i=0;i<N;i++){
        const a=theta+i*tau/N,axis=radial(a,1),side=radial(a+PI*.5,1);
        const reach=size*(open?1-.27*j:.22)*(.93+r()*.16);
        const rise=size*(open?.42+j*.33:1.24)*(.88+r()*.24);
        const width=size*(open?.359-.045*j:.19);
        const tilt=r()*.16-.08;
        const shade=.78+.23*(1-cos(a))+.06*r();
        const bottom=tone(mix(pink,silk,.23+j*.14),shade);
        const middle=tone(mix(silk,tip,.16+.10*(1-cos(a))),shade);
        const light=tone(silk,shade);
        const endColor=tone(mix(tip,pink,.48),shade);
        const point=(u,v)=>add(c,add(mul(axis,reach*u+(.14*size+.029)*sin(PI*u*.91)),add(mul(side,width*v),p(0,rise*(.76*u*u+.24*u)+width*(.16*Math.abs(v)+tilt*v),0))));
        const L=point(.56,-1),R=point(.56,1),M=point(.55,0),T=point(1,0);
        tri(c,L,M,bottom,middle,light);
        tri(c,M,R,bottom,light,middle);
        const U=point(.84,-.59),V=point(.84,.59);
        tri(M,L,U,light,middle,tip);tri(M,V,R,light,tip,middle);
        tri(M,U,T,light,middle,endColor);tri(M,T,V,light,endColor,middle)
      }
    }
    if(open){
      const top=add(c,p(0,size*.48,0));
      pole(c,top,size*.12,size*.216,leaf,warm,7);
      for(let i=0;i<12;i++){
        const a=tau*i/12;
        tri(top,add(top,radial(a,size*.22)),add(top,radial(a+tau/12,size*.22)),warm,rim,warm);
        const q=add(c,radial(a,size*.38,size*(.45+.21*r())));
        tri(add(top,radial(a,size*.17)),add(q,p(-.009,0,0)),add(q,p(.009,0,0)),rim,warm,warm)
      }
    }
  }
  blossom(-.32,.035,.325,.235,true);
  blossom(.39,-.204,.235,.19,true);
  blossom(.637,.116,.34,.101,false);
  blossom(-.798,-.212,.195,.132,true);
  blossom(-.722,.246,.26,.078,false);
  return done('lotus')
}
