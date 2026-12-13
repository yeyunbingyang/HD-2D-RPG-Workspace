import * as T from './three.module.js';

const {PI,sin,cos,abs,pow}=Math;
const timber=0x683021,iron=0x291e28,red=0x9b2f23,gold=0xd9933d,edge=0xffdb8a,jade=0x126060;

// Baked light along both axes keeps the colour of the wood and gilt
// consistent with the other buildings across all six lighting conditions.
function workshop(stage,name){
  const group=new T.Group(),p=[],rgb=[],colors=new Map();
  group.name=name;
  const detail=stage!==1&&stage!==2;
  const col=c=>{
    if(typeof c!=='number')return c;
    if(!colors.has(c)){
      const t=new T.Color(c);
      if(stage===3)t.lerp(new T.Color(.12,.139,.109),.21);
      if(stage===5)t.setRGB(t.r*1.08,t.g*.92,t.b+.018);
      colors.set(c,t);
    }
    return colors.get(c);
  };
  const shade=(c,f)=>col(c).clone().multiplyScalar(f);
  function quad(a,b,c,d,C,D=C){
    const l=col(C),m=col(D);
    p.push(...a,...b,...c,...a,...c,...d);
    for(const f of [l,l,m,l,m,m])rgb.push(f.r,f.g,f.b);
  }
  function rod(a,b,w,c,h=w){
    let t=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize();
    const u=new T.Vector3().crossVectors(t,abs(t.y)>.99?new T.Vector3(0,0,-1):new T.Vector3(0,1,0)).normalize();
    const v=new T.Vector3().crossVectors(u,t).normalize();
    const corners=A=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,r])=>[
      A[0]+(s*u.x*w+r*v.x*h)*.5,A[1]+(s*u.y*w+r*v.y*h)*.5,A[2]+(s*u.z*w+r*v.z*h)*.5
    ]);
    const i=corners(a),j=corners(b);
    for(let k=0;k<4;k++){
      let n=(k+1)%4;
      quad(i[k],j[k],j[n],i[n],shade(c,[.44,.83,1.85,.65][k]));
    }
    quad(...i,shade(c,1.12));quad(...j,shade(c,.88));
  }
  function box(x,y,z,w,h,d,c){rod([x-w*.5,y,z],[x+w*.5,y,z],d,c,h)}
  function lathe(x,y,z,rows,lit=false){
    const N=stage===1?4:stage===2?6:12;
    for(let i=0;i<N;i++){
      let a=(i+.5)*2*PI/N,b=(i+1.5)*2*PI/N;
      let g=lit?1:.89-.32*(cos(a)+sin(a));
      for(let j=1;j<rows.length;j++){
        let bottom=rows[j-1],top=rows[j];
        const v=(t,row)=>[x+cos(t)*row[1],y+row[0],z+sin(t)*row[1]];
        quad(v(a,bottom),v(b,bottom),v(b,top),v(a,top),shade(bottom[2],g),shade(top[2],g));
      }
    }
  }
  function lamp(x,y,z,s){
    lathe(x,y,z,[[-.32,.117,0x971528],[-.22,.221,0xff2b0b],[0,.25,0xffa431],[.22,.221,0xff3d11],[.32,.117,0xae1412]]
      .map(([h,r,c])=>[h*s,r*s,c]),true);
    for(let k of [1,-1]){
      box(x,y+k*s*.334,z,.22*s,.075*s,.22*s,iron);
      box(x,y+k*s*.310,z,.258*s,.027*s,.258*s,gold);
    }
    box(x,y-.46*s,z,.026*s,.22*s,.025*s,0xe93e13);
    box(x,y-.49*s,z,.078*s,.081*s,.079*s,gold);
    lathe(x,y-.52*s,z,[[0,.026*s,0xc21a14],[-.251*s,.071*s,0xf43a12]],true);
    if(detail)for(let i=0;i<10;i++){
      const a=i*.2*PI;
      for(let sgn of [-1,1]){
        const q=(k,d=0)=>[x+s*(.254-.031*k)*cos(a+d),y+s*sgn*k*.22,z+s*(.254-.031*k)*sin(a+d)];
        quad(q(0),q(0,.048),q(1,.048),q(1),0xd8220f);
      }
    }
  }
  function finish(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    geo.computeVertexNormals();
    const m=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}));
    m.castShadow=true;group.add(m);return group;
  }
  return {detail,group,box,rod,quad,shade,lamp,lathe,finish};
}

export function riverCraft(stage=0){
  const {detail,box,rod,quad,shade,lamp,lathe,finish}=workshop(stage,'乌篷船');
  const sheer=t=>.405+(.34-.095*t)*pow(abs(t),3.5);
  const beam=t=>.752-.702*pow(abs(t),2.32);
  const steps=detail?32:14;
  for(let i=0;i<steps;i++){
    const a=2*i/steps-1,b=2*(i+1)/steps-1;
    const V=(u,s,f,k)=>[u*(2.144+.356*k),-.21+(.21+sheer(u))*k,s*beam(u)*f];
    const deck=(u,s,delta=0)=>[u*2.5,sheer(u)-.066+delta,s*beam(u)];
    quad(deck(a,-1),deck(b,-1),deck(b,1),deck(a,1),shade(abs(a)<.48?0x633721:0xaf663b,i%2?1.12:.86));
    if(detail)quad(deck(a,-1,.005),deck(a+.006,-1,.005),deck(a+.006,1,.005),deck(a,1,.005),iron);
    for(let s of [-1,1]){
      let rows=[[.47,0,0x1b1b26],[.76,.37,0x452029],[.886,.59,0x6e3121],[.973,.85,0x8a452b],[1,1,0x4d2421]];
      for(let j=1;j<rows.length;j++){
        const [m,k,c]=rows[j-1],[M,K,C]=rows[j];
        quad(V(a,s,m,k),V(b,s,m,k),V(b,s,M,K),V(a,s,M,K),c,C);
        if(detail)quad(V(a,s,M+.003,K-.016),V(b,s,M+.003,K-.016),V(b,s,M+.004,K),V(a,s,M+.004,K),iron);
      }
      rod(V(a,s,1,1),V(b,s,1,1),.079,0x8a462a);
      if(detail)rod(V(a,s,.979,.847),V(b,s,.979,.847),.026,0xc2742c);
    }
  }
  for(let s of [-1,1]){
    box(s*2.489,sheer(s)-.031,0,.081,.126,.18,iron);
    box(s*2.481,sheer(s)+.046,0,.105,.039,.184,gold);
    rod([s*2.488,sheer(s)-.055,0],[s*2.154,-.231,0],.116,0x3d2024);
    box(s*1.616,.522,0,.141,.096,.862,0x87462b);
    box(s*1.616,.43,0,.096,.234,.569,timber);
  }
  // Two overlapping barrel vaults. Split bamboo bows spring from the rails,
  // with oil-blackened matting laid across them and tied down at the ends.
  function canopy(lo,hi,rise,width){
    const N=detail?18:8;
    const cover=(x,t,h=0)=>[x,.434+(rise+h)*sin(t),cos(t)*(width+h)];
    for(let i=0;i<N;i++){
      const a=PI*i/N,b=PI*(i+1)/N;
      const c=shade(i%2?0x222331:0x242734,.56+1.44*sin(a));
      quad(cover(lo,a),cover(hi,a),cover(hi,b),cover(lo,b),c,shade(c,.84+.26*sin(b)));
      for(let k=0;k<=4;k++){
        const u=lo+k*(hi-lo)*.25,w=k%4?.03:.058;
        quad(cover(u-w,a,.014),cover(u+w,a,.014),cover(u+w,b,.014),cover(u-w,b,.014),k%4?0x725744:0x975420,k%4?0x56453f:0xde9e53);
      }
      if(detail){
        const m=(a+b)*.5;
        for(let k=0;k<9;k++){
          const u=lo+k*(hi-lo)/9;
          const r=k%2?m:a;
          quad(cover(u,r,.009),cover(u+.073,r,.009),cover(u+.073,r+.018,.009),cover(u,r+.018,.009),shade(c,1.56));
        }
      }
    }
    for(let x of [lo,hi]){
      for(let j=0;j<8;j++){
        const t=PI*j/8,v=PI*(j+1)/8;
        quad(cover(x,t),cover(x,v),[x,.418,cos(v)*width],[x,.418,cos(t)*width],0x723416,0xf7c479);
      }
      const X=x+(x===lo?-.01:.01);
      for(let s of [-1,1]){
        for(let k=0;k<3;k++){
          const z=width*(.13+.277*k);
          const h=rise*Math.sqrt(1-z*z/(width*width));
          box(X,.434+h*.5,z*s,.038,h,.031,0x552c20);
        }
      }
      box(X,.873,0,.041,.036,width*1.65,timber);
    }
  }
  canopy(-1.031,.429,1.105,.69);canopy(.594,1.272,.975,.603);
  for(let sign of [-1,1]){
    box(-.29,.485,sign*.698,1.66,.13,.061,timber);
    box(.94,.508,sign*.61,.87,.138,.059,timber);
    for(let k of [-.825,.293,1.067]){
      const z=sign*beam(k/2.5);
      box(k,.421,z,.029,.143,.102,0xbc804e);
      box(k+.055,.423,z,.033,.148,.097,0xe0aa6a);
    }
  }
  // Bow light and a coil of line around its low cleat.
  box(-1.439,1.098,0,.058,1.477,.054,0x613023);
  rod([-1.348,1.791,0],[-1.972,1.842,0],.053,timber);
  rod([-1.446,1.565,0],[-1.678,1.801,0],.042,gold);
  box(-1.846,1.688,0,.016,.306,.013,iron);
  lamp(-1.846,1.286,0,.781);
  box(-2.155,.653,0,.092,.199,.092,iron);
  box(-2.155,.744,0,.178,.061,.102,gold);
  if(detail)for(let j=0;j<4;j++){
    const r=.081+.017*j,y=.626+.013*j;
    lathe(-2.155,y,0,[[0,r,0x754127],[.019,r+.016,0xd29a56],[.037,r,0x985939]],true);
  }
  // Scull with a wrapped fulcrum and a flattened blade in the water.
  box(1.855,.593,.334,.087,.376,.088,timber);
  box(1.855,.728,.334,.141,.116,.139,gold);
  rod([1.343,1.047,.135],[3.055,.108,.795],.067,0xa26132);
  rod([2.791,.224,.711],[3.649,-.298,.988],.22,0x763821,.044);
  for(let i=0;i<5;i++)box(1.848,.608+i*.025,.348,.133,.016,.154,0xcda16a);
  return finish();
}

export function arch(stage=0){
  const {detail,group,box,rod,quad,shade,lathe,lamp,finish}=workshop(stage,'风栖渡牌坊');
  const navy=0x142839;
  for(let s of [-1,1]){
    const x=2.524*s;
    box(x,-.131,0,.648,.77,.94,0x635758);
    box(x,.422,0,.572,.357,.748,0x857365);
    for(let y of [.238,.623])box(x,y,0,.636,.111,.813,0x665d5d);
    if(stage===1)box(x,3,0,.41,4.768,.416,red);
    else lathe(x,0,0,[[.65,.256,0x532129],[.84,.232,red],[3.94,.201,0xc4371d],[5.573,.197,red]]);
    for(let y of [.78,3.84,4.75,5.243]){
      box(x,y,0,.489,.154,.498,jade);
      for(let m of [-1,1])box(x,y+.081*m,0,.504,.034,.503,gold);
    }
    for(let d of [-1,1]){
      box(x,.433,.38*d,.384,.218,.026,0x594e49);
      box(x,.434,.4*d,.291,.129,.024,0x827c70);
      box(x,3.944,.428*d,.146,.184,.664,timber);
      box(x,3.854,.668*d,.031,.31,.034,gold);
      lamp(x,3.435,.664*d,.847);
    }
    box(x,4.077,0,.565,.168,.914,red);
    box(x,4.168,0,.636,.082,.965,navy);
  }
  box(0,4.398,0,5.881,.359,.404,red);
  box(0,4.398,0,5.901,.199,.421,jade);
  box(0,5.243,0,5.805,.21,.444,red);
  for(let y of [4.27,4.534,5.126,5.382])box(0,y,0,5.93,.046,.462,gold);
  for(let x of [-1.941,-1.308,1.308,1.941]){
    box(x,4.848,0,.112,.643,.176,red);
    box(x,4.611,0,.253,.092,.235,jade);
    box(x,5.071,0,.291,.107,.274,jade);
  }
  for(let x of [-2.484,-1.667,-.833,0,.833,1.667,2.484]){
    box(x,5.442,0,.247,.152,.669,jade);
    box(x,5.557,0,.532,.127,.794,red);
    box(x,5.641,0,.72,.071,1.083,navy);
    for(let d of [-1,1])for(let s of [-1,1]){
      rod([x+s*.164,5.523,d*.269],[x+s*.273,5.719,d*.543],.112,gold);
    }
  }
  box(0,5.758,0,5.524,.199,1.219,red);
  box(0,5.809,0,5.583,.122,1.391,jade);
  if(detail){
    for(let facing of [-1,1]){
      for(let j=-13;j<=13;j++){
        const x=j*.206,z=.214*facing;
        quad([x-.089,4.398,z],[x,4.449,z],[x+.089,4.398,z],[x,4.341,z],j%2?0x52a399:gold);
      }
      for(let s of [-1,1]){
        for(let i=0;i<4;i++){
          const x=s*(1.128+.331*i),y=4.847,z=facing*.161;
          for(let m of [-1,1]){
            rod([x-.204,y,z],[x,y+m*.162,z],.044,gold);
            rod([x,y+m*.162,z],[x+.204,y,z],.044,gold);
          }
        }
      }
    }
  }
  // Soaring eaves and articulated ridge ends. Four slopes meet on hip curves.
  for(let k=0;k<4;k++){
    const front=k%2===0,sign=k<2?1:-1;
    const V=(u,t,y=0)=>{
      const x=(front?u:1)*sign*(3.001-.98*t),z=(front?1:u)*sign*(1.137-1.066*t);
      return [x,5.849+.994*(.22*t+.78*t*t)+.639*pow(abs(u),4)*(.998-.72*t)+y,z];
    };
    const N=detail?(front?32:12):8,M=stage===2?2:5;
    for(let i=0;i<N;i++){
      let a=2*i/N-1,b=2*(i+1)/N-1;
      quad(V(a,0),V(b,0),V(b,0,-.066),V(a,0,-.066),edge,gold);
      quad(V(a,0,-.066),V(b,0,-.066),V(b,0,-.19),V(a,0,-.19),navy,red);
      quad(V(a,0,-.188),V(b,0,-.188),[.01*b,5.752,0],[.01*a,5.752,0],timber,iron);
      for(let j=0;j<M;j++){
        const t=j/M,q=(j+1)/M,C=shade(front?0x1f4655:0x123047,.88+(i%3)*.083);
        if(stage===1){
          let c=V(b,q),d=V(a,q),e=[c[0],V(b,t)[1],c[2]],f=[d[0],V(a,t)[1],d[2]];
          quad(V(a,t),V(b,t),e,f,C);quad(f,e,c,d,navy);
        }else{
          quad(V(a,t),V(b,t),V(b,q),V(a,q),C,shade(C,1.28));
          if(detail){
            const e=a+.23*(b-a);
            quad(V(a,t,.014),V(e,t,.014),V(e,q,.014),V(a,q,.014),0x366577,0x5e897f);
          }
        }
      }
    }
    const tip=front?1:-1;
    for(let j=0;j<M;j++)rod(V(tip,j/M,.041),V(tip,(j+1)/M,.041),.095,gold);
    const [x,y,z]=V(tip,0);
    rod([x*.97,y+.01,z*.971],[x*1.025,y+.278,z*1.047],.094,gold);
    rod([x*.975,y-.112,z*.977],[x*.975,y-.453,z*.977],.027,red);
    box(x*.975,y-.453,z*.977,.108,.121,.106,gold);
    lathe(x*.975,y-.541,z*.977,[[0,.035,0xc42316],[-.37,.076,0xe53518]],true);
  }
  for(let s of [-1,1]){
    const ridge=t=>[2.023*s*t,6.913+.181*t**4,0];
    for(let i=0;i<6;i++){
      rod(ridge(i/6),ridge((i+1)/6),.186,navy);
      const raised=t=>{const a=ridge(t);a[1]+=.103;return a};
      rod(raised(i/6),raised((i+1)/6),.062,gold);
    }
    rod([1.798*s,7.128,0],[2.116*s,7.388,0],.111,gold);
    rod([2.116*s,7.396,0],[2.124*s,7.549,0],.076,gold);
  }
  lathe(0,7.005,0,[[0,.164,red],[.106,.096,gold],[.204,.143,edge],[.419,0,gold]]);
  box(0,4.891,0,2.32,.952,.632,navy);
  for(let s of [-1,1]){
    box(0,4.891+.467*s,0,2.4,.061,.664,gold);
    box(1.15*s,4.891,0,.058,.955,.664,gold);
  }
  if(typeof document!=='undefined'){
    const c=document.createElement('canvas');c.width=768;c.height=288;
    const g=c.getContext('2d');
    g.fillStyle='#113336';g.fillRect(0,0,768,288);
    g.strokeStyle='#d69a47';g.lineWidth=5;g.strokeRect(11,11,746,266);
    g.fillStyle='#ffdb8c';g.textAlign='center';g.textBaseline='middle';
    g.font='bold 192px Brush,"Kaiti SC",KaiTi,"Noto Serif CJK SC",serif';
    [...'风栖渡'].forEach((letter,i)=>g.fillText(letter,161+i*223,155));
    const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
    texture.magFilter=stage<2?T.NearestFilter:T.LinearFilter;
    const mat=new T.MeshBasicMaterial({map:texture}),geo=new T.PlaneGeometry(2.214,.838);
    for(let s of [-1,1]){
      const plane=new T.Mesh(geo,mat);plane.position.set(0,4.89,.328*s);
      if(s<0)plane.rotation.y=PI;group.add(plane);
    }
  }
  return finish();
}
