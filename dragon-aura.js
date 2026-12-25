import * as T from 'three'

// One shared particle field and a polar shockwave. Displacement happens on
// the GPU so casting and levelling together never allocate per-spark objects.
export function dragonAura(scene,element,reduced){
 const low=new URLSearchParams(location.search).get('low')==='1'
 const group=new T.Group(),count=low?48:112
 const geometry=new T.BufferGeometry()
 const seeds=new Float32Array(3*count)
 for(let i=0;i<count;i++){
   seeds[i*3]=(i+.5)/count
   seeds[i*3+1]=(i*.61803399)%1
   seeds[i*3+2]=(i*.41421356)%1
 }
 geometry.setAttribute('position',new T.BufferAttribute(seeds,3))
 const hot=new T.Color(element.core),aura=new T.Color(element.tint)
 const options={transparent:true,blending:T.AdditiveBlending,toneMapped:false,depthWrite:false}
 const uniforms={
   aura:{value:aura},hot:{value:hot},kind:{value:element.id==='ice'?1:element.id==='dark'?2:0},
   time:{value:0},age:{value:0},mode:{value:0},size:{value:1},motion:{value:1}
 }
 const sparks=new T.Points(geometry,new T.ShaderMaterial({...options,uniforms,
 vertexShader:`
 uniform float time,age,mode,kind,size,motion;
 varying float fade,angle,shape;
 void main(){
   float u=position.x,v=position.y,w=position.z;
   float a=6.283185*v,r=.0,h=.0;
   float t=clamp(age,0.,1.);
   float k=1.-pow(1.-t,3.);
   float phase=fract(time*.52*motion+u);
   float width=12.+18.*w;
   shape=kind;
   if(mode<.5){
     // A slow exhale. Snow drifts down, cinders lift and souls coil inward.
     float s=sin(phase*3.14159);
     a+=time*motion*(kind>1.5?2.8:.48);
     r=(.08+.33*phase)*(.25+w); h=phase*(kind==1.?-.43:.53);
     fade=s*s*.76;width*=.64;
   }else if(mode<1.5){
     // The three impacts have different silhouettes and trajectories.
     if(kind==0.){r=k*(.22+w);h=(1.+v)*t-1.26*t*t;}
     else if(kind==1.){r=k*(.48+w*.65);h=sin(t*3.1)*(.24+.77*w)-.39*t; width*=1.28;}
     else {a+=motion*(7.*t+w*1.4);r=(1.-t)*(.4+w);h=(.32+w)*t-.3;}
     fade=(1.-t*t)*(.62+.38*w);
   }else{
     // XP gathers at the chest. On promotion, two counterrotating spirals
     // lift a gold crown of particles past the shoulders.
     shape=3.;
     if(mode>2.5){
       a+=motion*t*(w<.5?-4.8:4.8);
       r=(.28+.42*sin(t*3.14))*(.62+.46*v);h=(t*1.26-.51)+.28*w;
       fade=sin(t*3.14159)*(.55+w);width*=1.18;
     }else{
       a+=motion*t*2.8;r=(1.-k)*(.27+.45*w);h=(u-.5)*(1.-k);
       fade=sin(t*3.14159);width*=.84;
     }
   }
   angle=a+t*4.;
   vec3 p=vec3(cos(a)*r,h,sin(a)*r)*size;
   vec4 mv=modelViewMatrix*vec4(p,1.);
   gl_PointSize=clamp(width*sqrt(size)*5./max(.8,-mv.z),1.,56.);
   gl_Position=projectionMatrix*mv;
 }`,
 fragmentShader:`
 uniform vec3 aura,hot;varying float fade,angle,shape;
 void main(){
   vec2 p=gl_PointCoord*2.-1.;
   float radius=length(p);
   vec2 q=abs(mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p);
   float glow=exp(-6.*radius*radius);
   float core=exp(-28.*radius*radius);
   if(shape==1.)core=1.-smoothstep(.19,.27,q.x+.28*q.y);
   if(shape>=2.)core+=.66*exp(-28.*min(q.x,q.y)-3.*radius);
   vec3 c=mix(aura,hot,min(1.,core));
   if(shape>2.5)c=mix(c,vec3(1.,.72,.23),.55);
   gl_FragColor=vec4(c,clamp(fade*(.52*glow+core)*(1.-smoothstep(.66,1.,radius)),0.,1.));
   #include <colorspace_fragment>
 }`}))
 sparks.frustumCulled=false
 const seal=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({...options,uniforms,side:T.DoubleSide,forceSinglePass:true,
 vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec2 p;uniform vec3 aura,hot;uniform float age,mode,kind,motion;
 void main(){
   float r=length(p),a=atan(p.y,p.x)+age*motion;
   float wave=.72+.042*cos(a*6.);
   float rune=abs(fract(a*3.8197186)-.5);
   float band=exp(-100.*abs(r-.85))+.66*exp(-110.*abs(r-wave));
   band+=step(.73,r)*step(r,.82)*(1.-smoothstep(.018,.12,rune));
   float light=exp(-15.*abs(r-.8))*.32+band;
   if(mode<2.)light=mix(light,.5*exp(-5.*r*r)+exp(-45.*abs(.73+.04*sin(a*9.)-r)),step(kind,.5));
   vec3 col=mode>2.?vec3(1.,.62,.14):aura;
   gl_FragColor=vec4(mix(col,hot,clamp(band,0.,1.)),light*(1.-age));
   #include <colorspace_fragment>
 }`}))
 seal.rotation.x=-Math.PI/2
 group.add(sparks,seal);scene.add(group);group.visible=false
 return {
   draw(at,mode,t,age,size){
     const still=reduced()
     group.visible=age<1&&(!still||mode>0)
     if(!group.visible)return
     group.position.copy(at)
     uniforms.time.value=t;uniforms.age.value=age;uniforms.mode.value=mode
     uniforms.size.value=size;uniforms.motion.value=still?0:1
     geometry.setDrawRange(0,Math.floor(count*(still?.21:mode===0?.15:mode===2?.35:1)))
     seal.visible=mode===3||mode===1
     seal.position.y=mode===3?-.46*size:0
     seal.scale.setScalar(size*(mode===3?.6+.52*age:kindScale(age)))
   },
   hide(){group.visible=false}
 }
 function kindScale(t){return element.id==='dark'?1.23-.8*t:.19+Math.sqrt(t)*1.22}
}
