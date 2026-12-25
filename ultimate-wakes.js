import * as T from 'three'
const {PI,sin,cos,atan2}=Math
const ease=t=>1-(1-t)**3
const ramp=T.MathUtils.smoothstep
const forms=['Meridian','Burr','Fissure','Thermal','Sanctum','Remige']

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
     void main(){
       mask=color;
       st=uv;
       vec4 view=modelViewMatrix*instanceMatrix*vec4(position,1.);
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
       rgb+=vec3(.68,.78,1.)*filament*head*edge;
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
       const r=first?4.32-3.68*u:second?1.62+1.76*t:1.52+1.78*t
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
       q.scale.setScalar(scale*(.7+1.27*t)*(second?1.22:1))
     })
   }else if(m.form==='volcano'){
     // Fan the eruption away from the centre, leaving the enemy visible.
     const n=calm?2:low?4:6
     batch(second?geo.Thermal:geo.Fissure,color,n,.81,(q,u,i)=>{
       const s=side(i),j=Math.floor(i/2),t=ease(ramp(u,.042*j,.85))
       const radius=scale*(1.03+t*(1.57+j*.58))
       place(q,s*radius,-1.11+(second?1.46*u:-.35*u*u),.72*j-.48)
       q.rotation.set(.13,yaw+spin*s*u*.74,-s*(second?.16:.27+j*.24),'YXZ')
       const r=scale*(1.14+2.16*ramp(u,.033*j,.24+.033*j))
       q.scale.set(r*.83,r*(j%2?.73:1),r)
     })
   }else if(m.form==='dome'){
     const n=calm?2:low?4:6
     batch(geo.Sanctum,color,n,.87,(q,u,i)=>{
       const s=side(i),j=Math.floor(i/2),t=ease(u)
       const x=second?3.42-1.96*t:1.04+1.35*t
       place(q,s*scale*(x+.76*j),first?3.4-1.71*t:-1.79,.92*j-.35)
       q.rotation.set(0,yaw-s*.24,s*(first?PI:second?.11:-.18*j),'YXZ')
       q.scale.setScalar(scale*(1.28+2.11*t)*(1-.14*j))
     })
   }else if(m.form==='comet'){
     batch(geo.Remige,color,calm||low?2:4,.76,(q,u,i)=>{
       const s=side(i),t=ease(u),j=i>>1
       place(q,s*(.21+t*.65),-.72+(first?1.32*(1-t):1.45*u),j*.34)
       q.rotation.set(-.29,yaw+s*j*.28,s*((first?.49:second?-.53:-.26)+spin*t*(first?-.78:.69)-.37*j),'YXZ')
       const r=scale*(1.25+2.04*t)*(1-j*.23)
       q.scale.set(s*r,r,r)
     })
   }else return false
   return true
 }
}
