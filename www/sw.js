const V='fermer-v4';
const SHELL=['./','index.html','styles.css','app.js','i18n.js','reports.js','config.js','account.js','vendor/html2pdf/html2pdf.bundle.min.js','manifest.webmanifest','vendor/leaflet/leaflet.js','vendor/leaflet/leaflet.css','vendor/leaflet/images/marker-icon.png','vendor/leaflet/images/layers.png','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png'];
const TILES='fermer-tiles-v1',MAXT=800;
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!==TILES).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function trim(c){const ks=await c.keys();if(ks.length>MAXT)for(const k of ks.slice(0,ks.length-MAXT))await c.delete(k)}
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(/tile\.openstreetmap\.org|arcgisonline\.com/.test(u.host)){
    e.respondWith(caches.open(TILES).then(async c=>{const hit=await c.match(r);if(hit)return hit;try{const res=await fetch(r);if(res&&res.ok){c.put(r,res.clone());e.waitUntil(trim(c))}return res}catch(x){return hit||Response.error()}}));return}
  if(u.origin!==location.origin)return;
  const net=Promise.race([fetch(r,{cache:'no-cache'}),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),4000))]);
  e.respondWith(net.then(res=>{
    if(res.ok&&res.type==='basic'&&!u.search){const cp=res.clone();e.waitUntil(caches.open(V).then(c=>c.put(r,cp)))}
    return res;
  }).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('index.html'):Response.error()))));
});
