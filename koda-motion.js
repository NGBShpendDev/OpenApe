// Pose deltas around model axes (X pitch, Y yaw, Z roll). Fractions
// are normalized to each gesture so contact and the combat clock agree.
const {sin,cos,PI,max,min}=Math
const smooth=t=>(t=max(0,min(t,1)),t*t*(3-2*t))
const arc=(u,a,b,c,d)=>smooth((u-a)/(b-a))*(1-smooth((u-c)/(d-c)))
export function poseKoda(joint,t,phase,activity,hover,wave,boost,kind,u){
 const beat=arc(u,0,.29,.55,1)
 const cast=kind==='spark'||kind==='storm'
 const draw=cast?arc(u,0,.23,.26,.46):0,throwing=cast?arc(u,.24,.45,.57,.96):0
 const guard=kind==='guard'?beat:0,heart=kind==='heal'?beat:0
 const hop=kind==='cheer'?sin(PI*u)**2:0
 const dig=(kind==='search'||kind==='searchWork')?beat:0,nod=sin(4*PI*u)
 const pat=kind==='pat'?beat:0
 const point=kind==='point'?beat:0
 const spell=kind==='storm'?throwing:0
 const stride=activity*(1-hover),rock=sin(phase)*stride*(1-beat)
 const flap=hover*(.55+.11*sin(phase*.65))
 const roll=.12*pat*nod+.045*rock+.13*hop
 joint('spine_01',.17*activity+.025*sin(t*3)-.21*draw+.32*throwing+.54*dig-.14*pat,
   -.09*rock+.43*draw-.31*throwing-.18*point,roll)
 joint('head',-.1-.065*sin(t*2.23)-.08*activity-.21*throwing+.22*draw+.16*dig-.22*pat+.11*nod*pat,
   .115*sin(t*1.29)-.32*draw+.19*throwing,.058*sin(t*2.03)+wave*.19-roll+.14*heart)
 for(const s of [1,-1]){
   const side=s===1?'l':'r',lift=max(0,s*rock)
   const hand=s===1?throwing:spell
   const reach=hand+(s===1?point:0)
   const scoop=dig*(.65+.35*s*nod)
   joint('thigh_'+side,-.62*s*rock-.51*lift+.34*hover-.54*hop-.46*dig-.41*guard)
   joint('calf_'+side,.94*lift+.27*hover+1.05*hop+.86*dig+.82*guard)
   joint('foot_'+side,.55*s*rock-.43*lift-.39*dig-.4*guard)
   joint('upperarm_'+side,-.17+.53*s*rock+.29*hover-.98*reach-.67*guard-.94*scoop-.56*heart,
     -.17*s*reach,-s*(1.12-flap-.91*boost-.47*draw-1.91*hop-.76*heart-.27*guard-.32*pat)+
     (s===1?1.88*wave:0))
   joint('lowerarm_'+side,-.55-.19*lift-.72*draw+.29*reach-.47*guard-.72*heart-.32*scoop,
     -.54*s*(guard+heart),s===1?.44*wave*sin(t*17):0)
   joint('hand_'+side,.24*draw-.25*reach,.24*s*heart,.29*s*hop)
 }
 return .32*boost+.059*stride*sin(phase)**2+.39*hop+.24*spell-.012*(dig+guard)
}
