import {shrines} from './wilds/regions.js'
import {crossings} from './crossing.js'
import {vaults} from './depths.js'
import {weights} from './biomes.js'
import {invaders,wrecks} from './frontier.js'

const {sin,cos,hypot,min,max,abs,floor} = Math
export const tau = Math.PI*2, edge = 424, n = 2*edge + 1
const clamp = x => max(0,min(1,x))
const smooth = x => { x = clamp(x); return x*x*(3-2*x) }
export const glades = [[0,7,14,1.32],[-40,-18,9,1.6],[43,-25,9,1],[0,-74,16,2.5],[-75,60,9,1],[76,55,9,1.6],[0,32,9,1.25],
  [-111,-81,11,1.9],[112,-91,11,2.1],[-36,129,11,.74],[85,117,11,2.3]]
const arenas=[[-270,0,22,6.2],[270,0,22,4.1],[0,270,22,2.1],[0,-300,25,7.6]]
const gates=vaults.map(d=>d.gate)
const waypoints=[...shrines.map(s=>[s.x,s.z,6,s.y]),...crossings.map(d=>[d.x,d.z,14,1.6]),...arenas,...gates.map(([x,z])=>[x,z,7,1.6]),...wrecks.map(([,x,z])=>[x,z,8,1.6])]
for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) {
  waypoints.push([a*180,b*180,9,1.6],[a*220,b*220,10,2.1])
}
// The four roads branch at the original clearings. Keep a central strip
// passable in the outer sector so quest markers always stand on dry ground.
export function outerRoad(x,z) {
  const u=abs(x),v=abs(z)
  let d=99
  if(u>=39&&v<66) {
    const t=clamp((u-40)/125)
    const bend=(x>0?-25:-18)*(1-smooth(t))+sin(2*t*tau)*6
    d=min(d,abs(z-bend))
  }
  if(z>=32&&u<34) {
    const t=clamp((z-32)/133)
    d=min(d,abs(x-(7+5*sin(2*t*tau))*sin(t*Math.PI)))
  }
  if(z<=-68&&u<34){
    const t=clamp((-z-68)/97)
    d=min(d,abs(x+12*sin(Math.PI*t)+6*sin(t*tau)*sin(Math.PI*t)))
  }
  return d
}
const lairs=invaders.filter(m=>!m[7]).map(m=>[m[2],m[3]])
export function clearPass(x,z,margin=0) {
  const long=max(abs(x),abs(z)),across=min(abs(x),abs(z))
  if(abs(long-180)<17+max(0,margin)&&across<21+max(0,margin))return false
  const rear=z<0&&-z>abs(x)?300:270
  if(long>=rear+21-margin&&long<=rear+37+margin&&across<24+margin)return false
  return outerRoad(x,z)>3.8+margin && lairs.every(([a,b])=>(x-a)**2+(z-b)**2>(3+margin)**2) && waypoints.every(([a,b,r])=>(x-a)**2+(z-b)**2>(r+margin)**2)
}

// The bends are fixed so the road junctions are visible from the starting berm.
export function trail(x,z) {
  let d=99
  if (z>=-75 && z<=32) d=abs(x - (z>0 ? 1.3*sin(z*.26) : -3.8*sin(z*tau/36)*cos(z*Math.PI/90)+2.4*smooth((-z-43)/9)*sin(z*.26)))
  if (x>=-40 && x<=43) d=min(d,abs(z-3+abs(x)*.59-2*sin(x*.165))*.86)
  if (x>=-75 && x<=76) d=min(d,abs(z-32-abs(x)*.35-4*sin(x*.096))*.93)
  return d
}
export function generateGrid(){
  const field = new Float32Array(n*n)
  const paths = new Float32Array(n*n)
  const sectors=new Uint8Array(n*n*4)
  function frontiers(x,z,k,base) {
    const [ash,frost,lumen,north]=weights(x,z)
    sectors[4*k]=255*ash;sectors[4*k+1]=255*frost;sectors[4*k+2]=255*lumen;sectors[4*k+3]=255*north
    const f=ash+frost+lumen+north
    const fold=sin(.077*x-.045*z)+.7*sin(.088*z+.034*x)+.36*cos(.18*x+.077*z)
    const crease=cos(x*.13+sin(z*.041)*2)*sin(z*.128+.6*sin(.11*x))
    const spur=max(0,fold+.65*crease)
    return base*(1-f)
      +ash*(3.2+4*fold+2*crease+spur*spur*2.28+.46*sin(.5*x+.41*z))
      +frost*(.41+5*fold+crease*1.93+spur*spur*2.6-2*cos(z*.11+x*.014))
      +lumen*(.9+2.8*fold+1.48*crease+spur*spur*.54)
      +north*(-2.45+3.4*fold+3.2*crease+spur*spur*2.45)
  }
  // Only test clearings that intersect the current scanline. Keep their
  // authored order so overlapping plateaus produce the same collision field.
  function shapeMap(){
    for(let j=0; j<n; ++j){
     const local=glades.filter(([,z,r])=>abs(j-edge-z)<=r+4)
     const remote=waypoints.filter(([,z,r])=>abs(j-edge-z)<=r+13)
     for(let i=0; i<n; ++i) {
      const x=i-edge,z=j-edge, k=j*n+i
      const radius=Math.sqrt(x*x+z*z)
      if(radius>411){field[k]=-4;continue}
      const detail=.125*sin(.57*x+.23*z)*sin(.65*z)+.06*cos(1.31*z-.61*x)
      const hills=smooth((radius-58)/85)
      let y= -1.15 + hills*.64 + (2+hills*5)*(
        .69*sin(.078*x+.05*z)*cos(z*.101)+.61*cos(.055*z-.114*x)+
        .23*sin(.22*x+sin(z*.21)*1.3)*cos(.21*z-.064*x)+.29*sin(.067*x+.193*z)
      )
      if(radius<164){
        const d=trail(x,z)
        // The estuary runs on both sides of the causeway.
        const bay = smooth((65-hypot(1.9*x,z+21))/18)
        y += bay*(min(y,-.78+.37*sin(.13*z+.3*x))-y)
        let crown=.76+.23*cos(.22*z-.18*x)+.22*sin(.16*x+.11*z)
        const raised=smooth((6.5-d+.45*sin(z*.53+x*.61))/4.8)
        y+=raised*(crown-y)
        for (const [gx,gz,r,h] of local) {
          if(abs(x-gx)>r+4||abs(z-gz)>r+4)continue
          const distance=hypot(x-gx,z-gz)
          const s=smooth((r+3.6-distance)/5.9)
          y += s*(h-y)
        }
        // A high bank falls away towards the clubhouse, with a small inlet to the east.
        const g=hypot(x,z-7)
        const bank=smooth((16-g)/9)
        y += bank*(1.58+min(.8,(z-7)*.083)-y)
        const inlet=smooth((9-hypot(x-15.5,z-8))/7)
        y+=inlet*(-.97-y)
        paths[k] = smooth((2.35+.26*sin(.76*x+.54*z)-d)/1.65)
      }
      y+=detail*(1-.65*paths[k])
      if(radius>143)y=frontiers(x,z,k,y)
      const road=outerRoad(x,z)
      if(road<10) {
        const ramp=smooth((radius-65)/100)
        let bank=1.07+.74*ramp+.23*sin(radius*.18)
        if(radius>213){
          const north=-z>abs(x)
          const target=north?7.6:z>abs(x)?2.1:x<0?6.2:4.1
          bank=2.1+(target-2.1)*smooth((radius-229)/(north?42:18))
        }
        const blend=smooth((9.5-road+.34*sin(.45*radius))/6.1)
        y+=blend*(bank+.18*detail-y)
        paths[k]=max(paths[k],smooth((2.73+.29*sin(.49*radius)-road)/1.62))
      }
      if(radius>152) for(const [gx,gz,r,h] of remote){
        if(abs(x-gx)>r+13||abs(z-gz)>r+13)continue
        const dist=hypot(x-gx,z-gz)
        y+=smooth((r+12.5-dist)/11)*(h-y)
        paths[k]*=smooth((dist-r*.43)/(.53*r))
      }
      // Four market terraces. A cross street opens along the passage road.
      if(radius>148&&radius<216) {
        const f=abs(max(abs(x),abs(z))-180),u=min(abs(x),abs(z))
        const bank=smooth((28-f)/12)*smooth((32-u)/12)
        y+=bank*(1.6-y)
        paths[k]=max(paths[k],bank*smooth((3.15-min(f,u))/1.77))
      }
      // A level rock foundation under the monuments behind the four arenas.
      if(radius>286&&radius<352) {
        const north=-z>abs(x)
        const behind=max(abs(x),abs(z))-(north?300:270)
        const across=min(abs(x),abs(z))
        const shelf=smooth((behind-16)/7)*smooth((47-behind)/11)*smooth((37-across)/12)
        const level=north?7.6:z>abs(x)?2.1:x<0?6.2:4.1
        y+=shelf*(level-y)
      }
      // Grade the courtyard before baking the terrain and its collision heights.
      if(abs(x)<25&&abs(z-42)<19){
        const rise=smooth((25-abs(x))/5)*smooth((19-abs(z-42))/5)
        y+=rise*(1.25-y)
        paths[k]=max(paths[k],rise*smooth((3-abs(x))/2)*smooth((39-z)/2))
      }
      field[k]=y-(3+max(0,y))*smooth((radius-374)/28)
     }
    }
  }
  shapeMap()
  // Give roaming monsters in deep channels small intertidal ledges.
  for(const [x,z] of lairs) {
    const center=(z+edge)*n+x+edge
    if(field[center]>=.05)continue
    for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++){
      const k=center+n*j+i
      field[k]+=max(0,.22-field[k])*smooth((7-hypot(i,j))/5)
    }
  }
  return {field,paths,sectors}
}
