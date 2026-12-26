// Build a contact sheet from transparent game renders, including the actual dyes.
const sharp=require('sharp')
const work=process.env.QA_SHOTS
const width=2400,height=2590
const svg=s=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'">'+s+'</svg>')
async function gallery(){
  const {cuts,unlocks}=await import('../../wardrobe.js')
  const {gearCatalog}=await import('../../equipment.js')
  const level=id=>gearCatalog[unlocks(id,'robe')[0]].level
  const keys=Object.keys(cuts).sort((a,b)=>level(a)-level(b))
  const sprites=[]
  let bg=`<defs><radialGradient id="glow"><stop stop-color="#2c3844"/><stop offset="1" stop-color="#101920"/></radialGradient></defs>
    <rect width="100%" height="100%" fill="#080f14"/>
    <g font-family="Helvetica" fill="#c7a567">
      <text x="68" y="86" letter-spacing="8" font-size="24">MUDTOPIA     /     ARMORY</text>
      <text x="64" y="195" font-family="Georgia" font-size="93" fill="#ffe8bd">The wizard sets</text>
      <text x="68" y="265" font-size="30" fill="#b7c9cc">Thirteen robe designs with matching hats, gloves and boots</text>
      <path d="M68 312H1120" stroke="#987744"/></g>`
  for(const [i,key] of keys.entries()){
    const x=1200*((i+1)%2),y=Math.floor((i+1)/2)*370
    const title=cuts[key].name
    const color='#'+cuts[key].metal.toString(16).padStart(6,'0')
    const rank='LEVEL  '+level(key)+(cuts[key].magic?'    /    MAGIC  '+cuts[key].magic:'')
    bg+=`<g transform="translate(${x+12} ${y+10})">
      <rect width="1176" height="350" fill="url(#glow)" stroke="#45423a" stroke-width="2"/>
      <path d="M38 104H228M38 238H228" stroke="${color}" opacity=".7"/>
      <text x="38" y="154" font-family="Helvetica" font-size="17" letter-spacing="2" fill="${color}">${rank}</text>
      <text x="36" y="207" font-family="Georgia" font-size="${title.length>10?31:36}" fill="#fff0d7">${title}</text></g>`
    for(const [j,slot] of ['helmet','gloves','boots'].entries()){
      const crop=await sharp(work+'/'+key+'-'+slot+'.webp').trim({threshold:4}).png().toBuffer()
      const {data,info}=await sharp(crop).resize(j===0?360:260,292,{fit:'inside'}).png().toBuffer({resolveWithObject:true})
      sprites.push({input:data,left:x+[477,751,1012][j]-Math.floor(info.width/2),top:y+185-Math.floor(info.height/2)})
    }
  }
  await sharp(svg(bg)).composite(sprites).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile('previews/wizards/collection.jpg')
}
gallery()
