// The written score. Pitches are scale degrees over a tonic, so a region keeps
// its tune as the harmony moves. Times are in beats. No audio lives here.
const minor=[0,2,3,5,7,8,10],dorian=[0,2,3,5,7,9,10],lydian=[0,2,4,6,7,9,11],phrygian=[0,1,3,5,7,8,10],mixolydian=[0,2,4,5,7,9,10]
// Each phrase is a pair of bars: [beat, degree, length].
export const themes={
  mire:{tonic:50,scale:dorian,bpm:76,lead:'pluck',chords:[0,3,6,4],
    phrases:[[[0,4,1.5],[1.5,2,.5],[2,1,1],[3,2,1],[4,0,3]],[[0,4,1],[1,5,1],[2,7,1.5],[4,6,1],[5,4,2]],[[0,7,1.5],[1.5,6,.5],[2,4,1],[3,5,1],[4,4,1],[5,2,2]],[[0,1,1],[1,2,1],[2,4,1.5],[4,0,3.5]]]},
  ash:{tonic:45,scale:phrygian,bpm:84,lead:'horn',chords:[0,1,0,6],
    phrases:[[[0,0,2],[2,1,1],[3,0,1],[4,4,3]],[[0,5,1.5],[1.5,4,.5],[2,2,2],[4,1,3]],[[0,7,2],[2,5,1],[3,4,1],[4,5,3]],[[0,2,1],[1,1,1],[2,1,1],[4,0,3.5]]]},
  frost:{tonic:52,scale:minor,bpm:66,lead:'glass',chords:[0,5,2,6],
    phrases:[[[0,7,1],[1,9,1],[2,8,2],[5,7,2]],[[0,4,1],[1,7,1],[2,6,2],[4,4,3]],[[0,11,1.5],[1.5,9,.5],[2,8,2],[4,7,1],[5,9,2]],[[0,8,1],[1,6,1],[2,5,1],[4,4,3.5]]]},
  lumen:{tonic:53,scale:lydian,bpm:92,lead:'pluck',chords:[0,1,4,0],
    phrases:[[[0,4,.5],[.5,7,.5],[1,8,1],[2.5,7,.5],[3,6,1],[4,4,2]],[[0,2,.5],[.5,4,.5],[1,6,1],[2,8,1],[4,7,3]],[[0,9,1],[1,8,.5],[1.5,7,.5],[2,8,2],[4,6,1],[5,4,1.5]],[[0,5,.5],[.5,4,.5],[1,2,1],[2,1,1],[4,0,3]]]},
  eclipse:{tonic:47,scale:minor,bpm:72,lead:'choir',chords:[0,5,3,4],
    phrases:[[[0,7,3],[3,6,1],[4,4,3]],[[0,5,2],[2,7,2],[4,8,3]],[[0,9,3],[3,8,1],[4,7,3]],[[0,5,2],[2,4,1],[3,2,1],[4,0,3.5]]]},
  coast:{tonic:55,scale:mixolydian,bpm:88,lead:'flute',chords:[0,6,3,0],
    phrases:[[[0,4,1],[1,5,.5],[1.5,4,.5],[2,2,1],[3,4,1],[4,7,2.5]],[[0,6,1],[1,5,1],[2,4,1],[4,1,2.5]],[[0,7,1],[1,8,.5],[1.5,7,.5],[2,6,1],[3,5,1],[4,4,2.5]],[[0,3,1],[1,2,1],[2,1,1],[4,0,3]]]},
  deep:{tonic:43,scale:phrygian,bpm:60,lead:'glass',chords:[0,0,1,0],
    phrases:[[[1,7,2],[5,5,2]],[[0,4,3]],[[1,8,2],[5,7,2]],[[0,1,1],[2,0,4]]]}
}
export const pitch=(theme,degree)=>theme.tonic+12*Math.floor(degree/7)+theme.scale[((degree%7)+7)%7]
// Which tune belongs at a place. `w` is the region mix from biomes.js.
export function themeAt(w,{underground=false,coast=false}={}){
  if(underground)return 'deep'
  const i=w.indexOf(Math.max(...w))
  if(w[i]<.5)return 'mire'
  return coast?'coast':['ash','frost','lumen','eclipse'][i]
}
// Danger rises at once. It falls only after a quiet spell so the band does not
// stop and start between packs.
export function tension(){
  let level=0,quiet=0
  return (wanted,dt)=>{
    if(wanted>=level){level=wanted;quiet=0}
    else if((quiet+=dt)>6){level=wanted;quiet=0}
    return level
  }
}
// Tempo in a fight. A bar always finishes at the speed it began.
export const tempo=(theme,level)=>theme.bpm*[1,1.22,1.38][level]
// One bar of four beats. level: 0 travel, 1 fight, 2 boss.
export function bar(name,index,level,night=0){
  const theme=themes[name],notes=[]
  const root=theme.chords[Math.floor(index/2)%4],first=index%2===0
  const add=(voice,at,degree,length,gain,octave=0)=>notes.push({voice,at,midi:pitch(theme,degree)+12*octave,length,gain})
  for(const [i,step] of [0,2,4].entries())add('pad',0,root+step,4.2,.5-.08*i)
  add('bass',0,root,level?1.4:3.6,.8,-1)
  // Travel leaves the third pass of the tune empty. Night plays only the replies.
  const pass=Math.floor(index/8)%3,phrase=theme.phrases[Math.floor(index/2)%4]
  const sings=level?pass!==1:pass!==2&&(night<.6||Math.floor(index/2)%2===1)
  if(sings)for(const [at,degree,length] of phrase){
    if((at<4)!==first)continue
    add(theme.lead,at%4,degree,length,level?.62:.56,level===2?0:1)
  }
  if(level){
    // Broken chord under the tune, with drums that thicken for a boss.
    const pattern=level===2?[0,2,4,7,4,2,4,7]:[0,4,2,4,0,4,2,4]
    pattern.forEach((step,i)=>add('pulse',i/2,root+step,.4,i%2?.26:.36,0))
    const low=level===2?[0,.75,1.5,2,2.75,3.5]:[0,1.5,2]
    for(const at of low)notes.push({voice:'drum',at,midi:33,length:.4,gain:at===0?1:.7})
    for(const at of level===2?[1,3,3.5]:[1,3])notes.push({voice:'snap',at,midi:60,length:.2,gain:.5})
    if(level===2){add('bass',2,root+(first?0:4),1.4,.7,-1);if(index%8===7)for(const at of [3,3.25,3.5,3.75])notes.push({voice:'drum',at,midi:36,length:.3,gain:.5+.12*(at-3)*4})}
  }else if(index%4===3)add('pluck',3,root+4,1,.25,1)
  return notes
}
