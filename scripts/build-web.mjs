import { build } from "esbuild"
import { mkdirSync, readFileSync, copyFileSync, writeFileSync, existsSync } from "node:fs"
import { createHash } from "node:crypto"
import path from "node:path"

// Pass only explicitly public config through to the browser.
if (existsSync(".env.local")) process.loadEnvFile(".env.local")
const publicKey=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
if(publicKey&&!publicKey.startsWith("sb_publishable_")&&JSON.parse(Buffer.from(publicKey.split(".")[1]||"","base64url")).role!=="anon")throw Error("Expected a publishable key")
const netlify = process.argv.includes("--netlify")
if (netlify && (!process.env.NEXT_PUBLIC_SUPABASE_URL || !publicKey)) throw Error("Thiếu cấu hình Supabase cho Netlify")
const outdir = netlify ? ".tools/netlify-ready/hocphap" : ".tools/bonjour-web/dist"
mkdirSync(outdir, {recursive:true})
const result = await build({
  stdin:{contents:`
    import {createRoot} from "react-dom/client"
    import App from "./src/app/page"
    import "./src/app/style.css"
    import "./src/app/activities.css"
    createRoot(document.getElementById("root")).render(<App />)
  `,loader:"tsx",resolveDir:process.cwd()},
  bundle:true, jsx:"automatic",format:"esm",platform:"browser",minify:true,metafile:true,
  target:["chrome92","safari15.4","firefox95"],
  define:{
    "process.env.NODE_ENV":'"production"',
    "process.env.NEXT_PUBLIC_STATIC_WEB":'"1"',
    "process.env.NEXT_PUBLIC_SUPABASE_URL":JSON.stringify(process.env.NEXT_PUBLIC_SUPABASE_URL||""),
"process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY":JSON.stringify(publicKey||""),
"process.env.NEXT_PUBLIC_SITE_URL":JSON.stringify(netlify ? "https://hocphap.netlify.app" : process.env.NEXT_PUBLIC_SITE_URL||""),
    "process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY":"undefined"
  },
  loader:{".woff":"file",".woff2":"file"},assetNames:"fonts/[name]-[hash]",entryNames:"app-[hash]",outdir
})
const outputs = Object.keys(result.metafile.outputs).map(f=>"/"+path.relative(outdir,f).replaceAll("\\","/"))
const js=outputs.find(x=>x.endsWith(".js")), css=outputs.find(x=>x.endsWith(".css"))
if(!js||!css) throw Error("Missing browser artifacts")
const assets=["cat.svg","paris.webp","manifest.webmanifest","icon192.png","icon512.png"]
for(const asset of assets) copyFileSync("public/"+asset,outdir+"/"+asset)
copyFileSync("node_modules/french-verbs-lefff/dist/conjugations.json",outdir+"/conjugations.json")
const notices=["Lefff · Lexique des Formes Fléchies du Français · LGPL-LR · http://pauillac.inria.fr/~sagot/index.html#lefff\nDonnées distribuées sans modification dans /conjugations.json."]
for(const name of ["french-verbs-lefff/dist","french-verbs-lefff","french-verbs","react","react-dom","scheduler","lucide-react","idb","immer","papaparse","@fontsource/be-vietnam-pro"]){
  const file=["LICENSE","LICENSE.txt","LICENSE.md","LICENSE-MIT","LICENSE-MIT.txt"].map(x=>"node_modules/"+name+"/"+x).find(x=>existsSync(x))
  if(file)notices.push(name+"\n"+readFileSync(file,"utf8"))
}
writeFileSync(outdir+"/licenses.txt",notices.join("\n\n"))
const html=`<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#2563eb"><title>Bonjour Français · Học tiếng Pháp</title><meta name="description" content="Tự học tiếng Pháp từ A0 đến B1 dành cho người Việt."><link rel="icon" href="/cat.svg"><link rel="apple-touch-icon" href="/icon192.png"><link rel="manifest" href="/manifest.webmanifest"><link rel="license" href="/licenses.txt"><link rel="stylesheet" href="${css}"></head><body><div id="root"><p>Đang mở Bonjour Français…</p></div><noscript>Hãy bật JavaScript để học tiếng Pháp.</noscript><script type="module" src="${js}"></script></body></html>`
writeFileSync(outdir+"/index.html",html)
const files=["/",...outputs.filter(x=>!x.endsWith(".woff")),...assets.map(x=>"/"+x)]
const revision=createHash("sha256").update(html)
for(const a of [...assets,"conjugations.json"])revision.update(readFileSync(outdir+"/"+a))
const cache="bonjour-web-"+revision.digest("hex").slice(0,14)
writeFileSync(outdir+"/sw.js",`
const name=${JSON.stringify(cache)}
const files=${JSON.stringify(files)}
self.addEventListener("install",event=>event.waitUntil((async()=>{
  const cache=await caches.open(name)
  await cache.addAll(files.map(url=>new Request(url,{cache:"reload"})))
  await self.skipWaiting()
})()))
self.addEventListener("activate",event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith("bonjour-web-")&&key!==name)await caches.delete(key)
  await self.clients.claim()
})()))
self.addEventListener("fetch",event=>{
  const req=event.request,url=new URL(req.url)
  if(url.origin!==location.origin||url.searchParams.has("code")||url.searchParams.has("recovery")||url.searchParams.has("error")||req.method!=="GET")return
  const key=url.pathname
  if(key==="/" && req.mode==="navigate"){
    event.respondWith(fetch(req).catch(()=>caches.match("/")))
  }else if(files.includes(key)||key==="/conjugations.json"){
    event.respondWith((async()=>{
      const cache=await caches.open(name)
      const hit=await cache.match(key)
      if(hit)return hit
      const response=await fetch(req)
      if(response.ok && !response.redirected)await cache.put(key,response.clone()).catch(()=>{})
      return response
    })())
  }
})`)
console.log("Web build",outdir,js,css,cache)
