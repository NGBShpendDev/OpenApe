// Poly Haven • Cobblestone Floor 08. Supply the four original 4K JPEGs.
const sharp=require('sharp')
const path=require('node:path')
async function pack(n,suffix){
 const raw={width:n,height:n,channels:3}
 const [base,arm,normal,disp]=await Promise.all(['diff','arm','nor_gl','disp'].map(k=>
  sharp(path.join(process.argv[2],'cobblestone_floor_08_'+k+'_4k.jpg')).resize(n).removeAlpha().toColourspace('srgb').raw().toBuffer()))
 // Bake distant occlusion into the albedo. The blue channel of the
 // normal tile holds height with a small roughness correction.
 for(let i=0;i<base.length;i+=3){
  const ao=.34+.66*arm[i]/255
  for(let c=0;c<3;c++)base[i+c]=Math.round(base[i+c]*ao)
  normal[i+2]=Math.round(.8*disp[i]+.2*(255-arm[i+1]))
 }
 for(const [key,buf] of [['setts',base],['courses',normal]]){
  await sharp(buf,{raw}).webp({quality:87,effort:5}).toFile('art/world/'+key+suffix+'.webp')
 }
}
pack(1536,'').then(()=>pack(768,'-low'))
