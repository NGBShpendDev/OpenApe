import * as T from 'three'
const {PI,sin,cos,atan2}=Math
const ease=t=>1-(1-t)**3
const ramp=T.MathUtils.smoothstep
const forms=['Meridian','Burr','Fissure','Thermal','Sanctum','Remige']

// A grazing shock front leaves the center clear for footsteps and enemy tells.
// Reuse one atlas and program for elemental fractures, air and ward light.
export function rippleMaterial(color,atlas){
 return new T.ShaderMaterial({
   transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide,
   uniforms:{tint:{value:new T.Color(color)},atlas:{value:atlas},age:{value:0},fade:{value:0},kind:{value:0}},
   vertexShader:`
     varying vec2 disc;
     void main(){
       disc=position.xy;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     varying vec2 disc;
     uniform sampler2D atlas;
     uniform float age,fade,kind;
     uniform vec3 tint;
     void main(){
       float d=length(disc);
       float theta=atan(disc.y,disc.x);
       float grain=texture2D(atlas,.25+disc*(.21-.063*age)).r;
       float wake=sin(6.*theta+13.*d-4.*age);
       float reach=.85;
       float detail;
       if(kind<.5){
         // Paired filaments swept back in the slipstream.
         reach+=.042*wake+.055*(grain-.5);
         detail=.5+.5*sin(6.*theta+17.*d-6.*age);
       }else if(kind<1.5){
         // The ward closes along a scalloped inner border.
         detail=abs(cos(theta*8.));
         reach+=.022*detail;
       }else{
         // A ragged crest picks up the broken edges of the frost atlas.
         detail=texture2D(atlas,vec2(.75,.25)+disc*.214).r;
         reach+=.13*(grain-.5)+.052*detail;
       }
       float x=d-reach;
       float aa=max(.005,fwidth(x));
       float edge=1.-smoothstep(.003,.014+aa,abs(x));
       float echo=1.-smoothstep(0.,.032+aa,abs(x+.15-.055*detail-.047*age));
       float haze=smoothstep(-.57,0.,x)*(1.-smoothstep(-.08,.11,x));
       float opacity=.68*edge+echo*.46*detail+haze*(.12+.52*grain)*(.48+.52*detail);
       vec3 light=tint*(.74+.64*grain)+vec3(.77*edge+.24*echo);
       gl_FragColor=vec4(light,opacity*fade*(1.-smoothstep(.94,1.,d)));
       #include <colorspace_fragment>
     }`
 })
}

// The two bevels in each ribbon catch a narrow light front. Revealing
// along the authored UV path keeps fine tips from popping in at once.
export function wakeMaterial(color,atlas){
 return new T.ShaderMaterial({
   vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,
   uniforms:{tint:{value:new T.Color(color)},atlas:{value:atlas},progress:{value:0},fade:{value:0}},
   vertexShader:`
     varying vec2 st;
     varying vec4 mask;
     varying float depth;
     uniform float progress;
     void main(){
       mask=color;
       st=uv;
       // Fine filaments peel away after the main flash. The leading
       // edge is fixed to the authored path through the initial hit.
       float release=smoothstep(.16,.74,progress)*smoothstep(.88,.93,color.b);
       vec3 pos=position;
       pos.z+=release*uv.x*.21*sin(6.*uv.x+progress*4.);
       pos.y+=release*.15*uv.x*uv.x;
       vec4 view=modelViewMatrix*instanceMatrix*vec4(pos,1.);
       depth=-view.z;
       gl_Position=projectionMatrix*view;
     }`,
   fragmentShader:`
     uniform vec3 tint;
     uniform sampler2D atlas;
     uniform float progress,fade;
     varying vec4 mask;
     varying vec2 st;
     varying float depth;
     void main(){
       // Detached filaments chase the main edge, then break up as they cool.
       float filament=smoothstep(.88,.93,mask.b);
       float age=progress-(.07+.065*filament)*mask.b;
       float mist=texture2D(atlas,.04+.42*vec2(fract(st.x*1.4-age*.49),st.y)).r;
       float t=st.x+.12*mist;
       float delta=t-4.65*age;
       float wake=t-1.92*age+.36;
       float head=exp(-28.*delta*delta)+.7*exp(-18.*wake*wake);
       float grow=1.-smoothstep(.12,.53,delta);
       float decay=smoothstep(-.35,.15,t+1.19-progress*2.35);
       float edge=mask.g*mask.g;
       vec3 rgb=tint*(.36+1.32*mask.r+.58*mist)+vec3(.14*mist+edge*(.21+.92*head));
       float a=min(1.,mask.a*1.23)*grow*decay*fade*smoothstep(.9,2.5,depth);
       float tail=smoothstep(.32,.8,progress);
       float fleck=smoothstep(.26,.8,mist+.19*sin(49.*t-16.*age));
       a*=mix(1.,fleck,tail*(.56+.44*filament));
       float glint=1.-smoothstep(.012,.12,abs(t+1.88*age-1.81));
       rgb+=vec3(.68,.78,1.)*filament*head*edge;
       rgb+=mix(tint,vec3(1.),.68)*glint*edge*(.76+mist);
       a*=1.-.49*tail*(1.-edge);
       gl_FragColor=vec4(rgb,a);
       #include <colorspace_fragment>
     }`
 })
}

// Use a single batch for the final connected beat. Intermediate hits
// retain their short contact strokes, even during the same ultimate.
export function ultimateWakes(asset,batch,low,reduced){
 const geo={}
 let ready=false
 asset.then(model=>{
   for(const name of forms){
     const g=model.getObjectByName(name).geometry
     g.userData.wake=g.userData.flow=name
     geo[name]=g
   }
   ready=true
 }).catch(error=>console.warn('Using standard strike effects',error))
 return (a,at,color)=>{
   if(!ready||a.beat!==a.beats.length-1)return false
   const {dir,m}=a,yaw=atan2(dir.x,dir.z),first=m.variant===18,second=m.variant===19
   const calm=reduced(),spin=calm?0:1,scale=calm?.67:1
   const side=i=>i%2?1:-1
   function place(q,x,y,z){
     q.position.set(at.x+x*cos(yaw)+z*sin(yaw),at.y+y,at.z-x*sin(yaw)+z*cos(yaw))
   }
   if(m.form==='orrery'){
     // Collapse toward the centre for Sun Burial. Moon Prison locks the
     // segments together. The base cast rolls into an inclined orbit.
     batch(geo.Meridian,color,3,.83,(q,u,i,b)=>{
       const t=ease(u)
       place(q,0,.14*t,-.16)
       const lock=ramp(u,.07,.53)
       const r=first?4.32-3.68*ramp(u,0,.76):second?1.62+1.76*t+.32*spin*sin(PI*lock):1.52+1.78*t
       q.rotation.set(second?.05:.58*sin(b+t),yaw+.29*cos(b),b+spin*t*(first?-2.2:second?.54:1.74),'YXZ')
       q.scale.setScalar(scale*r)
     })
   }else if(m.form==='wheel'){
     const n=calm?2:low?4:6
     batch(geo.Burr,color,n,first?.64:.73,(q,u,i,b)=>{
       const t=ease(u),s=side(i),j=Math.floor(i/2)
       const sweep=first?b+spin*t*2.6:yaw+s*(.7+j*.37)
       if(first){
         const r=scale*(.91+1.63*t)
         q.position.set(at.x+r*sin(sweep),at.y-.59+u*1.92,at.z+r*cos(sweep))
         q.rotation.set(.19,sweep,.28*sin(b),'YXZ')
       }else{
         place(q,s*t*(.59+j*.21),-.52+(second?.73:.27)*u,-.28+.29*j)
         q.rotation.set(-.24,yaw,s*(.27+j*.44+spin*u*.27)+(s<0?PI:0),'YXZ')
       }
       const pressure=second?.21*spin*sin(PI*ramp(u,0,.42)):0
       q.scale.setScalar(scale*(.7+1.27*t+pressure)*(second?1.22:1))
     })
   }else if(m.form==='volcano'){
     // Fan the eruption away from the centre, leaving the enemy visible.
     const n=calm?2:low?4:6
     batch(second?geo.Thermal:geo.Fissure,color,n,.81,(q,u,i)=>{
       const s=side(i),j=Math.floor(i/2),t=ease(ramp(u,.042*j,.85))
       const radius=scale*(1.03+t*(1.57+j*.58))
       place(q,s*radius,-1.11+(second?1.46*u:-.35*u*u),.72*j-.48)
       q.rotation.set(.13,yaw+spin*s*u*.74,-s*(second?.16:.27+j*.24),'YXZ')
       const r=scale*(1.14+2.16*ramp(u,.033*j,.24+.033*j))*(1+spin*(second?.12*sin(8*u+j):-.14*ramp(u,.38,.88)))
       q.scale.set(r*.83,r*(j%2?.73:1),r)
     })
   }else if(m.form==='dome'){
     const n=calm?2:low?4:6
     batch(geo.Sanctum,color,n,.87,(q,u,i)=>{
       const s=side(i),j=Math.floor(i/2),t=ease(ramp(u,spin*.053*j,.93))
       const x=second?3.42-1.96*t:1.04+1.35*t
       place(q,s*scale*(x+.76*j),first?3.4-1.71*t:-1.79,.92*j-.35)
       q.rotation.set(0,yaw-s*.24,s*(first?PI:second?.11:-.18*j),'YXZ')
       q.scale.setScalar(scale*(1.28+2.11*t)*(1-.14*j))
     })
   }else if(m.form==='comet'){
     batch(geo.Remige,color,calm||low?2:4,.76,(q,u,i)=>{
       const s=side(i),j=i>>1,t=ease(ramp(u,spin*.074*j,.91))
       place(q,s*(.21+t*.65),-.72+(first?1.32*(1-t):1.45*u),j*.34)
       q.rotation.set(-.29,yaw+s*j*.28,s*((first?.49:second?-.53:-.26)+spin*t*(first?-.78:.69)-.37*j),'YXZ')
       const r=scale*(1.25+2.04*t)*(1-j*.23)
       q.scale.set(s*r,r,r)
     })
   }else return false
   return true
 }
}
