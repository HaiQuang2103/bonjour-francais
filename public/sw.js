const cacheName="bonjour-local-v3"
self.addEventListener("install",e=>e.waitUntil((async()=>{
const cache=await caches.open(cacheName)
const r=await fetch("/")
const html=await r.clone().text()
const urls=Array.from(new Set([...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)].map(m=>m[1])))
await cache.addAll(["/cat.svg","/paris.webp","/manifest.webmanifest","/icon192.png","/icon512.png",...urls])
await cache.put("/",r);await self.skipWaiting()
})()))
self.addEventListener("activate",e=>e.waitUntil((async()=>{await self.clients.claim();await caches.delete("bonjour-local-v1");await caches.delete("bonjour-local-v2")})()))
self.addEventListener("fetch",e=>{
const u=new URL(e.request.url)
if(u.origin!==location.origin||e.request.method!=="GET"||u.pathname.startsWith("/api/")||u.searchParams.has("code")||u.searchParams.has("error")||u.searchParams.has("recovery")||u.searchParams.has("_rsc"))return
e.respondWith((async()=>{const c=await caches.open(cacheName)
try{const r=await fetch(e.request);if(r.ok)await c.put(e.request,r.clone());return r}catch{return await c.match(e.request)||Response.error()}})())
})
