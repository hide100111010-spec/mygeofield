const V='kijun-35',T='kijun-tiles',MAX=3000;
const CORE=['./','index.html','style.css','app.js','geo.js','lib/lz-string.min.js','city.js','manifest.webmanifest','icons/180.png','icons/192.png','lib/leaflet.js','lib/leaflet.css','lib/pdf.min.js','lib/pdf.worker.min.js','lib/cmaps/UniJIS-UTF16-H.bcmap','lib/cmaps/90ms-RKSJ-H.bcmap','lib/cmaps/90msp-RKSJ-H.bcmap','lib/cmaps/UniJIS-UCS2-H.bcmap','lib/cmaps/Adobe-Japan1-UCS2.bcmap'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('kijun-')&&x!==V&&x!==T).map(x=>caches.delete(x)))).then(()=>clients.claim())));
let n=0;
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
 if(u.hostname==='cyberjapandata.gsi.go.jp')e.respondWith(caches.open(T).then(async c=>{const h=await c.match(r);if(h)return h;const f=await fetch(r);if(f.ok){c.put(r,f.clone());if(++n%200===0)c.keys().then(k=>k.slice(0,Math.max(0,k.length-MAX)).forEach(x=>c.delete(x)))}return f}));
 else if(u.origin===location.origin)e.respondWith(caches.match(r,{ignoreSearch:true}).then(h=>h||fetch(r).then(f=>{if(f.ok){const k=f.clone();caches.open(V).then(c=>c.put(r,k))}return f})))});
