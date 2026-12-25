export const radius=780
export function weights(x,z){
 const fade=Math.max(0,Math.min(1,(Math.hypot(x,z)-143)/52))
 const f=fade*fade*(3-2*fade)
 let axis=Math.max(0,Math.min(1,.5+(Math.abs(x)-Math.abs(z))/64))
 axis=axis*axis*(3-2*axis)
 return [x<0?f*axis:0,x>0?f*axis:0,z>0?f*(1-axis):0,z<0?f*(1-axis):0]
}
