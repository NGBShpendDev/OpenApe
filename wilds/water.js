import * as T from 'three'
export function cascade(x,z){
 const clock={value:0}
 const mesh=new T.Mesh(new T.PlaneGeometry(8.6,17.2,18,23),new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{clock},
   vertexShader:`
   varying vec2 v;
   uniform float clock;
   void main(){
     v=uv;
     vec3 p=position;
     p.z+=6.35*sqrt(1.-uv.y)+.17*sin(uv.x*45.+clock*3.);
     p.x*=1.+.1*sin(uv.x*31.)*(1.-uv.y);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
   fragmentShader:`
   varying vec2 v;
   uniform float clock;
   void main(){
     float x=v.x+.012*sin(v.y*8.+clock*2.);
     float t=v.y*17.+clock*11.;
     float strands=.54+.17*sin(x*69.+t*.28)+.14*cos(x*127.-t*.35)+.1*sin(191.*x+t);
     float mist=1.-smoothstep(.02,.21,v.y);
     vec3 water=mix(vec3(.07,.43,.59),vec3(.82,1.,.96),strands*strands+mist*.55);
     gl_FragColor=vec4(water,smoothstep(0.,.16,min(v.x,1.-v.x))*(strands+.23));
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`
 }))
 mesh.position.set(x,6.74,z-1.28)
 mesh.material.forceSinglePass=true
 mesh.userData.transient=true
 return {mesh,tick:t=>clock.value=t}
}
