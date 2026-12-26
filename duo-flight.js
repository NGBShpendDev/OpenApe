// Open the formation only on a straight, powered run. The normal collision
// pass still owns position. Turning, strafing, braking or diving takes priority.
export function wingmate(dt,id,peer,p,velocity,yaw,sky){
 if(!peer?.online||peer.ride!==3||peer.alt<3||sky.alt<3||sky.dodge||sky.plunge||
    Math.abs(peer.y-p.y)>6||Math.cos(peer.yaw+yaw-Math.PI)<.85)return false
 const dx=peer.x-p.x,dz=peer.z-p.z,c=Math.cos(yaw),s=Math.sin(yaw)
 const along=dx*s-dz*c,across=dx*c+dz*s
 if(Math.abs(along)<8&&Math.abs(across)<8){
   const side=Math.abs(across)<.2?(id?1:-1):-Math.sign(across)
   const goal=side*Math.min(3,(8-Math.abs(across))*.85)
   const change=goal-(velocity.x*c+velocity.z*s)
   const impulse=Math.sign(change)*Math.min(11*dt,Math.abs(change))
   velocity.x+=c*impulse
   velocity.z+=s*impulse
 }
 return along>=4&&along<=24&&Math.abs(across)<9&&peer.speed>6
}
