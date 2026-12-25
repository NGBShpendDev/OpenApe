import * as T from 'three'

// Anchor the light to the physical clock over Eclipse Reach so the broken
// spires can eclipse it too. The direction stays fixed as the player turns.
export function corona(eclipse,scene,save){
 const state={value:new T.Vector3()}
 const shader=new T.ShaderMaterial({
  uniforms:{state},transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`
   varying vec2 disk;
   void main(){
    disk=position.xy/11.;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 disk;
   uniform vec3 state;
   float hash(vec2 p){
    vec3 p3=fract(vec3(p.xyx)*.1031);
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
   }
   float flow(vec2 p){
    vec2 i=floor(p),u=fract(p);
    u=u*u*(3.-2.*u);
    return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
               mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);
   }
   void main(){
    float r=length(disk),t=state.x;
    if(r>=2.55)discard;
    vec2 d=disk/max(.001,r);
    float knot=flow(d*7.+t*.07);
    float stream=flow(d*31.+knot*4.-r*1.3+t*.13);
    float wick=flow(d*123.+stream*2.-r*3.+t*.25);
    float flare=pow(knot,3.)*.95+.44*stream+.22*wick;
    float x=max(0.,r-.994);
    float corona=exp(-x*(4.6-2.1*flare));
    float ribbon=exp(-abs(r-.993-.037*stream)*35.);
    vec3 fire=mix(vec3(1.,.092,.018),vec3(.72,.09,.84),state.y);
    vec3 c=fire*(.25+flare*1.73)*corona+vec3(3.8,1.83,.52)*ribbon;
    float a=(.2+min(1.,1.9*flare))*corona+1.7*ribbon;
    float limb=smoothstep(.91,1.,r);
    vec3 core=vec3(.009,.003,.019)+fire*pow(r,8.)*.16*(.35+stream);
    c=mix(core,c,limb);
    a=mix(1.,min(1.,a),smoothstep(1.02,1.23,r));
    gl_FragColor=vec4(c,state.z*a*(1.-smoothstep(2.15,2.55,r)));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const fire=new T.Mesh(new T.PlaneGeometry(57,57),shader)
 fire.name='Solar prominences'
 fire.position.z=.38
 fire.renderOrder=1
 eclipse.add(fire)
 return (t,p)=>{
  const clock=scene.userData.still?0:t
  const distance=eclipse.getWorldPosition(state.value).distanceTo(p)
  state.value.set(clock,save.bosses&8?.88:.21,1-T.MathUtils.smoothstep(distance,90,177))
  eclipse.rotation.z=clock*.034
  eclipse.visible=save.story?.ending!=='share'
 }
}
