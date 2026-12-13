import * as T from './three.module.js';

// The horizon is painted once as an unrolled panorama. Each ridge has a
// separate wash, a broken contour and fine vertical brushstrokes.
export function sky(stage){
 const c=document.createElement("canvas"),w=c.width=4096,h=c.height=1280,pi=Math.PI;
 const g=c.getContext('2d'),k=w/(2*pi),mid=h/2;
 let seed=20947;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const {cos,sin,exp,min,max,pow}=Math;
 const rect=(x,y,a,b,col)=>{g.fillStyle=col;g.fillRect(x,y,a,b)};
 function disc(x,y,a,b,col){g.fillStyle=col;g.beginPath();g.ellipse(x,y,a,b,0,0,2*pi);g.fill()}
 function stroke(x,y,u,v,width,col){g.lineWidth=width;g.strokeStyle=col;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
 function fade(y0,y1,colors){
   let q=g.createLinearGradient(0,y0,0,y1);
   colors.forEach((rgb,i)=>q.addColorStop(i/(colors.length-1),rgb));return q
 }
 const ink=stage===3||stage===9,dusk=stage===5,rain=stage===6,celestial=stage===7,night=stage===8;
 const quiet=rain||stage===9;
 const sun=night?'#fffbdc':ink?'#dc4432':celestial?'#fff9f1':'#fff8cf';
 const air=night?'#162247':rain?'#a3bdbf':celestial?'#cbf2eb':ink?'#d7e3d6':dusk?'#efc09c':'#d9e4ce';
 const sky=night?['#070e2b','#101e57','#2f437b','#a46276']:rain?['#30455e','#557485','#9dbabf','#cad8d8']:celestial?['#2e4583','#367da6','#6fdada','#fef7e0']:ink?['#528782','#9cb8ac','#ebead5','#f4efd9']:dusk?['#11283e','#3b536f','#b78075','#ffcc93']:['#0f3047','#2e6b79','#89b5ae','#f9e8c3'];
 const mountains=night?['#665780','#3c437b','#2b3565','#192855','#111f40']:rain?['#8ca7af','#6c929d','#427888','#345f6a','#1a4c51']:celestial?['#92cddd','#60bbc5','#48adb4','#347f99','#24637a']:ink?['#a7bcb2','#7b9995','#578983','#2d6366','#18464c']:dusk?['#c69a8e','#a27677','#825d66','#434762','#192d4c']:['#95b5af','#689d9d','#438187','#22616e','#134454'];
 rect(0,0,w,h,air);rect(0,0,w,mid,fade(107,mid-27,sky));
 const sx=w*.5-.176*k,sy=mid-.231*k;
 function glow(x,y,r,col){
   let f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,col);f.addColorStop(1,'#ffe39100');rect(x-r,y-r,2*r,2*r,f)
 }
 function wash(x,y,ww,hh,col){
   g.save();g.translate(x,y);g.scale(ww,hh);const q=g.createRadialGradient(0,0,.05,0,0,1);
   q.addColorStop(0,col);q.addColorStop(1,col.slice(0,7)+'00');rect(-1,-1,2,2,q);g.restore()
 }
 if(night)for(let i=0;i<970;i++)disc(rand()*w,mid-rand()*385-102,rand()*.84+.18,rand()*.86+.22,'#fffce4bc');
 if(!night&&!quiet)glow(sx,sy,328,celestial?'#f5e4f2d2':dusk?'#ffbd71ff':'#ffde96f0');
 for(let i=0;i<154;i++){
   let x=rand()*w,y=mid-72-rand()*238,a=68+rand()*240,dy=2+rand()*14;
   for(let j=0;j<11;j++){
     const u=rand();
     wash(x+u*a,y-dy*sin(u*pi)-rand()*dy,10+rand()*a*.41,rand()*dy*1.2,night?'#a392d015':dusk?'#ffbb9847':'#fffbe555')
   }
 }
 if(!rain){if(!quiet)glow(sx,sy,98,night?'#fde9ff66':'#fff2ae');disc(sx,sy,29,29,sun)}
 const gaussian=(d,r)=>exp(-(d*d)/(r*r));
 for(let pass=0;pass<5;pass++){
   const col=mountains[pass],points=new Float32Array(w+1),s=rand()*50;
   let ridges=[];
   for(let j=0;j<52;j++){
      let x=rand()*w;
      if(x>1430&&x<2570)continue;
      ridges.push([x,rand()*69+20,(.49+.51*rand())*(240-pass*30)])
   }
   const poses=[
    [[1442,61,198],[1537,66,319],[1620,71,231],[1735,49,152],[1853,47,128],[1985,42,105],[2068,75,183],[2160,41,243],[2190,38,209],[2250,60,130],[2350,82,187],[2410,45,212],[2520,50,255]],
    [[1460,28,220],[1563,61,212],[1658,28,163],[1698,40,135],[1770,68,110],[1846,42,92],[2019,35,123],[2056,34,159],[2110,58,181],[2222,61,150],[2318,32,235],[2354,36,255],[2427,98,204],[2521,83,190]],
    [[1455,79,157],[1558,36,194],[1625,58,148],[1694,66,131],[1780,57,96],[1853,49,51],[2020,38,71],[2101,36,116],[2134,35,126],[2245,90,68],[2330,42,152],[2379,46,183],[2440,68,169],[2529,100,110]],
    [[1466,80,133],[1570,55,162],[1640,72,90],[1700,70,65],[1783,53,72],[1870,45,28],[2040,68,59],[2180,66,70],[2327,70,125],[2365,56,130],[2448,49,98],[2500,91,111]],
    [[1440,125,130],[1572,58,107],[1622,39,84],[1661,80,66],[1820,57,16],[2110,57,32],[2214,84,67],[2344,66,65],[2453,80,98],[2533,64,108]]
   ];
   ridges.push(...poses[pass]);
   for(const [cx,r,ht] of ridges){
     for(let x=Math.floor(cx-r*2);x<=cx+r*2;x++){
       const idx=(x+w)%w,dist=Math.abs((x-cx)/r);
       points[idx]=max(points[idx],ht*exp(-pow(dist,2.53)));
     }
   }
   g.beginPath();g.moveTo(0,mid+2);
   for(let x=0;x<=w;x++){
     const fn=(a)=>sin(a*x/k+s+cos(a*x*.31/k));
     let v=points[x%w];
     let val=v*(1+.048*fn(125)+.034*fn(316)+.018*fn(742))+(rand()-.5)*3;
     points[x]=mid-5-val;
     g.lineTo(x,points[x])
   }
   g.lineTo(w,mid+3);g.closePath();
   g.fillStyle=fade(mid-194+pass*12,mid+5,[col,col,col+'e5',air]);g.fill();
   g.save();g.clip();
   for(let x=0;x<w;x+=1+rand()*5|0){
     let y=points[x],j=rand()*113,length=1+rand()*7,dx=sin(x*.08)*6;
     stroke(x,y-1,x+dx,y+j,length,rand()<.48?'#0a213519':'#fff8cd17')
   }
   g.restore();
   for(let x=0;x<w;x+=2+rand()*5|0){
     let y=points[x],d=1.1+rand()*(pass+1)*.94;
     if(y<mid-63&&rand()>.35){
       stroke(x,y+1,x+1,y-d,1,col+'b0');disc(x,y-d*.64,d*.71,d*.55,col+'a0')
     }
   }
   for(let i=0;i<148;i++){
     let x=rand()*w,y=mid-15-rand()*(108-pass*13);
     wash(x,y,26+rand()*155,1.7+rand()*14,air+'9b')
   }
   if(!quiet&&!night&&!celestial&&(pass===1||pass===3))glow(sx,sy,226,'#ffda8d5d');
   if(pass<4)rect(0,mid-76,w,79,fade(mid-76,mid+2,[air+'00',air+'6a',air]))
 }
 rect(0,mid-45,w,49,fade(mid-45,mid,[air+'00',air]));
 if(!quiet&&!night)glow(sx,sy,108,'#ffdb8c99');
 if(!rain)disc(sx,sy,30,30,sun);
 if(night)wash(sx,sy,84,84,'#f1e7ff68');
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=T.RepeatWrapping;
 const geo=new T.CylinderGeometry(360,360,360*h/k,160,1,true);
 const pos=geo.attributes.position,uv=geo.attributes.uv;
 for(let i=0;i<pos.count;i++)uv.setX(i,1-i%161/160);
 const mat=new T.MeshBasicMaterial({map:tx,fog:false,side:T.BackSide,depthWrite:false});
 const mesh=new T.Mesh(geo,mat);mesh.renderOrder=-100;mesh.frustumCulled=false;
 return mesh
}
