import * as T from 'three'

// Low ribbons of vapour ride separate gusts over the local ground. Damp the
// ends of the volume before wrapping so the near field never cuts to white.
export function banksOfFog(scene,low,height){
 const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 const count=low?15:32
 geo.instanceCount=count
 const bank=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
 geo.setAttribute('bank',bank)
 const uniforms={seconds:{value:0},tint:{value:new T.Color()},density:{value:0}}
 const mist=new T.Mesh(geo,new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms,
   vertexShader:`
    attribute vec4 bank;
    varying vec2 v;
    varying float opacity;
    void main(){
      v=uv;
      vec4 centre=viewMatrix*vec4(bank.xyz,1.);
      opacity=smoothstep(7.,22.,-centre.z)*(1.-smoothstep(65.,93.,length(centre.xyz)));
      centre.xy+=position.xy*vec2(32.+bank.w*29.,4.+bank.w*9.);
      gl_Position=projectionMatrix*centre;
    }`,
   fragmentShader:`
    varying vec2 v;
    varying float opacity;
    uniform float seconds,density;
    uniform vec3 tint;
    void main(){
      vec2 q=(v-.5)*2.;
      q.y+=sin(7.*q.x+seconds*.27)*.12+.043*sin(q.x*19.-seconds*.8);
      float puff=max(0.,1.-dot(q,q));
      gl_FragColor=vec4(tint,density*opacity*puff*puff*(.73+.17*sin(16.*q.x+3.*q.y+seconds*.43)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
 }))
 mist.name='Sea fret';mist.frustumCulled=false;scene.add(mist)
 let time=0,previous=0
 return (p,t,f,reduced)=>{
   const sand=f.sand||0,dt=Math.max(0,Math.min(.1,t-previous));previous=t
   mist.visible=!f.underground&&sand+f.mist>.17
   if(!mist.visible)return
   time+=dt*(reduced?.18:1)*(1+f.wind*2+sand*6)
   uniforms.seconds.value=time
   uniforms.tint.value.copy(scene.fog.color)
   uniforms.density.value=(low?1.5:1)*Math.min(.72,Math.max(0,sand+f.mist-.17)*.57)
   const wrap=v=>v-184*Math.floor((v+92)/184)
   for(let j=0;j<count;j++){
     const x=p.x+wrap(73*j+time*(.35+(j%5)*.18)-p.x)
     const z=p.z+wrap(97*j+9*Math.sin(j*5.4+time*.026)-p.z)
     bank.setXYZW(j,x,Math.max(0,height(x,z))+1.65,z,(j%7)/7)
   }
   bank.needsUpdate=true
 }
}
