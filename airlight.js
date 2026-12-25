// Ray march the existing PCF shadow map at a quarter of the scene width.
// Reconstruct in view space from the resolved MSAA depth, so the mist stops
// at solid surfaces and the shadow cast by a moving actor splits the shaft.
export const viewDepth=`
 uniform sampler2D sceneDepth;
 uniform vec4 frustum; // near, far, horizontal and vertical half-angle tangents
 float metres(vec2 uv){
   float d=texture2D(sceneDepth,uv).r;
   return frustum.x*frustum.y/mix(frustum.y,frustum.x,d);
 }
 vec3 viewRay(vec2 uv){return vec3((2.*uv-1.)*frustum.zw,-1.);}
`
export const shafts=`
 uniform highp sampler2DShadow sunDepth;
 uniform mat4 toShadow;
 uniform vec3 lightView;
 uniform vec3 haze;
 float illumination(){
   if(haze.x<.001)return 0.;
   vec3 ray=viewRay(v);
   float span=min(26.,metres(v)*length(ray));
   ray=normalize(ray);
   float mu=max(0.,dot(lightView,ray));
   if(mu<=0.)return 0.;
   float phase=(.12+.29*mu*mu+.59*pow(mu,8.))*smoothstep(.0,.28,mu);
   vec3 stepRay=(toShadow*vec4(ray*span/20.,0.)).xyz;
   float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   vec3 q=toShadow[3].xyz+stepRay*jitter;
   float lit=0.;
   for(int i=0;i<20;i++){
     float edge=max(abs(q.x-.5),abs(q.y-.5));
     float visible=texture(sunDepth,q);
     lit+=mix(visible,.42,smoothstep(.41,.5,edge));
     q+=stepRay;
   }
   return phase*(1.-exp(-.065*span))*lit*.05;
 }
`

// Symmetric sample pairs suppress the slope of a flat wall. Keep the
// influence local in metres so distant silhouettes don't darken the sky.
export const contacts=`
 uniform vec3 haze;
 float cavity(vec2 axis,float z,float radius){
   vec2 delta=axis*radius/(2.*z*frustum.zw);
   vec2 h=z-vec2(metres(v+delta),metres(v-delta));
   vec2 weight=1.-smoothstep(vec2(.24),vec2(.88),abs(h));
   vec2 facing=clamp(h/radius,-1.,1.);
   return max(0.,dot(facing,weight)-.13);
 }
 float obscurance(float z){
   if(z>32.)return 1.;
   float r=clamp(z*.012,.028,.16);
   float oc=cavity(vec2(1.,0.),z,r)+cavity(vec2(0.,1.),z,r)
     +cavity(vec2(.707,.707),z,2.4*r)+cavity(vec2(-.707,.707),z,2.4*r);
   return 1.-min(.34,.105*oc)*(1.-smoothstep(16.,32.,z));
 }
`
