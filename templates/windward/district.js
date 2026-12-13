import * as T from './three.module.js';

// Each district uses one opaque batch. The glass lantern bloom and falling
// streams use independent batches, so no house or individual lamp is a draw call.
export function district(style){
  const root=new T.Group(),tang=style==='tang',sky=style==='immortal',ink=style==='ink';
  root.name='district-'+style;
  const {sin,cos,abs,pow,PI}=Math;
  const verts=[],rgb=[],lamps=[],water=[],wuv=[],cache=new Map(),time={value:0};
  let seed=481;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const shade=(c,n=1)=>{
    if(typeof c==='number'){
      if(!cache.has(c))cache.set(c,new T.Color(c));
      c=cache.get(c);
    }
    return n===1?c:c.clone().multiplyScalar(n);
  };
  function quad(A,B,C,D,c,d=c){
    verts.push(...A,...B,...C,...A,...C,...D);
    const p=shade(c),q=shade(d);
    for(let v of [p,p,q,p,q,q])rgb.push(v.r,v.g,v.b);
  }
  function block(x,y,z,w,h,d,c,top){
    const a=x-w/2,b=x+w/2,u=y-h/2,v=y+h/2,f=z+d/2,g=z-d/2;
    const A=[a,u,f],B=[b,u,f],C=[b,v,f],D=[a,v,f],E=[a,u,g],F=[b,u,g],G=[b,v,g],H=[a,v,g];
    quad(A,B,C,D,shade(c,.69),c);quad(F,E,H,G,shade(c,.42),shade(c,.82));
    quad(E,A,D,H,c,shade(c,1.26));quad(B,F,G,C,shade(c,.5),shade(c,.74));
    quad(D,C,G,H,top||shade(c,1.43));quad(A,E,F,B,shade(c,.37));
  }
  const inc=(a,i,d)=>a.map((e,j)=>i===j?e+d:e);
  function line(a,b,w,c){
    const j=abs(b[0]-a[0])>abs(b[1]-a[1])?1:0;
    quad(inc(a,j,w/2),inc(b,j,w/2),inc(b,j,-w/2),inc(a,j,-w/2),c);
    const i=j===1&&abs(b[2]-a[2])>abs(b[0]-a[0])?0:2;
    quad(inc(a,i,w/2),inc(b,i,w/2),inc(b,i,-w/2),inc(a,i,-w/2),c);
  }
  const dark=ink?0x213a38:0x212033,stone=sky?0xc9e4d6:tang?0x49344a:0x647173;
  const red=sky?0x457280:ink?0x664542:0xab231b,light=sky?0xacffec:0xffc051;
  const gold=sky?0xffda8a:tang?0xf9a637:0x373339;
  function lantern(x,h,z,s=1){
    const y=h-.415*s;
    block(x,h-.104*s,z,.028*s,.224*s,.029*s,dark);
    for(let i=0;i<8;i++){
      const a=i*PI/4,b=a+PI/4;
      const L=(theta,t,r)=>[x+cos(theta)*r*s,y+t*s,z+sin(theta)*r*s];
      for(let k of [-1,1]){
        quad(L(a,0,.207),L(b,0,.207),L(b,.19*k,.131),L(a,.19*k,.131),sky?0xe8ffff:0xff941e,sky?0x29f6e2:0xe4080e);
      }
    }
    block(x,y-.21*s,z,.212*s,.065*s,.212*s,dark);
    line([x,y-.2*s,z],[x,y-.47*s,z],.038*s,red);
    lamps.push(x,y,z,s);
  }
  function festoon(A,B,n,sag,size){
    const P=u=>[A[0]+(B[0]-A[0])*u,A[1]+(B[1]-A[1])*u-4*sag*u*(1-u),A[2]+(B[2]-A[2])*u];
    for(let i=0;i<n;i++){
      line(P(i/n),P((i+1)/n),.046,dark);
      lantern(...P((i+.5)/n),size*(i%2?.82:1.08));
    }
  }
  // The hip lines of the tiled roof meet on the curved central ridge.
  function eaves(x,y,z,w,d,h,ridge,tone){
    const lift=(sky?.115:.087)*w;
    for(let side=0;side<4;side++){
      const front=side%2===0,s=side<2?1:-1;
      const V=(u,t,dy=0)=>[x+s*(front?u:1)*(w+(ridge-w)*t)*.5,
        y+h*(.33*t+.67*t*t)+lift*pow(abs(u),4)*(.998-.786*t)+dy,
        z+s*(front?1:u)*(d*(1-t)+.062*t)*.5];
      const N=front?16:8;
      for(let k=0;k<N;k++){
        let u=k*2/N-1,v=u+2/N;
        let c=shade(tone,(k%2?.93:1.16)*(front?1:.75));
        for(let j=0;j<3;j++){
          let a=j/3,b=(j+1)/3;
          quad(V(u,a),V(v,a),V(v,b),V(u,b),shade(c,1+.5*a),shade(c,1+.5*b));
        }
        quad(V(u,0),V(v,0),V(v,0,-.123),V(u,0,-.123),gold,shade(gold,.61));
        quad(V(u,0,-.125),V(v,0,-.125),[x+.045*v,y+.084,z],[x+.045*u,y+.084,z],dark,red);
      }
      const tip=front?1:-1;
      for(let j=0;j<3;j++)line(V(tip,j/3,.024),V(tip,(j+1)/3,.024),.082,gold);
      const end=V(tip,0);
      const corner=[x+(end[0]-x)*1.044,end[1]+.426,z+(end[2]-z)*1.069];
      line(end,corner,.098,gold);
      if((tang||sky)&&w>7)lantern(end[0],end[1]-.109,end[2],1.34);
    }
    for(let side of [-1,1]){
      const tip=[x+ridge*.5*side,y+h+lift*.218,z];
      line([x,y+h+.018,z],tip,.152,gold);
      line(tip,[tip[0]+side*.21,tip[1]+.416,z],.154,gold);
    }
  }
  function palace(x,base,z,w,d,n,floors,plinth=true){
    const wall=sky?0x53878b:0x7b1724,clay=sky?0x236a70:0x312239;
    if(plinth)block(x,base/2-1.85,z,w+.704,base+3.7,d+.64,stone);
    block(x,base,z,w+.79,.41,d+.85,stone,sky?0xe6f4cd:0xa47368);
    let y=base+.15;
    for(let f=0;f<floors;f++){
      const h=f===0?3.16:2.44;
      block(x,y+h/2,z,w,h,d,wall);
      for(let face=0;face<4;face++){
        const front=face%2===0,N=front?n:3,s=face<2?1:-1;
        const W=front?w:d,span=W/N;
        const V=(u,v,r=.045)=>[x+(front?u:s*(w/2+r)),y+v,z+(front?s*(d/2+r):u)];
        for(let i=0;i<N;i++){
          const a=i*span-W/2+.093,b=a+span-.186;
          const tint=shade(light,.62+.6*rand());
          quad(V(a,.531),V(b,.531),V(b,h-.404),V(a,h-.404),tint,sky?0x46bfae:0xfd6012);
          for(let j=1;j<=3;j++){
            let c=a+(b-a)*j/4;
            line(V(c,.54,.063),V(c,h-.36,.063),.059,dark);
          }
          for(let v of [.92,h-.81])line(V(a,v,.073),V(b,v,.073),.083,red);
        }
        for(let i=0;i<=N;i++){
          const a=i*span-W/2;
          block(...V(a,h/2,.097),.223,h,.212,red);
          block(...V(a,h-.347,.18),.32,.146,.321,gold);
        }
      }
      const last=f===floors-1;
      eaves(x,y+h,z,w+2.432,d+2.266,last?2.147:1.27,last?w*.49:w*.7,clay);
      y+=h+.81;
      w*=.808;d*=.814;n=Math.max(3,n-2);
      if(!last){
        block(x,y,z,w+.724,.216,d+.715,red,gold);
        for(let s of [-1,1]){
          block(x,y+.407,z+s*(d/2+.291),w+.788,.124,.087,gold);
          for(let j=0;j<=n;j++)block(x+(j/n-.5)*(w+.595),y+.26,z+s*(d/2+.291),.086,.545,.078,red);
        }
      }
    }
    if(floors>1){
      const tip=y+1.32;
      line([x,tip,z],[x,tip+2.57,z],.115,gold);
      for(let j=0;j<4;j++)block(x,tip+j*.431,z,.71-j*.122,.148,.71-j*.122,gold);
    }
  }
  function riverside(x,y,z,w,d,tall){
    const white=ink?0xf5f1d6:0xece7d3,tile=ink?0x233631:0x202c39;
    const h=y+tall*3.041;
    block(x,y/2-2,z,w+.16,y+4,d+.22,0x394653);
    for(let side of [-1,1]){
      const front=z+side*(d*.5+.13);
      for(let j=0;j<7;j++){
        const X=x+w*(j/7-.425),Y=y-.31;
        block(X,Y,front,w*.135,.39,.12,j%2?0x697476:0x717675);
        if(j%2===0)block(X,y-1.967,front+.09*side,.27,3.97,.241,0x342c32);
      }
    }
    block(x,y+tall*1.52,z,w,tall*3.04,d,white);
    for(let k=0;k<tall;k++){
      let base=y+k*3.042;
      block(x,base+.057,z,w+.23,.144,d+.133,tile);
      for(let s of [-1,1]){
        let front=z+s*(d*.5+.056);
        for(let i=0;i<3;i++){
          let a=x+w*((i+ .5)/3-.5),b=w*.107,door=i===1&&k===0;
          block(a,base+(door?1.15:1.52),front,b*2+.114,door?2.33:1.419,.075,dark);
          let v=door?.409:.981;
          quad([a-b,base+v,front+.046*s],[a+b,base+v,front+.046*s],
               [a+b,base+2.14,front+.046*s],[a-b,base+2.14,front+.046*s],ink?0xbab09a:0xffc464,ink?0x3e5656:0xa47856);
          for(let j of [-.54,0,.54])block(a+b*j,base+1.59,front+.074*s,.052,1.134,.053,dark);
          block(a,base+1.829,front+.074*s,2*b,.078,.062,dark);
        }
        block(x,base+2.551,front,w+.288,.144,.744,tile);
        if(k===1){
          block(x,base+.082,front+s*.318,w+.206,.198,.777,0x523732);
          for(let t of [.309,.861])block(x,base+t,front+s*.636,w+.117,.085,.093,0x482b2a);
          for(let j=0;j<=19;j++){
            block(x+(j/19-.5)*w,base+.47,front+s*.636,.063,.94,.072,0x402932);
          }
          if(x<0)for(let f of [-.4,.4])lantern(x+w*f,base+2.52,front+.273*s,1.014);
        }
        if(k===0&&s===1){
          lantern(x-w*.324,base+2.492,front+.26,.91);
          block(x,base-.03,front+.41,w+.49,.246,1.014,stone);
          block(x-w*.47,base+1.269,front+.168,.118,2.461,.132,dark);
          block(x+w*.47,base+1.269,front+.168,.118,2.461,.132,dark);
        }
      }
    }
    for(let s of [-1,1]){
      const edge=z+s*(d*.5+.562);
      for(let i=0;i<20;i++){
        const a=x+w*(i/20-.5),b=a+w/20;
        quad([a,h-.178,edge],[b,h-.178,edge],[b,h+1.409,z],[a,h+1.409,z],tile,shade(tile,1.67+(i%2)*.9));
        line([a,h-.167,edge],[a,h+1.438,z],.04,0x445967);
      }
      block(x,h-.212,edge,w,.157,.214,tile);
      // White horse-head gables with stepped charcoal caps.
      for(let k=-2;k<=2;k++){
        let Y=2.17-.63*abs(k),X=x+w*.5*s,Z=z+k*d*.224;
        block(X,h+Y/2-.297,Z,.211,Y+.543,d*.23,white);
        block(X,h+Y-.023,Z,.33,.174,d*.267,tile);
        for(let m of [-1,1])line([X,h+Y,Z],[X,h+Y+.21,Z+m*d*.14],.13,tile);
      }
      block(x+s*w*.504,y+.86,z,.142,1.76,d+.043,stone);
    }
  }
  function market(x,y,z,s){
    const posts=[x-1.844,x+1.844];
    for(let u of posts){
      block(u,y+.773,z,.129,3.942,.151,timber);
      block(u,y+.773,z-1.306,.139,4.566,.149,timber);
      lantern(u,y+2.427,z+.251,.849);
    }
    block(x,y+.493,z-.78,3.781,.963,1.386,red);
    block(x,y-.598,z-.801,3.992,1.278,1.816,timber);
    block(x,y+.105,z-.05,3.807,.078,.093,gold);
    for(let i=-2;i<=2;i++){
      const f=x+i*.722;
      block(f,y+.525,z-.049,.047,.882,.104,gold);
      quad([f+.351,y+.738,z+.021],[f+.525,y+.511,z+.021],[f+.351,y+.284,z+.021],[f+.177,y+.511,z+.021],0xd75524);
    }
    block(x,y+1.01,z-.778,3.978,.143,1.665,0x59272a);
    for(let i=0;i<9;i++){
      const p=x-1.989+i*.442,q=p+.442,c=(i%2)?0xe6b26c:s;
      quad([p,y+2.521,z+.446],[q,y+2.521,z+.446],[q,y+3.147,z-1.742],[p,y+3.147,z-1.742],c,shade(c,1.23));
      quad([p,y+2.521,z+.446],[q,y+2.521,z+.446],[q,y+2.325,z+.446],[p,y+2.325,z+.446],c);
      block(p+.225,y+1.165,z-.493,.344,.112+rand()*.249,.568,i%2?0xe69339:0xe0391a);
    }
  }
  const timber=0x53262b;
  function streets(){
    for(let params of [
      [-15.351,1.01,-26.357,4.671,4.179,2],[-20.681,1.35,-26.931,5.531,4.934,2],
      [-26.27,1.852,-25.112,5.101,5.951,2],[-31.466,2.121,-26.971,4.993,4.203,1],
      [-29.38,2.191,-32.833,6.124,5.041,3],[-23.61,2.531,-32.042,4.842,4.123,2],
      [20.71,2.507,-14.961,4.93,4.885,2],[26.16,2.645,-15.922,5.706,5.163,2],
      [23.22,2.986,-21.128,6.167,4.314,3],[29.44,3.036,-22.911,5.863,5.223,1],
      [-3.62,1.53,-37.61,5.112,4.65,1],[2.52,1.627,-37.45,6.641,5.151,2]
    ])riverside(...params);
  }
  function capital(){
    for(let p of [
      [-26.81,4.49,-42.06,7.236,7.44,5,4],[-19.65,3.81,-43.49,6.38,6.02,5,2],
      [-11.43,3.17,-45.02,10.01,6.499,7,2],[-2.44,5.38,-42.63,6.03,6.877,5,3],
      [8.857,6.986,-48.766,14.648,9.566,9,4],[20.151,5.069,-43.144,7.249,6.433,5,3],
      [29.698,4.91,-44.831,8.601,7.31,5,4],
      [-2.675,2.796,-34.335,8.013,4.872,5,1],[6.177,3.258,-36.95,9.218,4.94,7,2],
      [13.861,3.026,-36.768,6.045,4.732,5,1]
    ])palace(...p);
    for(let x of [-13.87,-7.23,-2.681,4.522,9.628,15.461,21.71]){
      const z=x<0?-17.541:-11.395;
      block(x,1.749,z,.134,8.292,.129,timber);
      block(x,5.753,z,.247,.193,.24,gold);
    }
    festoon([-13.87,5.64,-17.54],[-7.23,5.64,-17.54],7,1.181,1.116);
    festoon([-7.23,5.64,-17.54],[-2.681,5.64,-17.54],5,.878,1.113);
    for(let [a,b] of [[4.522,9.628],[9.628,15.461],[15.461,21.71]]){
      festoon([a,5.64,-11.395],[b,5.64,-11.395],6,1.037,1.047);
    }
    market(6.785,1.152,-11.738,red);
    market(-9.728,.596,-18.619,0x13494b);
    market(18.674,2.041,-12.045,0x125d59);
    // The terraced throne hall meets the winding street at the top of its stair.
    for(let j=0;j<10;j++){
      const x=-1.759,z=-28.322-j*.364,y=1.089+j*.193;
      block(x,y-.418,z,4.604,.831,.39,0x5f5362,0xae9383);
      for(let s of [-1,1]){
        block(x+s*2.317,y-.228,z,.225,.953,.39,0x745957,0xe6b471);
        if(j%3===0){
          block(x+s*2.317,y+.467,z,.162,.853,.16,red);
          block(x+s*2.317,y+.91,z,.275,.153,.271,gold);
        }
      }
    }
    festoon([-6.31,9.841,-31.99],[9.09,12.45,-34.212],15,1.927,1.208);
  }
  function falls(x,y,z,width,height){
    const point=(s,t)=>{
      water.push(x+s*width*(1+t*.619),y-height*t,z+.937*Math.sqrt(t));
      wuv.push(s+.5,t);
    };
    for(let i=0;i<18;i++){
      const a=i/18,b=(i+1)/18;
      point(-.5,a);point(.5,a);point(.5,b);point(-.5,a);point(.5,b);point(-.5,b);
    }
  }
  function cloudTree(x,y,z,r,plum){
    const bend=(rand()-.5)*r,stem=0x24404a;
    const a=[x,y,z],b=[x+bend,y+1.286*r,z],c=[x+bend*.56,y+2.266*r,z];
    line(a,b,.244*r,stem);line(b,c,.17*r,stem);
    for(let i=-1;i<=1;i++){
      let u=x+r*i*1.172+bend*.56,v=y+r*(2.647-.792*abs(i)+.203*i);
      line(b,[u,v,z],r*.124,stem);
      for(let j=0;j<4;j++){
        const X=u+(rand()-.5)*1.531*r,Y=v+rand()*.784*r,Z=z+(rand()-.5)*r;
        for(let k=0;k<7;k++){
          let A=k*2*PI/7,B=(k+1)*2*PI/7;
          const pt=t=>[X+1.152*r*cos(t),Y,Z+.911*r*sin(t)];
          quad(pt(A),pt(B),[X,Y+.489*r,Z],[X,Y+.489*r,Z],plum?0xcd7893:0x0e5e5c,plum?0xffc5c1:0x86ddac);
          quad(pt(A),pt(B),[X,Y-.436*r,Z],[X,Y-.436*r,Z],plum?0xa76076:0x12605e,0x223754);
        }
      }
    }
  }
  function peak(x,y,z,r,depth,levels){
    const n=31,spokes=[];
    for(let i=0;i<n;i++){
      const a=i*2*PI/n,k=.84+rand()*.196;
      const P=(w,h)=>[x+r*w*cos(a),y+h,z+r*.742*w*sin(a)];
      spokes.push([P(k*.935,0),P(k,-.526-rand()*.77),P(k*.87,-1.371-rand()*1.031),
        P(k*(.31+rand()*.43),-depth*(.349+rand()*.416)),P(.129*rand(),-depth*(.724+.276*rand()))]);
    }
    for(let i=0;i<n;i++){
      const a=spokes[i],b=spokes[(i+1)%n],p=.691+rand()*.62;
      quad(a[0],b[0],[x,y,z],[x,y,z],0x48b78e,0x338572);
      quad(a[0],b[0],b[1],a[1],0x75cc90,0x127061);
      quad(a[1],b[1],b[2],a[2],shade(0x1f6061,p),shade(0x1b415c,p));
      quad(a[2],b[2],b[3],a[3],shade(0x365269,p),shade(0x212c54,p));
      quad(a[3],b[3],b[4],a[4],shade(0x1e3055,p),shade(0x427688,p));
      if(i%4===2)line(a[1],inc(a[1],1,-1.25-rand()*1.414),.096,0x85e8c3);
    }
    if(levels>0)palace(x,y+.046,z-.4,r*.839,r*.692,5,levels,false);
    for(let j=0;j<(levels?8:4);j++){
      const a=PI*2*j/(levels?8:4);
      const w=j%2?1.12:.834;
      cloudTree(x+r*.706*cos(a),y,z+r*.496*sin(a),w*(.697+rand()*.604),j%3===1);
    }
    falls(x-r*.309,y+.121,z+r*.632,Math.max(.57,.169*r),depth*1.742);
    falls(x-r*.091,y+.065,z+r*.638,r*.047,depth*1.261);
    if(r>6)falls(x+r*.596,y+.051,z+r*.533,.643,depth*1.486);
  }
  function viaduct(A,B){
    const V=(u,t,h)=>[A[0]*(1-u)+B[0]*u,A[1]*(1-u)+B[1]*u+2.476*sin(u*PI)+h,A[2]*(1-u)+B[2]*u+t];
    for(let k=0;k<23;k++){
      let u=k/23,v=(k+1)/23;
      quad(V(u,-1,0),V(u,1,0),V(v,1,0),V(v,-1,0),0xe6e0b4);
      for(let s of [-1,1]){
        quad(V(u,s,0),V(v,s,0),V(v,s,-.336),V(u,s,-.336),0xbae6ce,0x458d82);
        line(V(u,s,0),V(u,s,.72),.104,0x295364);
        line(V(u,s,.62),V(v,s,.62),.087,gold);
        if(k%4===2)lantern(...V(u,s,-.322),1.7);
      }
    }
  }
  function heavens(){
    peak(-30.875,18.239,-48.467,6.341,8.387,1);
    peak(-42.381,22.69,-64.897,3.131,5.705,0);
    peak(1.284,18.681,-58.174,7.977,8.212,2);
    peak(24.291,22.734,-69.347,6.485,8.082,2);
    peak(38.225,15.43,-47.311,4.729,5.873,1);
    peak(-7.242,21.614,-72.094,2.138,4.673,0);
    viaduct([6.821,18.761,-57.973],[20.834,22.775,-68.975]);
    viaduct([27.713,22.809,-68.063],[37.56,15.679,-49.672]);
    for(let r of [7.419,7.765]){
      const orbit=a=>[1.284+cos(a)*r,23.427+sin(a)*r,-61.583];
      for(let j=0;j<83;j++){
        line(orbit(j*PI*2/83),orbit((j+1)*PI*2/83),r<7.6?.102:.046,0xffefad);
        if(j%6===1)lamps.push(...orbit(j*2*PI/83),1.111);
      }
    }
  }
  if(sky)heavens();else if(tang)capital();else if(ink||style==='rain')streets();
  function attr(data,size=3){return new T.Float32BufferAttribute(data,size)}
  if(verts.length){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',attr(verts));geo.setAttribute('color',attr(rgb));
    const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
    // Distant peaks need a thinner veil of aerial perspective high above the valley.
    if(tang||sky){
      mat.onBeforeCompile=p=>{
        p.vertexShader=p.vertexShader.replace('#include <fog_vertex>',
          '#include <fog_vertex>\n #ifdef USE_FOG\n vFogDepth *= .572;\n #endif');
      };
      mat.customProgramCacheKey=()=>'high-valley';
    }
    root.add(new T.Mesh(geo,mat));
  }
  if(lamps.length&&!ink){
    const p=[],q=[];
    for(let i=0;i<lamps.length;i+=4)for(let [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
      p.push(lamps[i],lamps[i+1],lamps[i+2]);q.push(u,v,lamps[i+3]);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',attr(p));geo.setAttribute('haze',attr(q));
    const mat=new T.ShaderMaterial({
      uniforms:{time,tint:{value:new T.Color(sky?0x72fff6:0xff6717)}},
      depthWrite:false,transparent:true,blending:T.AdditiveBlending,
      vertexShader:`attribute vec3 haze;varying vec2 P;uniform float time;
        void main(){
          vec4 pos=modelViewMatrix*vec4(position,1.);
          pos.xy+=haze.xy*haze.z*(1.33+.062*sin(time*4.+position.x));
          pos.z+=.23*haze.z;
          gl_Position=projectionMatrix*pos;P=haze.xy;
        }`,
      fragmentShader:`varying vec2 P;uniform vec3 tint;
        void main(){
          float m=max(0.,1.-length(P));gl_FragColor=vec4(tint,m*m*m*.681);
        }`
    });
    root.add(new T.Mesh(geo,mat));
  }
  if(water.length){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',attr(water));geo.setAttribute('uv',attr(wuv,2));
    const m=new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time},
      vertexShader:`varying vec2 P;uniform float time;
        void main(){
          P=uv;vec3 a=position;
          a.x+=.135*uv.y*sin(uv.y*12.-time*2.+position.z);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(a,1.);
        }`,
      fragmentShader:`varying vec2 P;uniform float time;
        void main(){
          float x=P.x+.032*sin(P.y*16.-time*1.62);
          float edge=smoothstep(0.,.22,x)*(1.-smoothstep(.78,1.,x));
          float v=22.*sqrt(P.y)+3.*sin(x*41.)-time*5.;
          float spray=.43+.37*sin(v)+.22*cos(x*61.);
          float fade=1.-smoothstep(.21,1.,P.y+.081*sin(x*31.));
          gl_FragColor=vec4(mix(vec3(.084,.653,.82),vec3(.95,1.,1.),spray),edge*fade*(.61+.43*spray));
        }`
    });
    root.add(new T.Mesh(geo,m));
  }
  return {root,update(t){time.value=t}};
}
