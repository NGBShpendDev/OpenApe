// Local Blender axes: X pitch, Y wing elevation, Z sweep. Values in radians.
// This sampler also drives the Blender review scene. It has no renderer dependencies.
const {sin,cos,PI,exp,min,max,abs}=Math
const mix=(a,b,k)=>a+(b-a)*k
const ease=(x,a,b)=>{
 const f=max(0,min(1,(x-a)/(b-a)))
 return f*f*(3-2*f)
}
export function dragonMotion(){
 let phase=.36,stride=0,lift=0,pace=0,power=0,bank=0,pitch=0,coil=0,tuck=0
 const angles={},scale={},tail=new Float32Array(7)
 const set=(name,x,y=0,z=0)=>{
   const v=angles[name]??=[0,0,0]
   v[0]=x;v[1]=y;v[2]=z
 }
 const out={angles,scale}
 return function sample(dt,t,speed,air,roll,nuzzle,fire,young,flight){
   const follow=(a,b,k)=>mix(a,b,1-exp(-k*dt))
   lift=follow(lift,air,air>lift?8:5)
   pace=follow(pace,min(1,speed*.45),9)
   const climb=flight?.climb||0,boost=flight?.boost||0,dive=flight?.dive||0
   const glide=ease(speed,6,17)*(1-climb)*(1-boost)
   power=follow(power,lift*(1-.94*glide)*(1-.94*dive),5.4)
   bank=follow(bank,roll*lift,6.7)
   pitch=follow(pitch,(.34*climb-.53*dive-.083*boost+.048*glide)*lift,6)
   const old=phase
   phase+=dt*(3.4+power*2.22+young*4.1+1.42*boost+climb*1.6)
   stride+=dt*min(16,speed*3.1)
   const walk=pace*(1-lift),breath=sin(2.6*t),wag=1+2*nuzzle
   // The shoulder leads the wrist. The power stroke is faster than recovery.
   const stroke=phase-.21*sin(2*phase),beat=cos(stroke)
   const ground=flight?.touch||0
   coil=follow(coil,ground,15)
   tuck=follow(tuck,lift*(.28+.72*ease(speed,1,13)),6)
   out.thump=power>.33&&Math.floor((old-1.1)/(2*PI))!==Math.floor((phase-1.1)/(2*PI))
   out.bank=bank;out.pitch=pitch;out.lift=lift
   out.bob=.13*lift+power*(.081*sin(phase-1.4))+.036*walk*(1-cos(2*stride))-.147*coil
   set('Withers',.022*breath-.085*lift-.07*power*beat-.12*coil)
   set('Neck',.04*sin(t*2.1)-.27*lift-.22*nuzzle-.07*fire+.09*tuck,0,.29*bank)
   set('Nape',.06*beat*power+.08*coil,0,.088*sin(1.8*t)*(1-fire)*(1-tuck)+.23*nuzzle+.31*bank)
   set('Skull',.19*lift+.04*breath+.22*nuzzle+.05*fire-.45*pitch-.23*(flight?.aimDown||0),.053*sin(1.9*t)+.23*nuzzle-.46*bank,.093*sin(1.05*t)*(1-fire)*(1-tuck))
   set('Mandible',-.55*fire-.13*nuzzle*(1+sin(14*t)))
   const blink=.16+.84*ease(abs((t+1.7)%4.3-2),0,.108)
   for(let i=0;i<7;i++){
     tail[i]=follow(tail[i],i?tail[i-1]:bank,10)
     set('Tail'+i,-.014-.016*sin(2*t-i*.6)+lift*.034*cos(phase*.6-i*.4)-.056*pitch,0,
       wag*(.09-.058*lift)*sin(2.24*t-i*.56)+tail[i]*.205)
   }
   for(const s of [1,-1]){
     scale['Lid'+s]=[1,1,blink]
     const side=s>0?'L':'R'
     const sweep=dive*lift
     scale['Wing'+side]=[mix(.46,1,lift)-.17*sweep,mix(.71,1,lift),1]
     const flex=power*(.42+.08*climb+.074*boost)
     const reach=mix(.075+.025*breath,.067+.026*sin(2*t+s*.35),lift)+flex*beat
     set('Wing'+side,.095*power*sin(stroke),-s*(reach+.108*bank*s),-s*(.29*(1-lift)+.35*sweep+.049*power*sin(stroke)))
     set('Carpus'+side,0,-s*(mix(.16,.035,lift)+.186*power*cos(stroke-.79)+.1*sweep))
     set('Fan'+side,0,s*(mix(.69,.081,lift)-.225*power*cos(stroke-1.4)+.24*sweep),-s*.122*sweep)
     for(const front of [true,false]){
       const leg=(front?'Fore':'Hind')+side
       const step=s*(front?1:-1),swing=step*sin(stride)*walk,flexion=max(0,step*cos(stride))*walk
       set(leg,.38*swing+(front?-.48:-.29)*lift-(front?.57:.47)*tuck+(front?-.34:.34)*coil)
       set(leg+'Shin',(front?1:-1)*(.46*flexion+.43*lift+.12*tuck+.56*coil))
       set(leg+'Paw',-.3*swing-.72*lift+.25*tuck)
     }
   }
   return out
 }
}
