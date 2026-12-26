// Red = metal thread, green = silk highlights, blue = luminous inlay.
// Cells match cut.py. The back panel is roughly twice as tall as it is wide.
const sharp=require('sharp')
const gold='#f00',gem='#00f',silk='#0f0'
const path=(d,w=6,c=gold,f='none')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="'+f+'"/>'
const group=(t,content)=>'<g transform="'+t+'">'+content+'</g>'
const mirror=s=>s+group('scale(-1 1)',s)
const ring=(r,w=6,c=gold)=>'<circle r="'+r+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>'
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const rays=(n,s)=>repeat(n,i=>group('rotate('+360*i/n+')',s))
const drop=(x,y,w,h,c=gem)=>path('M'+x+' '+(y-h)+'l'+w+' '+h+' -'+w+' '+h+' -'+w+' -'+h+'Z',1,c,c)
const wing=path('M12 4Q60 -81 162 -98Q144 -8 62 4Q132 22 89 93Q35 75 12 4Z',8)+path('M18 2Q93 -15 149 -88M19 5L86 81M57 8L83 -30',5,silk)+drop(102,-50,13,18)
const petal=path('M0 0Q-74 -67 0 -141Q74 -67 0 0Z',7)+drop(0,-79,12,37)
const tine=path('M0 -8Q-39 -72 0 -165Q39 -72 0 -8Z',5)+path('M0 -5V-114',6,silk)
const snow=path('M0 0V-155M-32 -131L0 -98L32 -131M-28 -84L0 -58L28 -84',8)
const moon=path('M64 -101A120 120 0 1 0 94 74A103 103 0 0 1 64 -101Z',4,gold,gold)
const flame=path('M-8 134Q-180 86 -98 -80Q-96 -15 -63 -23Q-16 -50 -28 -162Q51 -118 36 -41Q88 -47 90 -93Q168 69 12 134Q91 51 0 -19Q-66 48 -8 134Z',6,gold,gold)
const crests=[
  group('rotate(-34)',moon)+drop(48,-34,18,36),
  mirror(path('M0 117L49 29L55 -12L126 -74L157 -152M77 -31Q37 -68 64 -132M119 -69L113 -126M55 -12L12 -32L29 5',10)+drop(92,-89,10,23))+drop(0,40,19,47),
  mirror(wing+path('M0 47Q-17 -35 33 -75',7))+drop(0,7,12,37),
  rays(12,group('translate(0 -64) scale(.53 .6)',tine))+ring(68,13)+ring(49,5,gem)+drop(0,0,24,42),
  rays(6,snow)+ring(48,6)+drop(0,0,20,41),
  mirror(path('M3 19L87 -96L174 -111L72 5L138 -17L27 87L61 80L0 155',9)+path('M17 26L129 -83M13 70L63 29',6,silk))+drop(0,-39,18,41),
  rays(6,petal)+ring(48,9)+drop(0,0,16,33),
  flame+drop(0,61,17,33),
  rays(4,path('M0 -163L40 -47L0 0L-40 -47Z',9)+drop(0,-73,11,52))+ring(73,3),
  group('rotate(32)',moon)+ring(151,4)+rays(8,drop(0,-149,9,22,gold))+drop(32,-20,23,74),
  mirror(path('M0 -55L146 -124L113 30L0 154M4 10L62 23L0 95',9)+group('translate(58 -24)',ring(34,9)+drop(0,0,13,20)))+drop(0,23,10,20),
  rays(5,path('M0 -14Q-93 -54 -44 -111Q14 -135 47 -48Q-55 -67 0 -14Z',7)+drop(0,-138,12,29,silk))+ring(35,7,gem),
  rays(4,drop(0,-82,21,95,gold)+group('rotate(45)',drop(0,-74,14,59,silk)))+ring(102,5)+ring(131,4)+ring(49,11,gem)
]
let cells=''
function tile(i,s){cells+=group('translate('+512*(i%4)+' '+512*Math.floor(i/4)+')',s)}
for(const [i,motif] of crests.entries()){
  const ornament=mirror(path('M-232 16V495M-218 10V464L-29 484L0 473M-212 64Q-149 105 -18 101M-215 401Q-130 356 -33 372',4)+
    path('M-201 18V67L-25 99M-206 462V401L-176 411L-21 376',3,silk)+
    repeat(8,j=>drop(-225,74+43*j,7,10,j%2?silk:gold))+
    repeat(4,j=>group('translate('+(-173+j*39)+' '+(431-j*9)+') rotate(64)',drop(0,0,6,17,silk))))
  const scroll=mirror(path('M-14 346Q-184 322 -181 202Q-125 336 -40 313M-193 188Q-156 116 -57 119',5,silk)+
    path('M-193 329Q-174 287 -193 253Q-215 288 -193 329',4)+drop(-193,289,6,16))
  tile(i,group('translate(256 0)',ornament+scroll+path('M0 24V124M0 313V463',6)+drop(0,402,18,20,gold)+drop(0,402,9,11)+
    group('translate(0 220) scale(1 .55)',motif)))
}
tile(13,repeat(10,i=>repeat(8,j=>group('translate('+(16+i*52+j%2*26)+' '+(24+j*64)+')',
  path('M0 -22Q-32 -7 0 22Q32 -7 0 -22Z',3,'#004700')+drop(0,0,5,11,'#006600')))))
tile(14,repeat(16,i=>group('translate('+(16+i*32)+' 0)',path('M-16 100L0 329L16 100M-16 318L0 425L16 318',2.2)+
  drop(0,193,6,85,silk)+drop(0,363,4,29,gem))))
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" stroke-linejoin="round" stroke-linecap="round"><rect width="100%" height="100%"/>'+cells+'</svg>'
sharp(Buffer.from(svg)).webp({lossless:true,effort:5}).toFile('art/hero/brocade.webp').then(console.log)
