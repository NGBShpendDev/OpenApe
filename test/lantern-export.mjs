// Assemble the Chrome AVC frames and the in-game effects bus on macOS.
// This writer is deliberately limited to the fixed-rate capture above.
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const dir=process.env.TAKES||'/private/tmp/mud-lantern'
const channels=Number(process.env.REEL_CHANNELS||1)
assert.ok(channels===1||channels===2)
const file=n=>join(dir,n)
const zero=n=>Buffer.alloc(n),bytes=(...a)=>Buffer.from(a),text=str=>Buffer.from(str,'ascii')
const word=n=>bytes(n>>8,n)
const ints=(...list)=>{const b=zero(4*list.length);list.forEach((n,i)=>b.writeUInt32BE(n>>>0,i*4));return b}
const cat=(...parts)=>Buffer.concat(parts)
const box=(name,...parts)=>cat(ints(8+parts.reduce((sum,b)=>sum+b.length,0)),text(name),...parts)
const full=(name,flags,...parts)=>box(name,ints(flags),...parts)
const unit=65536,matrix=ints(unit,0,0,0,unit,0,0,0,1<<30)
function encodeSound(){
 const pcm=read(file('foley.pcm')),header=zero(44)
 header.write('RIFF');header.writeUInt32LE(pcm.length+36,4);header.write('WAVEfmt ',8)
 header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(channels,22)
 header.writeUInt32LE(48000,24);header.writeUInt32LE(96000*channels,28);header.writeUInt16LE(2*channels,32)
 header.writeUInt16LE(16,34);header.write('data',36);header.writeUInt32LE(pcm.length,40)
 write(file('foley.wav'),cat(header,pcm))
 if(!process.env.REUSE_AAC)execFileSync('/usr/bin/afconvert',['-f','adts','-d','aac ','-b',String(96000*channels),file('foley.wav'),file('foley.aac')])
 const stream=read(file('foley.aac')),packets=[]
 for(let i=0;i<stream.length;){
   assert.equal(stream[i],255)
   const len=((stream[i+3]&3)<<11)+(stream[i+4]<<3)+(stream[i+5]>>5)
   assert.ok(len>=7&&i+len<=stream.length)
   packets.push(stream.subarray(i+(stream[i+1]&1?7:9),i+len))
   i+=len
 }
 return packets
}
function exportReel(){
 const {width,height,fps,avcc,times,sizes,sync,order}=JSON.parse(read(file('edit.json')))
 assert.ok(times.every((t,i)=>Math.abs(t-i*1e6/fps)<1))
 const video=cat(...order.map(n=>read(file(n+'.h264'))))
 assert.equal(video.length,sizes.reduce((s,n)=>s+n,0))
 const audio=encodeSound()
 const ticks=48000/fps,duration=sizes.length*ticks
 // Interleave by presentation time. Keep each sample independently
 // addressable so browsers can seek on local servers without byte ranges.
 const chunks=[],offsets=[[],[]]
 let offset=0,v=0,a=0,start=0
 while(v<sizes.length||a<audio.length){
   const frame=a>=audio.length||(v<sizes.length&&v*ticks<=a*1024)
   const part=frame?video.subarray(start,start+sizes[v]):audio[a++]
   if(frame)start+=sizes[v++]
   offsets[frame?0:1].push(offset)
   chunks.push(part);offset+=part.length
 }
 const ftyp=box('ftyp',text('isom'),ints(512),text('isomiso2avc1mp41'))
 const mvhd=full('mvhd',0,ints(0,0,48000,duration,unit),word(256),zero(10),matrix,zero(24),ints(3))
 const ref=cat(zero(6),word(1))
 const visual=box('avc1',ref,zero(16),word(width),word(height),ints(72*unit,72*unit,0),word(1),zero(32),word(24),word(65535),box('avcC',Buffer.from(avcc)))
 const tag=(id,...data)=>{const b=cat(...data);return cat(bytes(id,b.length),b)}
 const esds=full('esds',0,tag(3,bytes(0,2,0),tag(4,bytes(64,21,0,6,0),ints(128000*channels,96000*channels),tag(5,bytes(17,128+channels*8))),tag(6,bytes(2))))
 const sound=box('mp4a',ref,zero(8),word(channels),word(16),ints(0,48000*unit),esds)
 const dinf=box('dinf',full('dref',0,ints(1),full('url ',1)))
 function track(visualTrack,offset){
   const lengths=visualTrack?sizes:audio.map(b=>b.length)
   const step=visualTrack?ticks:1024
   const tkhd=full('tkhd',7,ints(0,0,visualTrack?1:2,0,duration),zero(12),word(visualTrack?0:256),word(0),matrix,ints(visualTrack?width*unit:0,visualTrack?height*unit:0))
   const mdhd=full('mdhd',0,ints(0,0,48000,step*lengths.length),word(0x55c4),word(0))
   const hdlr=full('hdlr',0,zero(4),text(visualTrack?'vide':'soun'),zero(12),text(visualTrack?'Mudtopia':'Foley'),zero(1))
   const stbl=box('stbl',full('stsd',0,ints(1),visualTrack?visual:sound),full('stts',0,ints(1,lengths.length,step)),
     visualTrack?full('stss',0,ints(sync.length,...sync)):zero(0),full('stsc',0,ints(1,1,1,1)),
     full('stsz',0,ints(0,lengths.length,...lengths)),full('stco',0,ints(lengths.length,...offsets[visualTrack?0:1].map(o=>offset+o))))
   const minf=box('minf',visualTrack?full('vmhd',1,zero(8)):full('smhd',0,zero(4)),dinf,stbl)
   // AAC priming on the CoreAudio encoder.
   const edit=visualTrack?zero(0):box('edts',full('elst',0,ints(1,duration,2112,unit)))
   return box('trak',tkhd,edit,box('mdia',mdhd,hdlr,minf))
 }
 const index=offset=>box('moov',mvhd,track(true,offset),track(false,offset))
 const out=cat(ftyp,index(ftyp.length+index(0).length+8),box('mdat',...chunks))
 write(process.env.REEL_OUT||'previews/lantern/Mudtopia-Lantern-Mire.mp4',out)
 console.log(width,height,sizes.length,duration/48000,out.length,'bytes',audio.length,'AAC packets')
}
if(!process.env.NODE_TEST_CONTEXT)exportReel()
