import {readdirSync,readFileSync,mkdirSync,writeFileSync,cpSync,existsSync} from 'node:fs'
const files={},dir=existsSync('public')?'public':'dist'
for(const key of readdirSync(dir)){
 const mime={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',webp:'image/webp'}[key.split('.').pop()]
 if(mime)files[key]=[mime,readFileSync(dir+'/'+key,mime.startsWith('image/')?'base64':'utf8')]
}
mkdirSync('dist/server',{recursive:true})
if(existsSync('.openai/hosting.json'))cpSync('.openai','dist/.openai',{recursive:true})
cpSync('drizzle','dist/drizzle',{recursive:true})
writeFileSync('dist/server/index.js',['const files='+JSON.stringify(files)+';',readFileSync('public/bond.js','utf8'),...['raid','campaign','api'].map(n=>readFileSync('worker/'+n+'.js','utf8'))].join('\n'))
