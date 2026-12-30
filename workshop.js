// A batch belongs to a single collection. Other games read the confirmed allocations
// from that batch on demand. No copy is written to their collection or receipts.
const bench=(()=>{
 // A complete restore also changes lists and photos. An old tab must not put
 // a cached list back after another tab has restored a different device.
 window.addEventListener('storage',e=>{if(e.key==='warhammer.collection.restore.v1')location.reload()})
 const labels=['未拆盒','拼装中','已拼装','涂装中','已涂完','未登记']
 const state={home:'在手',lent:'借出',repair:'维修中',stored:'暂存他处'}
 const names={hh:'荷鲁斯之乱','40k':'40K',aos:'西格玛时代',tow:'中古战锤',kt:'杀戮小队'}
 const key=g=>g==='hh'?'liber-cn-owned-v1':'codex.'+g+'.owned.v1'
 const sum=a=>a.reduce((n,x)=>n+x,0)
 const holdNames={loan:'借出',repair:'维修',lost:'待找回',paint:'补漆'}
 const away=c=>sum((c?.holds||[]).map(h=>h.n))
 const held=r=>away(r?.craft)>0
 const holdText=c=>(c?.holds||[]).map(h=>holdNames[h.kind]+' '+h.n).join(' · ')
 const holdTip='这批模型还有借还或维修记录，请先在「模型工坊 → 借还维修」处理后再拆分、更换配置或移出。'
 const validNum=v=>Number.isSafeInteger(v)&&v>=0
 const word=(v,max)=>typeof v==='string'&&v.length<=max
 const target=l=>l.game+(l.edition||'')
 const gameName=l=>names[l.game]+(l.edition?' '+l.edition+' 版':'')
 function valid(c){
  if(!c||!validNum(c.total)||!c.total||!Array.isArray(c.stages)||c.stages.length!==5||
    !c.stages.every(validNum)||sum(c.stages)>c.total||typeof c.state!=='string'||!Object.hasOwn(state,c.state)||!word(c.place,90)||!Array.isArray(c.links))return false
  if(c.tag!==undefined&&(typeof c.tag!=='string'||!/^[a-z0-9-]{1,90}$/.test(c.tag)))return false
  if(c.holds!==undefined&&(!c.tag||!Array.isArray(c.holds)||c.state!=='home'||!c.holds.every(h=>h&&word(h.id,90)&&/^[a-z0-9-]+$/.test(h.id)&&
    word(h.kind,12)&&Object.hasOwn(holdNames,h.kind)&&validNum(h.n)&&h.n>0)||new Set(c.holds.map(h=>h.id)).size!==c.holds.length||away(c)>c.total))return false
  const used=new Map()
  return c.links.every(l=>{
   if(!l||typeof l.game!=='string'||!Object.hasOwn(names,l.game)||(l.game==='40k'?![10,11].includes(l.edition):l.edition!==0)||
    !word(l.unit,250)||!l.unit||!word(l.name,240)||!word(l.size,240)||typeof l.ok!=='boolean'||!validNum(l.n)||!l.n)return false
   const k=target(l),n=(used.get(k)||0)+l.n
   used.set(k,n)
   return n<=c.total
  })
 }
 function fields(r){
  if(r.craft===undefined)return {}
  if(!valid(r.craft))throw Error('制作进度或跨游戏数量有误')
  return {craft:r.craft}
 }
 const fresh=total=>({total,stages:[0,0,0,0,0],state:'home',place:'',links:[]})
 const counts=c=>[...c.stages,c.total-sum(c.stages)]
 const assigned=c=>sum(c.stages)>0
 const built=c=>sum(c.stages.slice(2))
 const blocked=r=>!!r.craft&&r.craft.state!=='home'
 function usable(r,n){
  const c=r.craft
  if(!c)return n
  if(blocked(r))return 0
  // Use completed models first, in the same order as a physical split.
  return Math.max(0,(assigned(c)?Math.min(n,built(c)):n)-away(c))
 }
 // Completed models stay in the first batch, unrecorded ones come off first.
 // For a split the same ranges are used for both halves, independently per target.
 function slice(c,offset,total){
  const part={...c,total,stages:[0,0,0,0,0],links:[]}
  if(offset)delete part.tag
  const take=(start,n)=>Math.max(0,Math.min(start+n,offset+total)-Math.max(start,offset))
  let start=0
  for(let i=4;i>=0;i--){part.stages[i]=take(start,c.stages[i]);start+=c.stages[i]}
  const at=new Map()
  for(const link of c.links){
   const k=target(link),i=at.get(k)||0,n=take(i,link.n)
   at.set(k,i+link.n)
   if(n)part.links.push({...link,n})
  }
  return part
 }
 function set(r,c){
  if(c&&(c.tag||assigned(c)||c.place||c.state!=='home'||c.links.length))r.craft=c
  else delete r.craft
 }
 function resize(r,total){
  if(!r.craft||r.craft.total===total)return
  if(total>0)set(r,slice(r.craft,0,total))
  else delete r.craft
 }
 function split(r,n){
  const part={...structuredClone(r),n}
  if(r.craft){
   const c=r.craft,rest=c.total/r.n*(r.n-n)
   set(part,slice(c,rest,c.total-rest))
   set(r,rest?slice(c,0,rest):null)
  }
  r.n-=n
  return part
 }
 // Assemble loose bodies without duplicating progress. Temporarily unavailable
 // models stay where they are. Preserve distinct storage locations as a note.
 function combine(parts,total,review=false){
  const c=fresh(total),places=new Set()
  for(const part of parts)if(part){
   part.stages.forEach((v,i)=>c.stages[i]+=v)
   c.links.push(...part.links.map(l=>review?{...l,ok:false}:l))
   if(part.place)places.add(part.place)
  }
  c.place=[...places].join('、').slice(0,90)
  return c
 }
 function pack(parts,need,row){
  const batches=[],total=need
  for(const r of parts){
   const x=split(r,Math.min(need,r.n))
   batches.push(x.craft);need-=x.n
   if(!need)break
  }
  set(row,combine(batches,total))
  return row
 }
 function spread(c,rows){
  let start=0
  if(c)for(const row of rows){
   const n=cfg.count(row)
   set(row,slice(c,start,n))
   start+=n
  }
  return rows
 }
 // Untracked stock remains usable as before. Once tracking starts only complete
 // teams built from assembled models can supply the existing stock solver.
 function local(rows){
  return rows.flatMap(r=>{
   if(!r.craft)return [r]
   const {craft,...row}=r,n=Math.floor(usable(r,craft.total)*r.n/craft.total)
   return n?[{...row,n}]:[]
  })
 }
 // Planning needs the same per-destination allocation as the game solver.
 // Track the painted share in the same order as a physical batch split.
 function allocations(r,game,edition){
  if(!r?.craft)return []
  const {craft:c}=fields(r),out=[]
  let used=0
  for(const l of c.links){
   if(l.game!==game||l.edition!==edition)continue
   const available=Math.min(l.n,Math.max(0,usable(r,c.total)-used))
   const reason=!l.ok?'待核对':r.stockMode==='shelf'||r.stockMode==='old'?'来源仅收藏':blocked(r)?state[c.state]:
    !available?holdText(c)||'已拼装数量不足':''
   const painted=Math.min(available,Math.max(0,c.stages[4]-away(c)-used))
   if(l.ok)used+=l.n
   out.push({...l,available,painted,reason})
  }
  return out
 }
 let cfg
 function incoming(){
  if(!cfg||document.body.dataset.journal!==cfg.game)return []
  const linked=[]
  for(const g of Object.keys(names)){
   if(g===cfg.game)continue
   try{
    const source=JSON.parse(localStorage.getItem(key(g))||'[]')
    for(const r of source)for(const l of allocations(r,cfg.game,cfg.edition))linked.push({...l,from:g})
   }catch{linked.push({from:g,name:'收藏读取失败',reason:'请到原游戏核对',n:0})}
  }
  // Pool small lots of the same profile before asking this game's own card for the size.
  const byProfile=new Map()
  for(const l of linked){
   if(l.reason)continue
   const k=JSON.stringify([l.unit,l.size])
   if(!byProfile.has(k))byProfile.set(k,[])
   byProfile.get(k).push(l)
  }
  for(const group of byProfile.values()){
   const l=group[0],n=sum(group.map(x=>x.available)),spec=cfg.profile(l)
   if(!spec||!spec.each||!Number.isInteger(spec.each)||spec.each<1){
    for(const x of group)x.reason='本版配置不可用'
    continue
   }
   const whole=Math.floor(n/spec.each),rest=n%spec.each
   if(whole)l.row={...spec.row,n:whole}
   for(const x of group){
    x.href=spec.href
    x.reason=(whole?'可用 '+whole+(cfg.game==='kt'?' 名':' 队'):'未满编')+(rest?' · 余 '+rest+' 个':'')
    if(group.length>1)x.reason='合计'+x.reason
    if(x.available<x.n)x.reason+=' · 本批待拼 '+(x.n-x.available)
   }
  }
  return linked
 }
 const supply=rows=>local(rows).concat(incoming().flatMap(l=>l.row?[l.row]:[]))
 const bar=nums=>`<div class="wk-track" aria-hidden="true">${nums.map((n,i)=>n?`<i class="wk-${i}" style="flex:${n}"></i>`:'').join('')}</div>`
 const summary=c=>counts(c).map((n,i)=>n?labels[i]+' '+n:'').filter(Boolean).join(' · ')
 function strip(c){
  return `<div class="wk-progress">${bar(counts(c))}<span>${esc([summary(c),holdText(c)].filter(Boolean).join(' · '))}</span></div>`
 }
 function meter(items,active=''){
  const total=sum(items.map(x=>x.total)),nums=labels.map((_,i)=>sum(items.map(x=>counts(x)[i])))
  const key=(k,text,n)=>`<button type="button" data-stage-filter="${k}" aria-pressed="${active===String(k)}"><b>${n.toLocaleString('zh-CN')}</b>${text}</button>`
  return `<div class="wk-meter"><div><strong>制作进度</strong><span>已拼好 ${sum(nums.slice(2,5))} · 涂装完成 ${total?Math.round(100*nums[4]/total):0}%</span></div>${bar(nums)}
   <div class="wk-counts">${key('','全部',total)}${labels.map((s,i)=>key(i,s,nums[i])).join('')}</div></div>`
 }
 function row(r,i){
  const total=cfg.count(r)
  if(!total)return ''
  const c=r.craft||fresh(total)
  return `<div class="wk-row" data-work-row="${i}">
   ${r.craft?strip(c):''}<div class="wk-status">${c.state!=='home'?`<b>${state[c.state]}</b>`:''}${esc(c.place)}
    ${c.links.map(l=>`<span>${gameName(l)} · ${esc(l.name)} × ${l.n}${l.ok?'':' · 待核对'}</span>`).join('')}</div>
   <div class="wk-actions"><button class="act6" type="button" data-progress="${i}">${r.craft?'更新进度':'登记进度'}与照片</button>
   ${document.body.dataset.journal===cfg.game?journalLink('workshop','跨游戏关联',i):''}</div></div>`
 }
 function incomingPanel(){
  const rows=incoming()
  return !rows.length?'':`<section class="wk-borrow"><h3>跨游戏借用</h3>
   <p class="hint6">实物只在来源游戏计数。已核对且能凑成整队的配置可用于本版收藏补齐。</p>
   ${rows.map(l=>`<div><span>${names[l.from]}</span>${l.href?`<a class="more" href="${esc(l.href)}">${esc(l.name)}</a>`:esc(l.name)} ${l.n?'× '+l.n:''}<small>${l.reason}</small></div>`).join('')}</section>`
 }
 let filter=''
 function totals(){
  queueMicrotask(applyFilter)
  const [,id]=location.hash.match(/^#owned\/(\d+)$/)||[]
  if(id!==undefined){
   filter=''
   queueMicrotask(()=>{
    const b=document.querySelector(`[data-progress="${Number(id)}"]`)
    if(b){b.scrollIntoView({block:'center'});b.click()}
    history.replaceState(null,'','#owned')
   })
  }
  const items=cfg.rows().filter(r=>cfg.count(r)>0).map(r=>r.craft||fresh(cfg.count(r)))
  if(filter!==''&&!items.some(c=>counts(c)[+filter]))filter=''
  return `<div id="wk-total">${items.length?meter(items,filter):''}${incomingPanel()}</div>`
 }
 function refresh(){
  const box=document.getElementById('wk-total')
  if(box)box.outerHTML=totals()
  applyFilter()
 }
 function applyFilter(){
  const list=document.getElementById('ownlist')
  if(!list)return
  for(const el of list.querySelectorAll('[id^="own-"]')){
   const r=cfg.rows()[+el.id.slice(4)]
   el.hidden=filter!==''&&(!r||!cfg.count(r)||!counts(r.craft||fresh(cfg.count(r)))[+filter])
  }
  for(const el of list.querySelectorAll('[data-owngroup],[data-group]')){
   const h=el.parentElement
   let next=h.nextElementSibling,seen=false
   while(next?.id.startsWith('own-')){seen||=!next.hidden;next=next.nextElementSibling}
   h.hidden=filter!==''&&!seen
  }
 }
 function modal(name){
  const d=document.createElement('dialog')
  d.className='wk-dialog'
  d.setAttribute('aria-label',name)
  d.addEventListener('keydown',e=>e.stopPropagation())
  const close=()=>d.close()
  d.onclose=()=>{d.remove();window.removeEventListener('hashchange',close)}
  window.addEventListener('hashchange',close)
  document.body.append(d)
  return d
 }
 function editor({title,c,save,unit}){
  const d=modal('制作进度 · '+title),n=c.total
  d.innerHTML=`<form><header><div><small>制作进度　/　${n} 个模型</small><h2>${esc(title)}</h2></div>
   <button class="act6" type="button" data-wk-close>关闭</button></header>
   <section><div class="wk-quick"><span>整批标记</span>${labels.map((t,i)=>`<button type="button" class="act6" data-all-stage="${i}">${t}</button>`).join('')}</div>
   <div data-wk-bar></div>
   <div class="wk-fields">${c.stages.map((v,i)=>`<label><span><i class="wk-${i}"></i>${labels[i]}</span><input data-bodies="${i}" type="number" min="0" max="${n}" value="${v}" step="1" inputmode="numeric" required></label>`).join('')}
    <div><span><i class="wk-5"></i>未登记</span><output data-remain></output></div></div>
   <p class="hint6">每个模型只计一次。开始登记后，只有已拼装、涂装中或已涂完的整队参与收藏补齐。全批未登记时沿用原库存。</p>
   <div class="wk-pair"><label>实物状态<select name="status" ${away(c)?'disabled':''}>${Object.entries(state).map(([k,s])=>`<option value="${k}" ${k===c.state?'selected':''}>${s}</option>`).join('')}</select></label>
    <label>收纳位置或借给谁<input name="place" maxlength="90" placeholder="例如 A 箱第二层" value="${esc(c.place)}"></label></div>
   <p class="hint6">${away(c)?holdText(c)+'。请在模型工坊的「借还维修」按数量处理。':'借出、维修或暂存他处的整批模型保留在收藏里，暂停用于建军。'}</p>
   ${unit?'<div data-album></div>':''}</section>
   <footer><span role="alert"></span><button class="act6 solid6" type="submit">保存进度</button></footer></form>`
  const form=d.querySelector('form'),alert=form.querySelector('[role=alert]'),inputs=[...form.querySelectorAll('[data-bodies]')]
  form.querySelector('[data-wk-close]').onclick=()=>d.close()
  const stages=()=>inputs.map(x=>x.valueAsNumber)
  function preview(){
   const ns=stages(),left=n-sum(ns),ok=ns.every(validNum)&&left>=0
   alert.textContent=ok?'':left<0?'多填了 '+(-left)+' 个模型':'请输入非负整数'
   form.querySelector('[data-remain]').textContent=ok?left:'—'
   form.querySelector('[data-wk-bar]').innerHTML=ok?bar([...ns,left]):''
   form.querySelector('[type=submit]').disabled=!ok
  }
  for(const b of form.querySelectorAll('[data-all-stage]'))b.onclick=()=>{
   inputs.forEach((x,i)=>x.value=+b.dataset.allStage===i?n:0);preview()
  }
  inputs.forEach(x=>x.oninput=preview)
  form.onsubmit=e=>{
   e.preventDefault()
   const next={...c,stages:stages(),state:form.elements.status.value,place:form.elements.place.value.trim()}
   if(!valid(next)){alert.textContent='请核对数量和进度。';return}
   try{save(next);d.close()}catch(error){alert.textContent=error.message}
  }
  preview();d.showModal()
  if(unit)modelsView.album(unit,form.querySelector('[data-album]'),labels)
 }
 function setup(options){
  cfg=options
  document.addEventListener('click',e=>{
   const b=e.target.closest('button')
   if(!b)return
   if(b.dataset.stageFilter!==undefined){
    filter=filter===b.dataset.stageFilter?'':b.dataset.stageFilter
    refresh()
    document.querySelector(`[data-stage-filter="${filter}"]`)?.focus({preventScroll:true})
   }
   if(b.dataset.progress===undefined)return
   const i=+b.dataset.progress,r=cfg.rows()[i],unit=cfg.unit(r),before=JSON.stringify(r)
   editor({title:unit.n||unit.t,c:r.craft||fresh(cfg.count(r)),unit,save:c=>{
    if(cfg.rows()[i]!==r||before!==JSON.stringify(r))throw Error('这批模型已变更，请重新打开。')
    const prior=r.craft
    set(r,c)
    if(!cfg.save()){
     set(r,prior)
     throw Error('收藏已更改或存储空间不足，进度未保存。请刷新后核对。')
    }
    refresh()
   }})
  })
  window.addEventListener('storage',e=>{
   if(e.key!==key(cfg.game)&&Object.keys(names).some(g=>e.key===key(g))&&document.getElementById('wk-total'))refresh()
  })
  window.addEventListener('pageshow',e=>{if(e.persisted&&document.getElementById('wk-total'))refresh()})
 }
 const update=(line,r,i)=>{
  const old=line.querySelector('[data-work-row]')
  if(old)old.outerHTML=row(r,i)
  refresh()
 }
 function sync(rows){
  for(const r of rows)if(r.craft)resize(r,cfg.count(r))
 }
 return {labels,names,state,gameName,away,held,holdText,holdTip,holdNames,target,counts,summary,meter,strip,modal,fields,valid,fresh,set,split,pack,slice,resize,combine,spread,
  blocked,usable,allocations,supply,local,setup,editor,sync,update,refresh,row,totals,applyFilter}
})()
