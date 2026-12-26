const {min,max,PI,sin}=Math
const curve=t=>{const u=max(0,min(t,1));return u*u*(3-2*u)}
// Continuous grip and hip offsets. Beat pulses alternate the striking shoulder.
export function duelPose(a,pose){
 const {id,m,age:t,beats}=a,c=m.contact,end=beats.at(-1),d=m.duration
 const pull=curve(t/(c*.53)),strike=curve((t/c-.51)/.49),relax=1-curve((t-end-.04)/(d-end-.04))
 const wind=pull*(1-strike),drive=strike*relax,w=pull*relax
 const side=(a.chain%2?-1:1)*(a.side||1),swing=(drive-wind)*side
 const heavy=m.heavy?1:.67
 let beat=0,check=0
 for(const [i,time] of beats.entries()){
   const u=t-time
   beat+=(i%2?-1:1)*curve((u+.105)/.105)*(1-curve(u/.14))
   check+=sin(PI*curve(u/.128))
 }
 const kick=a.landed?check:0
 Object.assign(pose,{lean:.27*drive-.19*wind-.09*kick,twist:.44*swing,bank:.12*swing,
   sink:.09*w+.039*kick,hipZ:.092*drive-.064*wind,hipX:.043*swing,hipTurn:.21*swing,
   right:-.88*w-.4*wind,left:-.94*wind+.25*drive,reach:.57*drive-.16*kick,
   pitch:1.22*drive-.47*wind,roll:-.55*swing,open:.29*w,plant:.116*w,
   stepLift:.084*sin(PI*curve(t/c)),trailLift:.062*sin(PI*curve((t-end)/(d-end))),spreadFeet:.061*w})
 if(id==='magic'){
   pose.right=-1.62*wind-.87*drive;pose.left=-1.19*drive;pose.open=.56*w
   pose.twist=.25*swing+.26*beat;pose.lean-=.14*w;pose.roll=.38*beat
 }else if(id==='staff'){
   pose.twist=.85*swing;pose.roll=-.97*swing;pose.lean+=.13*drive
   pose.pitch=.88*drive-.26*wind;pose.reach+=.18*drive
 }else if(id==='warden'){
   pose.left=-1.18*w;pose.right=-.75*w;pose.sink+=.092*w;pose.spreadFeet+=.061*w
   pose.lean=.44*drive-.08*wind;pose.twist=.29*swing;pose.roll=-.4*w
 }else if(id==='elements'){
   pose.roll=-.69*w;pose.right=-1.76*wind-.67*drive;pose.pitch+=.58*drive
   pose.left=-1.36*wind-.61*drive;pose.bank+=.15*beat;pose.open=.64*w
 }else{
   pose.bank+=.25*swing;pose.knee=.65*wind+.24*drive;pose.sink=.13*wind
   pose.left=.55*drive-1.1*wind;pose.roll=.73*swing;pose.stepLift*=2
 }
 if(m.form==='rise')Object.assign(pose,{pitch:1.33*wind-.38*drive,right:-1.67*drive-.55*wind,sink:.22*wind,knee:.59*drive})
 if(m.form==='thrust')Object.assign(pose,{roll:0,pitch:1.53*drive,reach:.84*drive,lean:.44*drive-.23*wind})
 if(m.form==='dive'||m.form==='comet')Object.assign(pose,{right:-1.69*wind-.41*drive,knee:.88*wind,lean:.57*drive,pitch:2*drive-.49*wind,sink:.19*drive})
 if(m.form==='spin'||m.ultimate&&id==='staff'){
   pose.turn=side*PI*2*curve((t-c*.34)/(end+.16-c*.34))
   pose.pitch=1.38*w;pose.roll=-.99*w;pose.open=.65*w
 }
 if(m.weapon&&m.crush){pose.right=-1.77*wind-.44*drive;pose.pitch=1.94*drive-.74*wind}
 if(m.ultimate){pose.twist+=.36*beat;pose.pitch+=.32*beat;pose.open+=.29*wind;pose.hipTurn+=.17*beat}
 for(const key of ['twist','lean','sink','bank','hipZ'])pose[key]*=heavy
 return pose
}
