// Only the personal page has all five box catalogs. Suggestions are clues about
// the physical kit, never proof that a particular build has the right equipment.
function workshopPage(me,all,game,ref){
 const body=document.createElement('div')
 me.append(body)
 const games=GAMES.filter(g=>kitCatalogs.has(g.k))
 const rows=[],missing=[],snapshots=new Map()
 let receipts
 try{receipts=read(archiveKey)?.purchases||[]}catch{receipts=[];missing.push('购买记录无法读取，暂时不能按原货号匹配。')}
 for(const g of GAMES){
  const brief=all.find(a=>a.k===g.k),items=brief.own?.items
  if(brief.none)continue
  try{
   const raw=localStorage.getItem(g.own),stock=JSON.parse(raw||'[]')
   if(!stock.length)continue
   if(!items||items.length!==stock.length)throw Error()
   const group=[]
   stock.forEach((r,i)=>{
    const item=items[i]
    if(!item.models)return
    bench.fields(r)
    if(!Number.isSafeInteger(item.models)||item.models<1||r.craft&&r.craft.total!==item.models)throw Error()
    const kit=receipts.find(p=>p.game===g.k&&p.id===r.lot40)?.kit40
    const sku=kit?.source||kit?.id
    const catalog=kitCatalogs.get(g.k)
    const id=g.k==='hh'?r.id:catalog?.aliases?.[r.u]||r.u
    const card=g.k==='hh'?Object.values(catalog?.cards||{}).find(u=>u.id===id):catalog?.cards?.[id]
    group.push({g,r,i,item,card,id,c:r.craft||bench.fresh(item.models),sku:sku!=='custom'?sku:null})
   })
   rows.push(...group);snapshots.set(g.k,{stock,raw})
  }catch{missing.push(`<a class="more" href="${esc(g.href)}#owned">打开${esc(g.n)}收藏</a>，核对并更新实物数量。`)}
 }
 const gameOptions=GAMES.map(g=>`<option value="${g.k}">${esc(g.n)}</option>`).join('')
 body.className='wk-hub'
 body.innerHTML=`<h1>模型工坊</h1><div class="wk-banner g-hh">
   <p>${rows.length?'按制作阶段查看模型。跨游戏共用的模型只在登记处计数。':'从任一游戏登记模型，在这里查看所有制作进度。'}</p>
   <div class="wk-games">${GAMES.map(g=>`<a href="${esc(g.href)}#owned" class="g-${g.k}"><i class="mark" aria-hidden="true"></i>${bench.names[g.k]||esc(g.n)}</a>`).join('')}</div>
  </div>
  ${missing.length?`<div class="warn6">${missing.join('<br>')}</div>`:''}
  <div data-all-totals></div>
  <div class="wk-filters" ${rows.length?'':'hidden'}>
   <label>游戏<select data-wk-game><option value="">全部游戏</option>${gameOptions}</select></label>
   <label>实物状态<select data-wk-state><option value="">全部状态</option>${Object.entries(bench.state).map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}<option value="linked">已跨游戏关联</option><option value="pending">关联待核对</option></select></label>
   <label>查找模型<input type="search" placeholder="单位、派系、货号、收纳位置" data-wk-search></label>
  </div>
  <div data-wk-list></div><p role="status" data-wk-message></p>`
 const el=s=>body.querySelector(s),gameBox=el('[data-wk-game]'),stateBox=el('[data-wk-state]'),query=el('[data-wk-search]')
 let stage=''
 if(game)gameBox.value=game
 function render(){
  const items=rows.filter(x=>!gameBox.value||x.g.k===gameBox.value)
  const words=query.value.toLowerCase().trim().split(/\s+/),state=stateBox.value
  el('[data-all-totals]').innerHTML=rows.length?bench.meter(items.map(x=>x.c),stage):''
  const list=rows.map(({g,r,i,item,c,sku,card,portrait},idx)=>{
   if(gameBox.value&&gameBox.value!==g.k||stage!==''&&!bench.counts(c)[+stage])return ''
   if(state==='linked'?!c.links.length:state==='pending'?!c.links.some(l=>!l.ok):state&&state!==c.state&&!c.holds?.some(h=>state==='lent'?h.kind==='loan':state==='repair'?['repair','paint'].includes(h.kind):false))return ''
   if(!words.every(w=>[item.name,item.fac,card?.en,sku,c.place,r.note,...c.links.map(l=>l.name)].join(' ').toLowerCase().includes(w)))return ''
   const link=g.href+(r.stockEdition===10?'?edition=10':'')+'#owned/'+i
   const picture=portrait||(card?.photo?'media/'+card.photo:'')
   return `<article class="wk-lot g-${g.k}">
    <div class="wk-id"><a href="${esc(link)}" aria-label="查看${esc(item.name)}的制作照片" class="wk-picture"><i class="mark" aria-hidden="true"></i>${picture?`<img src="${esc(picture)}" loading="lazy" alt="${portrait?'我的照片':''}">`:''}</a><div><small>${esc(g.n)} · ${esc(item.fac)}</small><h3>${esc(item.name)} <b>× ${num(item.models)}</b></h3>
     <small>${esc([sku,r.note,bench.state[c.state],c.place].filter(Boolean).join(' · '))}</small></div></div>
    <div>${bench.strip(c)}${c.links.map(l=>`<small>${bench.gameName(l)} · ${esc(l.name)} × ${l.n}${l.ok?'':' · 待核对'}</small>`).join('')}</div>
    <div class="wk-actions"><button class="act6" data-wk-edit="${idx}">${r.craft?'更新进度':'登记进度'}</button>
     ${games.some(a=>a.k!==g.k)?`<button class="act6" data-associate="${idx}">跨游戏关联</button>`:''}
     ${sku?act('#assembly/'+g.k+'/'+encodeURIComponent(sku),'拼装说明'):''}
     ${act('#care/'+g.k+'/lot-'+i,'借出或报修')}
     ${act('#recipes/'+g.k+'/'+encodeURIComponent(item.name),'涂装配方')}
     ${act('#gallery/'+g.k+'/unit-'+encodeURIComponent(item.card),'收录作品')}
     <a class="more" href="${esc(link)}">收藏与照片 ›</a></div></article>`
  }).join('')
  el('[data-wk-list]').innerHTML=list||(rows.length?'<p>没有符合筛选条件的模型。</p>':'<div class="wk-start"><p>还没有制作记录</p><a class="act6 solid6" href="#purchases">购入盒装</a></div>')
 }
 body.addEventListener('error',e=>{if(e.target.matches?.('.wk-picture img'))e.target.remove()},true)
 function update(x,c){
  const s=snapshots.get(x.g.k)
  if(localStorage.getItem(x.g.own)!==s.raw)throw Error('收藏在另一页面有改动，请刷新后重新选择。')
  if(!bench.valid(c)||c.total!==x.item.models)throw Error('数量与实物记录不符，请重新核对。')
  const next={...x.r}
  bench.set(next,c)
  const text=JSON.stringify(s.stock.map((r,i)=>i===x.i?next:r))
  try{localStorage.setItem(x.g.own,text)}catch{throw Error('无法保存，请检查浏览器的可用空间。')}
  s.raw=text;s.stock[x.i]=x.r=next;x.c=c;render()
  el('[data-wk-message]').textContent='已更新 '+x.item.name
 }
 gameBox.onchange=()=>{stage='';render()}
 stateBox.onchange=query.oninput=render
 body.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const d=b.dataset
  if(d.stageFilter!==undefined){stage=stage===d.stageFilter?'':d.stageFilter;render()}
  if(d.wkEdit!==undefined){
   const x=rows[d.wkEdit]
   bench.editor({title:x.item.name,c:x.c,save:c=>update(x,c)})
  }
  if(d.associate!==undefined)associate(rows[d.associate])
 }
 render()
 const urls=[]
 for(const g of GAMES){
  const group=rows.filter(x=>x.g===g)
  if(!group.length)continue
  archiveFiles.portraits(g,group.map(x=>x.id)).then(photos=>{
   if(!body.isConnected||!photos.size)return
   for(const [id,blob] of photos){
    const url=URL.createObjectURL(blob)
    urls.push(url)
    for(const x of group)if(x.id===id)x.portrait=url
   }
   render()
  }).catch(()=>{el('[data-wk-message]').textContent='无法读取个人照片，请检查浏览器存储权限。'})
 }
 if(game&&ref!==undefined){
  history.replaceState(null,'','#workshop')
  const x=rows.find(x=>x.g.k===game&&String(x.i)===ref)
  if(x)associate(x)
  else el('[data-wk-message]').textContent='没有找到这批实物，请回到对应收藏核对。'
 }
 return ()=>urls.forEach(url=>URL.revokeObjectURL(url))
 function candidates(x,g,cards){
  const source=kitCatalogs.get(x.g.k)
  if(!source)return new Map()
  let unit=x.r.u
  if(x.g.k==='hh')unit=Object.keys(source.cards).find(k=>source.cards[k].id===x.r.id||k===x.r.id)
  if(x.r.stockEdition===10)unit=source.aliases?.[unit]||unit
  const slots=b=>[b,...b.variants||[]].flatMap(t=>t.slots)
  const kits=x.sku?[x.sku]:source.boxes.filter(b=>b.status!=='preview'&&slots(b).some(s=>s.units.includes(unit))).map(b=>b.id)
  const found=new Map()
  const alias=Object.fromEntries(Object.entries(g.edition===10?catalog40.aliases||{}:{}).map(([a,b])=>[b,a]))
  for(const id of kits){
   const b=kitIndex.get(g.k)?.get(id)
   if(!b||b.status==='preview')continue
   for(const slot of slots(b))for(const k of slot.units){
    const u=alias[k]||k
    if(cards[u]&&!cards[u].kind&&!found.has(u))found.set(u,b)
   }
  }
  return found
 }
 function associate(x){
  const opts=games.filter(g=>g.k!==x.g.k).flatMap(g=>g.army10?[11,10].map(edition=>({...g,edition})):[{...g,edition:g.k==='40k'?11:0}])
  if(!opts.length){el('[data-wk-message]').textContent='需要载入其他游戏的单位目录才能关联。';return}
  const d=bench.modal('跨游戏关联')
  const links=x.c.links.slice(),total=x.c.total
  d.innerHTML=`<form><header><div><small>${esc(x.g.n)} · ${total} 个实物${x.sku?' · '+esc(x.sku):''}</small>
   <h2>${esc(x.item.name)}</h2></div><button type="button" data-cancel class="act6">取消</button></header>
   <section><h3>跨游戏关联</h3>
   <p class="hint6">同一实物可以用于不同游戏。每套规则分别分配数量，原收藏只计一次。请确认目标单位、底座和默认装备。</p>
   ${['old','shelf'].includes(x.r.stockMode)||x.c.state!=='home'?'<p class="warn6">本批暂不参与建军，可先记录关联。</p>':''}
   <div data-linked></div>
   <div class="wk-pair"><label>目标游戏<select data-dest>${opts.map((g,i)=>`<option value="${i}">${bench.gameName({game:g.k,edition:g.edition})}</option>`).join('')}</select></label>
    <label>筛选单位<input type="search" data-match placeholder="中英文名或派系"></label></div>
   <p class="hint6" data-evidence></p><label>目标单位<select data-card></select></label>
   <div data-show-card></div><div data-allocation></div></section>
   <footer><span role="alert"></span><button class="act6" type="button" data-allocate-add>加入关联</button><button class="act6 solid6" type="submit" disabled>保存关联</button></footer></form>`
  const get=s=>d.querySelector(s),dest=get('[data-dest]'),search=get('[data-match]'),select=get('[data-card]'),warn=get('[role=alert]')
  const used=g=>links.filter(l=>l.game===g.k&&l.edition===g.edition).reduce((s,l)=>s+l.n,0)
  const library=g=>g.edition===10?catalog40.cards10:kitCatalogs.get(g.k).cards
  const matches=opts.map(g=>candidates(x,g,library(g)))
  const save=get('[type=submit]'),add=get('[data-allocate-add]')
  function changed(){
   save.disabled=JSON.stringify(links)===JSON.stringify(x.c.links)
   warn.textContent=save.disabled?'':'已选 '+links.length+' 项'
  }
  dest.value=String(Math.max(0,matches.findIndex(m=>m.size)))
  function connectionRows(){
   get('[data-linked]').innerHTML=links.map((l,i)=>`<div class="wk-allocation"><span>${bench.gameName(l)} · ${esc(l.name)} × ${l.n}</span>
    <label><input type="checkbox" data-ok="${i}" ${l.ok?'checked':''}> 已核对，可供建军</label>
    <button type="button" data-remove-link="${i}" class="act6">移除</button></div>`).join('')
   for(const b of d.querySelectorAll('[data-remove-link]'))b.onclick=()=>{links.splice(+b.dataset.removeLink,1);connectionRows();profile()}
   for(const b of d.querySelectorAll('[data-ok]'))b.onchange=()=>{links[b.dataset.ok]={...links[b.dataset.ok],ok:b.checked};changed()}
   changed()
  }
  function options(){
   const g=opts[dest.value],suggestions=matches[dest.value],cards=library(g)
   const ws=search.value.toLowerCase().trim().split(/\s+/)
   const list=Object.entries(cards).filter(([k,u])=>!u.kind&&ws.every(w=>[u.n,u.en,u.f,k].join(' ').toLowerCase().includes(w))).sort(([a],[b])=>Number(suggestions.has(b))-Number(suggestions.has(a)))
   select.innerHTML='<option value="">选择单位</option>'+list.map(([k,u])=>`<option value="${esc(k)}">${suggestions.has(k)?'同货号 · ':''}${esc(u.n)} · ${esc(u.f)}</option>`).join('')
   get('[data-evidence]').textContent=suggestions.size?`${x.sku?'购入盒装':'收录该模型的盒装'}有 ${suggestions.size} 种同货号候选。合盒内可能有不同兵种，请对照实物。`:'没有同货号候选，可按实际造型手动查找。'
   if(list.length===1||list.length&&suggestions.has(list[0][0]))select.value=list[0][0]
   profile()
  }
  function profile(){
   const g=opts[dest.value],c=library(g)[select.value],b=matches[dest.value].get(select.value)
   const root=get('[data-allocation]'),show=get('[data-show-card]')
   root.innerHTML=show.innerHTML='';add.hidden=true;changed()
   if(!c)return
   const href=g.href+(g.edition===10?'?edition=10':'')+(g.k==='hh'?'#e/'+c.id:'#u/'+encodeURIComponent(select.value))
   const detail=b?`<small>${esc(b.n)} · ${esc(b.id)}</small>`:''
   show.innerHTML=`<p>${detail}<a target="_blank" rel="noopener" class="more" href="${esc(href)}">核对单位卡 · ${esc(c.en)} ↗</a></p>`
   const left=total-used(g),sizes=g.k==='kt'?c.loadouts:g.k==='40k'||g.k==='aos'?c.sizes:null
   if(!left){root.innerHTML='<p class="hint6">该游戏及版次的数量已全部分配，可移除已有项重新分配。</p>';return}
   add.hidden=false
   root.innerHTML=`<div class="wk-pair"><label>数量 · 还可关联 ${left} 个<input data-allocate type="number" min="1" max="${left}" step="1" inputmode="numeric" value="${g.k==='kt'?1:left}"></label>
    ${sizes?.length?`<label>${g.k==='kt'?'武器':'整队规格'}<select data-fit>${sizes.map(([s,n])=>`<option value="${esc(s)}">${g.k==='kt'?esc(n):n+' 个模型'} </option>`).join('')}</select></label>`:`<span>默认配置 · 每队 ${c.sizes[0][1]} 个</span>`}</div>
    ${c.stockOnly?'<p class="warn6">该卡仅供收藏，不能用于补齐。</p>':''}
    <p class="hint6">加入后逐项核对，再统一保存。未核对的关联只作参考。</p>`
   add.onclick=()=>{
    const n=get('[data-allocate]').valueAsNumber
    if(!Number.isInteger(n)||n<1||n>left){warn.textContent='请核对本次关联数量。';return}
    const fit=get('[data-fit]'),size=fit?.value||''
    const name=c.n+(fit?' · '+fit.selectedOptions[0].text.trim():'')
    const found=links.findIndex(l=>l.game===g.k&&l.edition===g.edition&&l.unit===select.value&&l.size===size)
    const item={game:g.k,edition:g.edition,unit:select.value,size,name,n,ok:false}
    if(found>=0)links[found]={...item,n:n+links[found].n}
    else links.push(item)
    connectionRows();profile()
    get('[data-linked]').lastElementChild?.scrollIntoView({block:'nearest'})
   }
  }
  dest.onchange=()=>{search.value='';options()}
  search.oninput=options;select.onchange=profile
  get('[data-cancel]').onclick=()=>d.close()
  get('form').onsubmit=e=>{
   e.preventDefault()
   try{update(x,{...x.c,links});d.close()}catch(error){warn.textContent=error.message}
  }
  connectionRows();options();d.showModal()
 }
}
