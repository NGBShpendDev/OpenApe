// Motion is keyed to actual impact times, including the last evolved strike.
// Pelvis displacements stay local. The traversal solver owns world travel.
const {min,max,sin,PI}=Math
const ease=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
export function branchPose(a,pose){
 const {age:t,m,beats}=a,c=m.contact,end=beats.at(-1),d=m.duration
 const load=ease(t/(c*.54)),release=ease((t-c*.53)/(c*.47))
 const settle=1-ease((t-end-.04)/(d-end-.04)),w=load*settle
 const wind=load*(1-release),drive=release*settle
 const swing=(drive-wind)*(1+.06*(m.rank-1)),side=m.side===2?-1:1
 let strike=0,cross=0
 for(let i=0;i<beats.length;i++){
   const phase=t-beats[i]
   const pulse=ease((phase+.135)/.135)*(1-ease(phase/.17))
   strike=max(strike,pulse)
   cross+=pulse*(i%2?-1:1)
 }
 const hold=ease((t-c*.28)/(c*.55))*(1-ease((t-end-.05)/(d-end-.05)))
 const finish=m.rank===3?ease((t-end+.17)/.17)*settle:0
 const recovery=sin(PI*ease((t-end)/(d-end)))
 const cast={lean:.18*strike-.19*wind,twist:.34*swing,bank:.1*side*w,
  right:-.82*w,left:-.9*wind-.4*strike,reach:.46*drive,open:.35*w,
  pitch:1.17*drive-.53*wind,roll:-.42*w,sink:.064*strike,
  hipX:side*(.045*strike-.04*wind),hipZ:.076*strike-.04*wind,
  hipTurn:.16*swing,plant:.115*hold,spreadFeet:.047*w,
  stepLift:.078*sin(PI*ease(t/(c*.86))),trailLift:.048*recovery}
 const set=values=>Object.assign(cast,values)
 switch(m.form){
 case 'lance':
   set({lean:.4*drive-.25*wind,twist:.66*swing,left:.35*drive-1.16*wind,
     right:-.98*w,reach:.8*strike,pitch:1.6*drive-.15*wind,roll:.16*w,hipZ:.135*strike-.06*wind})
   break
 case 'rift':
   set({right:-1.64*wind-.58*drive,pitch:2.04*drive-1.05*wind,sink:.2*strike,
     lean:.51*strike-.22*wind,roll:-.65*wind,bank:-.16*swing,spreadFeet:.104*w})
   break
 case 'volley':
   set({twist:.5*cross-.3*wind,bank:.22*cross,right:-1.41*wind-.54*drive,
     left:-.9*w+.52*cross,roll:.86*cross,open:.61*w,pitch:1.03*strike-.87*wind,reach:.55*strike})
   break
 case 'meteor':
   set({right:-1.77*wind-.61*drive,left:-1.5*wind+.32*drive,
     lean:-.37*wind+.38*strike,open:.48*w,pitch:-1.16*wind+1.92*strike,
     sink:.14*strike,knee:.36*wind,roll:.44*swing})
   break
 case 'siphon':
   set({twist:-.77*swing,left:-1.47*wind-.17*drive,lean:.22*wind-.25*drive,
     right:-.8*w,pitch:.97*wind-.48*drive,roll:1.05*swing,open:.68*drive,hipZ:-.095*strike})
   break
 case 'snare':
   set({right:-1.27*wind-.71*drive,twist:-.54*swing,bank:.31*wind,
     roll:1.21*swing,open:.59*w,reach:.65*drive,lean:.33*drive,pitch:1.58*drive-.7*wind})
   break
 case 'sweep':
   set({turn:2*PI*ease((t-.05)/(d-.12)),twist:.72*swing,roll:1.28*cross-.73*wind,
     lean:.25*w,bank:-.29*cross,right:-.53*w,left:.41*swing,open:.52*w,
     reach:.67*w,pitch:1.46*w,sink:.1*strike,plant:0,trailLift:.1*strike})
   break
 case 'bell':
   set({right:-1.57*wind-.56*drive,left:-1.01*wind+.31*drive,
     lean:.54*strike-.31*wind,twist:.49*swing,pitch:-1.26*wind+2.15*drive,
     sink:.19*strike+.075*wind,roll:-.12*w,plant:.15*hold,spreadFeet:.114*w})
   break
 case 'ward':
   set({twist:-.52*w,left:-1.36*w,roll:-.62*w,pitch:.91*w,right:-.74*w,
     sink:.125*w,open:.24*w,bank:-.13*w,hipTurn:-.14*w,spreadFeet:.105*w})
   break
 case 'bloom':
   set({right:-1.28*drive-.4*wind,left:-1.23*drive-.23*wind,
     lean:-.26*strike+.27*wind,twist:-.2*swing,open:.84*drive,pitch:-.78*drive+1.04*wind,
     roll:.61*drive,sink:.13*wind})
   break
 case 'rush':
   set({lean:.61*hold-.13*wind,twist:.66*swing,bank:-.28*w,reach:.79*drive,right:-.96*w,
     left:.6*drive-.6*wind,pitch:1.54*drive-.48*wind,roll:-.44*w,trailLift:.14*wind,plant:.19*hold})
   break
 case 'vault':
   set({knee:wind,bank:-.4*wind,lean:.5*drive-.32*wind,sink:.174*strike,
     right:-1.52*wind-.53*drive,open:.58*wind,roll:-1.29*wind,pitch:-1.23*wind+2.1*strike,
     turn:2*PI*ease((t-.03)/(c-.06)),spreadFeet:.09*drive})
   break
 case 'fan':
   set({twist:.91*swing,bank:-.21*swing,roll:1.26*swing,open:.67*w,
     left:-.88*wind+.52*drive,right:-.66*w,pitch:1.27*w,hipTurn:.26*swing})
   break
 case 'claw':
   set({twist:.83*cross-.51*wind,lean:.4*strike,roll:1.15*cross,
     right:-.76*w,left:.47*cross-.36*w,open:.68*w,pitch:1.3*w,sink:.114*strike,bank:.21*cross})
 }
 // Keep the supporting hand and the planted foot in character during
 // shared attacks. The staff path remains locked to the contact pose.
 const flourish=sin(PI*ease(t/c)),hand=m.side===2?-1:1
 if(m.field){
   switch(m.source){
   case 'fishing':
     cast.left-=.52*flourish;cast.open+=.23*wind;cast.twist-=.2*wind
     break
   case 'woodcutting':case 'construction':
     cast.sink+=.052*wind;cast.spreadFeet+=.042*hold;cast.hipTurn+=.15*wind
     break
   case 'cooking':case 'foraging':
     cast.left-=.34*flourish;cast.open+=.48*flourish;cast.bank+=hand*.12*flourish
     break
   case 'taming':
     cast.hipZ+=.055*wind;cast.left-=.56*strike;cast.open+=.24*strike
     break
   case 'vitality':
     cast.left-=.54*wind;cast.lean-=.11*wind;cast.spreadFeet+=.028*hold
     break
   default: // Dragon bond. Unfurl the off arm with the bloodline crest.
     cast.left-=.6*flourish;cast.open+=.72*flourish;cast.bank-=.1*flourish
   }
 }
 // Rank II opens the off hand during anticipation. Rank III reverses
 // the grip angle into a final accented beat with a deeper planted stance.
 if(m.rank>=2){cast.open+=.13*wind;cast.left-=.23*wind;cast.hipTurn-=.07*side*wind}
 cast.left-=.57*finish;cast.sink+=.045*finish;cast.roll-=side*.54*finish
 cast.twist-=.26*finish;cast.pitch-=.18*recovery;cast.reach+=.09*finish
 // Carry the setup into the second art in either order. The spine leads
 // the hands into the hit. The planted foot releases with the recovery.
 if(a.route){
   const snap=ease((t-c*.69)/(c*.31))*settle,pull=sin(PI*ease(t/c))
   const arc=sin(PI*ease((t-c)/(d-c)))
   switch(a.route.id){
   case 'storm':
     cast.left-=1.04*pull;cast.right-=.48*wind;cast.open+=.66*strike
     cast.twist+=.37*cross;cast.bank-=.17*cross;cast.hipTurn+=.18*wind
     cast.reach+=.28*strike;cast.lean+=.14*strike
     break
   case 'blood':
     cast.twist+=.48*cross-.18*pull;cast.roll+=.48*cross
     cast.sink+=.09*pull;cast.hipTurn-=.27*cross;cast.lean+=.1*snap
     cast.reach+=.24*strike;cast.bank+=.12*cross;cast.left-=.36*pull
     break
   case 'iron':
     cast.sink+=.077*wind+.042*strike;cast.spreadFeet+=.067*w
     cast.left-=.33*wind;cast.reach+=.28*snap;cast.open+=.26*hold
     cast.twist+=.31*wind-.16*strike;cast.lean+=.19*strike
     cast.hipZ+=.067*snap-.047*wind;cast.trailLift+=.053*arc
     break
   case 'talon':
     cast.knee=min(1,(cast.knee||0)+.6*pull);cast.left-=.62*wind
     cast.open+=.71*arc;cast.hipTurn+=.21*swing;cast.trailLift+=.19*pull
     cast.bank-=.26*pull;cast.twist+=.37*swing;cast.sink+=.065*strike
     break
   case 'shade':
     cast.lean+=.23*wind-.19*arc;cast.left-=.94*pull+.35*strike
     cast.twist+=.44*pull-.29*arc;cast.hipZ-=.08*arc;cast.bank-=.17*arc
     cast.open+=.7*pull-.21*arc;cast.reach+=.34*strike-.17*arc
   }
 }
 return Object.assign(pose,cast)
}
