// Cinzel is the same local typeface used in the HUD. These compact
// broadcast graphics are drawn only on the capture surface.
export function decorate(ctx,w,h,canvas,name,frame,total,state){
 ctx.drawImage(canvas,0,0,w,h)
 const u=frame/(total-1),k=w/1920
 ctx.save()
 ctx.scale(k,k)
 const gold='#ffd890'
 function rule(x,y,end,width,c){
   ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(end,y);ctx.stroke()
 }
 function diamond(x,y,r,c){
   ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);ctx.strokeStyle=c;ctx.lineWidth=1.6
   ctx.strokeRect(-r,-r,2*r,2*r);ctx.fillStyle=c;ctx.fillRect(-r*.38,-r*.38,.76*r,.76*r);ctx.restore()
 }
 function title(t,y,size,tracking,color,x=960){
   ctx.font='600 '+size+'px cinzel';ctx.fillStyle=color;ctx.letterSpacing=tracking+'px'
   ctx.textAlign='center';ctx.fillText(t,x+tracking*.5,y)
 }
 function shade(y,dy,c){
   const g=ctx.createLinearGradient(0,y,0,y+dy)
   g.addColorStop(0,c);g.addColorStop(1,'#00000000')
   ctx.fillStyle=g;ctx.fillRect(0,y,1920,dy)
 }
 if(state){
   const f=state.deathAt
   ctx.globalAlpha=Math.min(1,frame/26,f<0?1:Math.max(0,1-(frame-f)/60))
   shade(1080,-158,'#0c0810ef')
   ctx.shadowColor='#0e0404';ctx.shadowBlur=7
   title(state.name.toUpperCase(),1005,27,5,'#fff4d6')
   rule(436,1032,1484,13,'#221618')
   rule(438,1032,438+1044*state.hp/state.max,8,'#d35239')
   for(const y of [1025,1039])rule(434,y,1486,1.2,'#ebcd8a')
   for(const x of [421,1499])diamond(x,1032,7,gold)
   for(let i=0;i<state.phase;i++)diamond(960+(i-(state.phase-1)*.5)*23,1057,4,gold)
   shade(0,128,'#0a090e9d')
   diamond(62,66,12,gold)
   rule(86,66,315,13,'#140f13')
   rule(86,66,86+229*state.hero/state.maxHero,7,'#8ae4c7')
   rule(86,56,324,1,gold)
 }
 if(name==='coda'){
   const a=Math.max(0,Math.min(1,(u-.06)*4.3))
   ctx.fillStyle='rgba(5,9,15,'+(.64*a)+')';ctx.fillRect(0,0,1920,1080)
   ctx.globalAlpha=a
   ctx.translate(960,525);ctx.scale(.95+u*.08,.95+u*.08);ctx.translate(-960,-525)
   ctx.shadowColor='#160a07';ctx.shadowBlur=24
   const ink=ctx.createLinearGradient(0,420,0,595)
   for(const [pos,c] of [[0,'#d69a49'],[.37,'#fff6d3'],[.83,'#e7af58'],[1,'#9e622f']])ink.addColorStop(pos,c)
   title('MUDTOPIA',570,161,17,ink)
   for(const y of [635]){
     rule(593,y,902,1.4,gold);rule(1018,y,1327,1.4,gold)
     for(const x of [923,960,997])diamond(x,y,x===960?10:4,gold)
   }
   title('THE MUDWATER CROWN',718,35,12,'#ffdf9a')
   ctx.strokeStyle=gold;ctx.lineWidth=3.5;ctx.beginPath()
   const path=[[-48,0],[-61,-39],[-25,-18],[0,-60],[25,-18],[61,-39],[48,0],[-48,0]]
   for(const [x,y] of path)ctx.lineTo(960+x,371+y)
   ctx.stroke();diamond(960,350,6,gold)
   ctx.globalAlpha=Math.max(0,(u-.91)/.09);ctx.fillStyle='#020509';ctx.fillRect(-120,-120,2160,1320)
 }
 ctx.restore()
}
