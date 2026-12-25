// Offline artwork source. Run in a browser and export each returned canvas
// as WebP at quality .92. The game loads only the finished textures.
export function weave(id){
  const canvas=document.createElement('canvas'),n=2048
  canvas.width=canvas.height=n
  const c=canvas.getContext('2d'),tau=2*Math.PI
  let seed=21
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  if(id==='patina'){
    const pixels=c.createImageData(n,n),field=new Float32Array(n*n)
    for(let size=8;size<=1024;size*=2){
      const grid=Float32Array.from({length:size*size},()=>rand()-.5)
      const sample=(x,y)=>grid[(x%size)+(y%size)*size]
      const mix=(x,y,t)=>x+(y-x)*t*t*(3-2*t)
      for(let j=0;j<n;j++)for(let i=0;i<n;i++){
        const u=i*size/n,v=j*size/n,x=Math.floor(u),y=Math.floor(v)
        field[i+j*n]+=mix(mix(sample(x,y),sample(x+1,y),u-x),mix(sample(x,y+1),sample(x+1,y+1),u-x),v-y)
      }
    }
    field.forEach((f,i)=>{
      const a=204+f*28+rand()*33
      pixels.data.set([a,a-3,a-5,255],i*4)
    })
    c.putImageData(pixels,0,0)
    for(let i=0;i<3700;i++){
      const x=rand()*n,y=rand()*n
      c.strokeStyle=i%4?'#250f0d45':'#ffffffbb'
      c.beginPath();c.moveTo(x,y);c.lineTo(x+rand()*34,y-rand()*75);c.stroke()
    }
    return canvas
  }
  const [base,shadow,mid,accent,bright]={
    dusk:['#632590','#180f31','#8c3ccb','#f7afff','#ffce75'],
    silk:['#086354','#08212c','#22a187','#9bffda','#ffdb83'],
    ash:['#9e1e2e','#230f22','#dc4422','#ff983e','#ffe4a0'],
    snow:['#164a85','#0b153d','#2981b6','#85f6ff','#fff6de']
  }[id]
  c.scale(n/1000,n/1500)
  c.translate(500,0)
  const cloth=c.createLinearGradient(0,0,0,1500)
  cloth.addColorStop(0,shadow);cloth.addColorStop(.43,base);cloth.addColorStop(1,shadow)
  c.fillStyle=cloth;c.fillRect(-500,0,1000,1500)
  c.lineJoin='round'
  const path=(data,fill,stroke=bright,width=4)=>{
    const p=new Path2D(data)
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p)}
  }
  const repeat=(count,draw)=>{
    c.save()
    for(let i=0;i<count;i++){draw(i);c.rotate(tau/count)}
    c.restore()
  }
  const mirror=draw=>{draw();c.save();c.scale(-1,1);draw();c.restore()}
  const diamond=(x,y,w,h,fill=accent)=>path('M'+x+' '+(y-h)+'l'+w+' '+h+' -'+w+' '+h+' -'+w+' -'+h+'Z',fill,bright,2)
  const circle=(r,w,color=bright)=>{
    c.beginPath();c.arc(0,0,r,0,tau);c.lineWidth=w;c.strokeStyle=color;c.stroke()
  }
  for(let i=0;i<400;i++){
    const x=rand()*800-400,y=rand()*1500
    c.globalAlpha=rand()*.55
    diamond(x,y,1+rand()*3,rand()*8)
  }
  c.globalAlpha=1
  mirror(()=>{
    path('M500 0H412V1380L0 1430V1500H500Z',shadow,bright,6)
    path('M487 0V1476H0 M429 0V1394L0 1444 M393 0V1364L0 1416',null,bright,3)
    for(let j=0;j<17;j++){
      c.save();c.translate(457,j*83+50)
      diamond(0,0,22,38,base);diamond(0,0,8,17)
      c.restore()
    }
    for(let j=0;j<7;j++)diamond(37+59*j,1459-4*j,19,8,mid)
    for(let j=0;j<4;j++){
      const x=81+78*j,y=1068-j*55
      path('M'+x+' 0V'+(y-22),null,bright,2)
      diamond(x,y,10,26)
    }
    path('M0 1250L357 928V818M0 1310L370 958V919',null,bright,4)
  })
  diamond(0,1260,45,87,shadow);diamond(0,1260,22,54)
  c.translate(0,619)
  circle(323,3);circle(303,9,shadow)
  repeat(72,i=>diamond(0,303,4,i%3===0?18:7))
  if(id==='dusk'){
    circle(194,8);circle(180,3,accent)
    mirror(()=>{
      path('M0 69Q78 -160 369 -218Q278 -103 335 25Q211 -43 210 115Q139 63 90 201L0 109Z',shadow,bright,8)
      for(let i=0;i<4;i++){
        c.save();c.translate(37,24);c.rotate(i*.42-.64)
        const w=270-i*35
        path('M0 0Q110 -67 '+w+' -47Q145 -7 0 0Z',mid,bright,4)
        diamond(w-42,-39,13,7)
        c.restore()
      }
    })
    path('M-63 -165L0 -106L63 -165L48 -30Q106 48 0 212Q-106 48 -48 -30Z',shadow,bright,9)
    diamond(0,21,32,108,mid);diamond(0,21,15,57)
  }else if(id==='silk'){
    mirror(()=>{
      path('M0 7 Q135 -202 352 -235 Q379 -30 235 13 Q360 161 149 291 Q177 157 0 45Z',shadow,bright,10)
      path('M20 -3 Q147 -175 322 -197 Q335 41 20 -3Z',mid,accent,6)
      path('M28 25 Q278 -19 207 204 Q153 89 28 25Z',base,bright,6)
      path('M27 -3Q191 -53 322 -197 M49 -6Q310 -50 328 -164 M29 23 Q183 41 207 204 M8 -9 Q5 -125 114 -213',null,bright,5)
      diamond(112,-213,10,19)
      c.save();c.translate(216,-99);circle(53,10);circle(35,39,shadow);diamond(0,0,17,35);c.restore()
      for(let j=0;j<6;j++)diamond(102+j*25,34+j*j*4,5,10)
    })
    diamond(0,14,34,145,shadow);diamond(0,0,17,68)
  }else if(id==='ash'){
    repeat(12,()=>{
      path('M-28 -155C-90 -229 45 -227 0 -291C105 -215 -29 -205 40 -147Z',mid,bright,5)
      path('M-10 -141 Q-48 -200 24 -226Q-18 -172 25 -155Z',accent,null)
    })
    circle(88,165,shadow);circle(166,8,bright);circle(145,3,accent)
    path('M-119 0Q0 -104 119 0Q0 103 -119 0Z',accent,bright,6)
    diamond(0,0,29,87,shadow)
    diamond(0,0,9,42,bright)
  }else{
    repeat(8,i=>{
      const r=i%2===0?293:203
      path('M0 -'+r+'L49 -87L0 -41L-49 -87Z',mid,bright,6)
      diamond(0,-141,16,63,accent)
      mirror(()=>path('M0 -149L71 -202L64 -166L0 -115Z',bright,accent,3))
    })
    diamond(0,0,41,65,shadow);diamond(0,0,24,39,accent)
  }
  c.resetTransform()
  const pixels=c.getImageData(0,0,n,n)
  for(let i=0;i<n*n;i++){
    const x=i%n,y=i>>11
    const f=.953+.06*Math.sin((x+y)*1.51)+.042*Math.cos((x-y)*.86)+.12*(rand()-.5)+.062*Math.sin(x*.064+y*.022)
    for(let j=0;j<3;j++)pixels.data[4*i+j]*=f
  }
  c.putImageData(pixels,0,0)
  return canvas
}
