// The catalog contains verified physical counts. Card price bands describe playable squads.
const catalog40=JOURNALS.boxes40
// The game is part of a receipt's identity. A shared barcode never writes to two games.
const kitCatalogs=new Map(Object.entries({...JOURNALS.catalogs,...catalog40&&{'40k':catalog40}}))
const kitIndex=new Map([...kitCatalogs].map(([game,c])=>[game,new Map(c.boxes.map(b=>[b.id,b]))]))
const kitGame=key=>GAMES.find(g=>g.k===key)
const kitLabel=key=>key==='40k'?'40K':kitGame(key)?.n
function boxById40(id,build=0,game='40k'){
 const box=kitIndex.get(game)?.get(id)
 if(build===0)return box
 const variant=box?.variants?.[build-1]
 if(Number.isInteger(build)&&variant)return {...box,slots:variant.slots,build}
}
function kitOf40(p){
 const k=p?.kit40,catalog=kitCatalogs.get(p?.game??'40k')
 if(!k||!catalog)return
 if(k.id!=='custom')return boxById40(k.id,k.build,p.game)
 if(!k.choices.every(u=>catalog.cards[u]?.sizes))return
 const source=boxById40(k.source,0,p.game)
 return {id:'custom',n:p.name,...source&&{source:source.id,codes:source.codes,en:source.en},slots:k.choices.map((u,i)=>({models:k.models[i],units:[u]}))}
}
function validKit40(p){
 const k=p.kit40
 if(k===undefined)return true
 if(!k||!['40k','hh','aos','tow','kt'].includes(p.game)||p.unit!=='盒'||typeof k.id!=='string'||!k.id||!Array.isArray(k.choices)||!k.choices.length||!k.choices.every(v=>typeof v==='string'&&v.length>0))return false
 if(k.weapons!==undefined&&(p.game!=='kt'||!Array.isArray(k.weapons)||k.weapons.length!==k.choices.length||
  !k.weapons.every((s,i)=>typeof s==='string'&&(!s||kitCatalogs.get('kt')?.cards[k.choices[i]]?.loadouts?.some(v=>v[0]===s)))))return false
 if(k.stockMode!==undefined&&!['old','checked','shelf'].includes(k.stockMode))return false
 if(k.source!==undefined&&(k.id!=='custom'||typeof k.source!=='string'||!k.source||k.source.length>140))return false
 if(k.id==='custom')return Array.isArray(k.models)&&k.models.length===k.choices.length&&
  k.models.every(n=>Number.isInteger(n)&&n>=1&&n<=9999)&&new Set(k.choices).size===k.choices.length
 const box=boxById40(k.id,k.build,p.game)
 return !kitIndex.get(p.game)?.has(k.id)||!!box&&box.slots.length===k.choices.length&&box.slots.every((s,i)=>s.units.includes(k.choices[i]))
}
function boxGear(card,mount,armament){
 if(!mount&&!armament)return card.gear
 const gear={...card.gear}
 for(const [prefix,choice] of [['m:',mount],['e:',armament]])if(choice){
  for(const k of Object.keys(gear))if(k.startsWith(prefix))delete gear[k]
  gear[prefix+choice]=1
 }
 return gear
}
// A corrected single-unit pack can have older receipts. Match the saved link before
// reconstructing a lot. A manual count or a different unit is never an old pack.
function receiptBox40(p,box=kitOf40(p)){
 if(!box?.previousModels||p.links?.length!==1)return box
 const [link]=p.links,[slot]=box.slots
 if(link.key!==p.game+'/'+slot.units[0]||link.models!==box.previousModels*p.qty)return box
 return {...box,n:p.name,slots:[{...slot,models:box.previousModels}]}
}
function kitRows40(p,box=receiptBox40(p)){
 const {choices,weapons}=p.kit40,game=p.game??'40k'
 const cards=kitCatalogs.get(game)?.cards
 if(!box||!choices.length||choices.length!==box.slots.length||!Number.isInteger(p.qty)||p.qty<1||p.qty>9999)return
 const rows=[],groups40=[]
 for(const [i,slot] of box.slots.entries()){
  const u=choices[i],c=cards[u]
  if(!slot.units.includes(u)||!c)return
  if(game==='hh'&&slot.fitted){
   rows.push({u,s:slot.fitted,n:p.qty,note:'',lot40:p.id})
   continue
  }
  if(c.kind){
   rows.push({u,s:c.kind,loose:true,n:(slot.pieces||slot.models)*p.qty,g:{},note:'',lot40:p.id})
   continue
  }
  // A single optional leader can stay with the rest of its squad instead.
  const prev=groups40.at(-1)
  if(slot.join&&prev?.u===u)prev.models+=slot.models
  else groups40.push({u,models:slot.models,physical:slot.physical,mount:slot.mount,armament:slot.armament,weapon:weapons?.[i]||u===slot.units[0]&&slot.weapon})
 }
 for(const {u,models,physical,mount,armament,weapon} of groups40){
  if(!Number.isInteger(models)||models<1||models>9999)return
  const card=cards[u],sizes=card.sizes.slice().sort((a,b)=>b[1]-a[1])
  const gear=boxGear(card,mount,armament)
  const note=physical?'实物为'+physical:''
  // Preserve separate squads in the box, even when both slots share a datasheet.
  const add=(s,n,loose=false)=>{
   const row=rows.find(r=>r.u===u&&r.s===s&&r.note===note&&!!r.loose===loose&&(loose||sameGear(r.g,gear)))
   if(row)row.n+=n
   else rows.push({u,s,n,g:{...!loose&&gear},note,lot40:p.id,...loose&&{loose:true}})
  }
  if(game==='kt'){
   if(weapon&&!card.loadouts?.some(l=>l[0]===weapon))return
   add(weapon||sizes[0][0],models*p.qty)
   continue
  }
  if(card.ranks){
   const [max,each]=card.ranks,min=+sizes[0][0]
   let left=Math.floor(models/each)
   // Spread models over whole regiments when one would exceed the upper limit.
   const count=Math.min(Math.ceil(left/max),Math.floor(left/min))
   for(let i=count;i;i--){
    const n=Math.min(max,Math.floor(left/i))
    add(String(n),p.qty);left-=n
   }
   if(left||models%each)add(String(min),(left*each+models%each)*p.qty,true)
   continue
  }
  // Prefer an exact assembly (e.g. 2 + 2 over 3 plus a lone model).
  const groups=[{count:0}]
  for(let n=1;n<=models;n++)for(const size of sizes){
   const prev=groups[n-size[1]]
   if(prev&&(!groups[n]||prev.count+1<groups[n].count))groups[n]={count:prev.count+1,size}
  }
  const used=groups.length-1
  for(let left=used;left;){
   const [s,count]=groups[left].size
   add(s,p.qty)
   left-=count
  }
  if(models>used)add(sizes.at(-1)[0],(models-used)*p.qty,true)
 }
 if(!rows.every(r=>r.n<=9999))return null
 // Keep the packaging decision on the lot, not on a unit shared with other purchases.
 if(p.kit40.stockMode)for(const row of rows)row.stockMode=p.kit40.stockMode
 if(game==='hh')return rows.map(r=>{
  const card=cards[r.u]
  const mode=r.stockMode?{stockMode:r.stockMode}:{}
  if(card.kind)return {...mode,id:r.u,fac:'@',n:r.n,adj:0,count:{},note:'',prime:'',extra:'',s:r.s,lot40:p.id,loose:true}
  const size=card.sizes.find(x=>x[0]===r.s)
  return {...mode,id:card.id,fac:card.side,n:r.n,adj:0,count:{...!r.loose&&size[3]},note:r.note,prime:'',extra:'',lot40:p.id,...r.loose&&{loose:true}}
 })
 return rows
}
const blockedLot40=(r,c)=>!!c.stockOnly||r.stockMode==='old'||r.stockMode==='shelf'
const lotNote40=(r,c)=>[c.stockLabel,r.stockMode==='checked'?'旧盒已核对':r.stockMode==='old'?'旧盒待核对':'',blockedLot40(r,c)?'仅收藏':''].filter(Boolean).join(' · ')
const kind40={part:'配件',box:'待清点',display:'展示模型'}
const extras40=v=>[v.held&&'仅收藏 '+num(v.held)+' 个',v.part&&num(v.part)+' 件配件',v.box&&num(v.box)+' 盒待清点'].filter(Boolean)
function stock40(rows){
 const groups=new Map(),items=[]
 const sum={n:0,squads:0,pts:0}
 const display=x=>[num(x.pts)+' 分',num(x.squads)+' 支',num(x.n)+' 个模型',...extras40(x)].join('　·　')
 for(const r of rows){
  const u=(r.stockEdition===10?catalog40.cards10:catalog40.cards)?.[r.u],size=u?.sizes?.find(x=>x[0]===r.s)
  if(!(size||u?.kind&&r.loose&&u.kind===r.s)||!Number.isInteger(r.n)||r.n<1||!r.g)throw Error('库存中有无法识别的配置，请先打开 40K 收藏核对。')
  if(!groups.has(u.f))groups.set(u.f,{n:0,squads:0,pts:0})
  if(u.kind){
   const key=u.kind==='display'?'n':u.kind
   for(const v of [sum,groups.get(u.f)]){
    v[key]=(v[key]||0)+r.n
    if(key==='n')v.held=(v.held||0)+r.n
   }
   items.push({card:r.u,name:u.n,fac:u.f,models:key==='n'?r.n:0,pts:0,detail:kind40[u.kind]+' × '+r.n})
   continue
  }
  const [flat,each]=u.base||[0,0],fee=Object.entries(r.g).reduce((s,[k,n])=>s+n*(u.fees?.[k]||0),0)
  const models=r.loose?r.n:size[1]*r.n
  const held=blockedLot40(r,u)
  const squads=r.loose||held?0:r.n,pts=(size[2]+flat+each*size[1]+fee)*squads
  if(!Number.isFinite(pts))throw Error('无法计算收藏分数，请先打开 40K 收藏核对。')
  for(const v of [sum,groups.get(u.f)]){v.n+=models;v.pts+=pts;v.squads+=squads;if(held)v.held=(v.held||0)+models}
  const detail=[lotNote40(r,u),models+' 个模型',r.loose?'散模':r.n>1?`${size[1]} 人 × ${r.n}`:'',r.note].filter(Boolean).join(' · ')
  items.push({card:r.u,name:u.n,fac:u.f,models,detail,pts})
 }
 return {items,t:display(sum),n:sum.n,f:Array.from(groups,([f,v])=>[f,display(v)]),extra:extras40(sum)}
}
function kitSummary40(p){
 const totals={},box=kitOf40(p)
 for(const s of box?.slots||[])if(s.pieces){
  const kind=kitCatalogs.get(p.game).cards[s.units[0]].kind
  totals[kind]=(totals[kind]||0)+s.pieces*p.qty
 }
 const use=p.kit40.stockMode
 const update=receiptBox40(p,box)!==box?'每盒数量有更正，可在「编辑」中核对':''
 return [use==='old'?'旧盒待核对 · 仅收藏':use==='checked'?'旧盒已核对':use==='shelf'?'仅收藏':box?.status==='old'?'旧包装 · 沿用原记录':'',update,...extras40(totals)].filter(Boolean).join(' · ')
}
const sameGear=(a={},b={})=>Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>a[k]===b[k])
function sameLotRow(r,x,game){
 if(r.stockMode!==x.stockMode||r.n!==x.n||!!r.loose!==!!x.loose||(r.note||'')!==x.note||r.mix||Object.keys(r.pins||{}).length)return false
 if(game==='hh')return r.id===x.id&&r.s===x.s&&r.fac===x.fac&&sameGear(r.count,x.count)&&!r.adj&&!r.prime&&!r.extra&&!r.cult&&!r.heterodox
 return r.u===x.u&&r.s===x.s&&sameGear(r.g,x.g)
}
// Reuse the game's own summary for edited rows. Only freshly assembled rows have default gear.
function kitStock(rows,game,prior=new Map()){
 if(game==='40k')return stock40(rows)
 const {cards}=kitCatalogs.get(game),items=[],groups=new Map()
 const ids=game==='hh'?new Map(Object.entries(cards).map(([k,c])=>[c.id??k,c])):null
 const init=()=>({n:0,squads:0,pts:0}),sum=init()
 const display=x=>[game!=='kt'&&Number.isFinite(x.pts)&&num(x.pts)+' 分',game!=='kt'&&num(x.squads)+' 支',num(x.n)+' 个模型',...extras40(x)].filter(Boolean).join('　·　')
 for(const r of rows){
  const c=ids?ids.get(r.id):cards[r.u],old=prior.get(r)
  if(!c||!Number.isInteger(r.n)||r.n<1||r.n>9999)throw Error('原收藏中有无法识别的记录，请先打开对应游戏核对。')
  const key=c.card||r.u||r.id
  let item
  if(c.kind&&r.loose&&r.s===c.kind){
   item={card:key,name:c.n,fac:c.f,models:c.kind==='display'?r.n:0,pts:0,detail:kind40[c.kind]+' × '+r.n}
  }else if(old?.card===key&&Number.isInteger(old.models))item=old
  else{
   const size=ids?c.sizes.find(s=>sameGear(s[3],r.count)):c.sizes.find(s=>s[0]===r.s)
   const rank=c.ranks&&Number.isInteger(+r.s)&&+r.s>=1&&+r.s<=999
   const weapon=c.loadouts?.find(w=>w[0]===r.s)
   const mount=c.mounts&&Object.keys(c.mounts).find(k=>r.g?.['m:'+k])
   const ride=mount&&c.mounts[mount]
   const arm=c.armaments&&Object.keys(c.armaments).find(k=>r.g?.['e:'+k])
   const kit=arm&&c.armaments[arm]
   if(!r.loose&&(!size&&!rank&&!weapon||!ids&&!sameGear(r.g,boxGear(c,mount,arm))))throw Error('请先打开'+kitLabel(game)+'收藏更新已换装模型的摘要，再登记入库。')
   const count=rank?+r.s*c.ranks[1]:size?.[1]||1
   const models=r.loose?r.n:r.n*count,pts=r.loose?0:r.n*((rank?c.ranks[2]+c.ranks[3]*r.s:size?.[2]||0)+(ride?.[1]||0)+count*(kit?.[1]||0))
   item={card:key,name:c.n,fac:c.f,models,pts,detail:[models+' 个模型',r.loose?'散模':weapon?.[1]||ride?.[0],kit?.[0],r.note].filter(Boolean).join(' · ')}
  }
  const held=c.kind==='display'||!c.kind&&blockedLot40(r,c)
  if(held)item={...item,pts:0}
  if(!c.kind&&!(old?.card===key&&Number.isInteger(old.models))&&lotNote40(r,c))item.detail=lotNote40(r,c)+' · '+item.detail
  if(!groups.has(item.fac))groups.set(item.fac,init())
  for(const v of [sum,groups.get(item.fac)]){
   if(c.kind==='part'||c.kind==='box')v[c.kind]=(v[c.kind]||0)+r.n
   if(held)v.held=(v.held||0)+item.models
   v.n+=item.models;v.squads+=r.loose||held?0:r.n;v.pts+=item.pts??NaN
  }
  items.push(item)
 }
 return {items,t:display(sum),n:sum.n,f:Array.from(groups,([f,v])=>[f,display(v)]),extra:extras40(sum)}
}
function kitLinks40(rows,game='40k'){
 const links=new Map()
 for(const x of kitStock(rows,game).items){
  if(!x.models)continue
  const key=game+'/'+x.card
  if(links.has(key)){
   const prev=links.get(key)
   prev.models+=x.models;prev.detail+='；'+x.detail
  }else links.set(key,{game,key,name:x.name,fac:x.fac,models:x.models,detail:x.detail})
 }
 return [...links.values()]
}
// Only roll back a lot that still matches its original assembly. A receipt alone is not proof
// of ownership, in particular after importing the two independent backups in either order.
function changeKit40(initial,old,next,stage){
 const game=(old||next).game,g=kitGame(game),label=kitLabel(game)
 if(old&&next&&old.game!==next.game)throw Error('已有入库记录不能切换游戏。')
 if(initial!==localStorage.getItem(g.own))throw Error(label+' 收藏已在另一个页面更改，请刷新后重试。')
 const rows=JSON.parse(initial||'[]'),lot=(old||next).id
 if(!Array.isArray(rows))throw Error('无法读取原有 '+label+' 收藏，未写入。')
 const current=rows.filter(r=>r.lot40===lot)
 if(old){
  const original=kitRows40(old)
  if(!original||original.length!==current.length||!original.every(x=>current.some(r=>sameLotRow(r,x,game))))
   throw Error('这批模型已拆分、换装或移出收藏。为保留改动，请在 '+label+' 收藏里调整数量；购买记录仍可改价或单独删除。')
 }else if(current.length)throw Error('这笔购买已入库，请刷新后检查。')
 const add=next?kitRows40(next):[]
 if(!add)throw Error('盒装版本、拼装选择或数量无法确认。')
 const keep=rows.filter(r=>r.lot40!==lot),after=[...keep,...add]
 const brief=read(g.mine)
 if(!brief&&[g.army,g.army10].some(k=>k&&read(k)?.lists?.some(l=>l.fac||rowsOf(l).length)))throw Error('请先打开 '+label+' 军表更新摘要，再登记入库。')
 const prior=brief?.own?.items,previous=new Map(rows.map((r,i)=>[r,prior?.[i]]))
 const summary={...(brief||{list:game==='kt'?'名单':'军表',lists:[]}),own:kitStock(after,game,previous)}
 // A quantity correction can retain the progress of an unchanged build.
 // A different build or an ambiguous reduction needs a manual stock edit.
 for(const r of current)if(r.craft){
  const {craft:c}=bench.fields(r)
  const i=add.findIndex(x=>!x.craft&&sameLotRow({...r,n:x.n},x,game))
  const total=i<0?0:summary.own.items[keep.length+i].models
  if(bench.held(r)&&total!==c.total)throw Error(bench.holdTip)
  if(!next&&c.state==='home'&&!c.links.length&&!c.place)continue
  if(!total)throw Error('这批实物已有制作进度、收纳记录或跨游戏关联。请先在收藏中核对，购买记录仍可改价或单独删除。')
  const copy={...c,total,stages:c.stages.map(n=>n===c.total?Math.min(n,total):n)}
  if(!bench.valid(copy))throw Error('更正后数量不足以保留已登记的制作进度或跨游戏关联，请先到收藏核对。')
  add[i].craft=copy
 }
 if(!old&&/^[0-4]$/.test(stage))add.forEach((r,i)=>{
  const n=summary.own.items[keep.length+i].models
  if(n){r.craft=bench.fresh(n);r.craft.stages[+stage]=n}
 })
 // Keep the full equipment descriptions produced by the game for untouched models.
 if(prior?.length===rows.length){
  let i=0
  rows.forEach((r,j)=>{
   if(r.lot40===lot)return
   const item=summary.own.items[i++],oldItem=prior[j]
   if(oldItem?.card===item.card&&oldItem.models===item.models&&oldItem.detail)item.detail=oldItem.detail
  })
 }
 return [[g.own,JSON.stringify(after)],[g.mine,JSON.stringify(summary)]]
}

// Only the catalog supplies image paths. Receipts keep their original, image-free format.
function kitPhoto40(game,box,old=false,choices=[]){
 if(!box)return
 const catalog=kitCatalogs.get(game),item=box.source?boxById40(box.source,0,game):box
 const photo=item?.photo
 if(photo?.kind==='ref')return {kind:'ref',file:photo.file,label:'模型参考',detail:photo.subject,source:photo.source}
 // A reissue can share a manifest with a retired box. Prefer a unit to the wrong cover.
 const oldPhoto=item?.oldCodes?.includes(photo?.sku)
 const other=photo&&item.hasOld&&item.status!=='old'&&!!oldPhoto!==!!old
 if(photo&&!other){
  return {kind:photo.kind,file:photo.file,label:photo.kind==='cover'?'包装图':'商品图',detail:photo.sku,source:photo.source,caption:photo.caption}
 }
 const unit=!item?.mapping&&box.slots.map((s,i)=>!s.physical&&s.models&&catalog.cards[choices[i]||s.units[0]]).find(c=>c?.photo)
 if(unit)return {kind:'ref',file:unit.photo,label:'模型参考',detail:unit.n}
 if(other)return {kind:'ref',file:photo.file,label:oldPhoto?'旧版参考':'新版参考',detail:photo.sku,source:photo.source}
}
function kitPicture40(game,box,old,choices){
 const p=kitPhoto40(game,box,old,choices)
 return p?kitThumbnail40(p.file,box.n||p.detail,p.label,p.detail,p.source,p.caption):''
}
function kitPhotoNote40(game,box,old,choices){
 if(box.photo?.kind==='ref')return box.photo.subject
 return box.photo?.caption&&kitPhoto40(game,box,old,choices)?.caption
}
function kitThumbnail40(file,name,label,detail,source='',caption=''){
 const title=label+' · '+name
 return `<button type="button" class="kit40-photo" aria-haspopup="dialog" aria-label="放大${esc(title)}"
  data-label="${esc(label)}" data-detail="${esc(detail)}" data-source="${esc(source)}"${caption?` data-caption="${esc(caption)}"`:''}>
  <img src="media/${esc(file)}" loading="lazy" decoding="async" alt="${esc(name)}">
  ${label.endsWith('参考')?'<span>'+label+'</span>':label==='套件合照'?'<span>合照</span>':''}
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M6 10h8m-4-4v8"/></svg></button>`
}
function kitViewer40(root){
 root.addEventListener('error',event=>{
  const button=event.target.closest?.('.kit40-photo')
  if(button&&!button.hidden){
   button.hidden=true
   button.insertAdjacentHTML('afterend','<span class="kit40-missing">图片不可用</span>')
  }
 },true)
 root.addEventListener('click',event=>{
  const button=event.target.closest('.kit40-photo')
  if(!button)return
  const d=document.createElement('dialog'),row=button.closest('.kit40-result')
  const group=row?[...row.parentElement.querySelectorAll('.kit40-photo:not([hidden])')]:[button]
  let pos=group.indexOf(button)
  d.className='kit40-view'
  d.setAttribute('aria-labelledby','kit40-view-title')
  d.innerHTML=`<header><div aria-live="polite"><small></small><h2 id="kit40-view-title"></h2></div>
   <button type="button" class="act6" autofocus data-close>关闭</button></header>
   <img alt=""><p hidden>图片不可用，请核对下方清单。</p><footer><div class="kit40-caption"></div><div class="buy-actions">
   ${group.length>1?'<button class="act6" type="button" data-prev>上一张</button><button class="act6" type="button" data-next>下一张</button>':''}
   ${row?'<button class="act6 solid6" type="button" data-select>选这款</button>':''}</div></footer>`
  const image=d.querySelector('img'),notice=d.querySelector('p')
  image.onerror=()=>{image.hidden=true;notice.hidden=false}
  function display(){
   const target=group[pos],img=target.querySelector('img'),{label,detail,source}=target.dataset
   const pick=target.parentElement.querySelector('[data-kit]')
   const code=pick?.dataset.code
   d.querySelector('header small').textContent=label+' · '+(source&&label!=='模型参考'?'货号 ':'')+detail+
    (code&&code!==detail?' · 目录编号 '+code:'')
   d.querySelector('h2').textContent=img.alt
   image.hidden=false;notice.hidden=true
   image.alt=img.alt
   image.src=img.getAttribute('src')
   const contents=pick?.querySelector('.kit40-contents')?.textContent
   d.querySelector('.kit40-caption').innerHTML=(target.dataset.caption?esc(target.dataset.caption)+'<br>':'')+
    (contents?esc(contents)+' ':'')+
    (source?`<a class="more" href="${esc(source)}" target="_blank" rel="noopener noreferrer">图片来源 ↗</a>`:'')
   if(group.length>1){
    d.querySelector('[data-prev]').disabled=pos===0
    d.querySelector('[data-next]').disabled=pos===group.length-1
   }
   if(pick)d.querySelector('[data-select]').onclick=()=>{d.close();pick.click()}
  }
  function move(delta){
   if(group[pos+delta]){pos+=delta;display()}
  }
  d.onclick=e=>{
   if(e.target===d||e.target.hasAttribute('data-close'))d.close()
   if(e.target.hasAttribute('data-prev'))move(-1)
   if(e.target.hasAttribute('data-next'))move(1)
  }
  d.onkeydown=e=>{
   if(e.key==='ArrowLeft')move(-1)
   if(e.key==='ArrowRight')move(1)
  }
  d.onclose=()=>d.remove()
  root.append(d);display();d.showModal()
 })
}

// Series are labels printed in the catalog, independent of a kit's game rules or suitability for play.
const kitSeries40=[
 ['战斗巡逻队',/^战斗巡逻队|\bcombat patrol\b/i],['跳帮巡逻队',/^跳帮巡逻队|\bboarding patrol\b/i],
 ['战斗部队',/^战斗部队|\bbattleforce\b/i],['先锋军',/^先锋军|\bspearhead:/i],
 ['入门与起始套装',/入门套装|起始套装|核心套装|首发盒|starter (set|box)|introductory set|start collecting|getting started/i],
 ['军团通用',/^军团通用/],['营团',/^营团|\bbattalion\b/i],['战区',/^战区|\bkill ?zone\b/i],
 ['杀戮小队',/^杀戮小队|\bkill team\b/i],['暗影战争',/^暗影战争|\bshadow war:/i],
 ['战吼',/^战吼|\bwarcry\b/i],['地下世界',/^地下世界|\b(underworlds|whu)\b/i],
 ['地形与场景',/^(地形|场景)|\b(terrain|battlezone|realm of battle)\b/i]
]
// Keep faction, series and loadout in the comparison key. Only remove a trailing edition label.
function kitFamily40(title){
 return title.replace(/[（(](?:(?:19|20)\d\d(?:\s+[^）)]+)?|旧版|新版|旧款|新款|旧装|新装|早期版)[)）]$/,'').trim()
}
function kitChooser40(form,old,copy,logs,planning){
 const game=form.elements.game.value,catalog=kitCatalogs.get(game),index=kitIndex.get(game)
 const panel=form.querySelector('.kit40'),e=form.elements,search=panel.querySelector('[type=search]')
 const results=panel.querySelector('.kit40-results'),preview=panel.querySelector('.kit40-preview')
 const submit=form.querySelector('[type=submit]'),cards=catalog.cards
 const norm=s=>s.toLowerCase().normalize('NFKD').replace(/\p{M}|[\s'’·:：()（）,，-]/gu,'')
 const filters=panel.querySelector('[data-kit-type]'),faction=panel.querySelector('[data-kit-fac]')
 const bar=panel.querySelector('.kit40-bar'),views=bar.querySelector('[role=group]')
 const quick=panel.querySelector('.kit40-quick'),extra=panel.querySelector('.kit40-extra'),active=panel.querySelector('.kit40-active')
 const refine=quick.querySelector('[data-refine]'),reset=bar.querySelector('[data-kit-reset]')
 const primary=quick.querySelector('[data-series]'),covers=quick.querySelector('[data-covers]')
 const field=key=>extra.querySelector('[data-'+key+'-filter]')
 const series=field('series'),pictures=field('image'),purchased=field('bought'),size=field('size')
 const builds=field('build'),years=field('year'),order=extra.querySelector('[data-order]'),apply=extra.querySelector('[data-apply-kit]')
 const bought=new Map()
 for(const p of logs){
  if(p.game!==game||!p.kit40)continue
  const id=p.kit40.source||p.kit40.id
  if(id!=='custom')bought.set(id,(bought.get(id)||0)+p.qty)
 }
 let gallery=true,lastPick,age=''
 function layout(){
  const available=results.childElementCount>1&&!!results.querySelector('.kit40-photo:not([hidden])')
  views.hidden=!available
  results.classList.toggle('kit40-gallery',available&&gallery)
  for(const el of views.children)el.setAttribute('aria-pressed',String((el.dataset.view==='grid')===gallery))
 }
 for(const el of views.children)el.onclick=()=>{
  const first=[...results.querySelectorAll('.kit40-result')].find(r=>r.offsetTop+r.offsetHeight>results.scrollTop)
  gallery=el.dataset.view==='grid';layout()
  if(first)results.scrollTop=first.offsetTop
 }
 const entries=[],codes=new Map(),allFac=new Set(),families=new Map()
 const models=Object.entries(cards).filter(([,u])=>!u.kind).map(([k,u])=>{
  allFac.add(u.f)
  return {k,u,q:norm([u.n,u.en,u.f,u.sub,u.stockLabel].join(' '))}
 })
 for(const box of catalog.boxes){
  const slots=[box,...box.variants||[]].flatMap(b=>b.slots)
  const units=slots.flatMap(s=>s.units.map(k=>cards[k]))
  const hints=(box.hintCards||[]).map(k=>cards[k])
  const fac=new Set([...units,...hints].map(u=>u.f))
  for(const name of fac)allFac.add(name)
  const q=norm([box.n,box.en,box.alias,...box.codes||[],...slots.flatMap(s=>[s.physical,s.armament,s.armament&&cards[s.units[0]].armaments[s.armament][0]]),
   ...[...units,...hints].flatMap(u=>[u.n,u.en,u.f,u.sub,u.stockLabel])].filter(Boolean).join(' '))
  // Use reviewed contents for new purchases. Receipts without a build index
  // still refer to the original slots, including an unopened box.
  const initial=box.preferredBuild?boxById40(box.id,box.preferredBuild,game):box
  const sealed=initial.slots.every(s=>cards[s.units[0]].kind==='box')
  const type=sealed?'box':units.some(u=>!u.kind)?'kit':units.some(u=>u.kind==='display')?'display':units[0].kind
  const name=box.n+' '+box.en,count=initial.slots.reduce((n,s)=>n+s.models,0)
  const entry={box:initial,fac,q,title:norm(box.n+box.en),type,count,
   series:kitSeries40.filter(([,pattern])=>pattern.test(name)).map(([label])=>label),
   year:name.match(/\b(?:19|20)\d\d\b/)?.[0],bought:bought.get(box.id),
   choice:slots.some(s=>new Set(s.units.map(k=>cards[k].en)).size>1),
   subjects:[box.n.replace(/^战斗(?:巡逻队|部队) · /,''),box.en.replace(/^combat patrol:\s*/i,'')].map(norm)}
  const family=kitFamily40(box.n)
  if(!families.has(family))families.set(family,[])
  families.get(family).push(entry)
  entry.family=family
  for(const code of box.codes||[])codes.set(code.toUpperCase(),entry)
  entries.push(entry)
 }
 const types=new Set(entries.flatMap(x=>[x.type,x.box.status||'now']))
 if(entries.some(x=>x.box.hasOld))types.add('old')
 for(const option of [...filters.options])if(option.value&&option.value!=='model'&&!types.has(option.value))option.remove()
 for(const name of [...allFac].sort((a,b)=>a.localeCompare(b,'zh-CN')))faction.add(new Option(name,name))
 const sets=new Set(entries.flatMap(x=>x.series))
 for(const [label] of kitSeries40)if(sets.has(label))series.add(new Option(label,label))
 const values=new Set(entries.map(x=>x.year).filter(Boolean))
 for(const year of [...values].sort().reverse())years.add(new Option(year+' 年',year))
 const favorite={'40k':'战斗巡逻队',hh:'军团通用',aos:'先锋军',kt:'战区',tow:'营团'}[game]
 primary.textContent=favorite
 const hasCover=entries.some(x=>x.box.photo?.kind==='cover')
 series.parentElement.hidden=!sets.size
 years.parentElement.hidden=!values.size
 for(const el of quick.querySelectorAll('[data-age]'))el.hidden=!types.has(el.dataset.age)
 for(const opt of [...builds.options]){
  if(opt.value==='variant'&&!entries.some(x=>x.box.variants?.length)||opt.value==='choice'&&!entries.some(x=>x.choice))opt.remove()
 }
 builds.parentElement.hidden=builds.length===1
 const source=old||copy
 const catalogBox=kitOf40(source),originalBox=old?receiptBox40(old,catalogBox):catalogBox
 const revised=originalBox!==catalogBox,corrected=()=>revised&&box===catalogBox
 let box=originalBox,choices=source?.kit40.choices.slice()||[],weapons=source?.kit40.weapons?.slice()||[]
 let stockMode=source?.kit40.stockMode
 const edition=kitGame(game).edition||kitLabel(game)
 const lookup=()=>{
  const s=search.value.trim().toUpperCase()
  return codes.has(s)?s:/^[\d -]+$/.test(s)?s.replace(/[ -]/g,''):s
 }
 // A filter can find a mixed listing, but only an exact code identifies its older packaging.
 const codeFor=(b,query=lookup())=>{
  if(codes.get(query)?.box===b)return b.codes.find(v=>v.toUpperCase()===query)
  if(b.hasOld)return b.codes.find(v=>!b.oldCodes?.includes(v))||b.codes[0]
  return b.codes?.[0]
 }
 const vintage=(b,query=lookup())=>b.status==='old'||b.oldCodes?.some(v=>v.toUpperCase()===query)
 if(copy){
  e.product.value=box.n
  if(!stockMode&&box?.status==='old')stockMode='old'
 }
 const recipe=()=>box?{id:box.id,choices,...box.build&&{build:box.build},...box.id==='custom'&&{models:box.slots.map(s=>s.models)},
  ...box.source&&{source:box.source},...stockMode&&{stockMode},...weapons.some(Boolean)&&{weapons:choices.map((_,i)=>weapons[i]||'')}}:null
 const plan=()=>box&&box.status!=='preview'&&kitRows40({game,kit40:recipe(),qty:Number(e.qty.value),id:old?.id||'new'},revised?box:undefined)
 const labels={old:'旧包装',preview:'预告'}
 const unitPhoto=u=>u.photo?kitThumbnail40(u.photo,u.n,'模型参考',u.en):
  u.groupPhoto?kitThumbnail40(u.groupPhoto.file,u.n,'套件合照',u.groupPhoto.n+'，含其他模型'):''
 function choose(b,priorWeapons){
  if(b.id!=='custom'&&(!box||b.id!==box.id))stockMode=vintage(b)?'old':undefined
  if(!box&&b.id==='custom')stockMode=undefined
  box=b;choices=box.slots.map(s=>s.units[0]);weapons=priorWeapons?.slice()||[];e.product.value=b.n
  render()
  if(b.id==='custom'){
   const count=preview.querySelector('[data-models]')
   count.focus();count.select()
  }
 }
 function list(){
  const words=search.value.replace(/(?:战斗)?巡逻(?:队|盒)?/g,' 巡逻 ').replace(/战斗部队/g,' 战斗部队 ')
   .split(/\s+/).map(norm).filter(w=>w&&w!=='40k')
  const query=lookup(),exact=codes.get(query),type=filters.value,fac=faction.value
  const wantModel=type==='model',pic=pictures.value,sort=order.value
  const withBox=age||type||series.value||size.value||builds.value||years.value||purchased.value||pic
  const matches=x=>{
   const b=x.box
   if(fac&&!x.fac.has(fac)||!words.every(w=>x.q.includes(w)))return false
   if(age==='old'&&b.status!=='old'&&!b.hasOld||age==='now'&&b.status)return false
   if(type&&type!==age&&!(type===b.status||type===x.type&&b.status!=='preview'))return false
   if(series.value&&!x.series.includes(series.value)||years.value&&years.value!==x.year)return false
   if(purchased.value&&!!x.bought!==(purchased.value==='yes'))return false
   if(builds.value==='variant'&&!b.variants?.length||builds.value==='choice'&&!x.choice)return false
   if(size.value&&(!x.count||([1,5,10,20].find(n=>x.count<=n)||21)!==+size.value))return false
   return true
  }
  let matched=exact?[exact]:wantModel?[]:entries.filter(matches)
  const byCard=!exact&&(wantModel||!withBox&&words.length&&!matched.length)
  if(byCard)for(const {k,u,q} of models){
   if(fac&&u.f!==fac||!words.every(w=>q.includes(w)))continue
   const box={id:'custom',n:u.n,en:u.en,slots:[{models:1,units:[k]}]}
   matched.push({box,subject:u,title:norm(u.n+u.en),subjects:[norm(u.n),norm(u.en)]})
  }
  const photoKind=x=>kitPhoto40(game,x.box,vintage(x.box,query))?.kind||'none'
  if(!exact&&pic)matched=matched.filter(x=>pic==='any'?photoKind(x)!=='none':photoKind(x)===pic)
  const rank=x=>!words.every(w=>x.title.includes(w))?2:
   x.subjects.some(s=>words.some(w=>s.startsWith(w)))?0:1
  if(!exact){
   const priority={cover:0,product:1,ref:2,none:3}
   if(sort==='photo')for(const x of matched)x.priority=priority[photoKind(x)]
   const compare={name:(a,b)=>a.box.n.localeCompare(b.box.n,'zh-CN'),more:(a,b)=>b.count-a.count,
    less:(a,b)=>(a.count||Infinity)-(b.count||Infinity),year:(a,b)=>(b.year||0)-(a.year||0),photo:(a,b)=>a.priority-b.priority}[sort]
   matched.sort((a,b)=>compare?.(a,b)||rank(a)-rank(b)||Number(!!a.box.status)-Number(!!b.box.status))
  }
  showFilters()
  apply.textContent=matched.length?'查看 '+num(matched.length)+(byCard?' 张卡':' 款'):'收起筛选'
  results.scrollTop=0
  results.innerHTML=''
  const summary=bar.querySelector('p'),back=bar.querySelector('[data-compare-back]')
  summary.textContent=byCard&&matched.length?
   `${type?'':'未找到整盒，'}按单位登记散模或改装 · 共 ${matched.length} 张卡，数量按实物填写`:
   matched.length?(exact?'已匹配货号或条码'+(fac||withBox?'，已忽略筛选':''):'共 '+num(matched.length)+' 款'+(reset.hidden?'，请核对版本':'')):
   '没有匹配的商品。请核对筛选条件，也可自填盒内清单。'
  let shown=0
  function more(){
   const batch=matched.slice(shown,shown+30)
   results.insertAdjacentHTML('beforeend',batch.map(({box:b,type,subject,bought,family},i)=>{
    const isOld=vintage(b,query)
    const image=kitPicture40(game,b,isOld)
    const caption=kitPhotoNote40(game,b,isOld)
    const code=codeFor(b,query)
    const start=`<div class="kit40-result">${image}<div class="kit40-offer"><button data-kit="${shown+i}" data-code="${esc(code||'')}" type="button">`
    if(subject)return `${start}<span><b>${esc(subject.n)}</b>
     <small>${esc([subject.f,subject.en,subject.sub,subject.stockLabel].filter(Boolean).join(' · '))}</small></span><strong>填数量</strong></button></div></div>`
    const siblings=families.get(family)
    const compare=back.hidden&&siblings.length>1
    const defaultCards=b.slots.map(s=>cards[s.units[0]])
    const held=defaultCards.filter(c=>c.stockOnly||c.kind==='display')
    const use=type==='kit'&&(held.length===defaultCards.length?'仅收藏':held.length?'部分仅收藏':'')
    const tag=[bought&&'已购 '+num(bought)+' 盒',b.reviewLabel||(b.preferredBuild?'已复核':''),isOld?'旧包装':labels[b.status]||(b.hasOld?'含旧包装':''),kind40[type],use].filter(Boolean).join(' · ')
    const n=b.slots.reduce((sum,s)=>sum+s.models,0),count=n?n+(b.partial?' 个起':' 个'):type==='box'?'整盒':b.slots.reduce((sum,s)=>sum+s.pieces,0)+' 件'
    const title=esc(b.n).replace(/^(.+?) · /,'<span class="kit40-series">$1<span> · </span></span>').replace(/(（\d{4}）)$/,'<span class="kit40-year">$1</span>')
    return `${start}<span><b>${title}</b>${tag?`<em>${esc(tag)}</em>`:''}
     ${compare&&code?`<small class="kit40-number">${esc(code)}</small>`:''}
     ${caption?`<small class="kit40-print">${esc(caption)}</small>`:''}
     <small class="kit40-codes">${esc(b.en)}${code?' · '+esc(code):''}</small>
     <small class="kit40-contents">${b.slots.map(s=>esc(s.physical||cards[s.units[0]].n)+' ×'+(s.pieces||s.models)).join(' · ')}</small></span>
     <strong>${n&&b.status!=='preview'?'入库 ':''}${count}</strong></button>
     ${compare?`<button type="button" data-compare="${shown+i}" aria-label="对比${esc(family)}的 ${siblings.length} 款同名商品">对比同名 ${siblings.length} 款</button>`:''}</div></div>`
   }).join(''))
   shown+=batch.length
   if(shown<matched.length)results.insertAdjacentHTML('beforeend',`<button type="button" data-kit-more>显示更多 · 已显示 ${shown} / ${matched.length}</button>`)
   layout()
  }
  more()
  results.onclick=ev=>{
   if(ev.target.hasAttribute('data-kit-more')){ev.target.remove();more();return}
   const compare=ev.target.closest('[data-compare]')
   if(compare){
    // Keep the loaded pages and original focus target while looking beyond the current filters.
    const previous={rows:[...results.children],matched,shown,gallery,top:results.scrollTop,title:summary.textContent}
    matched=families.get(matched[compare.dataset.compare].family)
    panel.classList.add('kit40-comparing')
    back.hidden=false
    summary.textContent='同名对比 · 全部 '+matched.length+' 款'
    results.replaceChildren();shown=0;more();results.scrollTop=0
    back.focus({preventScroll:true});bar.scrollIntoView({block:'nearest'})
    back.onclick=()=>{
     panel.classList.remove('kit40-comparing')
     back.hidden=true;back.onclick=null
     matched=previous.matched;shown=previous.shown;gallery=previous.gallery
     summary.textContent=previous.title
     results.replaceChildren(...previous.rows);layout();results.scrollTop=previous.top
     compare.focus({preventScroll:true});compare.scrollIntoView({block:'nearest'})
    }
    return
   }
   const b=ev.target.closest('[data-kit]')
   if(!b)return
   lastPick=b
   choose(matched[+b.dataset.kit].box)
   if(box.id!=='custom'){
    preview.querySelector('[data-change-kit]').focus({preventScroll:true})
    preview.querySelector('.kit40-top').scrollIntoView({block:'nearest'})
   }
  }
  search.onkeydown=ev=>{
   if(ev.key!=='Enter')return
   ev.preventDefault()
   if(matched.length===1)results.querySelector('[data-kit]').click()
  }
 }
 function totals(){
  const rows=plan(),target=panel.querySelector('.kit40-total')
  submit.disabled=!rows
  if(!target)return
  preview.querySelector('[data-box-planning]')?.remove()
  if(box?.status==='preview'){target.textContent='预告款 · 暂未开放入库';return}
  if(!rows){target.textContent=choices.length?'请核对拼装选项及数量，每项最多登记 9,999 支或件。':'请添加至少一种模型。';return}
  const inv=kitStock(rows,game),loose=rows.reduce((n,r)=>n+(r.loose&&!cards[r.u??r.id]?.kind?r.n:0),0)
  const desc=[inv.n&&num(inv.n)+' 个模型',...inv.extra].filter(Boolean).join(' · ')
  target.innerHTML=`${old?'本笔合计':'将加入收藏'} <b>${desc}</b> · ${num(e.qty.value)} 盒${loose?`，含 ${loose} 个未满编散模`:''}`
  if(!old&&planning&&box.id!=='custom')planning.boxPanel(target,game,box,recipe(),+e.qty.value)
 }
 const ages=[...quick.querySelectorAll('[data-age]')],advanced=[...extra.querySelectorAll('select')]
 const onlyBoxes=[series,purchased,size,builds,years]
 function showFilters(){
  const model=filters.value==='model'
  for(const el of ages){
   el.hidden=model||filters.value==='preview'||!types.has(el.dataset.age)
   el.setAttribute('aria-pressed',String(age===el.dataset.age))
  }
  primary.hidden=model||!sets.has(favorite)
  primary.setAttribute('aria-pressed',String(series.value===favorite))
  covers.hidden=model||!hasCover
  covers.setAttribute('aria-pressed',String(pictures.value==='cover'))
  for(const el of onlyBoxes)el.parentElement.hidden=model||el.length<2
  for(const opt of pictures.options)opt.disabled=model&&['cover','product'].includes(opt.value)
  for(const opt of order.options)opt.disabled=model&&['year','more','less'].includes(opt.value)
  const used=advanced.filter(el=>el.value)
  reset.hidden=!(used.length||age||filters.value||faction.value||search.value)
  active.replaceChildren()
  if(extra.hidden)for(const el of used){
   if(el===series&&el.value===favorite||el===pictures&&el.value==='cover')continue
   const button=document.createElement('button'),title=el.selectedOptions[0].text
   button.type='button';button.textContent=title+' ×'
   button.setAttribute('aria-label','移除条件 '+title)
   button.onclick=()=>{el.value='';list();refine.focus({preventScroll:true})}
   active.append(button)
  }
 }
 refine.onclick=()=>{
  extra.hidden=!extra.hidden
  refine.setAttribute('aria-expanded',String(!extra.hidden))
  showFilters()
 }
 apply.onclick=()=>{refine.click();refine.focus({preventScroll:true});bar.scrollIntoView({block:'nearest'})}
 for(const el of ages)el.onclick=()=>{
  age=age===el.dataset.age?'':el.dataset.age
  if(['','old','now'].includes(filters.value))filters.value=age
  list()
 }
 primary.onclick=()=>{series.value=series.value===favorite?'':favorite;list()}
 covers.onclick=()=>{pictures.value=pictures.value==='cover'?'':'cover';list()}
 filters.onchange=()=>{
  const type=filters.value
  if(['old','now'].includes(type))age=type
  if(!type||type==='preview'||type==='model')age=''
  if(type==='model'){
   for(const el of onlyBoxes)el.value=''
   if(['cover','product'].includes(pictures.value))pictures.value=''
   if(['year','more','less'].includes(order.value))order.value=''
  }
  list()
 }
 faction.onchange=list
 for(const el of advanced)el.onchange=list
 reset.onclick=()=>{
  age='';search.value=''
  for(const el of [faction,filters,...advanced])el.value=''
  list();search.focus({preventScroll:true})
 }
 function custom(){
  const lines=choices.map((k,i)=>{
   const u=cards[k],tip=catalog.manual?.[k]
   return `<li>${unitPhoto(u)}<div><b>${esc(u.n)}</b><small>${esc(u.f)} · ${esc(u.en)} ${esc(u.sub||'')} ${esc(u.stockLabel||'')}</small>
     ${tip?`<small>${esc(tip.note)} <a class="more" href="${esc(tip.url)}" target="_blank" rel="noopener noreferrer">${esc(tip.label)} ↗</a></small>`:''}${loadout(k,i)}</div>
    <input type="number" min="1" max="9999" required data-models="${i}" value="${box.slots[i].models}" aria-label="每盒${esc(u.n)}模型数">
    <button type="button" class="act6" data-take="${i}">移除</button></li>`
  }).join('')
  preview.innerHTML=`<div class="kit40-top"><b>自填盒内清单</b>${old?'':'<button type="button" class="act6" data-change-kit>返回盒装库</button>'}</div>
   ${index.get(box.source)?.hintCards?'<p>'+esc(index.get(box.source).note)+'</p>':''}
   <p>${box.source?'保留原盒编号 '+esc(box.source)+'，下次选中同款可沿用本次清单。':''}按每盒实际模型数填写，未满编的散模也会入库。保存后可在这笔购买上点「再买一笔」。</p>
   <ul class="kit40-custom">${lines}</ul><label>添加模型<input type="search" placeholder="搜索单位或派系，中英文均可"></label>
   <div class="kit40-results"></div>${stockPicker()}<div class="kit40-total" aria-live="polite"></div>`
  const find=preview.querySelector('[type=search]'),hits=preview.querySelector('.kit40-results')
  find.onkeydown=ev=>{if(ev.key==='Enter')ev.preventDefault()}
  find.oninput=()=>{
   const words=find.value.split(/\s+/).map(norm).filter(Boolean)
   if(!words.length){hits.innerHTML='';return}
   const found=models.filter(({k,q})=>!choices.includes(k)&&words.every(w=>q.includes(w)))
   hits.innerHTML=found.length?found.slice(0,25).map(({k,u})=>`<div class="kit40-add">${unitPhoto(u)}<button type="button" data-add40="${esc(k)}">
    <span><b>${esc(u.n)}</b><small>${esc(u.f)} · ${esc(u.en)} ${esc(u.sub||'')} ${esc(u.stockLabel||'')}</small></span>＋</button></div>`).join('')+
    (found.length>25?'<p>显示前 25 项，请输入更完整的名称。</p>':''):'<p>没有匹配的单位，已添加的可直接修改数量。</p>'
  }
  hits.onclick=ev=>{
   const k=ev.target.closest('[data-add40]')?.dataset.add40
   if(!k)return
   choices.push(k)
   box.slots.push({units:[k],models:Math.min(...cards[k].sizes.map(s=>s[1]))})
   render()
   const count=preview.querySelector('[data-models="'+(choices.length-1)+'"]')
   count.focus();count.select()
  }
  for(const el of preview.querySelectorAll('[data-models]'))el.oninput=()=>{box.slots[+el.dataset.models].models=+el.value;totals()}
  for(const el of preview.querySelectorAll('[data-take]'))el.onclick=()=>{
   choices.splice(+el.dataset.take,1);weapons.splice(+el.dataset.take,1);box.slots.splice(+el.dataset.take,1);render()
  }
 }
 function stockPicker(){
  if(!choices.some(k=>!cards[k].kind))return ''
  const classic=stockMode==='old'||stockMode==='checked',hold=stockMode==='old'||stockMode==='shelf'
  const note=classic?'旧盒先核对实物、底座与装备。确认适用后可取消勾选，或在收藏里逐项启用。':box.hasOld?'此清单含多种包装。可扫原盒货号区分，旧模型未核对时建议勾选。':'勾选后不用于收藏补齐、拆并或库存缺口计算。'
  if(choices.every(k=>cards[k].kind||cards[k].stockOnly))return '<p class="hint6">'+esc(edition)+' · 仅收藏，当前常规建军没有可用项。</p>'
  return `<div class="kit40-use"><label><input type="checkbox" data-kit-hold ${hold?'checked':''}>仅收藏，不参与建军</label><small>${esc(edition)} · ${note} 标有「仅收藏」的条目始终跳过。</small></div>`
 }
 function loadout(k,i){
  const options=cards[k].loadouts
  if(!options)return ''
  const slot=box.slots[i],preferred=weapons[i]||k===slot.units[0]&&slot.weapon
  return `<label class="kit40-side">装备<select data-kit-weapon="${i}" aria-label="第 ${i+1} 项装备">${options.map(([v,label])=>`<option value="${esc(v)}" ${v===preferred?'selected':''}>${esc(label)}</option>`).join('')}</select></label>`
 }
 function render(){
  panel.querySelector('.kit40-search').hidden=!!box
  preview.hidden=!box
  e.product.readOnly=box?.id!=='custom'
  if(!box){
   submit.disabled=true
   if(old)preview.parentElement.querySelector('.kit40-search').innerHTML='此盒装暂不在本版目录。'
   else if(lastPick?.isConnected)lastPick.focus()
   else{list();search.focus({preventScroll:true})}
   return
  }
  if(box.id==='custom')custom()
  else{
   const previous=logs.find(p=>p.game===game&&p.kit40?.source===box.id&&kitOf40(p))
   const parts=box.slots.some(s=>s.pieces),shelf=box.slots.every(s=>cards[s.units[0]].kind)
   const samples=box.slots.map((s,i)=>!s.physical&&!box.mapping&&(box.slots.length>1||s.units.length>1)?unitPhoto(cards[choices[i]]):'')
   const lines=box.slots.map((s,i)=>{
    const u=cards[choices[i]],groups=new Map()
    // The same build can belong to multiple armies. Keep that choice separate from the model.
    for(const k of s.units){
     const key=cards[k].en
     if(!groups.has(key))groups.set(key,[])
     groups.get(key).push(k)
    }
    const options=[...groups.values()].map(keys=>keys.includes(choices[i])?choices[i]:keys.find(k=>cards[k].f===u.f)||keys[0])
    const option=(k,name)=>`<option value="${esc(k)}" ${k===choices[i]?'selected':''}>${esc(name)}</option>`
    const title=options.length===1?`<b>${esc(s.physical||u.n)}</b>`:
     `<select data-kit-choice="${i}" aria-label="第 ${i+1} 项拼装">${options.map(k=>{
      const c=cards[k],same=options.some(id=>id!==k&&cards[id].n===c.n)
      return option(k,same?c.n+' · '+c.en:c.n)
     }).join('')}</select>`
    const armies=groups.get(u.en)
    const side=armies.length===1?'':`<label class="kit40-side">归属<select data-kit-side="${i}" aria-label="${esc(u.n)}的归属">${armies.map(k=>option(k,[cards[k].f,cards[k].sub].filter(Boolean).join(' · '))).join('')}</select></label>`
    return `<li>${samples[i]}<div>${title}${side}${loadout(choices[i],i)}<small>${s.fitted?esc(s.fitted)+' · ':''}${s.mount?esc(u.mounts[s.mount][0])+' · ':''}${s.armament?esc(u.armaments[s.armament][0])+' · ':''}${s.physical?'实物为'+esc(s.physical)+'，按 '+esc(u.n)+' 入库 · ':''}${u.kind?kind40[u.kind]+' · ':''}${side?'':esc(u.f)+' · '}${esc(u.en)}${u.sub&&!side?' · '+esc(u.sub):''}${u.stockLabel?' · '+esc(u.stockLabel):''}${u.stockOnly?' · 仅收藏':''}</small></div><strong>× ${s.pieces||s.models}</strong></li>`
   }).join('')
   const classic=['old','checked'].includes(stockMode)
   const caption=kitPhotoNote40(game,box,classic,choices)
   const selectedCode=box.codes?.includes(lastPick?.dataset.code)?lastPick.dataset.code:null
   const visibleCodes=selectedCode?[selectedCode,...box.codes.filter(code=>code!==selectedCode)]:box.codes
   preview.innerHTML=`<div class="kit40-top">${kitPicture40(game,box,classic,choices)}<div><b>${esc(box.n)}</b>
    <small>${esc(box.en)}</small>${visibleCodes?.length?`<small>${visibleCodes.slice(0,2).map(esc).join(' · ')}</small>`:''}</div>
    ${old?'':'<button class="act6" type="button" data-change-kit>重选</button>'}</div>
   ${caption?`<small class="kit40-print">${esc(caption)}</small>`:''}
   ${revised?`<div class="kit40-use"><label><input type="checkbox" data-correct-pack ${corrected()?'checked':''}>按每盒 ${catalogBox.slots[0].models} 个更正这笔入库</label><small>原记录每盒 ${catalogBox.previousModels} 个。核对实物后勾选，保存时同步收藏。</small></div>`:''}
   ${box.variants?`<label>整盒拼装方案<select data-kit-build>${[index.get(box.id),...box.variants].map((v,i)=>`<option value="${i}" ${i===(box.build||0)?'selected':''}>${esc(i===0&&box.baseLabel?box.baseLabel:v.n)}${i===box.preferredBuild?' · '+esc(box.reviewLabel||'复核推荐'):''}</option>`).join('')}</select></label>`:''}
   <p>${classic?'旧包装 · ':labels[box.status]?labels[box.status]+' · ':''}每盒内容${box.slots.some(s=>s.units.length>1)||box.variants?' · 多盒沿用同一拼装选择':''}${samples.some(Boolean)?' · 下图为模型参考':''}</p>
   <ul>${lines}</ul>
   ${box.note?`<p>${esc(box.note)}</p>`:''}
   ${stockPicker()}<div class="kit40-total" aria-live="polite"></div>
   ${shelf&&cards[choices[0]].kind==='box'?'<p>先保留整盒，不增加模型数。清点后可在购买记录中编辑，选择符合实物的方案或自填清单。</p>':
    `<p>${shelf?'':'整队按单位卡默认配置入库，可在收藏中调整装备。'}${box.partial?'未确认的部分仍标为待清点，补全清单后会替换本笔已登记的模型。':parts?'配件单独计数，可在本游戏收藏中查看。':''}${box.slots.some(s=>cards[s.units[0]].kind==='display')?'展示模型只计入收藏人数。':''}</p>`}
   ${box.partial||shelf&&(cards[choices[0]].kind==='box'||game==='40k'&&cards[choices[0]].kind==='display')?'<button type="button" class="act6" data-unpack>'+(box.partial?'清点并补全整盒':box.hintCounts?'按参考数量预填 · 清点后再保存':'按实物清点 · 自填盒内清单')+'</button>':''}
    ${previous?'<button type="button" class="act6" data-reuse-kit>沿用上次实物清单</button>':''}
   <details><summary>来源与编号</summary>
   <a class="more" target="_blank" rel="noopener noreferrer" href="${esc(box.url)}">${box.url===catalog.source?'查看商品目录':box.status==='preview'?'查看官方预告':'核对盒装内容'} ↗</a>
   ${box.mapping?`<a class="more" target="_blank" rel="noopener noreferrer" href="${esc(box.mapping)}">${game==='40k'?'核对代用规则':'查看补充依据'} ↗</a>`:''}
   ${(box.evidence||[]).map(([label,url])=>`<a class="more" target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(label)} ↗</a>`).join(' ')}
   ${box.codes?.length?`<p>货号及条码　${box.codes.map(esc).join(' · ')}</p>`:''}</details>`
   const correction=preview.querySelector('[data-correct-pack]')
   if(correction)correction.onchange=()=>{
    box=correction.checked?catalogBox:originalBox
    e.product.value=box.n
    render()
    preview.querySelector('[data-correct-pack]').focus({preventScroll:true})
   }
   const build=preview.querySelector('[data-kit-build]')
   if(build)build.onchange=()=>choose(boxById40(box.id,Number(build.value),game))
   const unpack=preview.querySelector('[data-unpack]')
   if(unpack)unpack.onclick=()=>startCustom(e.product.value,box.id)
   if(previous)preview.querySelector('[data-reuse-kit]').onclick=()=>{
     stockMode=previous.kit40.stockMode
     choose(kitOf40(previous),previous.kit40.weapons)
    }
   for(const sel of preview.querySelectorAll('[data-kit-choice],[data-kit-side]'))sel.onchange=()=>{
    const field=sel.hasAttribute('data-kit-side')?'data-kit-side':'data-kit-choice',index=sel.getAttribute(field)
    choices[+index]=sel.value;weapons[+index]=''
    render()
    preview.querySelector(`[${field}="${index}"]`).focus({preventScroll:true})
   }
  }
  const hold=preview.querySelector('[data-kit-hold]')
  if(hold)hold.onchange=()=>{
   const classic=stockMode==='old'||stockMode==='checked'
   stockMode=hold.checked?(classic?'old':'shelf'):(classic?'checked':undefined)
   totals()
  }
  for(const select of preview.querySelectorAll('[data-kit-weapon]'))select.onchange=()=>{
   weapons[+select.dataset.kitWeapon]=select.value;totals()
  }
  if(!old)preview.querySelector('[data-change-kit]').onclick=()=>{box=null;e.product.value='';render()}
  totals()
 }
 function startCustom(name,source){
  // A hand-counted manifest can use the actual modern units the collector picked.
  const hint=index.get(source)
  stockMode=source&&stockMode==='old'&&!hint?.hintCounts?'checked':source?stockMode:undefined
  choices=hint?.hintCards?.slice()||[]
  box={id:'custom',slots:choices.map((k,i)=>({units:[k],models:hint?.hintCounts?.[i]||''})),source};weapons=[]
  e.product.value=name.trim().slice(0,140)
  render();preview.querySelector(choices.length?'[data-models]':'[type=search]').focus()
 }
 panel.querySelector('[data-custom40]').onclick=()=>startCustom(search.value)
 search.oninput=list
 e.qty.addEventListener('input',totals)
 render()
 return {recipe,plan,corrected}
}
