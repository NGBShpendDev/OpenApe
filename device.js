// iPadOS reports itself as a Mac, so check for its touch points as well.
// ?touch=1 previews the handheld build on a computer and ?touch=0 turns it off.
const agent=globalThis.navigator?.userAgent||'',points=globalThis.navigator?.maxTouchPoints||0
const forced=new URLSearchParams(globalThis.location?.search).get('touch')
export const ios=/iPhone|iPad|iPod/.test(agent)||/Macintosh/.test(agent)&&points>1
export const handheld=forced?forced==='1':ios||points>0&&!!globalThis.matchMedia?.('(pointer: coarse)').matches

// Phones have less memory than tablets and smaller screens to hide it on.
export const textureLimit=Math.min(globalThis.screen?.width||0,globalThis.screen?.height||0)<600?384:512

// Mobile browsers close a tab long before a computer runs out of memory.
// Reduce images as they arrive, before the full-size copy reaches the GPU.
const fit=(image,limit)=>Math.min(1,limit/Math.max(image.width,image.height))
export async function shrink(image,limit){
 const scale=fit(image,limit)
 if(scale===1||typeof createImageBitmap==='undefined')return image
 try{
   const small=await createImageBitmap(image,{
     resizeWidth:Math.max(1,Math.round(image.width*scale)),resizeHeight:Math.max(1,Math.round(image.height*scale)),
     resizeQuality:'high',premultiplyAlpha:'none',colorSpaceConversion:'none'
   })
   image.close?.()
   return small
 }catch{return image}
}
// Decode a few images at a time. A whole village arriving at once would
// otherwise hold every full-size copy in memory together.
let open=0
const waiting=[]
function turn(){
 while(open<3&&waiting.length){open++;waiting.shift()()}
}
function done(){open--;turn()}

// Swap the GLTF parser's image loader for one that keeps the same interface.
export function compact(limit){
 return parser=>{
   const source=parser.textureLoader,load=source.load
   if(source.isImageBitmapLoader)source.load=function(url,ready,progress,fail){
     waiting.push(()=>load.call(this,url,async image=>{
       const small=await shrink(image,limit)
       done()
       ready(small)
     },progress,error=>{done();fail?.(error)}))
     turn()
   }
   return {name:'MUDTOPIA_compact_textures'}
 }
}

// The same reduction for loose images, which stay ordinary elements.
export function compactLoader(T,limit){
 const load=T.TextureLoader.prototype.load
 T.TextureLoader.prototype.load=function(url,ready,...rest){
   return load.call(this,url,map=>{
     const image=map.image,scale=fit(image,limit)
     if(scale<1){
       const small=document.createElement('canvas')
       small.width=Math.round(image.width*scale);small.height=Math.round(image.height*scale)
       small.getContext('2d').drawImage(image,0,0,small.width,small.height)
       map.image=small
       map.needsUpdate=true
     }
     ready?.(map)
   },...rest)
 }
}

// Phones slow down as they warm up. Trade a little sharpness for a steady
// frame rate, and win it back slowly once there is room to spare.
export function createPacer(){
 let last=0,total=0,count=0,calm=0,ceiling=1
 const pacer={scale:1,tick(now){
   const gap=now-last
   last=now
   // Loading, menus and returning from another app are not slow frames.
   if(gap<=0||gap>150){total=count=0;return false}
   total+=gap;count++
   if(total<1500)return false
   const mean=total/count,before=pacer.scale
   total=count=0
   if(mean>23){
     if(calm===-1)ceiling=before*.9
     calm=0;pacer.scale=Math.max(.58,before*(mean>32?.82:.9))
   }else if(mean<17.6&&++calm>=8&&before<ceiling){
     // If the sharper setting stutters straight away, stop trying it.
     calm=-1;pacer.scale=Math.min(ceiling,before*1.1)
   }else if(mean>=17.6)calm=0
   return Math.abs(pacer.scale-before)>.001
 }}
 return pacer
}

// Hints name keyboard keys. On a touch screen the prompt itself is the button.
const words=[
 [/\btap comma\b/g,'tap Light'],[/\bcomma\b/gi,'Light'],[/\bsemicolon\b/gi,'Art'],[/\bperiod\b/gi,'Heavy'],[/\bhold A or D\b/g,'push sideways'],[/\bHold X\b/g,'Hold Guard'],[/\bPress X\b/g,'Tap Guard'],[/\bDodge with F\b/g,'Dodge'],
 [/ +· +P pet +· +N feed.*$/,' · More → Pet or Breath'],
 [/Dismount +· +Space rise +· +C descend/,'Dismount'],[/ +· +C to drop/g,''],[/\bC to drop\b/g,'Drop to let go'],
 [/\bSpace to rise, C to descend/g,'Hold Rise or Descend'],[/\bR to dismount/g,'Tap Dismount to get off'],
 [/\bDescend with C\b/g,'Hold Descend'],[/\bDismount with R\b/g,'Dismount'],[/\bY to ride\b/g,'More → Dragon to ride'],[/\bSpace to fly\b/g,'Rise to fly'],
 [/\bT to lock on/g,'Lock to focus'],[/\bShift H\b/g,'More → House'],[/\bShift U\b/g,'More → Loot'],[/\bPress 7 to/g,'More → Koda to'],
 [/\bTap E\b/g,'Tap'],[/\btap E\b/g,'tap'],[/\bPress E\b/g,'Tap the prompt'],[/ with E\b/g,''],[/\bM · (?=\w+ map)/g,''],[/ +\/ +E · Interact/g,''],[/ · E\b/g,''],
 [/ · [IKMJ] to inspect/g,''],[/ · [KIMJ]$/g,''],[/\bJ → /g,'Journal → ']
]
export const touchText=text=>!handheld||typeof text!=='string'?text:words.reduce((s,[from,to])=>s.replace(from,to),text)
