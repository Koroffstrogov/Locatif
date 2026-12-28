const CACHE='locatif-v1-4728decf091dbc';
const ASSETS=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install', e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('locatif-v1-')&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin)return;
 const key=ASSETS.find(k=>new URL(k,self.registration.scope).pathname===u.pathname);
 if(!key)return;
 e.respondWith((async()=>{const cache=await caches.open(CACHE);try{const response=await fetch(e.request);
 if(response.ok&&!response.redirected)await cache.put(key,response.clone());return response}
 catch{return (await cache.match(key))||Response.error()}})());
});
