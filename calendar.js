import {weights} from './biomes.js'
import {depthIndex} from './depths.js'

// The save stores elapsed game seconds. Menus and closed tabs don't advance it.
export const hour=40, day=24*hour, firstLight=16.5*hour
export const readTime=t=>Number.isFinite(t)&&t>=0&&t<1e11?t:firstLight
const sat=x=>Math.min(1,Math.max(0,x))
const smooth=x=>sat(x)**2*(3-2*sat(x))
export function clockLabel(t){
 const minutes=Math.floor(readTime(t)*60/hour)%1440
 return [Math.floor(minutes/60),minutes%60].map(n=>('0'+n).slice(-2)).join(':')
}
export function nextHour(t,h){
 const target=h*hour-t%day
 return t+(target>.01?target:target+day)
}
// Fronts advance every two game hours. The first evening is authored, then
// a seeded rotation varies the sequence while keeping a reloaded sky stable.
const fronts=[
 // cloud, mist, rain, wind, thunder
 [.08,0,0,.16,0],[.28,.85,0,.1,0],[.64,.21,0,.55,0],
 [.84,.36,.72,.57,0],[1,.51,1,1,1]
]
const opening=[0,4,1,0,3,2,0,3,0,1,4,0]
function front(i){
 if(i<opening.length)return fronts[opening[(i+12)%12]]
 const mix=Math.sin(i*127.1+311.7)*43758.5453
 return fronts[[0,0,1,2,3,4,0,3][Math.floor((mix-Math.floor(mix))*8)]]
}
export function forecast(t,x,z){
 const time=readTime(t),hours=time/hour%24
 const phase=(hours-6)*Math.PI/12
 const arc=Math.sin(phase)
 const night=smooth((.085-arc)/.29)
 const twilight=1-smooth((Math.abs(arc)-.045)/.42)
 const slot=Math.floor(time/(2*hour)),age=time%(2*hour)
 const a=front(slot-1),b=front(slot),f=smooth(age/19)
 const value=i=>a[i]+(b[i]-a[i])*f
 const [lava,ice,grove,moor]=weights(x,z)
 const underground=depthIndex(x)>=0
 // Fade to local weather around the edge of each biome.
 const snowMix=smooth(ice*1.85),heat=smooth(lava*1.85)
 let cloudCover=value(0),mist=value(1),rain=value(2),wind=value(3)
 const storm=value(4)
 const snow=rain*snowMix,ash=rain*heat
 rain*=1-Math.max(snowMix,heat)
 mist=Math.min(1,mist+.16*grove+.12*moor+.2*twilight)*(1-.8*heat)
 const wetness=Math.max(value(2),a[2]*(1-smooth(age/59)))*(1-Math.max(snowMix,heat))
 const label=underground?'Sheltered':ash>.18?'Ashfall':snow>.18?(storm>.4?'Blizzard':'Snow'):
   rain>.15?(storm>.4?'Thunderstorm':'Rain'):mist>.55?'Mist':cloudCover>.45?'Overcast':'Clear'
 if(underground)return {hours,label,underground,night:0,twilight:0,cloudCover:0,mist:0,rain:0,wind:0,storm:0,wetness:0,snow:0,ash:0,flash:0}
 // An isolated, broad sheet-lighting pulse. Reduced motion disables it in the renderer.
 const pulse=(time+3)%17
 const flash=storm*Math.exp(-(((pulse-.6)/.31)**2))
 return {hours,label,underground,night,twilight,cloudCover,mist,rain,wind,storm,wetness,snow,ash,flash}
}
export function waitChoices(t,x,z){
 const options=[['Dawn',6.5],['Noon',12],['Dusk',17.75],['Midnight',0]]
 const choices=options.map(([name,h])=>{
   const time=nextHour(t,h)
   return {name,time,label:forecast(time,x,z).label}
 })
 const time=(Math.floor(t/(hour*2))+1)*hour*2+19
 choices.push({name:'Next forecast',time,label:forecast(time,x,z).label})
 return choices
}
