import {cp,mkdir,writeFile,readdir,readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
await cp('docs','dist/docs',{recursive:true})
const files=(await readdir('dist',{recursive:true,withFileTypes:true})).filter(f=>f.isFile()&&f.name!=='sw.js').map(f=>'/'+f.parentPath.replace(/^dist\/?/,'')+'/'+f.name).map(p=>p.replace(/^\/\//,'/'))
const hash=createHash('sha256')
for(const f of files)hash.update(await readFile('dist'+f))
await writeFile('dist/sw.js',`const cache='genesis-${hash.digest('hex').slice(0,16)}',files=${JSON.stringify(files)}
self.oninstall=e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(files)))
self.onactivate=e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('genesis-')&&k!==cache).map(k=>caches.delete(k)))))
self.onfetch=e=>{let u=new URL(e.request.url);if(u.origin!==location.origin||u.pathname.startsWith('/api/'))return;let path=u.pathname==='/'?'/index.html':u.pathname;if(files.includes(path))e.respondWith(caches.open(cache).then(c=>c.match(path)).then(r=>r||fetch(e.request)))}
`)
