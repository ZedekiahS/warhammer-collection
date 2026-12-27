// Model views reuse the existing local HH photo format. Image data stays out
// of army lists and purchase receipts. An absent pack must leave cards usable.
const modelsView=(()=>{
 const files=new Map(),seen=new Map(),broken=new Set()
 const labels=['模型实拍','套件参考','关联套装']
 const camera='<svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M2 7h5l2-3h6l2 3h5v13H2Z"/><circle cx="12" cy="13" r="4"/></svg>'
 const zoom='<svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M8 16l8-8"/></svg>'
 let db,keyOf,notice,book,modal
 function start(name,key,notify,fallback){
  keyOf=key;notice=notify;book=fallback
  // Close small gaps in the studio matte to keep painted insignia and highlights.
  // The second pass removes the pure white that separates limbs and weapons.
  document.body.insertAdjacentHTML('beforeend',`<svg aria-hidden="true" width="0" height="0" style="position:absolute"><defs>
   <filter id="model-studio" color-interpolation-filters="sRGB">
    <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -3 -3 -3 7.95 0"/>
    <feMorphology operator="dilate" radius="3"/>
    <feMorphology operator="erode" radius="3"/>
    <feGaussianBlur stdDeviation=".74"/>
    <feComponentTransfer result="shape"><feFuncA type="linear" slope="1.8" intercept="-.8"/></feComponentTransfer>
    <feColorMatrix in="SourceGraphic" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -5 -5 -5 14.65 0"/>
    <feComposite in2="shape" operator="in"/>
   </filter>
  </defs></svg>`)
  try{
   const open=indexedDB.open(name,1)
   open.onupgradeneeded=()=>open.result.createObjectStore('photos')
   open.onerror=()=>notice('本机照片库不可用')
   open.onsuccess=()=>{
    db=open.result
    const cursor=db.transaction('photos').objectStore('photos').openCursor()
    cursor.onerror=()=>notice('读取本机照片失败')
    cursor.onsuccess=()=>{
     const c=cursor.result
     if(!c)return
     if(c.value instanceof Blob){files.set(c.key,URL.createObjectURL(c.value));refresh(c.key)}
     c.continue()
    }
   }
  }catch{notice('本机照片库不可用')}
 }
 function available(p){return p&&!broken.has(p.file)}
 function get(u,kit=false){
  const personal=files.get(keyOf(u)),base=u.figure
  if(personal)return {src:personal,label:'我的照片'}
  const member=base?.member
  const p=available(member)&&(!kit||!available(base))?member:base
  if(available(p))return {src:'media/'+p.file,p,pair:available(member)&&available(base),
   label:p===member?'单兵图例':p.page&&!p.kind?'模型图例':labels[p.kind]}
 }
 function output(u,mode){
  const key=keyOf(u),id=String(key),name=u.t||u.n,ref=`data-model-key="${esc(id)}" data-model-view="${mode}"`
  seen.set(id,u)
  const f=get(u)
  if(mode==='input')return `<button type="button" class="act6 model-input" ${ref} title="本机保存，不会上传，也不随军表导出">${camera}${files.has(key)?'更换照片':'选用照片'}</button>`
  // A category illustrates one of its units. Related boxes and alternate builds can show a different model.
  if(!f||mode==='category'&&f.p?.kind&&f.p!==u.figure.member){
   if(mode==='hh')return `<span class="thumb6" ${ref}>${book(u)}</span>`
   return `<span ${ref} hidden></span>`
  }
  const what=f.p?.kind||f.p?.page?f.p.n:name,caption=f.label+' · '+what
  const style=f.p?.page&&f.p.file.endsWith('.png')?' portrait':f.p?' studio':''
  const image=`<img src="${esc(f.src)}" decoding="async" ${mode==='hero'?'fetchpriority="high"':'loading="lazy"'} alt="${mode==='hero'?esc(caption):''}">`
  if(mode!=='hero')return `<span class="thumb6 model-thumb${style}" ${ref} title="${esc(caption)}">${image}${mode==='list'&&f.p?.kind?'<i>'+(f.p.kind===2?'套装':'套件')+'</i>':''}</span>`
  return `<button type="button" class="model-shot${style}" ${ref} aria-label="放大${esc(caption)}" title="${esc(caption)}">
    <span class="model-print">${image}</span><span class="model-caption">${f.label}${zoom}</span></button>`
 }
 function refresh(key){
  const u=seen.get(String(key))
  if(!u)return
  for(const el of document.querySelectorAll(`[data-model-key="${CSS.escape(String(key))}"]`))el.outerHTML=output(u,el.dataset.modelView)
 }
 function write(u,blob){
  if(!db)return notice('本机照片库不可用，请检查浏览器权限')
  const key=keyOf(u)
  try{
   const tx=db.transaction('photos','readwrite')
   const shelf=tx.objectStore('photos')
   if(blob)shelf.put(blob,key)
   else shelf.delete(key)
   tx.oncomplete=()=>{
    if(files.has(key))URL.revokeObjectURL(files.get(key))
    if(blob)files.set(key,URL.createObjectURL(blob))
    else files.delete(key)
    refresh(key)
    notice(blob?'照片已保存在本机浏览器，不随军表导出':'已恢复原有图片')
   }
   tx.onabort=()=>notice('照片保存失败，请检查可用空间')
  }catch{notice('本机照片库不可写，请检查浏览器权限')}
 }
 async function save(u,file){
  if(!file)return
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))return notice('请使用 JPG、PNG 或 WebP 照片')
  try{
   const im=await createImageBitmap(file),canvas=document.createElement('canvas'),scale=Math.min(1,1200/Math.max(im.width,im.height))
   canvas.width=Math.max(1,Math.round(im.width*scale));canvas.height=Math.max(1,Math.round(im.height*scale))
   canvas.getContext('2d').drawImage(im,0,0,canvas.width,canvas.height);im.close()
   const data=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.9))
   if(!data)throw Error()
   write(u,data)
  }catch{notice('无法载入照片，请检查图片文件')}
 }
 function view(u,kit=false){
  const f=get(u,kit)
  if(!f)return
  const p=f.p,name=u.t||u.n
  const d=modal=document.createElement('dialog')
  d.className='model-dialog'
  d.setAttribute('aria-labelledby','model-view-title')
  const note=p?.page&&f.pair?'为便于辨认造型，选用《杀戮小队》中的单兵示例。装备和分值以本版单位卡为准。':p?.page&&p.kind?'参考同队模型的造型，角色分工以单位卡为准。':p?.kind===2?'整盒合照，包含其他模型。':p?.kind===1?'此套件有不同拼装方式，图中配置可能与单位卡不同。':''
  d.innerHTML=`<div class="model-top"><div><small>${f.label}</small><h2 id="model-view-title">${esc(name)}</h2></div>
   ${f.pair?`<button class="act6" data-alternate type="button">${kit?'看单兵':'看整盒'}</button>`:''}
   <button class="act6" data-close type="button" autofocus>关闭</button></div>
   <div class="model-scroll" tabindex="0"><button class="model-zoom" type="button" aria-label="放大图片" aria-pressed="false"><img src="${esc(f.src)}" alt="${esc(p?.n||name)}"></button></div>
   <div class="model-meta">${p?`<div><b>${esc(p.n)}</b>　${esc(p.en)}<small>${esc(note)}　${p.page?'官方队规 · 第 '+esc(p.page)+' 页':'货号 '+esc(p.sku)}</small></div>
   <a class="act6" target="_blank" rel="noopener noreferrer" href="${esc(p.source)}">${p.page?'查看队规':'商品来源'} ↗</a>`:
   '<div>仅保存在这个浏览器中，军表和记录备份不包含照片。</div><button type="button" class="act6" data-restore>移除照片</button>'}</div>`
  const close=()=>d.close(),area=d.querySelector('.model-scroll'),enlarge=d.querySelector('.model-zoom')
  d.querySelector('[data-close]').onclick=close
  d.onclick=ev=>{if(ev.target===d)close()}
  d.onclose=()=>{d.remove();if(modal===d)modal=null}
  if(f.pair)d.querySelector('[data-alternate]').onclick=()=>{close();view(u,!kit)}
  enlarge.querySelector('img').onerror=()=>{
   close()
   if(p){fail(p.file);if(get(u))view(u)}
   notice('此图暂时无法显示')
  }
  d.addEventListener('keydown',ev=>ev.stopPropagation())
  enlarge.onclick=ev=>{
   const r=enlarge.getBoundingClientRect()
   const x=ev.detail?(ev.clientX-r.left)/r.width:.5,y=ev.detail?(ev.clientY-r.top)/r.height:.5
   const on=area.classList.toggle('magnified')
   enlarge.setAttribute('aria-pressed',String(on))
   enlarge.setAttribute('aria-label',on?'适应窗口':'放大图片')
   area.scrollLeft=on?x*area.scrollWidth-area.clientWidth/2:0
   area.scrollTop=on?y*area.scrollHeight-area.clientHeight/2:0
  }
  if(!p)d.querySelector('[data-restore]').onclick=()=>{
   if(confirm('从本机移除「'+name+'」的自选照片？图库和收藏记录会保留。')){close();write(u,null)}
  }
  document.body.append(d);d.showModal()
 }
 document.addEventListener('click',ev=>{
  const el=ev.target.closest('button[data-model-view]')
  if(!el)return
  const u=seen.get(el.dataset.modelKey)
  if(el.dataset.modelView==='hero')view(u)
  else{
   const input=document.createElement('input')
   input.type='file';input.accept='image/jpeg,image/webp,image/png'
   input.onchange=()=>save(u,input.files[0])
   input.click()
  }
 })
 function fail(file){
  broken.add(file)
  for(const x of seen.values())if(x.figure?.file===file||x.figure?.member?.file===file)refresh(keyOf(x))
 }
 document.addEventListener('error',ev=>{
  const el=ev.target.closest?.('[data-model-key]')
  if(!el)return
  const u=seen.get(el.dataset.modelKey),p=u&&get(u)?.p
  if(p&&ev.target.getAttribute('src')==='media/'+p.file)fail(p.file)
 },true)
 window.addEventListener('hashchange',()=>modal?.close())
 return {start,hero:u=>output(u,'hero'),thumb:(u,mode='list')=>output(u,mode),input:u=>output(u,'input')}
})()
