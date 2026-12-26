// Moves one journey between browsers as text. A code may come from anyone, so
// reading it checks size, checksum and shape before anything is stored.
const tag='MUD1.',limit=4_000_000
const b64=bytes=>{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
const unb64=text=>Uint8Array.from(atob(text.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
export function checksum(bytes){
  let h=2166136261
  for(const b of bytes)h=Math.imul(h^b,16777619)
  return (h>>>0).toString(36).padStart(7,'0')
}
async function pipe(bytes,stream,cap=Infinity){
  const reader=new Blob([bytes]).stream().pipeThrough(stream).getReader(),parts=[]
  let size=0
  for(;;){
    const {done,value}=await reader.read()
    if(done)break
    if((size+=value.length)>cap){reader.cancel().catch(()=>{});throw Error('This journey is too large to read.')}
    parts.push(value)
  }
  const out=new Uint8Array(size);let at=0
  for(const p of parts){out.set(p,at);at+=p.length}
  return out
}
export async function encode(save){
  const raw=new TextEncoder().encode(JSON.stringify(save)),sum=checksum(raw)
  // Safari before 16.4 has no compression stream. Those codes are only longer.
  if(typeof CompressionStream==='undefined')return tag+'r.'+sum+'.'+b64(raw)
  return tag+'z.'+sum+'.'+b64(await pipe(raw,new CompressionStream('gzip')))
}
// Menus place some saved names in markup, so no text may carry a tag.
function scrub(value,depth=0){
  if(depth>40)throw Error('This is not a Mudtopia journey.')
  if(typeof value==='string')return value.replace(/[<>`]/g,'').replace(/"/g,'”')
  if(typeof value==='number'&&!Number.isFinite(value))return 0
  if(!value||typeof value!=='object')return value
  if(Array.isArray(value))return value.map(v=>scrub(v,depth+1))
  const out={}
  for(const [k,v] of Object.entries(value))if(!['__proto__','constructor','prototype'].includes(k))out[scrub(k)]=scrub(v,depth+1)
  return out
}
export async function decode(text){
  const code=String(text).replace(/\s+/g,'')
  if(!code.startsWith(tag))throw Error('This is not a Mudtopia journey.')
  if(code.length>limit)throw Error('This journey is too large to read.')
  const [,kind,sum,body]=code.split('.')
  let raw,data
  try{
    raw=unb64(body||'')
    if(kind==='z'){
      if(typeof DecompressionStream==='undefined')throw Error('old')
      raw=await pipe(raw,new DecompressionStream('gzip'),limit)
    }else if(kind!=='r')throw Error('kind')
  }catch(e){
    if(/too large/.test(e.message))throw e
    throw Error(e.message==='old'?'Update this browser to open this journey.':'Part of this code is missing or changed. Copy it again.')
  }
  if(checksum(raw)!==sum)throw Error('Part of this code is missing or changed. Copy it again.')
  try{data=JSON.parse(new TextDecoder().decode(raw))}catch{throw Error('This is not a Mudtopia journey.')}
  const count=n=>Number.isSafeInteger(n)&&n>=0
  if(!data||typeof data!=='object'||Array.isArray(data)||!count(data.seals)||!count(data.kills)||!count(data.bosses)||!Array.isArray(data.tamed))throw Error('This is not a Mudtopia journey.')
  return scrub(data)
}
// iOS can only save a file through its share sheet.
export async function deliver(code,name){
  const file=new File([code],name,{type:'text/plain'})
  if(navigator.maxTouchPoints>0&&navigator.canShare?.({files:[file]})){
    try{await navigator.share({files:[file],title:'Mudtopia journey'});return}catch(e){if(e.name==='AbortError')return}
  }
  const url=URL.createObjectURL(file),a=document.createElement('a')
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),20000)
}
