import {castPose} from './dragon-cast.js'
// Local Blender axes: X pitch, Y wing elevation, Z sweep. Values in radians.
// This sampler also drives the Blender review scene. It has no renderer dependencies.
const {sin,cos,PI,exp,min,max,abs}=Math
const mix=(a,b,k)=>a+(b-a)*k
const ease=(x,a,b)=>{
 const f=max(0,min(1,(x-a)/(b-a)))
 return f*f*(3-2*f)
}
export function dragonMotion(kind='cinder'){
 const legacy=kind==='cinder',ice=kind==='ice',dark=kind==='dark'
 const cadence=ice?1.09:dark?.88:1
 let phase=.36,stride=0,lift=0,pace=0,power=0,bank=0,pitch=0,coil=0,tuck=0,fold=1,jaw=0,look=0
 let strideRate=0,landing=0,attention=0,droop=0,thrust=0,gaze=0
 let spineTurn=0,headTurn=0,loadShift=0,wind=0,drag=0
 let brake=0,peek=0,flutter=0,stretch=0,cruise=0,trim=0
 const angles={},scale={},tail=new Float32Array(7)
 const set=(name,x,y=0,z=0)=>{
   const v=angles[name]??=[0,0,0]
   v[0]=x;v[1]=y;v[2]=z
 }
 let run=0,impact=0,age=1
 const steps={},offsets={},out={angles,scale,offsets,steps}
 return function sample(dt,t,speed,air,roll,nuzzle,fire,young,flight,resting=false,flinch=0,cast=null){
   const follow=(a,b,k)=>mix(a,b,1-exp(-k*dt))
   lift=follow(lift,air,air>lift?8:5)
   pace=follow(pace,min(1,speed*.45),9)
   const climb=flight?.climb||0,boost=flight?.boost||0,dive=flight?.dive||0
   const companion=flight?.companion
   const flare=flight?.flare||0
   const launch=flight?.launchAge??1
   const crouch=sin(PI*ease(launch,0,.17))
   const spring=sin(PI*ease(launch,.075,.49))
   const extend=companion?lift*flight.sink:flare
   // Start each takeoff from the top of the stroke. The previous wing
   // phase is invisible at rest and must be preserved on a quick relaunch.
   if(flight?.launch&&power<.1)phase=-.31
   const plant=sin(PI*ease(flight?.landAge??1,0,.42))*(flight?.landingForce||0)
   const glide=companion?flight.glide:ease(speed,6,17)*(1-climb)*(1-boost)
   brake=follow(brake,companion?max(flight.brake,.74*flight.sink)*air:(flight?.wingBrake||0)*air,9)
   peek=follow(peek,companion&&!cast?flight.glance*lift*(1-fire)*(1-abs(roll)):0,6)
   flutter=follow(flutter,companion?flinch:0,16)
   stretch=follow(stretch,glide*lift,6)
   // A cruising mount trades a pair of strong downstrokes for a glide.
   // Shorten the coast when the rider banks or asks for more lift.
   const mounted=flight&&!companion&&!legacy
   const load=mounted?lift*(1-.95*dive)*(1-.9*flare):0
   cruise+=dt*cadence*(1.48+.54*abs(roll)+.23*boost)
   const gather=ease(cos(cruise+.22*sin(.63*cruise)), -.42,.62)
   const drive=mounted?(.16+.65*gather+.12*abs(roll)):companion?.04:.06
   power=follow(power,lift*(1-(1-drive)*glide)*(1-.94*dive),companion?8:5.4)
   bank=follow(bank,roll*lift,6.7)
   pitch=follow(pitch,((companion?.21:.34)*climb-.53*dive-.083*boost+.048*glide*(1-dive))*lift+.24*brake-.12*flutter+.37*flare+.094*spring,6)
   const old=phase
   phase+=dt*cadence*(3.4+power*2.22+young*4.1+1.42*boost+climb*1.6)*(companion?1-.65*stretch:1)
   run=follow(run,ease(speed,3.4,9.4),8)
   strideRate=follow(strideRate,min(14+run*4.8,speed*(dark?2.61:ice?3.12:2.93)),14)
   // Smooth changes of speed separately from the stride. A braking dragon
   // loads the forefeet, while acceleration shifts weight to the haunches.
   const speedRatio=min(1,speed/12)
   drag=follow(drag,speedRatio,4)
   loadShift=follow(loadShift,speedRatio-drag,9)
   headTurn=follow(headTurn,(flight?.turnRate||0)/3,12)
   spineTurn=follow(spineTurn,headTurn,5)
   wind=follow(wind,min(1,speed/25+.2*boost+.29*dive+.15*abs(flight?.wind||0)),4.8)
   stride+=dt*strideRate
   const clock=t*cadence*(1+.18*young)
   const walk=pace*(1-lift),breath=sin(2.14*clock+.35*sin(clock*.83)),wag=1+2*nuzzle
   // The shoulder leads the wrist. The power stroke is faster than recovery.
   const stroke=phase+.28*(1-cos(phase)),beat=cos(stroke)
   const ground=flight?.touch||0
   // Absorb a touchdown over several frames, even for the unmounted companion.
   landing=companion&&ground?.65:follow(landing,max(ground,max(0,lift-air)*pace),ground>landing?24:8)
   coil=follow(coil,max(ground,landing),15)
   tuck=follow(tuck,lift*(.28+.72*ease(speed,1,13))*(1-.85*brake)*(1-.89*flare),6)
   fold=follow(fold,1-lift,air>.5?12:5)
   jaw=follow(jaw,fire,fire>jaw?24:10)
   // Track the turn with the head first, then let the chest and tail catch up.
   look=follow(look,roll,13)
   // Hold each glance, let the muzzle lead, then ease the neck after it.
   // Separate clocks keep the blinks and wing resettling out of phase.
   attention=follow(attention,(1-jaw)*(1-lift)*(1-pace)*(1-nuzzle),fire?18:4)
   droop=follow(droop,resting?1:0,5)
   thrust=follow(thrust,jaw,7)
   const watch=attention*(1-droop)
   const glance=Math.tanh(2.8*sin(clock*.77+.73*sin(clock*.39)))*(.72+.28*cos(.51*clock))
   gaze=follow(gaze,glance,3)
   const sniff=ease(cos(clock*1.08+.58*sin(clock*.37)),.52,.99)*watch
   const shift=watch*sin(.93*clock+.32*sin(clock*.7))
   const recoil=.083*(jaw-thrust)+.074*flinch
   out.thump=power>.33&&Math.floor((old-1.1)/(2*PI))!==Math.floor((phase-1.1)/(2*PI))
   out.bank=bank;out.pitch=pitch;out.lift=lift
   out.power=power;out.glide=stretch
   out.bob=.13*lift+power*(.081*sin(phase-1.4))+.019*walk*(1-cos(2*stride))-.147*coil
   out.bob+=.084*spring-.087*crouch-.055*plant
   set('Withers',.023*breath-.085*lift-.07*power*beat-.12*coil-.047*droop,.031*walk*sin(stride)+.021*shift,.015*shift)
   set('Neck',.035*sin(clock*2.14-.53)-(legacy?.27:.055)*lift-.22*nuzzle-.07*thrust+.09*tuck+recoil-.095*droop,0,.29*bank+.08*gaze*watch)
   set('Nape',.06*beat*power+.08*coil+.022*walk*sin(2*stride-.55)-.10*sniff-.11*droop,.038*shift,.091*gaze*watch+.23*nuzzle+.31*look)
   set('Skull',(legacy?.19:.058)*lift+.026*breath+.22*nuzzle+.05*jaw-.45*pitch-.23*(flight?.aimDown||0)+.038*sniff*sin(clock*9)+recoil,.085*shift+.23*nuzzle-.46*bank,.17*glance*watch+.25*(look-bank))
   const rest=legacy?0:(ice?.30:dark?.035:.39)+.019*breath
   set('Mandible',mix(rest,legacy?-.55:dark?-.30:-.15,jaw)-.09*nuzzle*(1+sin(14*t))-.04*sniff)
   angles.Withers[0]+=.115*spring-.098*plant+.067*flare
   angles.Neck[0]+=.124*plant-.055*spring
   if(companion){
     // Stabilize the muzzle as the ribcage pumps. Let the eyes lead the
     // turn toward the player, then follow through with the whole neck.
     out.bob+=.044*power*sin(stroke-1.65)+.025*stretch*breath
     angles.Withers[0]+=.084*brake-.064*flutter
     angles.Neck[2]+=.136*peek
     angles.Nape[2]+=.133*peek
     angles.Skull[2]+=.19*peek
     angles.Skull[1]+=.106*peek+.15*flutter
     angles.Skull[0]+=.046*power*cos(stroke-.81)-.084*brake+.058*abs(peek)
     angles.Mandible[0]-=.084*flutter+.04*abs(peek)
   }
   // Weight transfers from the planted diagonal into the back. Keep a
   // smaller, delayed counter-motion at the skull so the gaze stays level.
   const grounded=(1-lift)*(1-droop),sway=grounded*(1-.72*nuzzle)
   const stepLoad=sin(2*stride-.52)*pace
   const rock=sin(stride-.36)*pace
   const arch=sway*(.055*stepLoad+.159*loadShift+.033*breath)
   angles.Withers[0]+=arch-.091*crouch
   angles.Withers[1]+=sway*(.032*rock+.056*spineTurn)
   angles.Withers[2]+=sway*(.054*pace*cos(stride)+.093*spineTurn)
   angles.Neck[0]+=sway*(.051*pace*sin(2*stride-1.22)+.04*sin(2.14*clock-.64))-.53*arch+.078*crouch
   angles.Neck[2]+=sway*(.16*headTurn-.069*pace*cos(stride-.51))
   angles.Nape[0]+=sway*(.041*pace*sin(2*stride-2.1)-.041*breath)-.31*arch
   angles.Nape[2]+=sway*(.14*headTurn+.035*rock)
   angles.Skull[0]-=sway*(.051*pace*sin(2*stride-1.72)+.027*breath)
   angles.Skull[1]-=sway*(.048*rock+.076*spineTurn)
   angles.Skull[2]+=sway*(.18*(headTurn-spineTurn)-.031*rock)
   if(mounted){
     // The breast lifts behind the power stroke. Transfer the impulse to
     // the saddle root, keeping the head steadier than the thorax.
     const push=load*power,drift=load*stretch
     const swell=sin(cruise*1.71+.31*sin(cruise))
     trim=follow(trim,load*(.075*power*sin(stroke-.56)+.042*stretch*swell),9)
     out.pitch+=trim*(1-.65*climb)
     out.bob+=push*.098*sin(stroke-1.58)+drift*.074*swell
     out.bank+=(drift*.032*sin(cruise*1.27)+push*.018*sin(stroke+.42))*(1-ease(abs(bank),.12,.46))
     angles.Withers[0]+=.068*push*sin(stroke-.28)+.027*drift*swell
     angles.Withers[1]+=.044*load*(bank+.46*sin(cruise*1.27))
     angles.Neck[0]-=.56*trim+.056*push*sin(stroke-.75)
     angles.Nape[0]-=.07*push*cos(stroke-.26)+.031*drift*sin(cruise*1.71-.57)
     angles.Skull[0]-=.53*trim+.037*push*sin(stroke-1.36)
     angles.Skull[2]+=.051*drift*sin(cruise*1.82)+.15*load*(look-bank)
   }else trim=0
   // Finish the nose-up flare before the heels plant. Transfer the shock
   // into the elbows and spine instead of pushing the claws through the floor.
   if(mounted){
     out.pitch*=.26+.74*ease(flight.alt??1,0,1.1)
     out.bob+=.123*coil+.064*plant+.078*flare*(1-lift)
     angles.Withers[0]-=.045*plant
   }
   // Pelvis leads on push-off, then follows the downstroke in flight.
   // Counter-rotate the chest so the spine bends through the saddle.
   const beatLag=power*sin(stroke-1.32),coast=stretch*sin(cruise*1.71-.86)
   const driveHip=sway*pace
   const hipPitch=driveHip*.049*sin(2*stride-1.38)+.019*breath+.081*beatLag+.05*coast
     +.085*loadShift+.064*spring-.055*plant
   const hipRoll=.066*driveHip*sin(stride+.74)+.026*shift+.053*lift*sin(phase*.55)-.092*bank
   const hipYaw=-.091*driveHip*cos(stride-.26)-.032*shift-.071*spineTurn+.076*bank+.041*coast
   set(legacy?'Barrel':'Root',hipPitch,hipRoll,hipYaw)
   angles.Withers[0]-=.78*hipPitch
   angles.Withers[1]-=1.14*hipRoll
   angles.Withers[2]-=1.05*hipYaw
   // A trot unloads the diagonal pair earlier than a walk. The ribcage
   // rises between pushes, then the hips and tail return the impulse.
   const bound=driveHip*run,driveBack=sin(2*stride-.95)
   out.bob+=bound*(.019-.039*cos(2*stride-.28))-.045*driveHip
   angles.Withers[0]+=.051*bound*driveBack
   angles.Neck[0]-=.045*bound*sin(2*stride-1.46)
   angles[legacy?'Barrel':'Root'][0]-=.034*bound*sin(2*stride-1.64)
   // Distinct impulses for contact and recovery. A steep dive carries
   // more energy than a soft flare, with the pelvis settling last.
   if(flight?.contact||companion&&ground){
     age=0
     impact=companion?.32+.32*min(1,flight.sink):flight.landingForce??.5
   }else age+=dt
   const pulse=(delay,width)=>sin(PI*ease(age,delay,delay+width))*impact*(1-air)
   const chest=pulse(0,.31),haunch=pulse(.064,.37),recover=pulse(.245,.38)
   out.bob+=-.068*chest-.064*haunch+.043*recover
   out.pitch+=-.059*chest+.041*haunch
   angles.Withers[0]+=.072*haunch-.036*recover
   angles.Neck[0]+=.048*chest-.065*haunch
   angles.Nape[0]+=.043*pulse(.13,.32)
   out.run=run;out.walk=walk;out.strideRate=strideRate;out.speed=speed
   out.load=max(chest,haunch)
   const blink=(.055+.945*ease(abs((clock+.63*sin(.38*clock)+1.2)%4.7-2.7),0,.145))*(1-.79*droop)
   for(let i=0;i<7;i++){
     tail[i]=follow(tail[i],i?tail[i-1]:bank,10)
     set('Tail'+i,-.014-.016*sin(2*t-i*.6)+lift*.034*cos(phase*.6-i*.4)-.056*pitch,0,
       wag*(.09-.058*lift-.034*attention)*sin(2.24*clock-i*.56)+tail[i]*.205+.039*watch*sin(clock*1.18-i*.47))
     angles['Tail'+i][0]+=.025*bound*sin(2*stride-1.76-.53*i)+.046*pulse(.09+.035*i,.37)
     // Carry the haunch impulse down the tail with increasing delay.
     angles['Tail'+i][2]+=.026*driveHip*cos(stride-.52*i)-.011*coast
     angles['Tail'+i][0]-=.017*power*sin(stroke-1.51-.48*i)
     if(companion){
       angles['Tail'+i][0]+=.031*power*sin(stroke-.58*i)+.048*brake-.024*stretch
       angles['Tail'+i][2]+=.026*lift*sin(clock*3.1-i*.68)+.052*flutter*sin(i*.7)
     }
     if(mounted){
       // Pass the load aft with a delay instead of swinging the tail as a rod.
       const segment=angles['Tail'+i]
       segment[0]+=load*(.045*power*sin(stroke-.61*i-.8)+.024*stretch*sin(cruise*1.7-.49*i))
       segment[2]+=load*(.033*sin(cruise*1.34-.54*i)+.034*power*sin(stroke-.77*i))
     }
     if(!companion)angles['Tail'+i][0]+=.049*flare-.038*spring+.055*plant*cos(.52*i)
   }
   for(const s of [1,-1]){
     scale['Lid'+s]=[1,1,blink]
     const side=s>0?'L':'R'
     const sweep=dive*lift
     const shuffle=watch*ease(cos(.87*clock+s*.16),.76,1)
     // Fold the web behind the shoulder. Nonuniform parent scale shears
     // every downstream joint as it rotates, especially during takeoff.
     if(legacy)scale['Wing'+side]=[mix(.46,1,lift)-.17*sweep,mix(.71,1,lift),1]
     const flex=power*((ice?.35:.46)+.072*climb+.06*boost)
     const reach=mix((legacy?.075:ice?.19:.39)+.027*breath,(dark?.155:ice?-.15:.047)+.04*sin(2*t+s*.35),lift)+flex*beat
     const trail=.047*power*sin(stroke)+.065*s*bank-.09*shuffle-.082*thrust
     set('Wing'+side,.087*power*sin(stroke),-s*(reach+.108*bank*s),-s*((legacy?.29:dark?.32:.49)*fold+(dark?.43:.54)*sweep+trail))
     set('Carpus'+side,0,-s*(.035+.13*fold+.147*power*cos(stroke-.7)+.075*sweep+.11*shuffle),-s*(legacy?0:(dark?.24:.18)*fold+.09*sweep))
     set('Fan'+side,0,s*(.05+(legacy?.64:.38)*fold-.172*power*cos(stroke-1.28)+.146*sweep),-s*(.12*sweep+(legacy?0:.16*fold)))
     if(flight&&!companion){
       // Open the membrane before touchdown. Let the outer fingers fall
       // behind the shoulder when the dragon drives away from the ground.
       if(mounted){
         const recover=power*max(0,-sin(stroke-.24)),gust=stretch*sin(cruise*2.16+s*.62)
         angles['Wing'+side][0]+=load*(.07*power*sin(stroke-.45)+.039*gust)
         // Keep the short inner web unloaded on banked downstrokes.
         // Let the wrist carry more of the arc on the broad dark wing.
         const spare=dark?.132:ice?.049:.069
         angles['Wing'+side][1]-=s*load*(.028*gust-.046*bank*s-spare*power*beat)
         if(dark)angles['Wing'+side][2]+=s*.04*sweep
         angles['Carpus'+side][2]-=s*load*(.126*recover+.036*gust)
         angles['Carpus'+side][1]-=s*load*((dark?.143:.095)*power*cos(stroke-.82))
         angles['Fan'+side][2]-=s*load*.121*recover
         angles['Fan'+side][1]-=s*load*(.086*power*cos(stroke-1.61)+.048*gust)
       }
       const foldRoll=flight.evasion||0
       angles['Wing'+side][0]+=.32*brake+.19*foldRoll
       angles['Wing'+side][2]+=s*(.19*brake-.38*foldRoll)
       angles['Carpus'+side][0]+=.23*brake
       angles['Wing'+side][0]+=.21*flare-.097*spring
       angles['Wing'+side][1]-=s*(.17*flare+.105*plant+.25*spring*cos(launch*10))
       angles['Carpus'+side][2]+=s*(.22*flare-.126*power*max(0,-sin(stroke)))
       angles['Fan'+side][1]-=s*(.105*spring+.089*flare+.038*glide*sin(4.8*t+s*.6))
     }
     if(companion){
       // Feather the wrists on recovery. Unfurl the fingers just after
       // the shoulder starts its downstroke, then flare both wings to stop.
       const recovery=power*max(0,-sin(stroke-.3))
       angles['Wing'+side][0]+=.12*brake+.063*power*sin(stroke-.65)
       // The shadow drake has short, broad shoulder membranes. Move
       // the wrists through more of its arc and spare the wing root.
       angles['Wing'+side][1]-=s*((dark?-.064:.073)*power*beat+.066*brake+.071*flutter)
       angles['Carpus'+side][2]-=s*(.23*recovery+.071*stretch)
       angles['Carpus'+side][1]-=s*(dark?.157:.103)*power*cos(stroke-.94)
       angles['Fan'+side][2]-=s*(.18*recovery+.067*power*sin(stroke-1.48))
       angles['Fan'+side][1]+=s*(.14*recovery+.036*stretch*sin(4.8*t+.44*s))
     }
     for(const front of [true,false]){
       const leg=(front?'Fore':'Hind')+side
       const step=s*(front?1:-1),foot=stride+(front?0:.27+.62*(1-ease(strideRate,4,13)))
       const swing=step*sin(foot)*walk,flexion=max(0,step*cos(foot))*walk
       // Signed distance in phase from mid-stance. At speed the brief
       // suspension between diagonals leaves room for the body to rise.
       const gait=steps[leg]??={}
       gait.phase=Math.atan2(-step*sin(foot),-step*cos(foot))
       gait.half=1.68-.66*run
       const floating=lift*(1-.85*extend)
       const settle=1-.72*extend
       set(leg,(legacy?1:.69)*(.38*swing+(front?-.48:-.29)*floating-(front?.57:.47)*tuck*settle)+(front?-.34:.34)*(coil+.55*crouch))
       set(leg+'Shin',(front?1:-1)*((front?.29:.33)*flexion+.43*floating+.12*tuck*settle+.56*coil+.34*crouch))
       set(leg+'Paw',-.3*swing-.72*floating+.25*tuck*settle)
       // The scapula slides over the ribs before the paw reaches.
       // The thigh drives back, opens outward and lifts to clear the hip.
       const glideJoint=offsets[leg]??=[0,0,0]
       const reach=step*walk*sin(foot+.33)
       const trail=power*sin(stroke-(front?.52:1.48)+s*.19)
       const driftAir=floating*sin(clock*2.73+s*.82-(front?0:1.12))
       const travel=(front?.073:.059)*reach+.043*trail+.029*driftAir
       glideJoint[0]=s*(.033*flexion+.012*breath+.018*trail)
       glideJoint[1]=travel
       glideJoint[2]=.05*flexion+.033*trail+.019*driftAir+.015*coil+(front?.34:0)*max(0,-angles.Withers[0]-hipPitch-.105)*(1-lift)
         +(front?-.065*swing:s*.40*hipRoll+.26*hipPitch)*(1-lift)
       angles[leg][0]+=(front?.095:.151)*swing+.069*trail+.045*driftAir
       angles[leg][1]-=s*(.093*flexion+.025*walk)+.036*driftAir
       angles[leg][2]+=s*((front?.089:-.114)*reach+.057*trail)+.069*spineTurn
       angles[leg+'Shin'][0]-=(front?.065:.13)*swing
       angles[leg+'Shin'][1]+=s*.081*flexion
       angles[leg+'Paw'][2]-=angles[leg][2]*.75
       const compress=front?chest:haunch
       if(front&&flight?.grip){
         angles[leg][0]+=.83*flight.grip
         angles[leg+'Shin'][0]-=.53*flight.grip
         angles[leg+'Paw'][0]-=.48*flight.grip
         angles[leg][1]+=s*.22*flight.grip
       }
       const muscle=scale[leg]??=[1,1,1]
       const bulge=.048*compress+.029*flexion+.016*(1-lift)*walk*max(0,-reach)
       muscle[0]=1+bulge;muscle[1]=1+.36*bulge;muscle[2]=1-.31*bulge
       angles[leg][0]+=(front?-.15:.18)*compress
       angles[leg+'Shin'][0]+=(front?.29:-.32)*compress
       angles[leg+'Paw'][0]+=(front?-.14:.14)*compress
       // Rear knees flex in the opposite direction. Counter-rotate the
       // ankle as the heel passes the hip so long claws clear the ground.
       const toe=step*sin(foot-.63)
       angles[leg+'Paw'][0]+=flexion*((front?.125:.18)*toe+(front?-.205:ice?.43:.312))-.038*walk*step*cos(foot)
       angles[leg][0]+=(front?-.084:.124)*flexion
       angles[leg+'Paw'][1]+=.098*s*flexion
       angles[leg+'Paw'][2]+=.115*flexion*toe
       if(front){
         angles[leg][0]-=.76*arch+.04*grounded*breath
         angles[leg+'Paw'][0]-=.036*grounded*breath+.04*flexion
       }
       // Airflow persists between beats. The wrist and toes trail changes
       // of bank, with a later, longer arc at each hind foot.
       const breeze=floating*(.42+.58*wind)*(front?.83:1)
       const cycle=clock*3.9+.51*sin(clock*1.35)-(front?0:1.23)+s*.57
       const pendulum=sin(cycle)+.36*sin(1.61*cycle+s)
       const cross=sin(clock*2.7+s*.7-(front?0:1.3))-.82*bank
       angles[leg][0]+=breeze*(.094*pendulum-.14*wind-.21*loadShift)
       angles[leg][1]+=breeze*(.088*cross+.053*s)
       angles[leg+'Shin'][0]+=breeze*(front?1:-1)*.136*sin(cycle-.6)
       angles[leg+'Shin'][1]+=breeze*.067*cross
       angles[leg+'Paw'][0]+=breeze*(.24*sin(cycle-1.14)+.075*sin(6.7*t+s)-.091*wind)
       angles[leg+'Paw'][1]+=breeze*(.175*sin(cycle-.87)-.18*bank)
       angles[leg+'Paw'][2]+=breeze*(.157*cross+.056*s*cos(cycle))
       angles[leg][0]+=(front?.19:.08)*flare-.21*spring
       angles[leg+'Paw'][0]+=.16*flare+.18*plant
       if(mounted){
         const lag=stroke-(front?.68:1.65)+s*.18
         const drift=load*(power*sin(lag)+.38*stretch*sin(cruise*1.71+s*.3))
         angles[leg][0]+=(front?.097:.13)*drift-.084*load*abs(bank)
         angles[leg][1]+=load*(.087*bank+.027*s*sin(lag))
         angles[leg+'Shin'][0]+=(front?.094:-.115)*drift
         angles[leg+'Paw'][0]+=.119*load*power*sin(lag-.47)+.073*drift
       }
       if(companion){
         const drift=power*sin(stroke-(front?.64:1.41)+s*.33)
         angles[leg][0]+=.063*drift+(front?.28:.15)*brake-.082*flutter
         angles[leg+'Shin'][0]+=(front?1:-1)*.065*drift-(front?.126:.045)*stretch
         angles[leg+'Paw'][0]+=.094*drift+.22*brake+.11*flutter
       }
     }
   }
   const volley=flight?.volley||0
   if(volley){
     // Strafe down the firing line, lift both wrists to cast the fan,
     // or draw the head back with each returning soul.
     angles.Withers[0]+=volley*(dark?.09:ice?.044:-.08)
     angles.Neck[0]+=volley*(dark?.13:ice?-.03:-.16)
     angles.Nape[2]+=volley*(dark?.19*sin(10*t):ice?0:.115*sin(13*t))
     angles.Skull[0]-=volley*(dark?.23:.087)
     for(const s of [1,-1]){
       const side=s===1?'L':'R'
       angles['Carpus'+side][1]-=volley*s*(ice?.185:.044)
       angles['Fan'+side][2]+=volley*s*(ice?.17:dark?-.1:.062)
       angles['Fore'+side][0]+=volley*(dark?.29:ice?.21:-.12)
     }
   }
   if(cast)castPose(angles,kind,t,cast)
   else if(jaw>.001){
     // The normal breaths keep their own accents even while flying.
     angles.Neck[0]+=jaw*(ice?-.082:dark?.036:.068)
     angles.Nape[2]+=jaw*(dark?.14*sin(8*t):ice?0:.055*sin(16*t))
     angles.Skull[1]+=(dark?-.14:ice?.043:.092)*jaw
     angles.Withers[0]+=(ice?-.04:.052)*(jaw-thrust)
   }
   return out
 }
}
