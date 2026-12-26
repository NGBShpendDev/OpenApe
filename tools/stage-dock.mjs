// Run in OpenApe after committing. Only copy the playable tree to a clean Dock checkout.
import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync,copyFileSync,existsSync} from 'node:fs'
import {join,dirname,resolve} from 'node:path'
import assert from 'node:assert/strict'
const git=(cwd,...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim()
const source=process.cwd()
assert(process.argv[2],'Pass the path to the Swamp Dock checkout')
const dock=resolve(process.argv[2])
const dir='public/mudtopia'
const revision=git(source,'rev-parse','HEAD')
assert.equal(git(source,'status','--porcelain','--untracked-files=no'),'','Commit game changes first')
assert.equal(git(dock,'status','--porcelain','--',dir),'','Dock game directory has local changes')
for(const p of ['api/mudtopia.js','server/mudtopia','vercel.json'])assert.equal(git(dock,'status','--porcelain','--',p),'','Dock changes at '+p)
const paths=git(source,'ls-files','-z').split('\0').filter(p=>
 /^(?:art|vendor)\//.test(p)||p==='index.html'||/^(?:wilds\/)?[^/]+\.(?:js|css)$/.test(p)&&p!=='serve.js')
for(const p of ['main.js','menu.js','vendor/three.module.js','art/ape.webp','wilds/regions.js'])assert(paths.includes(p),p)
assert(!paths.includes('dock.css')&&existsSync(join(dock,dir,'dock.css')))
const feedback=existsSync(join(dock,'dock-feedback.js'))?'<script type="module" src="/dock-feedback.js"></script>':''
const html=readFileSync('index.html','utf8').replace('href="data:,"','href="./art/ape.webp"')
 .replace('</head>','<meta name="openape-commit" content="'+revision+'">\n<link rel="stylesheet" href="./dock.css">'+feedback+'</head>')
 .replace('<div class="utilities">','<div class="utilities"><a class="return-dock" href="/?game=mudtopia">← Swamp Dock</a>')
assert(html.includes('class="return-dock"')&&html.includes(revision))
for(const p of paths){
 const out=join(dock,dir,p)
 mkdirSync(dirname(out),{recursive:true})
 if(p==='index.html')writeFileSync(out,html)
 else copyFileSync(p,out)
}
const api=join(dock,'server/mudtopia')
mkdirSync(api,{recursive:true})
for(const name of ['duo','duo-socket','duo-relay','pvp','roam','vaults','stand'])copyFileSync('server/'+name+'.js',join(api,name+'.js'))
copyFileSync('server/dock-endpoint.js',join(dock,'api/mudtopia.js'))
const settings=join(dock,'vercel.json')
const config=JSON.parse(readFileSync(settings,'utf8'))
config.functions['api/mudtopia.js']={maxDuration:800}
writeFileSync(settings,JSON.stringify(config,null,2)+'\n')
console.log('Staged',paths.length,'files from OpenApe',revision)
