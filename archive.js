// Portable personal save. One small manifest followed by the original image
// bytes. No rules, catalog pictures, other sites' keys or file handles travel.
const archiveFiles=(()=>{
 const magic='WHCOLL1\n',encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true})
 const stampKey='warhammer.collection.restore.v1'
 const check=(test,msg)=>{if(!test)throw Error(msg||'档案格式或内容无效。')}
 const photoDB=g=>g.k==='hh'?'liber-cn-models':g.own.replace(/owned\.v1$/,'models')
 const prefs=(g,old=false)=>g.k==='hh'?'liber-cn-hh3.202612':g.own.replace(/owned\.v1$/,old?'10.v1':'v1')
 function keys(){
  return [...new Set([archiveKey,...GAMES.flatMap(g=>[g.own,g.mine,g.army,prefs(g),...g.army10?[g.army10,prefs(g,true)]:[]])])]
 }
 const reports=()=>GAMES.flatMap(g=>[g.army,g.army10].filter(Boolean).map(ruleImpact.keyFor))
 const raw=()=>Object.fromEntries([...keys(),...reports().filter(k=>localStorage.getItem(k)!==null)].map(k=>[k,localStorage.getItem(k)]))
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
 async function digest(blob){
  check(globalThis.crypto?.subtle,'请通过本机 127.0.0.1 或 HTTPS 打开档案馆以校验备份。')
  const hash=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())
  return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')
 }
 const hashJSON=x=>digest(new Blob([JSON.stringify(x)]))
 const record=x=>x&&typeof x==='object'&&!Array.isArray(x)
 const number=n=>Number.isSafeInteger(n)&&n>=0
 const text=v=>typeof v==='string'
 const listBank=(a,hh)=>record(a)&&number(a.active)&&Array.isArray(a.lists)&&a.active<a.lists.length&&a.lists.every(l=>
  record(l)&&text(l.name)&&Array.isArray(l.dets)&&(hh?
   number(l.at)&&l.at<l.dets.length&&l.dets.every(d=>number(d?.k)&&Array.isArray(d.rows)&&d.rows.every(r=>number(r?.id)&&record(r.count))):
   Array.isArray(l.rows)&&l.rows.every(r=>text(r?.u)&&record(r.g))))
 function validate(values){
  check(record(values)&&same(Object.keys(values).filter(k=>!reports().includes(k)).sort(),keys().sort()),'游戏或规则版本不匹配，请使用相同的档案馆资料。')
  const data={}
  for(const k of Object.keys(values)){
   if(values[k]===null)continue
   check(text(values[k]))
   data[k]=JSON.parse(values[k],(p,v)=>{
    check(!['__proto__','prototype','constructor'].includes(p))
    return v
   })
   check(data[k]!==null)
  }
  if(data[archiveKey]!==undefined)check(validArchive(data[archiveKey]),'个人记录格式无效。')
  const stats=GAMES.map(g=>{
   const own=data[g.own]??[],m=data[g.mine],hh=g.k==='hh'
   check(Array.isArray(own)&&own.every((r,i)=>number(r?.n)&&r.n>0&&
    (hh?(number(r.id)||text(r.id)&&r.loose)&&record(r.count):text(r.u)&&record(r.g))&&
    (r.craft===undefined||bench.valid(r.craft)&&r.craft.total%r.n===0&&
     (!m?.own?.items||m.own.items[i]?.models===r.craft.total)&&r.craft.links.every(l=>l.game!==g.k))),g.n+'的实物或关联数量无效。')
   check(kitCare.consistent(data[archiveKey]?.planning?.care,g.k,own),g.n+'的借还与维修数量和实物不一致。')
   if(m!==undefined)check(record(m)&&Array.isArray(m.lists)&&number(m.own?.n)&&Array.isArray(m.own.f)&&
    (!m.own.items||Array.isArray(m.own.items)&&m.own.items.every(x=>number(x?.models)&&text(x.name))),g.n+'的收藏摘要无效。')
   let lists=0,stars=0
   for(const k of [g.army,g.army10].filter(Boolean)){
    const history=data[ruleImpact.keyFor(k)]
    if(history!==undefined)check(ruleImpact.valid(history,hh),g.n+'的版本对照无效。')
    const a=data[k]
    if(a===undefined)continue
    check(listBank(a,hh),g.n+'的军表格式无效。')
    lists+=a.lists.filter(l=>l.fac||rowsOf(l).length).length
   }
   for(const k of [prefs(g),...g.army10?[prefs(g,true)]:[]]){
    const p=data[k]
    if(p===undefined)continue
    check(record(p)&&['stars','history'].every(k=>p[k]===undefined||Array.isArray(p[k])&&p[k].every(v=>hh?number(v):text(v))),g.n+'的星标或浏览记录无效。')
    stars+=p.stars?.length||0
   }
   return {game:g.k,models:m?.own?.n??(own.length?null:0),lots:own.length,lists,stars,
    links:own.reduce((s,r)=>s+(r.craft?.links.length||0),0)}
  })
  const plan=data[archiveKey]?.planning,studio=data[archiveKey]?.studio,book=data[archiveKey]?.chronicle
  return {stats,purchases:data[archiveKey]?.purchases.length||0,battles:data[archiveKey]?.battles.length||0,
   chronicle:book&&[book.forces.length,book.campaigns.length,book.entries.length,book.works.length,book.notes.length,book.friends.length,book.meets.length,book.posts.length],
   studio:studio&&[studio.manuals.length,studio.parts.length,studio.paints.length,studio.recipes.length],
   care:plan?.care?.length||0,
   inspections:plan?.inspections?.reduce((n,x)=>n+x.items.length,0)||0,checks:book?.checks?.length||0,
   wishes:plan?.wishes.length||0,trips:plan?.trips.length||0}
 }
 // The database name and store come only from the installed game. The existing
 // five databases stay at version 1. Transfer state lives in a separate store.
 function transact(name,store,mode,run){
  return new Promise((resolve,reject)=>{
   const request=indexedDB.open(name,1)
   request.onupgradeneeded=()=>request.result.createObjectStore(store)
   request.onerror=()=>reject(request.error)
   request.onsuccess=()=>{
    const db=request.result
    let tx
    try{
     tx=db.transaction(store,mode)
     const result=run(tx.objectStore(store))
     tx.oncomplete=()=>{db.close();resolve(result?.result)}
     tx.onabort=()=>{db.close();reject(tx.error||Error('本机存储操作已中止。'))}
    }catch(e){if(tx)tx.abort();db.close();reject(e)}
   }
  })
 }
 const state=(k,value)=>transact('warhammer.collection.transfer.v1','local',value===undefined?'readonly':'readwrite',
  s=>value===undefined?s.get(k):s.put(value,k))
 async function pictures(g){
  const list=[]
  await transact(photoDB(g),'photos','readonly',s=>{
   const req=s.openCursor()
   req.onsuccess=()=>{
    const cur=req.result
    if(cur){list.push({key:cur.key,blob:cur.value});cur.continue()}
   }
  })
  return list
 }
 // Read only the requested unit portraits, never the whole progress album.
 async function portraits(g,ids){
  const found=new Map()
  await transact(photoDB(g),'photos','readonly',s=>{
   for(const id of new Set(ids)){
    const req=s.get(id)
    req.onsuccess=()=>{if(req.result instanceof Blob)found.set(id,req.result)}
   }
  })
  return found
 }
 function photoKey(k){
  const id=v=>number(v)||text(v)&&v.length>0&&v.length<=500
  return id(k)||Array.isArray(k)&&k.length===4&&k[0]==='progress'&&id(k[1])&&number(k[2])&&number(k[3])&&k[3]<=5
 }
 const types=['image/jpeg','image/webp','image/png']
 // Manuals and recipe images are immutable. Their hashes travel in the journal.
 // Referenced files follow the photo payload, so older archives require no migration.
 const attachment=hash=>state(['studio',hash])
 const references=values=>{
  const data=JSON.parse(values[archiveKey])
  return new Map([...studioData.files(data?.studio),...chronicleData.files(data?.chronicle),...modelChecks.files(data?.planning)])
 }
 async function checkFile(blob,photo){
  check(blob instanceof Blob&&blob.size>0&&blob.size<=32*1024*1024,'附件须在 32 MB 以内。')
  if(!photo&&blob.type==='application/pdf'){
   check((await blob.slice(0,5).text())==='%PDF-','文件缺少 PDF 标记。')
  }else{
   check(types.includes(blob.type),'请选择 JPG、PNG 或 WebP 图片。')
   try{(await createImageBitmap(blob)).close()}catch{throw Error('无法打开这张图片。')}
  }
 }
 async function storeFile(blob,photo){
  await checkFile(blob,photo)
  const hash=await digest(blob)
  await state(['studio',hash],blob.slice(0,blob.size,blob.type))
  return {hash,name:blob.name,type:blob.type}
 }
 async function snapshot(){
  const values=raw(),summary=validate(values),photos=[],blobs=[]
  for(const g of GAMES){
   for(const {key,blob} of await pictures(g)){
    check(photoKey(key)&&blob instanceof Blob&&types.includes(blob.type)&&blob.size,'照片格式异常，无法完整导出。')
    photos.push({game:g.k,key,size:blob.size,type:blob.type,hash:await digest(blob)})
    blobs.push(blob)
   }
  }
  const documents=[]
  for(const [hash,type] of references(values)){
   const blob=await attachment(hash)
   check(blob?.type===type&&await digest(blob)===hash,'档案附件缺失或损坏，请重新选择文件。')
   documents.push({hash,type,size:blob.size})
   blobs.push(blob)
  }
  check(same(values,raw()),'数据刚有变动，请重新操作。')
  return {manifest:{version:1,at:new Date().toISOString(),values,photos,...documents.length&&{documents}},blobs,summary,stamp:await hashJSON([values,photos])}
 }
 async function pack(s){
  const data=encoder.encode(JSON.stringify(s.manifest))
  const head=magic+String(data.length).padStart(10,'0')+'\n'+await digest(new Blob([data]))+'\n'
  return new Blob([head,data,...s.blobs],{type:'application/octet-stream'})
 }
 async function unpack(file){
  const start=magic.length+11+65
  const header=decoder.decode(await file.slice(0,start).arrayBuffer())
  check(header.startsWith(magic)&&header.length===start,'请选择「完整档案」导出的 .whpack 文件。')
  const [tag,n,hash]=header.split('\n')
  check(/^\d{10}$/.test(n)&&+n>0&&+n<=48*1024*1024&&start+(+n)<=file.size)
  const data=file.slice(start,start+(+n))
  check(await digest(data)===hash,'档案清单校验失败，文件可能已损坏。')
  const manifest=JSON.parse(decoder.decode(await data.arrayBuffer()))
  check(manifest?.version===1&&text(manifest.at)&&Number.isFinite(Date.parse(manifest.at))&&Array.isArray(manifest.photos))
  const {values,photos}=manifest,summary=validate(values),blobs=[],seen=new Set()
  let offset=start+(+n)
  for(const p of photos){
   const k=JSON.stringify([p?.game,p?.key])
   check(p&&GAMES.some(g=>g.k===p.game)&&photoKey(p.key)&&!seen.has(k)&&types.includes(p.type)&&number(p.size)&&
     p.size>0&&p.size<=32*1024*1024&&offset+p.size<=file.size,'照片目录或文件长度有误。')
   seen.add(k)
   const blob=file.slice(offset,offset+p.size,p.type)
   check(await digest(blob)===p.hash,'照片校验失败，文件可能已损坏。')
   try{
    const picture=await createImageBitmap(blob)
    picture.close()
   }catch{throw Error('备份中有无法读取的照片。')}
   blobs.push(blob)
   offset+=p.size
  }
  const required=references(values),documents=manifest.documents??[]
  check(Array.isArray(documents)&&documents.length===required.size,'档案附件数量不符。')
  for(const p of documents){
   check(p&&required.has(p.hash)&&required.get(p.hash)===p.type&&number(p.size)&&offset+p.size<=file.size,'档案附件目录无效。')
   const blob=file.slice(offset,offset+p.size,p.type)
   await checkFile(blob,false)
   check(await digest(blob)===p.hash,'档案附件校验失败。')
   required.delete(p.hash)
   blobs.push(blob)
   offset+=p.size
  }
  check(offset===file.size,'文件长度有误。')
  return {manifest,blobs,summary,stamp:await hashJSON([values,photos])}
 }
 function writePhotos(g,s){
  return transact(photoDB(g),'photos','readwrite',store=>{
   store.clear()
   s.manifest.photos.forEach((p,i)=>{if(p.game===g.k)store.put(s.blobs[i],p.key)})
  })
 }
 function writeText(values){
  // Free only keys which shrink first, so a replacement can fit even near quota.
  const changed=[...keys(),...reports()].filter(k=>localStorage.getItem(k)!==(values[k]??null))
  changed.sort((a,b)=>(values[a]?.length||0)-(localStorage.getItem(a)?.length||0)-(values[b]?.length||0)+(localStorage.getItem(b)?.length||0))
  for(const k of changed){
   if(values[k]==null)localStorage.removeItem(k)
   else localStorage.setItem(k,values[k])
  }
 }
 async function restore(next,before){
  const apply=async()=>{
   const a=await snapshot()
   check(a.stamp===before.stamp,'预览后本机记录已被修改，请重新预览。')
   // Commit the undo point before touching either storage system. It also
   // survives a tab closing or a browser restart halfway through restoration.
   const undo=await pack(a),prior=await state('undo')
   await state('undo',{file:undo,pending:true})
   const done=[]
   let writing=false
   try{
    for(const [i,p] of (next.manifest.documents||[]).entries()){
     await state(['studio',p.hash],next.blobs[next.manifest.photos.length+i])
    }
    for(const g of GAMES){
     const group=s=>s.manifest.photos.filter(p=>p.game===g.k)
     if(same(group(a),group(next)))continue
     await writePhotos(g,next)
     done.push(g)
    }
    check(same(raw(),a.manifest.values),'其他页面刚刚修改了档案，请重新预览。')
    writing=true
    writeText(next.manifest.values)
    localStorage.setItem(stampKey,String(Date.now()))
   }catch(error){
    try{
     if(writing)writeText(a.manifest.values)
     for(const g of done)await writePhotos(g,a)
     await state('undo',prior??null)
    }catch{throw Error('恢复中断，请使用「恢复上一次本机副本」找回原数据。')}
    throw Error('恢复未完成，已保留原档案。'+errorText(error))
   }
   await state('undo',{file:undo,pending:false})
  }
  if(navigator.locks)await navigator.locks.request(stampKey,apply)
  else await apply()
 }
 function errorText(e){
  if(e?.name==='AbortError')return '已取消。'
  if(e?.name==='QuotaExceededError')return '浏览器可用空间不足，请先导出本机档案。'
  if(e?.name==='NotAllowedError')return '没有文件读写权限，请重新选择同步文件。'
  if(e?.name==='NotFoundError')return '同步文件已移动，请重新连接。'
  if(e instanceof SyntaxError)return '记录格式有误，无法读取档案。'
  return e?.message||'操作未完成，请核对浏览器存储权限。'
 }
 function download(file,filename){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(file)
  a.download=filename||'战锤档案馆-'+new Date().toISOString().slice(0,10)+'.whpack'
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 async function authorize(handle,mode){
  if(await handle.queryPermission({mode})!=='granted')check(await handle.requestPermission({mode})==='granted','请授权读取或写入同步文件。')
 }
 async function publish(handle,current,prior){
  await authorize(handle,'readwrite')
  const out=await handle.createWritable({mode:'exclusive'})
  try{
   const data=await pack(current)
   await out.write(data)
   // Never replace an externally changed file on the strength of an old preview.
   const file=await handle.getFile()
   check(prior?(await unpack(file)).stamp===prior.stamp:file.size===0,'同步文件已变化，请重新检查。')
   check((await snapshot()).stamp===current.stamp,'预览后本机已变化，请重新检查。')
   await out.close()
  }catch(e){
   try{await out.abort()}catch{/* The writer can already be closed after a failed commit. */}
   throw e
  }
  const saved=await unpack(await handle.getFile())
  check(saved.stamp===current.stamp,'写入后未能核对同步文件，请保留本机备份。')
  await state('sync',{handle,stamp:current.stamp})
 }
 return {snapshot,pack,unpack,restore,state,download,errorText,authorize,publish,portraits,pictures,storeFile,attachment}
})()

function fullArchive(me){
 const api=archiveFiles
 const box=document.createElement('section')
 box.className='archive-all'
 const picker=!!(window.showOpenFilePicker&&window.showSaveFilePicker)
 box.innerHTML=`<h1>档案备份</h1><div class="archive-title"><div><h2>完整档案</h2>
  <p>收藏与制作进度、跨游戏关联、拼装说明和附件、零件、颜料与配方、军表与版本对照、愿望单、报价与预算、装箱清单、购买、对战、星标、浏览记录、偏好设置、个人照片、军团史册、作品照片、好友、约战和分享墙。</p>
  <p>${GAMES.some(g=>g.army10)?'40K 十版和十一版的军表分别保留，实物与照片共用。':''}规则库和商品图不用重复备份。</p></div>
  <div class="archive-buttons"><button class="act6 solid6" data-full-out>导出完整档案</button>
   <button class="act6" data-full-in>导入完整档案</button><input hidden type="file" accept=".whpack,application/octet-stream" data-full-file></div></div>
  <div data-current></div>
  <p class="hint6">完整档案含个人照片和购买金额，请存放在可信位置。恢复会替换本机档案，确认前可以先导出一份。</p>
  <button class="act6" data-before hidden>恢复上一次本机副本</button>
  <h2>跨设备同步</h2>
  <p class="hint6">${picker?'在自己的同步文件夹中新建一个档案，在另一台设备连接同一个文件。每次点「检查同步」后，选择把本机写入文件或将文件恢复到本机。':'此浏览器不支持直接连接文件。'}也可以把导出的 .whpack 文件传给另一台设备，在那里的档案馆导入。</p>
  <div data-sync-ui ${picker?'':'hidden'}>
   <div class="archive-buttons">
    <button class="act6" data-sync-new>新建同步文件</button>
    <button class="act6" data-sync-link>连接已有文件</button></div>
   <div class="archive-buttons" data-paired hidden><b data-pair-name></b><button class="act6 solid6" data-sync>检查同步</button>
    <button class="act6" data-forget>断开连接</button></div>
   <small>只在你操作时读写所选文件。请等文件夹完成同步后再换设备，断开连接会保留文件。</small>
  </div>
  <div class="archive-status" role="status" aria-live="polite" data-full-status></div>
  <div data-full-preview></div>`
 me.append(box)
 const el=s=>box.querySelector(s),btn=k=>el('[data-'+k+']')
 const status=btn('full-status'),preview=btn('full-preview'),file=btn('full-file')
 let busy=false,paired,undo
 function report(s){
  const {stats,purchases,battles}=s.summary
  const photos=s.manifest.photos,documents=s.manifest.documents||[],mb=s.blobs.reduce((n,b)=>n+b.size,0)/1048576
  const images=documents.filter(f=>f.type.startsWith('image/')).length
  const row=(label,items)=>`<div><b>${label}</b><span>${items.join('　')}</span></div>`
  return `<div class="archive-tally">${stats.map(x=>`<div class="g-${x.game}"><i class="mark" aria-hidden="true"></i>
    <span>${esc(kitLabel(x.game))}</span><b>${x.models==null?num(x.lots)+' 批':num(x.models)+' 个模型'}</b>
    <span>${num(x.lists)} 份军表</span><span>${num(x.stars)} 个星标</span><span>${num(x.links)} 个关联</span></div>`).join('')}</div>
   <div class="archive-included">
    ${row('个人记录',[num(purchases)+' 笔购买',num(s.summary.wishes)+' 项愿望',num(s.summary.trips)+' 份清单',num(s.summary.care)+' 笔借还维修',num(battles)+' 场对战'])}
    ${s.summary.inspections||s.summary.checks?row('赛前与结算',[num(s.summary.inspections)+' 条验模',num(s.summary.checks)+' 份确认单']):''}
    ${s.summary.studio?row('模型工坊',s.summary.studio.map((n,i)=>num(n)+[' 份说明',' 项零件',' 种颜料',' 份配方'][i])):''}
    ${s.summary.chronicle?row('史册与约战',s.summary.chronicle.map((n,i)=>num(n)+[' 支军团',' 场战役',' 个章节',' 件作品',' 篇故事',' 位好友',' 场约战',' 条分享或评论'][i])):''}
    ${row('照片与附件',[num(photos.length)+' 张单位与进度照',num(images)+' 张附件图片',num(documents.length-images)+' 份 PDF',...(s.blobs.length?[mb.toFixed(1)+' MB']:[])])}
   </div>${images?'<p class="hint6">验模、作品、徽章、分享和工坊中的图片按附件保存。同一张附件图片只备份一次。</p>':''}`
 }
 function say(t,error=false){
  status.textContent=t
  status.classList.toggle('warn6',error)
 }
 async function action(label,fn){
  if(busy)return
  busy=true;say(label)
  box.setAttribute('aria-busy','true')
  for(const b of box.querySelectorAll('button'))b.disabled=true
  try{await fn()}catch(error){
   say(api.errorText(error),true)
   status.scrollIntoView({block:'nearest'})
  }finally{
   busy=false;box.removeAttribute('aria-busy')
   for(const b of box.querySelectorAll('button'))b.disabled=false
  }
 }
 function showPair(p){
  paired=p
  btn('paired').hidden=!p
  btn('pair-name').textContent=p?.handle?.name||''
 }
 async function overview(){
  undo=await api.state('undo')
  btn('before').hidden=!undo
  if(picker)showPair(await api.state('sync'))
  if(undo?.pending)say('上次恢复可能中断。请核对本机记录，必要时恢复上一次本机副本。',true)
  btn('current').innerHTML=report(await api.snapshot())
 }
 function afterRestore(message){
  draw()
  const info=document.querySelector('[data-full-status]')
  if(info){info.textContent=message;info.scrollIntoView({block:'nearest'})}
 }
 async function compare(source,name,handle=null,previous=null){
  preview.replaceChildren()
  const incoming=await api.unpack(source),current=await api.snapshot()
  if(incoming.stamp===current.stamp){
   if(handle){
    await api.state('sync',{handle,stamp:current.stamp})
    showPair({handle,stamp:current.stamp})
   }
   say(handle?'已连接，文件与本机一致。':'该档案与本机完全一致。')
   return
  }
  const clash=previous&&![incoming.stamp,current.stamp].includes(previous)
  const push=handle&&(!previous||incoming.stamp===previous||clash)
  const pull=!handle||!previous||current.stamp===previous||clash
  preview.innerHTML=`<section class="archive-preview"><h3>${esc(name)}</h3><p>${esc(new Date(incoming.manifest.at).toLocaleString('zh-CN'))}</p>
   ${report(incoming)}
   <p>${clash?'两端都已修改。请先分别留存副本，再选择保留哪一份。':push&&pull?'首次连接，请选择保留哪一份。':push?'本机有新改动，写入后将替换文件内容。':'恢复后会替换本机档案，包含全部照片。'}</p>
   ${handle?'<div class="archive-buttons"><button class="act6" data-copy-local>另存本机副本</button><button class="act6" data-copy-remote>另存文件副本</button></div>':''}
   <div class="archive-buttons">
    ${pull?'<button class="act6 solid6" data-full-apply>确认恢复到本机</button>':''}
    ${push?'<button class="act6" data-push>确认用本机替换文件</button>':''}
    <button class="act6" data-cancel-full>取消</button></div></section>`
  say(clash?'检测到同步冲突，尚未更改任何一方。':'请核对文件内容。',!!clash)
  btn('cancel-full').onclick=()=>{preview.replaceChildren();say('已取消，本机和文件均未修改。')}
  if(handle){
   btn('copy-local').onclick=()=>action('正在导出…',async()=>{api.download(await api.pack(current),'本机副本.whpack');say('已生成本机副本。')})
   btn('copy-remote').onclick=()=>api.download(source,'同步副本.whpack')
  }
  if(pull)btn('full-apply').onclick=()=>action('正在保存撤回副本并恢复…',async()=>{
   if(handle&&(await api.unpack(await handle.getFile())).stamp!==incoming.stamp)throw Error('预览后同步文件发生变化，请重新检查。')
   await api.restore(incoming,current)
   if(handle)await api.state('sync',{handle,stamp:incoming.stamp})
   afterRestore('已恢复完整档案，含 '+num(incoming.manifest.photos.length)+' 张照片、'+num(incoming.manifest.documents?.length||0)+' 个档案附件。')
  })
  if(push)btn('push').onclick=()=>action('正在核对并写入…',async()=>{
   await api.publish(handle,current,incoming)
   preview.replaceChildren();showPair({handle,stamp:current.stamp});say('已将本机档案写入同步文件并核对。')
  })
  preview.scrollIntoView({block:'nearest'})
 }
 btn('full-out').onclick=()=>action('正在校验并打包…',async()=>{
  const s=await api.snapshot()
  api.download(await api.pack(s))
  say('已生成完整档案，含 '+num(s.manifest.photos.length)+' 张照片、'+num(s.manifest.documents?.length||0)+' 个档案附件。')
 })
 btn('full-in').onclick=()=>file.click()
 file.onchange=()=>{
  const f=file.files[0];file.value=''
  if(f)action('正在核对清单和照片…',()=>compare(f,f.name))
 }
 btn('before').onclick=()=>action('正在读取副本…',async()=>compare((await api.state('undo')).file,'上一次本机副本'))
 const types=[{description:'战锤档案馆完整档案',accept:{'application/octet-stream':['.whpack']}}]
 btn('sync-new').onclick=()=>action('请选择新文件…',async()=>{
  preview.replaceChildren()
  const handle=await showSaveFilePicker({suggestedName:'战锤档案馆同步.whpack',types})
  const current=await api.snapshot()
  await api.publish(handle,current,null)
  showPair({handle,stamp:current.stamp});say('已建立同步文件。可以在另一台设备连接它。')
 })
 btn('sync-link').onclick=()=>action('正在核对文件…',async()=>{
  const [handle]=await showOpenFilePicker({types})
  const previous=paired&&await handle.isSameEntry(paired.handle)?paired.stamp:null
  await compare(await handle.getFile(),handle.name,handle,previous)
 })
 btn('sync').onclick=()=>action('正在检查同步…',async()=>{
  const pair=await api.state('sync')
  if(!pair||pair.stamp!==paired.stamp||!await pair.handle.isSameEntry(paired.handle))throw Error('连接已更改，请刷新后重试。')
  await api.authorize(pair.handle,'read')
  await compare(await pair.handle.getFile(),pair.handle.name,pair.handle,pair.stamp)
 })
 btn('forget').onclick=()=>action('正在断开…',async()=>{
  await api.state('sync',null)
  preview.replaceChildren();showPair(null);say('已断开连接。')
 })
 overview().catch(e=>say(api.errorText(e),true))
}
