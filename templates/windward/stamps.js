// Small landscape studies for the five scenes.
export const studies=[
 ['autumn','枫林秋渡','#f6b14a','#434452','#ca4729','#fff3c5'],
 ['rain','江南烟雨','#bddddd','#244656','#708f87','#d4e4df'],
 ['immortal','青绿仙山','#86eee2','#075e7a','#85bbb8','#ffe8af'],
 ['tang','盛唐灯夜','#2b3d83','#100f32','#de5b20','#ffe998'],
 ['ink','水墨江山','#f4eddc','#1b2c30','#7c897d','#c83829']
];
export function roundel(i){
 const c=document.createElement('canvas');c.width=c.height=108;
 const g=c.getContext('2d'),[,,sky,dark,tint,sun]=studies[i];
 function fill(a,color){
   g.beginPath();for(let j=0;j<a.length;j+=2)g.lineTo(a[j],a[j+1]);
   g.fillStyle=color;g.closePath();g.fill()
 }
 function circle(x,y,r,color){g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
 const gradient=g.createLinearGradient(0,5,0,100);
 gradient.addColorStop(0,sky);gradient.addColorStop(.71,i===3?'#ec8556':'#fff5d5');gradient.addColorStop(1,i===1?'#497f8a':dark);
 g.fillStyle=gradient;g.fillRect(0,0,108,108);
 if(i!==1)circle(i===3?29:67,29,i===2?15:13,sun);
 for(let j=0;j<3;j++){
   let a=[];
   for(let x=0;x<111;x++){
     let y=35+18*j+11*Math.sin(x*.09+j)+6*Math.sin(x*.16+j)+2*Math.cos(x*.38);
     if(i===2)y+=12*Math.cos(x*.13);
     a.push(x,y)
   }
   g.globalAlpha=.19+j*.17;fill([...a,111,87,0,87],dark)
 }
 g.globalAlpha=1;
 if(i===0||i===4){
   fill([0,97,11,71,40,50,59,31,46,53,23,70,70,67,53,71,23,73,14,88,0,98],dark);
   for(let j=0;j<80;j++)circle(27+26*Math.cos(j*2.4)+8*Math.sin(j*.78),44+17*Math.sin(j*1.34)+j%7,3+j%6,i===4?dark:j%4===0?'#ff9222':tint);
   fill([0,82,28,79,84,91,114,77,114,111,0,111],dark)
 }else if(i===3||i===1){
   for(let j=0;j<(i===3?3:2);j++){
     let x=i===3?63:22+52*j,y=i===3?79-j*21:78-8*j,w=21-(i===3?j*4:0);
     g.fillStyle=i===3?dark:'#f9f1de';g.fillRect(x-w,y-20,w*2,24);
     for(let k=-2;k<3;k++){g.fillStyle=i===3?sun:dark;g.fillRect(x+k*6-2,y-13,3,12)}
     fill([x-w-13,y-27,x-w,y-24,x,y-40,x+w,y-24,x+w+13,y-27,x+w,y-15,x-w,y-15],dark)
   }
 }else{
   fill([0,83,26,63,30,32,38,24,51,82,69,71,86,51,100,82,108,110,0,110],dark);
   fill([31,39,33,37,28,84,23,88],sun)
 }
 return c
}
