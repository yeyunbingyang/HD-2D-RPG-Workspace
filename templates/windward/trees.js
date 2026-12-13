import * as T from './three.module.js';

// Swatches go from cool shade to the sparse, gold edge of the canopy.
const paint = {
  bark: ['241d29','3c2930','543034','743d32','af5b36','e49148','ffd278'],
  maple:['471b2b','68212e','93202b','b52823','d8361e','f35420','ff7c25','ffb439','ffdd74'],
  willow:['4e3021','733d17','a05a12','c67a0c','ea970f','ffb919','ffce32','ffe361','fff29d'],
  pine: ['102536','103036','163e40','1c5146','25624a','42744b','788e46','c5af46','ffd669']
};
function random(seed) {
  return () => ((seed = Math.imul(1664525,seed) + 1013904223 >>> 0) / 4294967296);
}

// All coordinates in the pixel drawing are authored in a 256 x 192 field.
// Each branch is a tapering spline defined by (x,y,r) cross-sections.
function treeDrawing(kind) {
  const W=256,H=192, canvas=document.createElement('canvas');
  canvas.width=W; canvas.height=H;
  const c=canvas.getContext('2d'), image=c.createImageData(W,H), bytes=image.data;
  const pal=paint[kind].map(s=>parseInt(s,16)), bark=paint.bark.map(s=>parseInt(s,16));
  const r=random(kind==='maple'?982:kind==='pine'?44:71), rnd=(a,b)=>a+(b-a)*r();
  const color=i=>pal[Math.max(0,Math.min(8,Math.floor(i)))];
  const dot=(x,y,v)=>{
    x=Math.floor(x);y=Math.floor(y);
    if(x<0||x>=W||y<0||y>=H)return;
    const n=4*(x+y*W);bytes[n]=v>>16;bytes[n+1]=v>>8&255;bytes[n+2]=v&255;bytes[n+3]=255
  };
  function leaf(x,y,v,s=1){
    dot(x,y,v);
    if(s>1){dot(x+1,y,v);dot(x+1,y-1,v)}
    if(s>2){dot(x-1,y+1,v);dot(x,y+1,v);dot(x+2,y,v);dot(x+1,y+1,v)}
  }
  function limb(points,bright=0){
    for(let j=3;j<points.length;j+=3){
      const [x,y,w,X,Y,h]=points.slice(j-3,j+3), n=Math.ceil(Math.hypot(x-X,y-Y)*1.35);
      let f=0;
      for(let i=0;i<=n;i++){
        const u=i/n, a=x+(X-x)*u,b=y+(Y-y)*u,d=Math.max(.55,w+(h-w)*u);
        if(r()<.18)f=r()>.56?1:0;
        for(let dx=-d;dx<=d;dx++)for(let dy=-d;dy<=d;dy++){
          if(dx*dx+dy*dy>d*d)continue;
          const k=-dx/d-dy/d*.5;
          let v=k>.8?4+f:k>.6?3:k>.28?2+f:k>-.26?1:0;
          if(d<1.5)v=Math.min(v,2);
          dot(a+dx,b+dy,bark[Math.max(0,Math.min(6,v+bright))])
        }
      }
    }
  }
  // Use miniature sprays of contiguous pixels to avoid a smooth ellipse.
  function tuft(cx,cy,w,h,base){
    const rings=[];
    for(let j=0;j<19;j++){
      let a=r()*Math.PI*2, size=rnd(.22,.53),dist=Math.sqrt(r())*(1.03-.61*size);
      let x=cx+Math.cos(a)*dist*w,y=cy+Math.sin(a)*dist*h;
      rings.push([x,y,size*w,size*h*Math.max(.75,rnd(.61,1.25))])
    }
    rings.sort((a,b)=>b[1]-a[1]);
    for(const [x,y,rx,ry] of rings){
      let v=base-(y-cy)/h*1.66-(x-cx)/w*.61+rnd(-.6,.5);
      for(let k=-Math.ceil(ry);k<=Math.ceil(ry);k++){
        const w2=Math.sqrt(Math.max(0,1-k*k/(ry*ry)))*rx;
        let l=-w2+rnd(-1.5,.6),e=w2+rnd(-.6,1.5);
        for(let i=l;i<=e;i++){
          let sh= -k/ry*.85-i/rx*.32;
          dot(x+i,y+k,color(v+(sh>.49?.9:sh<-.43?-.8:0)));
        }
      }
      for(let j=0;j<rx*1.5+3;j++){
        const a=r()*6.28,u=Math.cos(a),z=Math.sin(a),q=rnd(.75,1.28);
        const t=v-u*.44-z*.93+rnd(-.4,1);
        leaf(x+u*q*rx,y+z*q*ry,color(t),rnd(.3,2.6))
      }
    }
    for(let j=0;j<w*2;j++){
      const a=r()*6.28,u=Math.cos(a),z=Math.sin(a),q=rnd(.6,1.28);
      let t=base-u*.57-z*1.95+rnd(-1,1.78);
      leaf(cx+u*q*w,cy+z*q*h,color(t),r()>.4?1:2)
    }
  }
  const roots=(width)=>{
    for(const sign of [-1,1])limb([128,175,width*.72,128+sign*6,184,width*.51,128+sign*11,188,2,128+sign*17,191,.9]);
  }
  if(kind==='maple'){
    // Two uneven sweeps, an opening between them, and a leaning leader.
    const rear=[[157,85,29,17,1.4],[87,73,39,19,2],[196,91,25,12,2.75],
      [61,83,29,17,2.2],[102,38,31,19,1.9],[148,53,34,18,2.25]];
    rear.forEach(t=>tuft(...t));
    roots(9);
    limb([128,190,9,126,181,8.7,128,168,7.7,137,149,7,133,134,6.9,122,126,6,112,102,5,116,89,4,111,80,3,117,57,2,101,27,.8]);
    limb([135,150,5.1,145,133,4.2,165,128,3.7,181,114,3,184,99,2.2,206,91,.8]);
    limb([165,128,2,169,109,1.7,154,85,.7]);
    limb([179,116,2.3,203,110,1.7,217,102,1.1,230,99,.5]);
    limb([139,138,3,148,118,2,146,92,1.4,172,68,.6]);
    limb([128,131,4.5,112,124,3.4,106,116,2.6,89,109,2.5,70,109,2,53,88,.8]);
    limb([90,110,2.6,80,99,2,76,78,.8]);
    limb([74,109,1.5,48,110,1,33,98,.5]);
    limb([114,100,3.9,100,86,3.4,95,69,2.1,71,54,.7]);
    limb([112,109,3.2,124,85,2.8,152,72,2.2,165,59,.8]);
    limb([128,150,1.4,117,145,1.3,110,135,.7]);
    limb([123,128,1.7,100,122,1,92,116,.5]);
    const canopy=[
      [46,98,24,12,3.1],[27,91,14,10,4.9],[53,84,24,13,4.6],[82,91,21,11,3.8],
      [203,102,24,11,2.7],[227,95,14,10,3.1],[209,85,23,12,4.5],
      [163,92,26,16,2.5],[129,90,20,12,3.1],[178,78,25,14,3.4],
      [76,66,27,13,2.5],[52,60,22,13,4.8],[84,55,24,16,4.2],
      [121,63,26,17,4.2],[155,57,25,12,4.4],[188,55,22,11,3.5],
      [173,43,24,12,4.4],[146,33,26,13,5.3],[72,38,23,12,5.5],
      [108,36,26,15,4.5],[106,19,24,13,5.45]
    ];
    canopy.forEach(t=>tuft(...t));
    for(const [x,y,w,h] of [[45,79,20,9],[88,46,17,9],[66,28,18,10],[111,9,24,9],[149,23,18,8],[204,76,14,8]]){
      for(let k=0;k<43;k++)leaf(x+rnd(-w,w),y+rnd(-h,h),color(rnd(5.7,8.7)),rnd(1,2.5))
    }
    for(let i=0;i<31;i++)leaf(rnd(12,239),rnd(97,170),color(rnd(3,7)),rnd(.1,2.4));
  }else if(kind==='willow'){
    roots(6);
    limb([128,190,6.1,127,166,5,120,148,4.5,123,109,4,128,94,3,128,56,1.8,123,18,.8]);
    for(let i=0;i<16;i++){
      const s=i%2?1:-1,a=149-i*4.85, x=124+rnd(-3,2),w=rnd(30,69)*(a/146)**.59;
      limb([x,a,2.5,x+w*s*.4,a-14,1.7,x+w*s*.53,a-31,1.15,x+w*s*.91,a-49,.61]);
      limb([x+w*s*.4,a-14,1.5,x+w*s*.72,a-19,1,x+w*s,a-34,.6]);
    }
    const gold=[
      [126,110,23,20,2.5],[83,118,19,11,3.6],[67,111,13,11,5.2],
      [162,117,23,15,3.1],[185,108,19,16,3.7],[145,95,16,12,3.7],
      [99,101,21,16,4.5],[79,89,20,13,4.7],[69,78,12,11,5.4],
      [124,80,27,16,3.9],[173,86,19,13,3.7],[160,70,24,17,4.6],
      [100,67,20,17,4.3],[92,52,17,15,5.8],[126,54,23,20,4],
      [155,46,19,16,4.9],[135,31,16,16,5.6],[114,36,17,13,5.5],[120,18,14,13,6],
    ];
    gold.forEach(t=>tuft(...t));
    for(let i=0;i<53;i++)leaf(rnd(46,210),rnd(83,175),color(rnd(4,8)),rnd(.1,2.2));
  }else{
    limb([127,191,4.4,129,162,4.4,125,130,3.1,128,85,2.1,128,52,1.7,128,5,1]);
    // Uneven fronds, denser at the crown and airy towards the ground.
    for(let k=0;k<17;k++){
      const y=143-8.75*k,x=127+Math.round(Math.sin(k*1.2)*2);
      for(let j=0;j<3;j++){
        let sign=j===0?-1:1,d=j===2?rnd(-.65,.65):sign*rnd(.74,1.22);
        let len=(y*.28+3.5)*d,drop=rnd(.1,.22)*y+4,w=y*.038+1.8;
        limb([x,y,1.4,x+len*.72,y+drop*.84,.92,x+len,y+drop*.92,.55],-1);
        const nc=Math.max(3,(Math.abs(len)/2)|0);
        for(let i=nc;i>=0;i--){
          let t=i/nc,a=x+len*t,b=y+drop*(1-(1-t)**2)-2.5*t;
          let h=w*rnd(.8,2.45)*(1.13-t*.4);
          let v=(j===0?2.83:j===1?1.2:1.83)+(k/16)*.86+rnd(-.71,.38);
          for(let z=0;z<h;z++){
            let f=z/h,mm=(1.1-f)*w*.78;
            let dx=a+sign*f*w*.9;
            const tone=color(v+(f<.15?1.3:f>.55?-.82:0));
            for(let u=-mm;u<=mm;u++)dot(dx+u,b+z+rnd(-1,1),tone)
          }
          if(r()>.53)leaf(a,b-1,color(v+2.65),rnd(1,2.4))
        }
      }
    }
    for(let k=0;k<14;k++)leaf(127+rnd(-.25,.25)*k,k,color(rnd(2,6)),2)
  }
  c.putImageData(image,0,0);
  return canvas;
}

function sprite(kind){
  const map=new T.CanvasTexture(treeDrawing(kind));
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=T.NearestFilter;
  map.minFilter=T.NearestMipmapLinearFilter;
  return new T.Mesh(new T.PlaneGeometry(4/3,1).translate(0,.5,0),
    new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.41}));
}

// Each tuft consists of hundreds of small tapered leaves. A soft, dappled
// core and separated leaf tips share an atlas. The central texel patch is
// opaque white for the timber, which shares the canopy's single material.
function spraysTexture(pine){
  const W=256,N=128,data=new Uint8Array(W*W*4),r=random(pine?62:9);
  for(let i=0;i<data.length;i+=4)data[i]=data[i+1]=data[i+2]=175;
  for(let cell=0;cell<4;cell++){
    const X=(cell%2)*N,Y=(cell>>1)*N;
    function dot(x,y,v){
      if(x<1||x>126||y<1||y>126)return;
      const i=((X+x)+(Y+y)*W)*4;
      data[i]=v;data[i+1]=v;data[i+2]=v;data[i+3]=255
    }
    function tip(x,y,t,h,w,v){
      const u=Math.cos(t),s=Math.sin(t);
      const n=Math.ceil(h*1.8);
      for(let i=0;i<=n;i++){
        let a=i/n,d=w*Math.sin(a*Math.PI);
        for(let j=-d;j<=d;j+=.8)
          dot(Math.round(x+h*a*u-j*s),Math.round(y+h*a*s+j*u),v)
      }
    }
    for(let j=0;j<126;j++){
      const a=r()*Math.PI*2,q=Math.sqrt(r());
      const u=Math.cos(a),v=Math.sin(a);
      const falloff=.72+.14*Math.sin(3*a+cell)+.07*Math.sin(8*a+3*cell);
      let x=64+q*u*56*falloff,y=64+q*v*50*falloff;
      const bright=74+r()*156+v*23;
      const count=pine?20:14;
      for(let i=0;i<count;i++){
        const len=pine?10+r()*9:4+r()*9;
        const phi=pine?.78*u+Math.PI*.5+(r()-.5)*1.8:a+(r()-.5)*4;
        const w=pine?.75+r():1.35+r()*2.84;
        tip(x+(r()-.5)*14,y+(r()-.5)*17,phi,len,w,Math.min(255,bright+r()*51))
      }
    }
    // A few detached warm glints break up the contours.
    for(let j=0;j<87;j++){
      const a=r()*6.283,q=Math.sqrt(r()),u=Math.cos(a),v=Math.sin(a);
      tip(64+q*u*55,64+q*v*55,a,4+r()*6,.8+r()*1.8,170+r()*85)
    }
    for(let y=57;y<71;y++)for(let x=57;x<71;x++)dot(x,y,255)
  }
  const tex=new T.DataTexture(data,W,W,T.RGBAFormat);
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;tex.needsUpdate=true;
  return tex;
}

// Branching structure and leaves for the two fine-detail stages. The sprays
// are fixed in the crown, with three-dimensional tilt and azimuth, so moving
// around a tree exposes new layers even when viewed from high overhead.
function grove(kind,stage) {
  const pine=kind==='pine',maple=kind==='maple',cin=stage===5;
  const r=random(pine?2296:maple?592:567);
  const pos=[],uv=[],rgb=[];
  const bark=paint.bark.map(x=>new T.Color('#'+x));
  const pal=paint[kind].map(x=>new T.Color('#'+x));
  const tau=2*Math.PI,co=Math.cos,si=Math.sin;
  function color(s,p=pal){
    const k=Math.max(0,Math.min(p.length-1,s)),i=Math.floor(k);
    return p[i].clone().lerp(p[Math.min(i+1,p.length-1)],k-i);
  }
  function vertex(v,c,u=.25,t=.25){
    pos.push(...v);rgb.push(c.r,c.g,c.b);uv.push(u,t)
  }
  function branch(a,b,w,h,seg=3) {
    const ax=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    const across=new T.Vector3().crossVectors(ax,new T.Vector3(0,0,1)).normalize();
    const side=new T.Vector3().crossVectors(across,ax);
    const edge=(v,d,i)=>v.map((x,j)=>x+d*(co(i*tau/seg)*across.getComponent(j)+si(i*tau/seg)*side.getComponent(j)));
    for(let i=0;i<seg;i++){
      const v=1.26-1.87*co((i+.5)*tau/seg)-.95*si((i+.5)*tau/seg);
      const dark=color(v*.91,bark),lit=color(v+.65,bark);
      const A=edge(a,w,i),B=edge(a,w,i+1),C=edge(b,h,i+1),D=edge(b,h,i);
      vertex(A,dark);vertex(B,dark);vertex(C,lit);
      vertex(A,dark);vertex(C,lit);vertex(D,lit)
    }
  }
  function spray(x,y,z,w,h,k,tilt,s,tint=1){
    const dx=w*co(k),dz=w*si(k),dy=(r()-.5)*h*.52;
    const a=-h*si(tilt)*si(k),b=h*co(tilt),c=h*si(tilt)*co(k);
    const P=(u,v)=>[x+u*dx+v*a,y+u*dy+v*b,z+u*dz+v*c];
    const A=P(-1,-1),B=P(1,-1),C=P(1,1),D=P(-1,1);
    const cell=Math.floor(r()*4),u=(cell%2)*.5,v=(cell>>1)*.5;
    const spread=cin?1.65:1.43;
    const glow=cin?1.6:1.42;
    const light=(i,j)=>color(s+j*spread-i*.44*co(k)).multiplyScalar(glow*tint);
    const ca=light(-1,-1),cb=light(1,-1),cc=light(1,1),cd=light(-1,1);
    vertex(A,ca,u,v);vertex(B,cb,u+.5,v);vertex(C,cc,u+.5,v+.5);
    vertex(A,ca,u,v);vertex(C,cc,u+.5,v+.5);vertex(D,cd,u,v+.5)
  }
  if(pine){
    branch([0,0,0],[.003,.96,0],.024,.004,6);
    for(let i=0;i<14;i++){
      const q=i/14, num=7-(i>8?1:0),len=(.254-.214*q);
      for(let j=0;j<num;j++){
        const a=tau*j/num+i*2.39, dx=co(a),dz=si(a),t=len*(.73+r()*.43);
        const y=.254+q*.72+r()*.038;
        const drop=t*(.25+r()*.35),u=t*.61;
        const tone=2.41-dx*1.15-dz*.71+q*.5;
        if(i<5)branch([0,y,0],[dx*t*.85,y-drop,dz*t*.85],.006,.002);
        spray(dx*u,y-drop*.72,dz*u,t*.93,t*.39+.022,a,r()-.5,tone-.32);
        spray(dx*u*.53,y-drop*.32,dz*u*.53,t*.67,.056,a+1.42,-1.11,tone);
        spray(dx*u*1.24,y-drop*.78,dz*u*1.24,t*.47+.01,t*.37+.026,a+1.22,.5,tone+r()*.8);
        spray(dx*u,y-drop*.44,dz*u,t*.62+.012,.039,a-.31,.29,tone+.51);
      }
    }
    for(let i=0;i<4;i++)spray(0,.96,0,.034,.074,i*.79,.1,3.24)
  }else{
    const core=[[0,0,0],[.005,.073,-.008],[.043,.202,0],[.015,.277,.012],[-.036,.419,0],[-.012,.59,.024],[-.066,.846,.012]];
    for(let j=0;j<core.length-1;j++){
      const w=[.05,.04,.035,.031,.026,.016,.006];
      const m=maple?1:.83;
      branch(core[j],core[j+1],w[j]*m,w[j+1]*m,6)
    }
    const nodes=random(359);
    function crown(x,y,z,w,h,tone){
      // Dark centers and smaller sunlit outer leaf masses.
      const a=r()*tau;
      for(let j=0;j<3;j++)
        spray(x,y,z,w*1.26,h*1.32,a+j*1.47,(j-1.5)*.83,tone-.86,.78);
      for(let j=0;j<10;j++){
        const k=a+j*2.4,q=.46+r()*.51,u=co(k)*q,v=si(k)*q;
        const elev=r()*1.45-.61;
        const t=tone+elev*1.69-u*.81-v*.49+(r()-.5)*.93;
        const X=x+u*w,Y=y+elev*h,Z=z+v*w;
        const span=w*(.59+r()*.45);
        spray(X,Y,Z,span,h*.87,k+1.43,r()-.41,t);
        spray(X,Y+h*.12,Z,span*.95,h*.79,k-.06,(j%2===0?1:-1)*1.16,t+.35)
      }
    }
    const tiers=[
      [7,maple?.465:.408,maple?.348:.213,maple?.159:.124,maple?.098:.11],
      [6,maple?.615:.56,maple?.286:.182,maple?.17:.13,maple?.122:.125],
      [5,maple?.748:.73,maple?.186:.136,maple?.147:.12,.104]
    ];
    tiers.forEach(([num,y,rad,w,h],i)=>{
      for(let j=0;j<num;j++){
        const k=j*tau/num+i*1.63,radius=rad*(.75+nodes()*.36);
        const x=radius*co(k)-i*.017,z=radius*si(k),yy=y+nodes()*.105-.048;
        const anchor=core[2+i],bend=[x*.74,yy-.105,z*.67];
        branch(anchor,bend,.017,.009);branch(bend,[x,yy,z],.009,.003);
        crown(x,yy,z,w,h,3.25+i*.77-x*2.18-z*1.46)
      }
    });
    crown(-.059,.866,.018,maple?.144:.093,.105,5.41)
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.computeBoundingBox();
  const s=1/(geo.boundingBox.max.y-geo.boundingBox.min.y);
  geo.translate(0,-geo.boundingBox.min.y,0);geo.scale(s,s,s);
  geo.computeVertexNormals();
  return new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,
    map:spraysTexture(pine),alphaTest:.42}));
}

// One static triangle batch per species, shared by every instance.
// Rings change shape and facet weights across the rendering timeline.
function solid(kind,stage){
  const pine=kind==='pine', maple=kind==='maple';
  const r=random(pine?313:maple?882:121);
  const pos=[],rgb=[], voxel=stage===1, low=stage===2;
  const pal=paint[kind].map(x=>new T.Color('#'+x)),bark=paint.bark.map(x=>new T.Color('#'+x));
  const sw=(n,p=pal)=>p[Math.max(0,Math.min(p.length-1,Math.round(n)))];
  const vertex=(a,c)=>{
    pos.push(...a);
    rgb.push(c.r,c.g,c.b)
  };
  function tri(a,b,c,v,w=v,u=v){vertex(a,v);vertex(b,w);vertex(c,u)}
  function quad(a,b,c,d,v,w=v){tri(a,b,d,v,v,w);tri(b,c,d,v,w,w)}
  function cube(x,y,z,w,h,d,v,p=pal){
    let A=[x-w,y-h,z-d],B=[x+w,y-h,z-d],C=[x+w,y-h,z+d],D=[x-w,y-h,z+d];
    let E=[x-w,y+h,z-d],F=[x+w,y+h,z-d],G=[x+w,y+h,z+d],H=[x-w,y+h,z+d];
    quad(A,D,C,B,sw(v-2,p));quad(A,B,F,E,sw(v+1,p));quad(C,D,H,G,sw(v-1,p));
    quad(D,A,E,H,sw(v,p));quad(B,C,G,F,sw(v-2,p));quad(E,F,G,H,sw(v+2,p))
  }
  function branch(a,b,t,w) {
    if(voxel){
      const n=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/.087));
      for(let j=0;j<n;j++){
        const u=(j+.5)/n;
        const q=a.map((v,i)=>v+(b[i]-v)*u);
        const size=q.map((v,i)=>Math.max(t*(1-u)+w*u,Math.abs(b[i]-a[i])/(n*2)));
        cube(...q,...size,2,bark)
      }
      return;
    }
    let n=t>.028?5:3;
    const edge=(c,d,i)=>[c[0]+Math.cos(i*6.283185/n)*d,c[1],c[2]+Math.sin(i*6.283185/n)*d];
    for(let i=0;i<n;i++){
      const v=1.5-1.45*Math.cos((i+.5)*6.28/n)-Math.sin((i+.5)*6.28/n);
      quad(edge(a,t,i),edge(a,t,i+1),edge(b,w,i+1),edge(b,w,i),sw(v,bark),sw(v+.35,bark))
    }
  }
  function cluster(x,y,z,w,h,d,v,full=true){
    if(voxel){
      const snap=q=>Math.round(q*24)/24;
      cube(snap(x),snap(y),snap(z),w,h*.75,d,v);
      if(full)cube(snap(x),snap(y)+h*.84,snap(z),w*.64,h*.44,d*.65,v+1);
      return
    }
    const top=[x-w*.1,y+h,z-d*.11], base=[x+w*.04,y-h,z+d*.14];
    const count=low?5:full?6:4;const a=[],b=[];
    for(let i=0;i<count;i++){
      const k=i*6.2831853/count+v, u=Math.cos(k),s=Math.sin(k);
      const crooked=low?1:.83+r()*.39;
      a.push([x+w*u*crooked,y-h*(.16+r()*.58),z+d*s*crooked]);
      b.push([x+w*u*.81,y+h*(.15+r()*.59),z+d*s*.81])
    }
    for(let i=0;i<count;i++){
      const j=(i+1)%count, a1=a[i],a2=a[j],b1=b[i],b2=b[j];
      const k=(i+.5)*6.2831853/count+v, u=Math.cos(k),s=Math.sin(k);
      const light=v-u*.94-s*.82+r()*.55;
      tri(base,a1,a2,sw(light-2));
      if(low)tri(a1,top,a2,sw(light+.75));
      else {
        quad(a1,a2,b2,b1,sw(light-1.2),sw(light-1.2));
        tri(b1,b2,top,sw(light+.81),sw(light+.95),sw(light+1));
      }
    }
  }

  if(pine){
    branch([0,0,0],[.008,.98,0],.028,.006);
    const layers=voxel?8:10;
    for(let j=0;j<layers;j++){
      const u=j/(layers-1), y=.137+.78*u, w=.256*(1-u)+.04;
      if(voxel){
        cube(0,y,0,w*.85,.046,w*.52,3);
        cube(0,y,0,w*.52,.046,w*.85,3);
        cube(0,y+.055,0,w*.59,.036,w*.59,4);
        continue
      }
      const peak=[0,y+.31-.225*u,0],bottom=[0,y-.03,0];
      const n=low?7:11;
      let ring=[];
      for(let i=0;i<n;i++){
        const k=i*6.2831853/n+j*2.4;
        const d=w*(low?1:i%2===0?.68+r()*.19:.94+r()*.25);
        ring.push([d*Math.cos(k),y+(.4-r())*(1-u)*.067,d*Math.sin(k)])
      }
      for(let i=0;i<n;i++){
        const k=(i+.5)*6.2831853/n+j*2.4;
        const a=ring[i],b=ring[(i+1)%n],v=2.1+u*.97-Math.cos(k)*1.58-Math.sin(k)*.8+r()*.42;
        tri(bottom,b,a,sw(v-1.6));
        tri(a,b,peak,sw(v-.5),sw(v),sw(v+(low?0:1.5)));
      }
    }
  }else{
    const a=[0,0,0],b=[.034,.228,.01],c=[-.037,.432,0],d=[-.014,.86,0];
    branch(a,b,maple?.052:.038,.035);
    branch(b,c,.038,.029);branch(c,d,.031,.013);
    const tiers=[
      [7,maple?.46:.40,maple?.37:.239,maple?.183:.147,maple?.102:.119],
      [6,maple?.627:.56,maple?.295:.196,maple?.205:.151,maple?.127:.143],
      [5,maple?.77:.735,maple?.196:.131,maple?.166:.144,.122]
    ];
    const nodes=random(879);
    tiers.forEach(([num,y,rad,w,h],layer)=>{
      for(let i=0;i<num;i++){
        const k=i*2*Math.PI/num+layer*1.63;
        const radius=rad*(.77+nodes()*.31);
        const x=radius*Math.cos(k)-layer*.017;
        const z=radius*Math.sin(k),yy=y+nodes()*.085-.034;
        const center=[x,yy,z],anchor=layer===0?b:c;
        if(layer===0&&!voxel){
          const bend=[x*.63,yy-.107,z*.59];
          branch(anchor,bend,.017,.012);branch(bend,center,.012,.005)
        }else if(layer===0||!voxel)branch(anchor,center,.013,.006);
        const sun=3.1+layer*.68-x*1.8-z*1.29;
        cluster(x,yy,z,w,h,w,sun);
      }
    });
    cluster(-.058,.867,.018,maple?.178:.122,.133,.141,5.25)
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.computeBoundingBox();
  const s=1/(geo.boundingBox.max.y-geo.boundingBox.min.y);
  geo.translate(0,-geo.boundingBox.min.y,0);geo.scale(s,s,s);
  geo.computeVertexNormals();
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  return new T.Mesh(geo,mat)
}

export function treeAssets(stage=0) {
  const get=k=>stage===0?sprite(k):stage>=4?grove(k,stage):solid(k,stage);
  return {maple:get('maple'),pine:get('pine'),willow:get('willow')};
}
