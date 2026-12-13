import * as T from './three.module.js';

// Scene-linear compositing, with a separate ink pass for the brushwork chapter.
export function finish(renderer){
 const target=new T.WebGLRenderTarget(1,1,{depthBuffer:true,samples:2});
 target.depthTexture=new T.DepthTexture(1,1);
 const plane=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const uniforms={depthMap:{value:target.depthTexture},look:{value:0},focus:{value:0},frame:{value:target.texture},stepUV:{value:new T.Vector2()},phase:{value:0},sun:{value:new T.Vector2()}};
 const mat=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
 vertexShader:`varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 uniform sampler2D frame,depthMap;
 uniform float look,focus;
 uniform vec2 stepUV,sun;
 uniform float phase;
 varying vec2 p;
 float grain(vec2 uv){return fract(52.982*fract(dot(uv,vec2(.06711056,.00583715))));}
 float lum(vec3 a){return dot(a,vec3(.2126,.7152,.0722));}
 void main(){
   vec3 c=texture2D(frame,p).rgb;
   vec2 d=p-vec2(.5);
   float depth=texture2D(depthMap,p).x;
   float viewZ=.08/(1.-depth*.9999);
   float farFocus=focus>0.?smoothstep(focus+.31,focus+1.7,viewZ):1.;
   float rad=0.;
   if(focus>0.)rad=farFocus*(focus<1.65?.024:.011);
   else if(phase==0.)rad=.0017*smoothstep(32.,108.,viewZ);
   if(rad>.00008){
      vec3 circle=vec3(0.);float weights=0.;
      float phi=grain(gl_FragCoord.xy)*6.28;
      for(int j=0;j<28;j++){
        float a=float(j)+.5;
        vec2 off=vec2(cos(a*2.4+phi),sin(a*2.4+phi))*sqrt(a/28.)*vec2(stepUV.x/stepUV.y,1.)*rad;
        vec2 st=clamp(p+off,0.,1.);
        float z=.08/(1.-texture2D(depthMap,st).r*.9999);
        float weight=focus>0.?smoothstep(focus+.16,focus+.39,z):1.;
        circle+=texture2D(frame,st).rgb*weight;weights+=weight;
      }
      c=mix(c,circle/max(.001,weights),min(1.,weights*.14));
   }
   vec3 pigment=c;
   if(phase==3.&&look!=3.||look==4.){
      vec3 paper=vec3(1.,.92,.75);
      vec3 l=texture2D(frame,p+vec2(stepUV.x,0.)*1.4).rgb,r=texture2D(frame,p-vec2(stepUV.x,0.)*1.4).rgb;
      vec3 t=texture2D(frame,p+vec2(0.,stepUV.y)*1.4).rgb,b=texture2D(frame,p-vec2(0.,stepUV.y)*1.4).rgb;
      float edge=smoothstep(.03,.38,abs(lum(l-r))+abs(lum(t-b)));
      float f=lum(c);
      vec3 ink=mix(vec3(.016,.055,.074),vec3(.12,.34,.31),smoothstep(0.,.34,f));
      ink=mix(ink,paper,smoothstep(.18,.86,f));
      c=mix(c,ink,.77-.22*smoothstep(.1,.68,c.r-c.g));
      c=mix(c,vec3(.01,.04,.045),edge*.59);
      c+=.017*(grain(gl_FragCoord.xy)-.5);
      if(look==4.){
        float l=lum(c);
        c=mix(vec3(.012,.023,.028),vec3(.96,.925,.817),smoothstep(.02,.86,l));
        if(pigment.r>pigment.g*2.6&&pigment.r>.38)c=mix(c,pigment,.54);
      }
      if(focus>0.) c=mix(pigment,c,.21+.79*farFocus);
   }else if(phase==0.||phase>=4.){
      vec3 sum=vec3(0.);
      float spread=(phase==0.?.003:.006);
      for(int i=0;i<12;i++){
        float t=float(i)+.5;
        vec2 v=vec2(cos(t*2.4),sin(t*2.4))*sqrt(t)*vec2(.56,1.)*spread;
        vec3 q=texture2D(frame,p+v).rgb;
        sum+=max(q-.51,vec3(0.));
      }
      c+=(phase==0.?.019:.046)*sum;
      float haze=1.-smoothstep(.0,.45,length((p-sun)*vec2(1.7,1.)));
      if(look==0.) c+=vec3(.062,.029,.006)*haze*haze;
      if(phase==5.){
        c*=vec3(1.06,.945,.95);
        c+=vec3(.004,.011,.024)*(1.-smoothstep(.0,.25,lum(c)));
        c=pow(c,vec3(1.16));
        c+=.009*(grain(gl_FragCoord.xy)-.5);
      }
   }
   if(phase>=0.){
    if(look==1.){
      float y=lum(c);
      vec3 cool=vec3(.74,.96,1.09)*mix(c,vec3(y),.43)+vec3(.017,.035,.039);
      c=mix(c,cool,.19+.81*farFocus);
    }
    if(look==2.){
      vec3 aura=mix(vec3(.026,.015,.073),vec3(.02,.105,.09),p.y);
      c=mix(c,c*vec3(.88,1.04,1.16)+aura,.14+.86*farFocus);
    }
    if(look==3.){
      float fiery=smoothstep(.085,.61,c.r-c.b*.92)*smoothstep(.19,.78,c.r);
      float moon=smoothstep(.89,.97,lum(c));
      vec3 blue=c*vec3(.125,.16,.435)+vec3(.004,.008,.035);
      vec3 evening=mix(blue,c*vec3(1.38,.91,.70),fiery);
      c=mix(c,mix(evening,c*1.1,moon),.10+.90*farFocus);
    }
    if(phase==5.&&focus>0.)c=mix(pigment,c,.29+.71*farFocus);
   }
   c*=1.-.32*smoothstep(.13,.56,dot(d,d));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`
 });
 plane.add(new T.Mesh(new T.PlaneGeometry(2,2),mat));
 const sunPoint=new T.Vector3();
 const dimensions=new T.Vector2();
 return function draw(scene,camera,phase,look=0,focus=0){
   camera.updateMatrixWorld(true);uniforms.look.value=look;uniforms.focus.value=focus;
   renderer.getDrawingBufferSize(dimensions);
   target.setSize(dimensions.x,dimensions.y);
   uniforms.stepUV.value.set(1/dimensions.x,1/dimensions.y);
   uniforms.phase.value=phase;
   sunPoint.set(-.175,.231,-.978).add(camera.position).project(camera);
   uniforms.sun.value.set(sunPoint.z>1?-3:.5+sunPoint.x*.5,.5+sunPoint.y*.5);
   renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(plane,eye)
 }
}
