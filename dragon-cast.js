import {dragonAccent} from './concord-motion.js'
// All timings use the game clock, including pause and combat slow motion.
const {min,max,sin,PI}=Math
const beats={fire:[.76,.93],ice:[.67,.88],dark:[.82,.72]}
export function windup(kind,variant){
 return beats[kind][variant-18]
}
export function breathFrame(age,contact){
 return age<contact?.54*(age/contact)**1.65:.54+(age-contact)
}

// A dragon can only hold one empowered cast. Repeated hits within a
// multi-hit finisher never reach this function (see fighting.contact).
export function resonance(){
 let until=0,charge=0,school=null
 return {
   get charge(){return charge},
   add(n){charge=min(100,charge+n)},
   link(t,id){charge=min(100,charge+25);until=t+5;school=id},
   style(t){return t<until?school:null},
   remaining(t){return max(0,until-t)},
   release(t){
     if(charge<100)return null
     const linked=t<until
     school=null;until=charge=0
     return linked
   },
   reset(){school=null;until=charge=0}
 }
}

// Add rotations in local space, keeping the root and every grip socket
// attached. Chest leads the wrist, and a small wave travels down the tail.
export function castPose(angles,kind,t,cast){
 const {variant,start,contact}=cast
 if(t<=start||t>=start+contact+.64)return
 const age=t-start,second=variant===19
 const rise=(x,a,b)=>{const u=min(1,max(0,(x-a)/(b-a)));return u*u*(3-2*u)}
 const lift=rise(age,0,contact*.71)*(1-rise(age,contact*.72,contact+.04))
 const fall=rise(age,contact*.7,contact+.04)*(1-rise(age,contact+.08,contact+.54))
 const flex=rise(age,contact*.37,contact)*(1-rise(age,contact+.06,contact+.58))
 const {Withers,Neck,Nape,Skull,Mandible}=angles
 let spread,twist=0
 if(kind==='ice'){
   // Spear: pull straight back and lunge. Palace: a slow double fan.
   spread=second?.23*lift+.17*flex:.12*lift-.07*fall
   Neck[0]+=(second?.21:.11)*lift-(second?.06:.19)*fall
   Skull[0]+=(second?.12:-.13)*lift
   Withers[0]+=(second?.08:-.055)*lift
   Nape[1]+=(second?-.09:.11)*lift
 }else if(kind==='dark'){
   // Coil to one side for the bite. Sweep across the other for the pact.
   twist=second?-.34*lift+.26*fall:.25*lift-.08*fall
   spread=second?.12*lift+.2*fall:-.1*lift+.21*fall
   Neck[2]+=twist;Nape[1]-=.62*twist
   Skull[2]-=.57*twist
   Neck[0]+=(second?.11:-.14)*lift+.1*flex
   Withers[1]-=.34*twist
 }else{
   // Load the shoulders for the sun. Phoenix rises out of a low bow.
   spread=second?-.08*lift+.29*flex:.22*lift+.06*fall
   Withers[0]+=(second?-.12:.11)*lift+.05*fall
   Neck[0]+=(second?-.18:.22)*lift+(second?.16:-.16)*fall
   Nape[0]+=(second?.05:-.16)*lift
   Skull[0]+=(second?.18:-.08)*lift-.09*fall
 }
 if(cast.combo)dragonAccent(angles,t,cast)
 Mandible[0]-=.085*flex
 for(const side of ['L','R']){
   const s=side==='L'?1:-1
   angles['Wing'+side][1]-=s*spread+.19*twist
   angles['Wing'+side][2]+=s*(.15*flex+.04*lift)
   angles['Carpus'+side][1]-=s*(kind==='dark'?.025:.074)*(flex-.45*lift)
   angles['Fan'+side][1]-=s*(kind==='dark'?.038:.095)*fall
 }
 for(let i=0;i<7;i++){
   const wave=sin(PI*min(1,max(0,(age-contact*.42-i*.048)/.61)))
   angles['Tail'+i][2]+=(second?-.075:.075)*wave
 }
}
