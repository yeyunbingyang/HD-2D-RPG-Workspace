import * as T from './three.module.js';

// Local dimensions are metres. A small triangle builder keeps even the
// individual eave tiles, lantern ribs and mortises in one opaque draw call.
export function building(kind,stage=0) {
  const root = new T.Group(), xyz=[], rgb=[], uv=[], xyzt=[];
  root.name=kind;
  const voxel=stage===1, low=stage===2, detail=!voxel&&!low, fine=stage>=4;
  const {PI,cos,sin,pow,abs}=Math;
  let seed=521,tex,tx;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const colors=new Map();
  const color=c=>{
    if(typeof c!=='number')return c;
    if(!colors.has(c))colors.set(c,new T.Color(c));
    return colors.get(c);
  };
  const tint=(c,f)=>color(c).clone().multiplyScalar(f);
  const cedar=0x692d23, red=0xa23d25, dark=0x321922, ink=0x211a24,
        cream=0xf7bf77, gold=0xec9a47, gilt=0xffd882, stone=0x78615e;
  let a=1,b=0;
  function turn(side){
    a=[1,0,-1,0][side];b=[0,1,0,-1][side];
  }
  function point(arr,[x,y,z]){arr.push(x*a+z*b,y,z*a-x*b)}
  function tri(A,B,C,c,d=c,e=c){
    point(xyz,A);point(xyz,B);point(xyz,C);
    for(let tint of [c,d,e]){
      const col=color(tint);rgb.push(col.r,col.g,col.b);
    }
  }
  function quad(A,B,C,D,c,d=c,e=c,f=d){
    tri(A,B,C,c,d,f);tri(A,C,D,c,f,e);
  }
  // Winding matches a front elevation, with positive z facing the viewer.
  function box(x,y,z,w,h,d,c,top){
    const l=x-w/2,r=x+w/2,k=y-h/2,j=y+h/2,f=z+d/2,v=z-d/2;
    const A=[l,k,f],B=[r,k,f],C=[r,j,f],D=[l,j,f],E=[l,k,v],F=[r,k,v],G=[r,j,v],H=[l,j,v];
    const front=a+b<0, left=a-b>0;
    const lit=tint(c,1.18),shade=tint(c,.58),under=tint(c,.38);
    const base=detail&&h>.32?.67:1;
    const side=(A,B,C,D,col)=>quad(A,B,C,D,base===1?col:tint(col,base),col);
    side(A,B,C,D,front?lit:c);
    side(F,E,H,G,front?shade:lit);
    side(E,A,D,H,left?lit:shade);
    side(B,F,G,C,left?shade:lit);
    quad(D,C,G,H,top||tint(c,1.78));
    quad(E,F,B,A,under);
  }
  function beam(A,B,w,c,top){
    const [x,y,z]=A,[i,j,k]=B,dx=i-x,dz=k-z;
    const inv=w*.5/(Math.hypot(dx,dz)||1),u=dz*inv,v=-dx*inv;
    const pt=([X,Y,Z],s,t)=>[X+s*u,Y+t*w*.5,Z+s*v];
    quad(pt(A,-1,1),pt(B,-1,1),pt(B,1,1),pt(A,1,1),top||tint(c,1.75));
    for(let s of [-1,1])quad(pt(A,s,-1),pt(B,s,-1),pt(B,s,1),pt(A,s,1),s<0?c:tint(c,.62));
    quad(pt(A,-1,-1),pt(B,-1,-1),pt(B,1,-1),pt(A,1,-1),tint(c,.44));
  }
  function lathe(x,y,z,profile,n,phase=0){
    for(let i=0;i<n;i++){
      let t0=i*2*PI/n+phase,t1=(i+1)*2*PI/n+phase;
      let shade=.74-.48*(sin(t0)+cos(t0));
      for(let k=1;k<profile.length;k++){
        const [r,h,col]=profile[k-1],[s,j,next]=profile[k];
        const A=t=>[x+cos(t)*r,y+h,z+sin(t)*r], B=t=>[x+cos(t)*s,y+j,z+sin(t)*s];
        if(r===0&&s===0)continue;
        quad(A(t0),A(t1),B(t1),B(t0),tint(col,shade),tint(next,shade));
      }
    }
  }
  function diamond(x,y,z,w,h,c){
    quad([x,y+h,z],[x+w,y,z],[x,y-h,z],[x-w,y,z],c);
  }
  function textured(A,B,C,D,u0=0,v0=0,u1=1,v1=1){
    for(let p of [A,B,C,A,C,D])point(xyzt,p);
    uv.push(u0,v0,u1,v0,u1,v1,u0,v0,u1,v1,u0,v1);
  }
  function atlas(w,h){
    if(typeof document==='undefined')return;
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    tx=canvas.getContext('2d');tex=new T.CanvasTexture(canvas);
    tex.colorSpace=T.SRGBColorSpace;
    tex.magFilter=stage<2?T.NearestFilter:T.LinearFilter;
    tex.anisotropy=4;
  }
  let lightmap;
  function glow(x,y,z,r,amount){
    if(typeof document==='undefined'||!detail)return;
    if(!lightmap){
      const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
      const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);
      g.addColorStop(0,'rgba(255,179,87,1)');g.addColorStop(.25,'rgba(255,112,50,.48)');
      g.addColorStop(.5,'rgba(255,103,22,.14)');g.addColorStop(1,'rgba(255,72,21,0)');
      ctx.fillStyle=g;ctx.fillRect(0,0,96,96);lightmap=new T.CanvasTexture(canvas);lightmap.colorSpace=T.SRGBColorSpace;
    }
    const bulb=new T.Sprite(new T.SpriteMaterial({map:lightmap,opacity:amount,blending:T.AdditiveBlending,depthWrite:false}));
    bulb.position.set(x*a+z*b,y,z*a-x*b);bulb.scale.set(r,r,1);root.add(bulb);
  }
  function lantern(x,y,z,s){
    const n=voxel?4:low?6:12;
    let rings=voxel?[[.3,-.38,0xe32614],[.3,.38,0xff5420]]:
      [[.13,-.38,0x8c1914],[.285,-.29,0xf11e0b],[.34,0,0xff8b29],[.29,.29,0xff280c],[.13,.38,0xa8150f]];
    for(let i=0;i<n;i++){
      const start=(i+.5)*PI*2/n,end=(i+1.5)*PI*2/n;
      function V(t,k){return [x+cos(t)*rings[k][0]*s,y+rings[k][1]*s,z+sin(t)*rings[k][0]*s]}
      for(let k=1;k<rings.length;k++){
        quad(V(start,k-1),V(end,k-1),V(end,k),V(start,k),rings[k-1][2],rings[k][2]);
        if(detail){
          const R=(t,j)=>[x+cos(t)*(rings[j][0]+.002)*s,y+rings[j][1]*s,z+sin(t)*(rings[j][0]+.002)*s];
          quad(R(start,k-1),R(start+.043,k-1),R(start+.043,k),R(start,k),0xba2014);
        }
      }
    }
    for(let sign of [-1,1]){
      box(x,y+sign*.395*s,z,.31*s,.11*s,.31*s,ink);
      box(x,y+sign*.355*s,z,.34*s,.031*s,.34*s,gold,gilt);
    }
    box(x,y-.55*s,z,.021*s,.23*s,.021*s,0x9b3218);
    box(x,y-.59*s,z,.08*s,.08*s,.08*s,gold);
    box(x,y-.757*s,z,.068*s,.24*s,.068*s,0xe12112);
    if(detail){
      for(let k of [-1,1])beam([x,y-.62*s,z],[x+k*.054*s,y-.888*s,z],s*.025,0xf94619);
      glow(x,y,z,2.4*s,fine?.61:.40);
    }
  }
  // Planks carry their own hand-drawn grain, nail highlights and contact
  // shading. The shadow follows the same projected direction as the sunset.
  function timber(){
    const W=stage<2?192:512,H=W*4;
    atlas(W,H);
    if(!tx)return;
    tx.scale(W/4.6,H/20);
    tx.fillStyle='#37222a';tx.fillRect(0,0,4.6,20);
    for(let i=0;i<50;i++){
      const y=i*.4,h=.389;
      tx.fillStyle=['#a86238','#a45a32','#995131','#b46b3a','#925032'][Math.floor(rand()*5)];
      tx.fillRect(0,y,4.6,h);
      tx.fillStyle='#ffd995a1';tx.fillRect(0,y,4.6,.023);
      tx.fillStyle='#50232b73';tx.fillRect(0,y+h-.03,4.6,.031);
      if(detail){
        const x=rand()*4.1+.25,cy=y+.19+rand()*.07;
        for(let j=0;j<40;j++){
          const xx=rand()*5.3-.85,t=y+rand()*.35+.028;
          tx.fillStyle=rand()<.47?'#50263337':'#ffd4773b';tx.fillRect(xx,t,rand()*.92+.04,.009+rand()*.012);
        }
        tx.strokeStyle='#6d302b9a';tx.lineWidth=.013;
        for(let k=0;k<3;k++){
          tx.beginPath();tx.ellipse(x,cy,.045+.047*k,.008+.016*k,0,0,PI*2);tx.stroke();
        }
        for(let xx of [.61,4]){
          tx.fillStyle='#332026';tx.fillRect(xx,y+.18,.04,.05);
          tx.fillStyle='#ecc383';tx.fillRect(xx-.01,y+.17,.03,.02);
        }
      }
    }
    const light=tx.createLinearGradient(0,0,4.6,0);
    light.addColorStop(0,'rgba(45,15,19,.8)');light.addColorStop(.15,'rgba(75,21,35,.07)');
    light.addColorStop(.49,'rgba(254,206,130,.30)');light.addColorStop(.8,'rgba(255,178,83,.09)');light.addColorStop(1,'rgba(32,20,35,.78)');
    tx.fillStyle=light;tx.fillRect(0,0,4.6,20);
    function stripe(x1,y1,x2,y2,width,opacity=.42){
      tx.strokeStyle='rgba(36,18,42,'+opacity+')';tx.lineWidth=width;
      tx.beginPath();tx.moveTo(x1,y1);tx.lineTo(x2,y2);tx.stroke();
    }
    stripe(1.47,4.78,1.47,20,.18);stripe(.54,1.47,.54,20,.11);
    for(let i=0;i<=8;i++){
      const y=i*2.44+.24;
      stripe(.10,y,1.85,y+5.91,.224,.36);
      if(i===1||i===5)stripe(1.85,y+5.91,4.6,y+15.20,.157,.37);
      if(detail)for(let j=1;j<=5;j++)stripe(.54,y+j*.407+1.47,1.4,y+j*.407+4.38,.062,.25);
    }
    if(detail)for(let x of [.66,3.94])for(let y of [2.68,12.44]){
      const q=tx.createRadialGradient(x,y,0,x,y,1.6);
      q.addColorStop(0,'rgba(255,124,38,.40)');q.addColorStop(1,'rgba(255,123,38,0)');
      tx.fillStyle=q;tx.fillRect(x-1.6,y-1.6,3.2,3.2);
    }
  }
  function bridge(){
    timber();
    box(0,-.22,0,4.54,.26,20,0x41202b);
    for(let sign of [-1,1]){
      box(1.78*sign,-.44,0,.42,.45,19.95,0x492325);
      box(sign*2.16,.08,0,.28,.17,20,cedar,0x89432b);
      for(let i=0;i<5;i++){
        const z=(i-2)*4.88;
        box(sign*1.73,-2.53,z,.45,4.35,.43,0x45232a);
        box(sign*1.73,-.91,z,.54,.18,.48,ink);
        box(sign*1.73,-2.55,z,.73,1.68,.48,0x443337);
        if(sign===1)box(0,-.62,z,4.5,.26,.37,cedar);
        if(i>0)beam([sign*1.73,-2.24,z],[sign*1.73,-.53,z-1.97],.24,0x4e2423);
        if(i<4)beam([sign*1.73,-2.24,z],[sign*1.73,-.53,z+1.97],.24,0x4e2423);
      }
    }
    for(let i=0;i<50;i++){
      const z=-9.8+.4*i,c=[0x9b522f,0x81422d,0xb3643a][i%3];
      box(0,-.069,z,4.6,.134,.395,cedar,c);
    }
    if(tx)textured([-2.30,0,10],[2.30,0,10],[2.30,0,-10],[-2.30,0,-10]);
    for(let s of [-1,1]){
      const x=2.145*s;
      box(x,.955,0,.168,.154,19.7,0x532225,0xad5930);
      box(x,.321,0,.135,.149,19.7,0x74301f,0xbe6636);
      if(detail){
        box(x,.826,0,.107,.062,19.72,0x482126);
        box(x-.088*s,.998,0,.018,.019,19.7,0xd88039);
      }
      for(let i=0;i<=8;i++){
        const z=(i-4)*2.44, lamp=i===1||i===5;
        box(x,.6,z,.23,1.2,.23,cedar);
        for(let y of [.21,1.075,1.205])box(x,y,z,.29,.09,.285,y===1.075?red:dark,0xb96230);
        box(x,1.139,z,.248,.043,.248,0xd08a43);
        if(!lamp){
          lathe(x,1.25,z,[[.205,0,0x512126],[.172,.079,0x96412a],[.059,.155,0xe39e4e],[0,.18,gilt]],4,PI*.25);
          if(detail)box(x,1.454,z,.081,.085,.081,0xc08336,gilt);
        }else{
          const inner=x-s*.62;
          box(x,2.21,z,.164,2.07,.164,0x643026);
          box(x-s*.33,3.19,z,.97,.147,.149,0x713322,0xc2753a);
          box(x,3.318,z,.256,.087,.254,ink,gold);
          box(x,3.406,z,.13,.12,.129,0x924120,gilt);
          beam([x,2.66,z],[x-s*.401,3.178,z],.10,cedar);
          for(let y of [1.45,2.59,3.074]){
            box(x,y,z,.198,.128,.198,dark);
            box(x,y+.025,z,.21,.026,.211,gold);
          }
          box(inner,3.018,z,.03,.29,.028,ink);
          lantern(inner,2.487,z,.922);
        }
        if(i===8)continue;
        for(let j=1;j<=5;j++){
          const k=z+j*2.44/6;
          if(low||voxel){if(j%2)box(x,.593,k,.091,.605,.094,red);continue}
          box(x,.586,k,.081,.49,.076,0x823322);
          box(x,.752,k,.099,.069,.147,0x5f2321);
          if(j%2===1)for(let dir of [-1,1])beam([x,.686,k],[x,.816,k+dir*.094],.048,0x783224);
        }
      }
    }
  }
  // A tiled hip roof. All four slopes share the same corner curve, letting
  // the ends of the eaves lift independently from the centre of each span.
  function roof(y,w,d,h,ridge,topD,lift,spire=false){
    const small=kind!=='inn', thin=topD>.12;
    for(let side=0;side<4;side++){
      turn(side);
      const [width,depth,W,D]=side%2?[d,w,topD,ridge]:[w,d,ridge,topD];
      const cols=detail?Math.round(width*(small?2.1:3)):8;
      const rows=low?2:thin?2:voxel?4:4;
      const tile=[0x304253,0x263348,0x364653,0x344151][side];
      const liftFn=u=>lift*pow(abs(u),5);
      const V=(u,t,off=0,over=0)=>[u*(width+(W-width)*t)/2,
       y+h*(t*.3+.7*t*t)+liftFn(u)*(1-.73*t)+off, (depth+(D-depth)*t)*.5+over];
      for(let i=0;i<cols;i++){
        let u=2*i/cols-1,v=2*(i+1)/cols-1;
        const shade=low?1:.80+.45*rand(), c=tint(tile,shade);
        const A=V(u,0),B=V(v,0),E=V(u,0,-.148),F=V(v,0,-.148);
        quad(E,F,B,A,ink,0x522a2a);
        quad(V(u,0,-.151),V(v,0,-.151),V(v,0,-.222),V(u,0,-.222),red);
        quad(V(u,0,-.22),V(v,0,-.22),[v*.1,y+.04,0],[u*.1,y+.04,0],tint(dark,.7),dark);
        if(detail){
          quad(A,B,V(v,0,-.038,.006),V(u,0,-.038,.006),side<2?0x9f7652:0xdaa956);
          const m=(u+v)*.5,f=V(m,0,-.094,.009);
          diamond(f[0],f[1],f[2],.051,.042,i%3?0x6c4640:gold);
        }
        for(let j=0;j<rows;j++){
          const p=j/rows,q=(j+1)/rows;
          if(voxel){
            const a=V(u,p),b=V(v,p),c1=V(v,q),d1=V(u,q);
            const ca=[c1[0],b[1],c1[2]],da=[d1[0],a[1],d1[2]];
            quad(a,b,ca,da,c);quad(da,ca,c1,d1,tint(c,.58));
          } else {
            const c1=tint(c,1+.57*p),d1=tint(c,1+.57*q);
            quad(V(u,p),V(v,p),V(v,q),V(u,q),c1,d1);
            if(detail){
              quad(V(u,p,.017),V(u+.21*(v-u),p,.015),V(u+.18*(v-u),q,.015),V(u,q,.017),
                   tint(c,1.68),tint(c,2.28));
            }
          }
        }
      }
      if(!voxel){
        for(let j=0;j<rows;j++)beam(V(1,j/rows,.026),V(1,(j+1)/rows,.026),.132,
               0x312734,detail?0xcf9850:0x77624b);
        const c=V(1,0,.06);
        beam(c,[c[0]+.12,c[1]+.19,c[2]+.12],.105,0x543530,gold);
        if(detail)box(c[0]+.115,c[1]+.218,c[2]+.115,.09,.13,.09,0xd68d31,gilt);
      }
    }
    turn(0);
    if(thin||spire)return;
    const y0=y+h;
    for(let s of [-1,1]){
      const p=ridge*.5*s;
      for(let j=0;j<5;j++){
        const pt=t=>[t*p,y0+lift*.27*pow(t,5)+.054,0];
        beam(pt(j*.2),pt((j+1)*.2),.225,0x40232a,0xc88e4d);
      }
      if(detail){
        const z=y0+.27*lift;
        beam([p-.33*s,z+.12,0],[p+.12*s,z+.49,0],.14,0x652f23,0xd28c32);
        beam([p+.09*s,z+.54,0],[p+.25*s,z+.76,0],.116,cedar,gilt);
        box(p,z+.324,0,.15,.488,.148,0x915122,gold);
        box(p-.11*s,z+.59,0,.168,.098,.124,0xe6a448,gilt);
      }
    }
    if(detail)lathe(0,y0+.124,0,[[0,0,gold],[.142,.07,red],[.076,.17,cream],[0,.329,gilt]],8);
  }
  function storey(base,w,d,h,bays,lit=1){
    const inn=kind==='inn',tower=kind==='pagoda',doorH=h*.81;
    box(0,base+h*.5,0,w,h,d,0x63281c);
    for(let side=0;side<4;side++){
      turn(side);
      const wide=side%2?d:w,deep=(side%2?w:d)*.5;
      const count=side%2&&!tower?bays-1:bays,span=wide/count;
      const bars=low||voxel?2:inn?5:3;
      box(0,base+.225,deep+.021,wide,.32,.143,0x45202a);
      box(0,base+h-.197,deep+.085,wide+.2,.34,.2,dark);
      box(0,base+h-.337,deep+.128,wide+.32,.069,.188,0x98341d,0xc46b37);
      for(let i=0;i<count;i++){
        const x=-wide*.5+(i+.5)*span;
        const door=side===0&&i===Math.floor(count/2)&&base<.78;
        let A=base+(door?.07:h*.30),B=base+doorH;
        const pane=span*(door?.85:.79);
        if(door)box(x,base+h*.42,deep+.074,span*.92,h*.849,.163,ink);
        if(door&&inn)A=base+.25;
        else if(door) A=base+h*.31;
        const light=lit*(i%3===1?.86:1.03)*(side>0?.72:1);
        const col=tint(door?0xffbe41:0xffb450,light),shade=tint(0xe5601b,light);
        const plane=deep+(door?.162:.043);
        quad([x-pane/2,A,plane],[x+pane/2,A,plane],[x+pane/2,B,plane],[x-pane/2,B,plane],col,shade);
        for(let j=0;j<=bars;j++){
          box(x+(j/bars-.5)*pane,(A+B)/2,plane+.022,.041,B-A,.044,j===0||j===bars?cedar:dark);
        }
        if(detail&&inn){
          for(let j=0;j<bars;j++){
            const px=x+((j+.5)/bars-.5)*pane;
            diamond(px,B-.19,plane+.04,.124,.142,0x6d291b);
            diamond(px,B-.19,plane+.049,.085,.102,0xff9131);
          }
        }
        for(let u of detail?[.05,.27,.78,.98]:[.5]){
          box(x,A+u*(B-A),plane+.035,pane,.032,.047,0x54201b);
        }
        box(x,A-.018,plane+.037,pane+.12,.117,.128,dark,0xba6232);
        if(!door&&detail&&!tower){
          box(x,base+h*.19,deep+.05,pane,.157*h,.04,0x893522);
          box(x,base+h*.19,deep+.073,pane-.089,.157*h-.072,.027,0x572422);
        }
        if(door){
          box(x,base+h*.38,plane+.044,.063,h*.76,.072,ink);
          for(let s of [-1,1])box(x+.08*s,base+h*.338,plane+.123,.076,.041,.091,cream);
        }
      }
      for(let i=0;i<=count;i++){
        const x=i*span-wide*.5;
        box(x,base+h*.5,deep+.155,.162,h,.156,red);
        if(!detail)continue;
        box(x,base+.106,deep+.16,.22,.211,.195,stone);
        box(x,base+h-.42,deep+.182,.211,.115,.22,0xac4224,0xefa342);
        box(x,base+h-.291,deep+.281,.362,.125,.348,0x892b18,0xe98634);
        box(x,base+h-.16,deep+.33,.558,.132,.584,0x582420);
      }
    }
    turn(0);
  }
  function gallery(base,w,d){
    box(0,base-.07,0,w+.11,.172,d+.09,0x572026,0x9e4925);
    for(let side=0;side<4;side++){
      turn(side);
      const wide=side%2?d:w,deep=(side%2?w:d)*.5;
      const count=side%2?4:6;
      box(0,base+.706,deep,wide,.106,.137,0xa6321d,0xffb24b);
      box(0,base+.161,deep,wide,.09,.09,red);
      for(let j=0;j<count*3;j++){
        const x=wide*(j/(count*3)-.5),post=j%3===0;
        box(x,base+(post?.409:.453),deep,post?.121:.058,post?.907:.52,.089,post?cedar:red,post?gold:red);
        if(post&&detail)box(x,base+.853,deep,.151,.095,.129,red,gold);
      }
    }
    turn(0);
  }
  function shop(){
    // Paper wine banner and black lacquer sign share a single painted atlas.
    atlas(1024,512);
    if(tx){
      tx.fillStyle='#281b22';tx.fillRect(0,0,1024,512);
      tx.strokeStyle='#dc963c';tx.lineWidth=6;tx.strokeRect(9,143,750,226);
      tx.strokeStyle='#9e6139';tx.lineWidth=2;tx.strokeRect(19,153,730,206);
      tx.fillStyle='#ffe19a';tx.font='bold 155px Brush,"Kaiti SC",KaiTi,"Noto Serif CJK SC",serif';
      tx.textAlign='center';tx.textBaseline='middle';
      [...'风栖客栈'].forEach((letter,i)=>tx.fillText(letter,132+i*169,265));
      tx.fillStyle='#b62613';tx.fillRect(768,0,256,512);
      tx.fillStyle='#ffce7e';tx.fillRect(787,17,218,482);
      tx.fillStyle='#471e23';tx.font='bold 179px Brush,"Kaiti SC",KaiTi,"Noto Serif CJK SC",serif';tx.fillText('酒',896,248);
      tx.fillStyle='#af3318';tx.beginPath();tx.arc(896,401,23,0,2*PI);tx.fill();
    }
    box(0,3.02,3.929,2.96,1.018,.143,dark,0xb06a38);
    if(tx)textured([-1.443,2.537,4.002],[1.443,2.537,4.002],[1.443,3.501,4.002],[-1.443,3.501,4.002],0,.25,.75,.75);
    for(let s of [-1,1]){
      box(s*1.812,1.759,3.677,.189,2.87,.189,red);
      box(s*1.812,.445,3.677,.26,.38,.267,stone);
      box(s*1.812,2.906,3.677,.212,.098,.211,gold);
      box(s*1.812,3.018,3.677,.341,.137,.318,cedar);
      beam([s*1.812,2.665,3.667],[s*1.812,3.168,3.019],.109,cedar);
      box(s*2.334,2.852,3.612,.028,.3,.034,dark);
      lantern(s*2.334,2.349,3.612,.912);
      box(s*3.19,6.049,3.041,.04,.562,.05,ink);
      lantern(s*3.19,5.579,3.041,.755);
    }
    box(-4.728,2.93,4.092,.128,5.866,.134,0x722823);
    box(-4.728,5.963,4.092,.147,.23,.144,0xe39f49);
    box(-4.728,.035,4.092,.366,.648,.366,stone);
    box(-5.292,5.576,4.092,1.723,.113,.111,0x4e2422,0xe39248);
    beam([-4.728,5.204,4.092],[-5.07,5.574,4.092],.071,0x712913);
    if(tx){
      for(let i=0;i<6;i++){
        const v=t=>[-5.526-.214*t*t,5.526-2.028*t,4.092+.139*sin(t*6.6)];
        const f=t=>{const d=v(t);d[0]+=.515;return d},e=t=>{const d=v(t);d[0]-=.515;return d};
        const j=i/6,k=(i+1)/6;
        textured(e(k),f(k),f(j),e(j),.751,1-k,1,1-j);
      }
    }
  }
  function lodge(){
    if(kind==='pagoda'){
      box(0,-.137,0,4.82,1.23,4.82,0x685552);
      for(let i=0;i<5;i++){
        const w=3.66-.324*i,base=.454+2.772*i;
        box(0,base,0,w+.65,.229,w+.65,ink,stone);
        storey(base+.08,w,w,2.239,3,.904);
        roof(base+2.249,w+2.29,w+2.29,i===4?1.38:.655,i===4?.11:w-.244,i===4?.11:w-.244,.61,true);
      }
      const spire=[[0,0,gold],[.375,.054,red],[.222,.317,gold],[.058,.42,cream]];
      for(let k=0;k<5;k++)spire.push([.281-k*.031,.44+k*.25,gold],[.048,.57+k*.25,cedar]);
      spire.push([.101,1.71,gold],[0,2.67,gilt]);lathe(0,15.11,0,spire,8);
      return;
    }
    const inn=kind==='inn',w=inn?8.6:4.63,d=inn?5.593:3.71,y=inn?.49:.31;
    box(0,y-.642,0,w+.625,1.281,d+.6,0x6d5654,0xd99756);
    for(let i=0;i<3;i++)box(0,(i+.16)*y/3,d*.5+.61-i*.30,2.37-i*.07,y/2+.081,.941,0x76514a,0xd99660);
    storey(y,w,d,inn?2.805:2.409,inn?5:3);
    if(inn){
      roof(3.216,11.067,7.74,.573,8.92,5.599,.426);
      gallery(3.868,9.19,5.968);
      storey(3.918,7.541,4.87,2.655,5,1.25);
      roof(6.461,11.63,8.175,2.523,5.096,.082,.884);
      shop();
    }else roof(2.688,6.31,5.36,1.683,3.196,.067,.563);
  }
  if(kind==='bridge')bridge();else lodge();
  if(stage===3||stage===5){
    for(let i=0;i<rgb.length;i+=3){
      const r=rgb[i],g=rgb[i+1],b=rgb[i+2];
      if(stage===3){
        const v=.24*r+.66*g+.10*b;
        rgb[i]=r*.52+v*.39;rgb[i+1]=g*.62+v*.42;rgb[i+2]=b*.58+v*.32;
      }else{
        const dusk=Math.max(0,1-r-g);
        rgb[i]=r*1.09;rgb[i+1]=g*.87+dusk*.007;rgb[i+2]=b*.99+dusk*.032;
      }
    }
  }
  function mesh(coords,data,material,attribute,size){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    geo.setAttribute(attribute,new T.Float32BufferAttribute(data,size));
    geo.computeVertexNormals();
    const out=new T.Mesh(geo,material);root.add(out);
    out.castShadow=true;out.receiveShadow=false;
  }
  mesh(xyz,rgb,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),'color',3);
  if(xyzt.length&&tex)mesh(xyzt,uv,new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-.5,polygonOffsetUnits:-1}),'uv',2);
  return root;
}
