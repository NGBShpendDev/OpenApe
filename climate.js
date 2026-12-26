import {province,isles} from './wilds/regions.js'
import {banksOfFog} from './wilds/sky.js'
import {interior,depthIndex} from './depths.js'
import {windfall} from './windfall.js'
import {viewDepth,shafts,contacts} from './airlight.js'
import * as T from 'three'
import {weights} from './biomes.js'
import {precipitation} from './weather.js'
const v=(...a)=>new T.Vector3(...a),color=h=>new T.Color(h)
const profiles=[
 [0x87928e,.0096,0xffcb85,4.35,0xc5e0fa,0x626565,.85],
 [0xa35744,.0106,0xffac66,3.7,0xffb198,0xeb4723,1.09],
 [0x9abaca,.0094,0xffeff4,3.85,0xd4f4ff,0x83a2be,1.16],
 [0x4b607c,.0119,0xbccfff,2.25,0xc1fff5,0xc597ed,.94],
 [0x655878,.0106,0xffb071,3.14,0xa0affc,0x794798,.86]
].map(([fog,d,sun,i,sky,j,k])=>[color(fog),d,color(sun),i,color(sky),color(j),k])
const skyFragment=`
uniform sampler2D tex;
uniform vec3 sun,fog,moon;
uniform vec4 skyState;
uniform vec4 zone;
uniform float time;
varying vec3 p;
float hash(vec2 v){return fract(sin(dot(v,vec2(16.712,158.974)))*41387.69);}
float noise(vec2 v){
 vec2 a=floor(v),f=fract(v);f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
}
void main(){
 vec3 d=normalize(p);float y=max(0.,d.y);
 float lon=atan(d.x,-d.z);
 float texX=lon/3.141593+.55+time*.00052;
 vec3 clouds=texture2D(tex,vec2(1.-abs(fract(texX*.5)*2.-1.),.095+min(.9,y*1.13))).rgb;
 float r=length(d-sun);
 float night=zone.z+zone.w;
 float h=pow(y,.65);
 vec3 c=mix(fog,clouds*vec3(1.24,1.09,1.04),smoothstep(-.02,.26,d.y));
 c+=vec3(1.,.65,.25)*(.42*exp(-4.*r)+1.5*exp(-16.*r)+9.*(1.-smoothstep(.022,.024,r)));
 float cloud=dot(clouds,vec3(.3,.6,.1));
 vec3 dusk=mix(vec3(1.26,.19,.033),vec3(.065,.037,.078),smoothstep(.0,.62,y));
 c=mix(c,dusk*(.15+cloud*2.)+vec3(1.,.39,.1)*3.5*exp(-19.*r),zone.x);
 vec3 polar=mix(vec3(.61,.89,1.),vec3(.032,.17,.36),h)*(.73+.89*cloud);
 c=mix(c,polar+vec3(.72,.96,1.)*exp(-6.*r),zone.y);
 if(night+zone.y>.01){
  vec3 nebula=mix(vec3(.18,.057,.26),vec3(.009,.023,.088),smoothstep(.0,.55,y))*(.39+1.3*cloud);
  vec2 uv=d.xz/(.18+y);
  float wind=noise(uv*1.2+time*.011);
  float arch=y-.31-.15*sin(lon*3.+time*.08)-.084*wind;
  float veil=exp(-abs(arch)*(arch>0.?6.:45.))*(.55+.45*noise(vec2(lon*220.,time*.21)));
  vec3 aurora=veil*mix(vec3(.047,.69,.53),vec3(.43,.11,.78),smoothstep(-.03,.28,arch+.15*sin(lon*2.)));
  vec2 stars=uv*108.;
  float spark=step(.988,hash(floor(stars)))*(1.-smoothstep(.03,.12,length(fract(stars)-.5)));
  nebula+=spark*(.9+.4*sin(2.*time+lon*110.));
  c=mix(c,nebula,night)+aurora*(zone.z+.63*zone.y+.27*zone.w);
  if(zone.z>0.)c+=zone.z*(vec3(.35,.89,1.)*exp(-8.*r)+vec3(2.)*(1.-smoothstep(.038,.04,r)));
 }
 float darkness=skyState.x,cover=skyState.y,twilight=skyState.z;
 vec2 plane=d.xz/(.16+y);
 vec2 uvw=plane*.51+time*vec2(.012,.004);
 float loom=noise(uvw*2.1)+.45*noise(uvw*5.7)+.2*noise(uvw*14.1);
 float bank=smoothstep(1.24-cover,1.68-cover,loom+.28*cloud);
 vec3 sunset=mix(vec3(1.12,.29,.079),vec3(.22,.12,.29),smoothstep(.02,.65,y));
 c=mix(c,sunset*(.62+1.7*cloud)+vec3(1.2,.47,.12)*3.8*exp(-7.*r),twilight*.68);
 vec3 blue=mix(vec3(.092,.139,.22),vec3(.003,.009,.034),smoothstep(.0,.49,y));
 blue+=vec3(.032,.048,.093)*cloud;
 vec2 field=plane*177.;
 float flicker=.79+.21*sin(time*1.7+hash(floor(field))*330.);
 float star=step(.979,hash(floor(field)))*(1.-smoothstep(.01,.14,length(fract(field)-.5)));
 blue+=vec3(.82,.91,1.)*star*flicker*smoothstep(.1,.45,y);
 float rm=length(d-moon);
 float disc=1.-smoothstep(.037,.039,rm);
 float craters=noise(d.xz*96.)*.29+noise(d.xy*167.)*.22;
 blue+=vec3(.45,.72,1.)*(.36*exp(-5.*rm)+1.4*exp(-24.*rm)+(2.9-craters*4.)*disc);
 c=mix(c,blue+night*c*.25,darkness);
 vec3 storm=mix(vec3(.22,.29,.34),vec3(.018,.029,.064),darkness);
 vec3 litEdge=mix(vec3(.75,.7,.62),vec3(.089,.13,.22),darkness);
 vec3 front=mix(litEdge,storm,smoothstep(.23,1.45,loom))*mix(.95,.54,cover);
 front+=vec3(.48,.56,.76)*skyState.w*(.4+loom);
 c=mix(c,front,clamp(bank*(.22+.8*cover)+cover*.32,0.,1.));
 // Preserve a bright core through the thin twilight cloud layer.
 vec3 sky=mix(fog,c,smoothstep(-.055,.19,d.y));
 float transmission=(1.-darkness)*(1.-.94*cover)*smoothstep(-.05,.06,sun.y);
 sky+=transmission*vec3(1.,.58,.26)*(.49*exp(-4.3*r)+twilight*(2.4*exp(-13.*r)+6.*(1.-smoothstep(.022,.025,r))));
 // Blood light catches only the undersides of the northern storm bank.
 float reach=zone.w;
 float embers=exp(-6.*abs(y-.17-.091*(loom-.7)))*(.3+.8*bank);
 vec3 gloaming=mix(vec3(.115,.038,.086),vec3(.027,.012,.065),h);
 gloaming+=vec3(.55,.095,.027)*embers*exp(-1.63*length(d.xz-vec2(0.,-1.)));
 sky=mix(sky,gloaming*(.51+loom*.61),.87*reach);
 // A forked discharge in the cloud bank, synchronized to sheet light.
 if(skyState.w>.015){
   float offset=sin(lon+floor(time/17.)*2.4)-.14*sin(7.*y);
   float bolt=offset+.082*(noise(vec2(36.*y,3.))-.5)+.046*(noise(vec2(136.*y,1.))-.5);
   float wire=min(abs(bolt),abs(bolt+.48*(y-.34))+.9*max(0.,y-.34));
   float glow=exp(-210.*wire)+.19*exp(-27.*wire);
   sky+=vec3(1.7,2.1,3.)*skyState.w*glow*smoothstep(0.,.15,y)*(1.-smoothstep(.41,.68,y));
 }
 float belt=exp(-8.5*abs(y-.084))*(1.-cover*.86)*twilight;
 sky+=belt*vec3(.75,.2,.038)*(.24+.73*exp(-3.*r));
 gl_FragColor=vec4(sky,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export function climate(scene,sun,dir,skyTex,low,height){
 const ribbons=banksOfFog(scene,low,height),dust=color(0xd5985c)
 const palette=isles.map(a=>color(a.color))
 const leaves=windfall(scene,height,low)
 const hemi=new T.HemisphereLight()
 scene.add(hemi)
 const zone={value:new T.Vector4()},time={value:0},skyState={value:new T.Vector4()}
 const solar=v(),moon=v(),rainfall=precipitation(scene,low,height)
 const eclipseFog=color(0x653548),eclipseSun=color(0xff8050)
 const fogNight=color(0x263958),sunset=color(0xe69366),grey=color(0x6e8793),colorDay=color(0xfff0ce)
 const overcast=color(0xacc1da),moonlight=color(0x91baff),nightFill=color(0x7999cf),groundFill=color(0x536286)
 scene.userData.sunDirection=dir
 const sky=new T.Mesh(new T.SphereGeometry(990,48,24),new T.ShaderMaterial({
  uniforms:{tex:{value:skyTex},sun:{value:solar},moon:{value:moon},skyState,zone,time,fog:{value:scene.fog.color}},
  side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:skyFragment
 }))
 sky.renderOrder=-100;scene.add(sky)
 // World anchored particles wrap in a moving volume without tracking the camera.
 const field=new T.BufferGeometry(),coords=Float32Array.from({length:(low?850:2110)*3},()=>Math.random())
 field.setAttribute('position',new T.BufferAttribute(coords,3))
 const actor={value:v()}
 const weather=new T.Points(field,new T.ShaderMaterial({uniforms:{zone,time,actor},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
 vertexShader:`
   uniform vec4 zone;uniform float time;uniform vec3 actor;varying float opacity;
   void main(){
     float n=position.x*346.71,t=time;
     vec3 speed=vec3(.51,-.62,.1)*zone.y+vec3(.19,1.,.2)*zone.x+vec3(.03,.24,.03)*(zone.z+zone.w);
     vec3 q=position*vec3(44.,20.,44.)+speed*t*(.56+1.4*position.z);
     q.x+=sin(n+t*.84)*1.2;q.y+=sin(t+n)*.39;
     q=mod(q-actor+vec3(22.,7.,22.),vec3(44.,20.,44.))-vec3(22.,7.,22.);
     vec4 mv=viewMatrix*vec4(q+actor,1.);
     opacity=dot(zone,vec4(1.1,1.2,.74,.51))*smoothstep(1.,5.,-mv.z)*(1.-smoothstep(13.,22.,length(q)))*(.66+.34*sin(n+t*2.));
     gl_Position=projectionMatrix*mv;
     gl_PointSize=clamp((26.+position.y*63.)/max(1.,-mv.z),1.,20.);
   }`,
 fragmentShader:`uniform vec4 zone;varying float opacity;
 void main(){
   vec2 uv=gl_PointCoord-.5;uv.x*=1.+zone.x;
   float r=length(uv);
   vec3 col=vec3(2.45,.59,.065)*zone.x+vec3(.83,.95,1.)*zone.y+vec3(.09,1.2,.91)*zone.z+vec3(.74,.43,1.)*zone.w;
   gl_FragColor=vec4(col,opacity*(1.-smoothstep(.035,.43,r)));
 }`
 }))
 weather.frustumCulled=false;scene.add(weather)
 return (p,t,camera,front,reduced)=>{
   const {hours,night,twilight,cloudCover:cloud,mist,wetness,rain,wind}=front
   const flash=reduced?0:front.flash
   Object.assign(scene.userData,{still:reduced,snow:front.snow,night,cloudCover:cloud,wetness,rain,wind,twilight,underground:front.underground})
   const angle=(hours-16.5)*Math.PI/12-.18
   const elevation=.78*Math.sin((hours-6)*Math.PI/12)
   const orient=(o,a,y)=>o.set(Math.sin(a),y,-Math.cos(a)).normalize()
   orient(solar,angle,elevation)
   orient(moon,angle+Math.PI,-elevation)
   // The same shadow caster sweeps from sun to moon during twilight.
   orient(dir,angle+Math.PI*night,Math.max(.135,Math.abs(elevation)))
   skyState.value.set(night,cloud,twilight,flash)
   rainfall(p,t,front,reduced)
   leaves(p,t,front,reduced)
   const w=weights(p.x,p.z)
   const {i,mix}=province(p.x,p.z)
   if(mix){
     const j=[3,1,-1,-1,2,0,3,2][i]
     for(let k=0;k<4;k++)w[k]=w[k]*(1-mix)+(j===k?mix*(i===0?.41:i===7?.39:1):0)
   }
   if(scene.userData.dawn)w[3]=0
   const inside=depthIndex(p.x)
   if(inside>=0){w.fill(0);w[inside%4]=1}
   zone.value.fromArray(w);actor.value.copy(p);time.value=t
   weather.visible=w.some(k=>k>.02)
   sky.position.copy(camera.position)
   const f=[1-w.reduce((a,b)=>a+b,0),...w]
   const cols=[scene.fog.color,null,sun.color,null,hemi.color,hemi.groundColor,null]
   for(const k of [0,2,4,5]){
     const c=cols[k];c.setRGB(0,0,0)
     for(let j=0;j<5;j++)add(c,profiles[j][k],f[j])
   }
   function add(a,b,f){a.r+=b.r*f;a.g+=b.g*f;a.b+=b.b*f}
   function blend(k){return profiles.reduce((sum,profile,j)=>sum+profile[k]*f[j],0)}
   scene.fog.density=blend(1)*(1-.46*T.MathUtils.smoothstep(scene.userData.flightHeight||0,4,56));sun.intensity=blend(3);hemi.intensity=blend(6)
   scene.environmentIntensity=.27-.105*night-.035*cloud
   scene.fog.color.lerp(sunset,twilight*.45).lerp(grey,cloud*.72).lerp(fogNight,night*.95)
   scene.fog.color.addScalar(flash*.14)
   scene.fog.density*=1+.25*cloud+1.24*mist
   sun.color.lerp(colorDay,.72*Math.max(0,elevation)).lerp(sunset,.43*twilight).lerp(overcast,cloud).lerp(moonlight,night)
   sun.intensity*= (1-.8*cloud)*(1-.72*night)*(1-.33*twilight)
   hemi.color.lerp(overcast,.55*cloud).lerp(nightFill,night)
   hemi.groundColor.lerp(groundFill,night)
   hemi.intensity*=1+.25*cloud-.14*night
   if(w[3]&&inside<0){
    scene.fog.color.lerp(eclipseFog,w[3]*.79)
    scene.fog.density*=1-.29*w[3]
    sun.color.lerp(eclipseSun,w[3]*.82)
    hemi.intensity*=1-.21*w[3]
   }
   if(mix){
     const strength=mix*(1-.7*night)
     scene.fog.color.lerp(palette[i],.18*strength)
     scene.fog.density*=1-.19*mix
     hemi.color.lerp(palette[i],strength*.17)
     hemi.groundColor.lerp(palette[i],.13*strength)
   }
   const sand=front.sand||0
   scene.fog.color.lerp(dust,sand*(1-.78*night))
   scene.fog.density+=sand*.027
   sun.color.lerp(dust,sand*.81)
   sun.intensity*=1-.55*sand
   sun.shadow.radius=1.48+cloud*1.48+twilight*.84+night*.7
   hemi.intensity+=flash*1.08+twilight*.13
   if(front.cover){
     sun.intensity*=1-.91*front.cover
     hemi.intensity*=1-.29*front.cover
     scene.fog.color.lerp(fogNight,.73*front.cover)
     scene.fog.density+=front.cover*.019
   }
   ribbons(p,t,front,reduced)
   if(inside>=0){
     dir.set(-.184,.276,-1).normalize()
     scene.fog.color.setHex(interior(inside).shade)
     scene.fog.density=.026
     hemi.intensity=inside>=4?1.07:.68
     hemi.color.setHex(0x9fb3d3)
     hemi.groundColor.setHex(0x514946)
     sun.intensity=1.18
   }
 }
}

// Half-float scene color, a reduced light buffer, and one composite draw.
// Tap the light buffer along the screen-space sun direction for occlusion rays.
export function compositor(renderer,scene,camera,dir,low,sun){
 if(low||!renderer.extensions.has('EXT_color_buffer_float'))return ()=>renderer.render(scene,camera)
 const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:2,depthTexture:new T.DepthTexture(1,1)})
 const glare=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})
 // Filter the wide halo and radial rays at the resolution of the
 // light buffer. Full-resolution depth still controls contacts and focus.
 const scatter=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})
 const size=new T.Vector2(),light=new T.Vector3(),pix=new T.Vector2()
 const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const frustum=new T.Vector4(),toShadow=new T.Matrix4(),lightView=v(),haze=v()
 const uniforms={portraitFocus:{value:0},sceneDepth:{value:target.depthTexture},sunDepth:{value:null},frustum:{value:frustum},
   toShadow:{value:toShadow},lightView:{value:lightView},haze:{value:haze},source:{value:target.texture},soft:{value:glare.texture},pix:{value:pix},light:{value:light}}
 function pass(frag){
   const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'uniform sampler2D source,soft;uniform vec2 pix;uniform vec3 light;varying vec2 v;\n'+viewDepth+frag}))
   mesh.frustumCulled=false
   return mesh
 }
 const bright=pass(shafts+`
  void main(){
    vec3 c=vec3(0.);
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      vec3 s=texture2D(source,v+pix*1.36*vec2(float(i),float(j))).rgb;
      c+=max(vec3(0.),min(s,vec3(5.))-.77);
    }
    gl_FragColor=vec4(c/9.,illumination());
  }`)
 const soften=pass(`
  uniform vec3 haze;
  void main(){
    vec3 halo=vec3(0.);
    float mist=0.;
    for(int i=0;i<12;i++){
      float f=float(i)+.5;
      vec2 stepV=vec2(sin(f*2.4),cos(f*2.4))*f;
      vec4 sampleLight=texture2D(soft,v+pix*stepV*2.4);
      halo+=sampleLight.rgb;
      if(i<4)mist+=sampleLight.a;
    }
    vec3 c=halo*.038;
    if(light.z>0.){
     vec2 delta=light.xy-v;
     float rays=0.;
     for(int i=0;i<12;i++){
       vec2 q=v+delta*(.045*float(i));
       rays+=dot(texture2D(soft,q).rgb,vec3(.32,.46,.22));
     }
     vec2 radius=delta*vec2(pix.y/pix.x,1.);
     float scatter=rays*light.z*(1.-.78*haze.z);
     c+=vec3(1.,.68,.32)*scatter*(.013*(1.-smoothstep(.05,.88,length(radius)))+.024*exp(-10.*length(radius)));
    }
    gl_FragColor=vec4(c,mix(mist*.25,texture2D(soft,v).a,.52));
  }`)
 const finish=pass(contacts+`
  uniform float portraitFocus;
  void main(){
    vec3 c=texture2D(source,v).rgb;
    float z=metres(v);
    // Only soften backgrounds on dialogue close-ups. Reject samples in
    // front of the focus plane so silhouettes cannot bleed into the set.
    if(portraitFocus>0. && z>portraitFocus+.46){
      float defocus=1.-portraitFocus/max(portraitFocus,z-.46);
      vec2 aperture=pix*(.0047/pix.y)*defocus;
      vec3 sum=c;
      float mass=1.;
      for(int i=0;i<14;i++){
       float a=float(i)+.5;
       vec2 uv=v+aperture*vec2(cos(a*2.4),sin(a*2.4))*sqrt(a/14.);
       float w=smoothstep(.28,.9,metres(uv)-portraitFocus);
       sum+=texture2D(source,uv).rgb*w;
       mass+=w;
      }
      c=mix(c,sum/mass,smoothstep(.03,.49,defocus));
    }
    c*=obscurance(z);
    vec4 filtered=texture2D(soft,v);
    float fogLight=filtered.a;
    vec3 tint=mix(vec3(1.,.76,.46),vec3(1.,.47,.17),haze.y);
    tint=mix(tint,vec3(.29,.53,1.),haze.z);
    c+=tint*haze.x*min(fogLight,1.-exp(-.055*z));
    c+=filtered.rgb;
    c*=vec3(1.01,1.006,1.);
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    vec3 graded=gl_FragColor.rgb;
    float luma=dot(graded,vec3(.2126,.7152,.0722));
    graded+=vec3(-.009,.008,.022)*(1.-smoothstep(.12,.54,luma));
    graded+=vec3(.022,.009,-.014)*smoothstep(.57,.92,luma);
    graded*=1.-.105*smoothstep(.32,.71,length(v-.5));
    gl_FragColor.rgb=clamp((graded-.43)*1.055+.43,0.,1.);
  }`)
 return ()=>{
   renderer.getDrawingBufferSize(size)
   if(target.width!==size.x||target.height!==size.y){
     target.setSize(size.x,size.y);glare.setSize(Math.ceil(size.x/4),Math.ceil(size.y/4))
     scatter.setSize(glare.width,glare.height);pix.set(1/size.x,1/size.y)
   }
   renderer.setRenderTarget(target);renderer.render(scene,camera)
   const {night=0,twilight=0,cloudCover=0,underground}=scene.userData
   uniforms.portraitFocus.value=scene.userData.portraitFocus||0
   const tangent=Math.tan(camera.fov*Math.PI/360)
   frustum.set(camera.near,camera.far,tangent*camera.aspect,tangent)
   uniforms.sunDepth.value=sun.shadow.map?.depthTexture
   toShadow.multiplyMatrices(sun.shadow.matrix,camera.matrixWorld)
   lightView.copy(dir).transformDirection(camera.matrixWorldInverse)
   const density=(.135+.19*twilight)*(1-.87*cloudCover)*(1-.66*night)
   haze.set(underground||!uniforms.sunDepth.value?0:density,twilight,night)
   light.copy(camera.position).addScaledVector(dir,300).project(camera)
   const intensity=light.z<1?1-T.MathUtils.smoothstep(Math.max(Math.abs(light.x),Math.abs(light.y)),.89,1.21):0
   light.set(light.x*.5+.5,light.y*.5+.5,intensity)
   renderer.setRenderTarget(glare);renderer.render(bright,ortho)
   uniforms.soft.value=glare.texture
   renderer.setRenderTarget(scatter);renderer.render(soften,ortho)
   uniforms.soft.value=scatter.texture
   renderer.setRenderTarget(null);renderer.render(finish,ortho)
 }
}
