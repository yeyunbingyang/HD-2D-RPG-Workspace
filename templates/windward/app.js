import * as T from './three.module.js';
import {studies,roundel} from './stamps.js';
import {poetry} from './poetry.js';
import {world,elevation} from './world.js';
import {water} from './water.js';
import {shot,weather,vistas,lookout} from './journey.js';
import {finish} from './finish.js';
import {setSound,chime} from './sound.js';
import {art,steps} from './chapters.js';
import {icons} from './icons.js';

const $=id=>document.getElementById(id);
const clamp=T.MathUtils.clamp;
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const icon=(el,name)=>{el.innerHTML=icons[name]};
document.querySelectorAll('[data-icon]').forEach(el=>icon(el,el.dataset.icon));
const hint=(id,text)=>{$(id).dataset.tip=text;$(id).setAttribute('aria-label',text)};
function press(id,on){$(id).setAttribute('aria-pressed',String(on))}
let msg;
function notify(s){
 $('notice').textContent=s;$('notice').classList.add('on');
 clearTimeout(msg);msg=setTimeout(()=>$('notice').classList.remove('on'),1880)
}
function error(message){
 $('loading').classList.remove('ready');
 $('loading').querySelector('span').textContent=message;$('loading').querySelector('i').hidden=true;
}
function start(){
 const view=$('view'),fade=$('fade'),screen=$('scene');
 const renderer=new T.WebGLRenderer({canvas:view,alpha:false,powerPreference:'high-performance',antialias:false});

 const scene=new T.Scene(), camera=new T.PerspectiveCamera(54,1,.08,800);
 camera.rotation.order='YXZ';
 const env=world(scene),lake=water(),ambient=weather(scene),draw=finish(renderer);scene.add(lake.mesh);
 const keys=new Set(),verse=poetry(scene),options=new URLSearchParams(location.search||'');
 let chosen=Math.max(0,studies.findIndex(s=>s[0]===options.get('look'))),style=-1;
 let framing=0,focus=0,taking=false;
 function chooseLook(i){
   chosen=i;
   [...$('looks').children].forEach((btn,j)=>btn.setAttribute('aria-pressed',String(i===j)))
 }
 for(let [i,[id,label]] of studies.entries()){
    const btn=document.createElement('button'),labelEl=document.createElement('span');
    labelEl.textContent=label;btn.append(labelEl,roundel(i));$('looks').append(btn);
    btn.setAttribute('aria-label',label);btn.onclick=()=>chooseLook(i)
 }
 chooseLook(chosen);
 function compose(i){
    framing=i;
    [...$('framings').querySelectorAll('button[data-view]')].forEach((btn,j)=>btn.setAttribute('aria-pressed',String(i===j)));
    reset();
 }
 for(const [i,[key,label]] of vistas.entries()){
    const b=document.createElement('button');b.textContent=label;b.dataset.view=key;b.onclick=()=>compose(i);
    $('framings').insertBefore(b,$('photo'))
 }
 function photograph(){
   if(taking)return;
   taking=true;
   try{
     draw(scene,camera,reading&&level===0?-1:stage,style,focus);
     const name='风栖渡·'+studies[chosen][1]+'·'+art[stage][1]+'.png';
     view.toBlob(blob=>{
       taking=false;
       if(!blob){notify('此浏览器无法保存图像');return}
       const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(blob);
       a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
     },'image/png')
   }catch{taking=false;notify('此浏览器无法保存图像')}
 }
 $('photo').onclick=photograph;
 let progress=0,stage=-1,mode='tour',playing=false,locked=false,lockPosition=0,reading=false,level=5,clock=0;

 let yaw=0,pitch=0,fov=54,zoomTo=54,ptr=null,autostudy=false,lastStep=0,clean=false;
 let last=performance.now(),freeFly=false,wasPlaying=false,bookYaw=0,bookPitch=0;
 let w=0,h=0,frameReq=0;
 const scratch=new T.Vector3(),forward=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3(0,1,0);
 function resize(){
   w=Math.max(16,screen.clientWidth);h=Math.max(16,screen.clientHeight);
   renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1,Math.sqrt(4800000/(w*h))));
   renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
 }
 function paintControls(){
   const free=mode==='free',on=free?freeFly:playing;
   press('tour',mode==='tour');press('explore',free);press('scenic',mode==='scenic');press('lock',locked||free);
   $('lock').hidden=mode==='scenic';$('framings').hidden=reading||mode!=='scenic';
   $('dragHint').textContent='拖动环视';
   $('freeHelp').hidden=!free;
   $('lock').disabled=free;
   icon($('lock'),locked||free?'lock-keyhole':'lock-keyhole-open');
   hint('lock',free?'自由探索时固定机位切换画风':locked?'解锁导览机位':'锁定机位对比画风');
   icon($('play'),on?'pause':!free&&progress>=5?'rotate-ccw':'play');
   hint('play',(free?(freeFly?'暂停飞行':'向前飞行'):playing?'暂停导览':progress>=5?'重新播放':'播放导览')+' · 空格');
   
 }
 function setStep(i){
   level=i;lastStep=clock;env.setLevel(level);
   const row=steps[i];
   for(const [j,b] of [...$('chapters').children].entries())b.setAttribute('aria-pressed',String(i===j));
   $('noteHead').textContent=row[1];$('noteText').textContent=row[2];$('source').textContent=row[3];$('code').textContent=row[4];$('studyCount').textContent='构建进度　'+(i+1)+' / 6';
   icon($('run').querySelector('i'),autostudy?'pause':'play');
   $('run').querySelector('span').textContent=autostudy?'暂停播放':i===5?'重新构建':'逐层播放';
 }
 function setRoute(){
   const next=location.hash==='#making';if(reading===next)return;
   if(next&&clean)hideUI(false);
   reading=next;document.body.classList.toggle('reading',next);
   for(let id of ['hud','handbook','mode','looks'])$(id).hidden=next;
   for(let id of ['making','back','studyHint'])$(id).hidden=!next;
   document.title=next?'制作手记 · 风栖渡':'风栖渡 · 山河绘卷';
   if(next){
     wasPlaying=playing;playing=false;keys.clear();bookYaw=bookPitch=0;
     if(mode==='free'){savedPosition.copy(camera.position);savedRotation.copy(camera.rotation)}
     $('making').scrollTop=0;setStep(0)
   }else{
     autostudy=false;playing=wasPlaying;setStep(5);
     if(mode==='free'){camera.position.copy(savedPosition);camera.rotation.copy(savedRotation)}
   }
   resize();paintControls()
 }
 const savedPosition=new T.Vector3(),savedRotation=new T.Euler();
 function capture(){
   if(reduced||stage===-1||!view.width)return;
   fade.width=view.width;fade.height=view.height;const ctx=fade.getContext('2d');
   ctx.drawImage(view,0,0);
   fade.getAnimations().forEach(a=>a.cancel());
   fade.animate([{opacity:1},{opacity:0}],{duration:520,easing:'ease-in-out'})
 }
 function words(){
   const details=[
     ['像素枫林映入流水，木桥通向山间客栈。','细雨落入河道，白墙黛瓦在雾中若隐若现。','悬瀑穿过云海，青绿群峰托起楼阁。','灯火映红河面，飞檐在月下连成一线。','远山留白，朱日与桥边的灯笼遥相呼应。'],
     ['回到桥头，看灯火与远山一起落入水中。','烟雨笼住粉墙，水巷里漾开一圈圈涟漪。','鹤群掠过悬峰，云间的水落入碧潭。','天灯飞上重檐，焰火在宫阙上空绽开。','墨色层层退去，江面只余一抹朱红。']
   ];
   $('description').textContent=stage===0?details[0][chosen]:stage===5?details[1][chosen]:art[stage][2]
 }
 function configure(n){
   stage=n;env.setStage(n);env.setLevel(level);chime(n);
   const row=art[n];
   $('counter').textContent='0'+(n+1);$('sub').textContent=row[3];
   $('name').textContent=row[1];words();
   $('timeline').setAttribute('aria-valuetext',row[0]);
   [...$('dots').children].forEach((d,i)=>{d.className=i===n?'active':i<n?'passed':''});
   [...$('labels').children].forEach((e,i)=>{e.classList.toggle('active',i===n);e.setAttribute('aria-pressed',String(i===n))});
   if(!reduced)$('chapter').animate([{opacity:.4,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:350})
 }
 function showProgress(){
   $('timeline').value=progress;$('progress').style.width=progress*20+'%';
 }
 function seek(p){
   playing=false;freeFly=false;progress=clamp(p,0,5);
   if(mode==='tour'&&!locked){pitch=0;yaw=0}

   showProgress();paintControls()
 }
 function reset(){
   yaw=pitch=bookPitch=bookYaw=0;zoomTo=54;
   if(mode==='free'&&!reading){shot(camera,0);freeFly=false;paintControls()}
 }
 function switchMode(next){
   if(mode===next)return;
   mode=next;playing=freeFly=locked=false;keys.clear();showProgress();
   if(next==='scenic')compose(framing);else if(next==='tour')reset();else notify('按住 W A S D 移动，Q E 升降，空格自动飞行');
   paintControls()
 }
 function play(){
   if(reading){$('run').click();return}
   if(mode==='free'){freeFly=!freeFly;if(freeFly)notify('自动飞行中，拖动转向，空格暂停')}
   else{if(!playing&&progress>=5){progress=0;showProgress();if(!locked)reset();}playing=!playing}
   paintControls()
 }
 function hideUI(state){
   clean=state;document.body.classList.toggle('clean',state);$('restore').hidden=!state
 }
 $('play').onclick=play;
 $('tour').onclick=()=>switchMode('tour');$('explore').onclick=()=>switchMode('free');$('scenic').onclick=()=>switchMode('scenic');
 $('reset').onclick=reset;
 $('clean').onclick=()=>hideUI(true);$('restore').onclick=()=>hideUI(false);
 $('lock').onclick=()=>{
   locked=!locked;
   if(locked)lockPosition=progress;else{pitch=0;yaw=0}
   paintControls();notify(locked?'机位已锁定，切换画风可原位对照':'镜头已跟随导览')
 };
 document.querySelector('.logo').onclick=()=>{wasPlaying=false;switchMode('tour');locked=false;reset();seek(0)};
 $('timeline').oninput=e=>seek(+e.currentTarget.value);
 for(const [i,row] of art.entries()){
   $('dots').append(document.createElement('span'));
   const b=document.createElement('button'),title=document.createElement('span');
   title.textContent=row[0];b.append(title);b.setAttribute('aria-label','切换到'+row[0]);b.onclick=()=>seek(i);$('labels').append(b);
   const s=document.createElement('button');s.textContent=steps[i][0];
   s.onclick=()=>{autostudy=false;setStep(i)};$('chapters').append(s)
 }
 $('run').onclick=()=>{autostudy=!autostudy;setStep(level===5&&autostudy?0:level)};
 $('sound').onclick=async()=>{
   const on=$('sound').getAttribute('aria-pressed')==='true';
   const enabled=await setSound(!on);press('sound',enabled);icon($('sound'),enabled?'volume-2':'volume-x');hint('sound',enabled?'关闭声音':'开启声音');
   if(!enabled&&!on)notify('当前浏览器未能启用声音')
 };
 $('full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{if(!reading)hideUI(true);notify('当前环境限制全屏，可用 F11 切换')}
 };
 document.addEventListener('fullscreenchange',()=>{const on=!!document.fullscreenElement;icon($('full'),on?'minimize':'maximize');hint('full',on?'退出全屏':'全屏观看');resize()});
 window.addEventListener('hashchange',setRoute);
 view.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    ptr={x:e.clientX,y:e.clientY,id:e.pointerId};view.setPointerCapture(e.pointerId)
 });
 view.addEventListener('pointermove',e=>{
   if(!ptr||ptr.id!==e.pointerId)return;
   let dx=(e.clientX-ptr.x)*.0036*fov/54,dy=(e.clientY-ptr.y)*.0036*fov/54;
   if(reading){bookYaw-=dx;bookPitch=clamp(bookPitch-dy,-.92,.33)}
   else if(mode==='free'){camera.rotation.y-=dx;camera.rotation.x=clamp(camera.rotation.x-dy,-1.46,.275)}
   else{yaw-=dx;pitch=clamp(pitch-dy,-1.05,.42)}
   ptr.x=e.clientX;ptr.y=e.clientY
 });
 view.addEventListener('lostpointercapture',()=>ptr=null);view.addEventListener('dblclick',reset);
 view.addEventListener('wheel',e=>{e.preventDefault();zoomTo=clamp(zoomTo+Math.sign(e.deltaY)*3,29,65)},{passive:false});
 window.addEventListener('blur',()=>{ptr=null;keys.clear()});
 window.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey)return;
  if(e.code==='Escape'){if(clean)hideUI(false);else if(reading)location.hash='tour';else if(mode!=='tour')switchMode('tour');else reset();return}
  if(e.code==='Space'&&(e.target.tagName!=='BUTTON'||!e.target.matches(':focus-visible'))){e.preventDefault();if(!e.repeat)play();return}
  if(e.code==='KeyR'){reset();return}
  if(reading)return;
  if(e.code==='KeyP'&&!e.repeat){photograph();return}
  if(e.code==='KeyC'&&!e.repeat)switchMode(mode==='scenic'?'tour':'scenic');
  if(e.code==='KeyH'&&!e.repeat){hideUI(!clean);return}
  if(e.code==='ArrowRight'||e.code==='ArrowLeft'){
    e.preventDefault();seek(Math.round(progress)+(e.code==='ArrowRight'?1:-1));return
  }
  if(/^Digit[1-6]$/.test(e.code))seek(+e.code.slice(-1)-1);
  if(['KeyW','KeyA','KeyS','KeyD','KeyE','KeyQ'].includes(e.code)&&mode!=='free')switchMode('free');
  keys.add(e.code)
 });
 window.addEventListener('keyup',e=>keys.delete(e.code));
 window.addEventListener('resize',resize);
 view.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(frameReq);error('图形上下文已中断，正在等待恢复。')});
 view.addEventListener('webglcontextrestored',()=>location.reload());
 function wander(dt){
    const speed=dt*(keys.has('ShiftLeft')||keys.has('ShiftRight')?28:8.2);
    const move=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
    camera.getWorldDirection(forward);side.crossVectors(forward,up).normalize();
    scratch.copy(forward).multiplyScalar(move('KeyW','KeyS')+(freeFly?1:0)).addScaledVector(side,move('KeyD','KeyA')).addScaledVector(up,move('KeyE','KeyQ'));
    if(scratch.lengthSq()>1)scratch.normalize();
    if(freeFly&&!keys.has('KeyQ')&&!keys.has('KeyE')){
      scratch.y=0;
      const x=camera.position.x,z=camera.position.z;
      let surface=0;
      for(let d=0;d<=22;d+=3)surface=Math.max(surface,elevation(x+forward.x*d,z+forward.z*d));
      let rise=16+surface-camera.position.y;
      camera.position.y+=clamp(rise,-5,7)*dt;
      if(!ptr)camera.rotation.x+=(-.28-camera.rotation.x)*(1-Math.exp(-dt*.55))
    }
    camera.position.addScaledVector(scratch,speed);
    const v=camera.position;
    const ground=Math.max(-1.45,elevation(v.x,v.z),Math.abs(v.x)<2.45&&Math.abs(v.z)<10?0:-2);
    v.y=clamp(v.y,ground+1.45,78);
 }
 function loop(now){
   let dt=clamp((now-last)/1000,0,.09);last=now;clock+=dt;
   if(reading&&autostudy&&clock-lastStep>=4.4){
      if(level>=4)autostudy=false;setStep(Math.min(5,level+1))
   }
   if(playing&&!reading){
     progress=clamp(progress+dt/11.5,0,5);if(progress>=5){playing=false;paintControls();if(mode==='tour')notify('选择「自由探索」，按空格飞往远山')}
     showProgress()
   }
   const n=reading?0:Math.round(progress);
   if(stage!==n||chosen!==style||(!reading&&$('counter').textContent!=='0'+(n+1))){
     if(stage!==-1&&!reduced){
       draw(scene,camera,stage,style,focus);capture()
     }
     if(chosen!==style){style=chosen;env.setStyle(style)}
     configure(n);last=performance.now()
   }
   focus=0;
   if(reading){
     shot(camera,0);camera.rotation.y+=bookYaw;camera.rotation.x=clamp(camera.rotation.x+bookPitch,-1.25,.21)
   }else if(mode==='tour'){
     shot(camera,locked?lockPosition:progress);
     camera.rotation.y+=yaw;camera.rotation.x=clamp(camera.rotation.x+pitch,-1.3,.2)
   }else if(mode==='scenic'){
      lookout(camera,framing);
      camera.rotation.y+=yaw;camera.rotation.x=clamp(camera.rotation.x+pitch,-1.37,.53);
      if(framing===1)focus=2.04;
   }else wander(dt);
   const newFov=reading?Math.min(65,zoomTo+6):mode==='scenic'&&framing>0?Math.max(24,zoomTo-8):zoomTo;
   fov+=(newFov-fov)*(1-Math.exp(-dt*11));camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld();
   env.update(camera,clock);
   ambient(clock,camera,n,level,style);verse(clock,camera,style,level);lake.mesh.visible=level>=1;lake.update(clock,camera,n,renderer,scene);
   draw(scene,camera,level===0?-1:n,style,focus);
   if(!$('loading').classList.contains('ready'))$('loading').classList.add('ready');
   frameReq=requestAnimationFrame(loop)
 }
 resize();
 const spot=vistas.findIndex(a=>a[0]===options.get('view'));
 if(spot>=0){framing=spot;switchMode('scenic');if(spot>0)fov=46}
 if(Number.isInteger(+options.get('stage'))&&+options.get('stage')>0)progress=clamp(+options.get('stage')-1,0,5);
 paintControls();setRoute();showProgress();loop(performance.now())
}
function openWorld(){
 try{start()}catch(err){console.error(err);error('无法启动三维场景。请在支持 WebGL 2 的桌面浏览器中开启图形加速后重试。')}
}
if(document.fonts?.load){
  Promise.race([
    document.fonts.load('155px Brush','风栖渡客栈酒'),
    new Promise(resolve=>setTimeout(resolve,1200))
  ]).then(openWorld,openWorld)
}else openWorld()
