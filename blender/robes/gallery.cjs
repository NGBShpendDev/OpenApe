// Compose the actual studio stills, preserving the stage orientation and dyes.
const sharp=require('sharp')
const work=process.env.QA_SHOTS
const width=2400,height=1704
const svg=s=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'">'+s+'</svg>')
async function gallery(){
  const {gearCatalog}=await import('../../equipment.js')
  const {orderByKey}=await import('../../tide.js')
  const rows=[['wanderer','silk','snow','dusk','ash'],['reed','vesper','bloom','briar'],['pyre','rime','eclipse','meridian']]
  let backdrop='<rect width="100%" height="100%" fill="#080f14"/>',labels=''
  const sprites=[]
  for(const [j,row] of rows.entries()){
    const step=width/row.length
    for(const [i,id] of row.entries()){
      const set=orderByKey[id],item=gearCatalog[set?id+'-chest':id]
      const x=i*step,y=j*568,c=x+step/2,color='#'+item.color.toString(16).padStart(6,'0')
      backdrop+='<defs><radialGradient id="'+id+'"><stop stop-color="'+color+'" stop-opacity=".24"/><stop offset="1" stop-color="'+color+'" stop-opacity=".017"/></radialGradient></defs>'
      backdrop+='<rect x="'+(x+6)+'" y="'+(y+6)+'" width="'+(step-12)+'" height="556" fill="url(#'+id+')" stroke="#8a7049" stroke-width="1.5"/>'
      labels+='<g text-anchor="middle" transform="translate('+c+' '+(y+498)+')"><text font-family="Georgia,serif" font-size="32" letter-spacing="2" fill="#ffedce">'+(set||item).name.toUpperCase()+'</text><text y="36" font-family="Helvetica,sans-serif" fill="#d6b678" font-size="16" letter-spacing="3">LEVEL '+item.level+'  ·  '+(item.magic?'MAGIC '+item.magic+'  ·  ':'')+item.rarity.name.toUpperCase()+'</text></g>'
      for(const side of [-1,1]){
        const w=j?340:300,offset=j?107:92
        const view=side===1?'figure':'front'
        const input=await sharp(work+'/'+id+'-'+view+'.webp').resize(w).png().toBuffer()
        const left=Math.round(c+side*offset-w/2),top=y+(j?6:42)
        const img=sharp(input),info=await img.metadata()
        const trimL=Math.max(0,x+8-left),trimR=Math.max(0,left+w-x-step+8)
        sprites.push({input:await img.extract({top:0,left:trimL,width:w-trimL-trimR,height:info.height}).png().toBuffer(),left:left+trimL,top})
      }
    }
  }
  await sharp(svg(backdrop)).composite([...sprites,{input:svg(labels)}]).jpeg({quality:95,chromaSubsampling:'4:4:4'}).toFile('previews/robes/collection.jpg')
}
gallery()
