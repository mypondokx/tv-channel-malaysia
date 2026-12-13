import fs from 'node:fs'
const file='Malaysia.m3u'
const entries=fs.readFileSync(file,'utf8').trim().split('#EXTINF:').slice(1).map(x=>x.trim().split(/\r?\n/))
const base='https://d25tgymtnqzu8s.cloudfront.net/smil:'
for(const [name,key,id] of [['Sukan RTM','sukan',4],['TV6','tv6',6]]){
 if(!entries.some(([h])=>h.endsWith(','+name))) entries.push(['-1 group-title="RTM",'+name,base+key+'/playlist.m3u8?id='+id])
}
async function test(url){
 for(let i=0;i<3;i++){
  const r=await fetch(url,{signal:AbortSignal.timeout(15000)})
  if(!r.ok) throw Error(String(r.status))
  if(i && /video\/mp2t/i.test(r.headers.get('content-type'))){
   const reader=r.body.getReader()
   const {value}=await reader.read()
   await reader.cancel()
   if(value?.[0]===71)return true
   throw Error('TS')
  }
  const body=await r.text()
  if(!body.startsWith('#EXTM3U'))throw Error('HLS')
  const paths=body.split(/\r?\n/).filter(x=>x&&!x.startsWith('#'))
  if(!paths.length)throw Error('Kosong')
  url=new URL(body.includes('#EXT-X-STREAM-INF')?paths[0]:paths.at(-2)||paths[0],url)
  if(url.protocol!=='https:'||url.hostname!==new URL(r.url).hostname)throw Error('Host')
 }
 throw Error('Tiada video')
}
const good=await Promise.all(entries.map(async ([h,u])=>{
 try{return await test(u)}catch(e){console.log(h.split(',').pop(),e.message);return false}
}))
const old=fs.readFileSync(file,'utf8')
const next=entries.filter(([h],i)=>good[i]||old.includes(h)).map(x=>'#EXTINF:'+x.join('\n'))
console.log('Segmen sah',good.filter(Boolean).length,'/',entries.length)
if(!good.some(Boolean))throw Error('Semua ujian gagal')
fs.writeFileSync(file,'#EXTM3U\n'+next.join('\n')+'\n')
