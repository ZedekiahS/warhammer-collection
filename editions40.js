// One physical inventory. A list and its game data always belong to just one edition.
const other40=G.editionNo?editions40[G.editionNo===10?11:10]:null
const otherCards40=new Map(other40&&[...other40.units,...other40.army.patrolUnits||[]].map(u=>[u.k,u]))
const alternateKeys40=new Map(other40&&Object.entries(editions40[10].stockAliases||{}).map(([a,b])=>G.editionNo===10?[b,a]:[a,b]))
const display40=new Map()
function editionField(){
 if(!other40)return ''
 return field('规则版本',`<select data-army="edition" autocomplete="off" ${unsaved?'disabled':''}>${[11,10].map(no=>opt(no,editions40[no].edition,G.editionNo)).join('')}</select>`)
}
function editionBar(){
 if(!other40)return ''
 return `<div class="edition40">${editionField()}<p>${page==='owned'?'两版共用一份实物收藏，按所选版本估分。':'两版军表分别保存，实物收藏共用。'}<small>${esc(G.edition)} · ${esc(G.updated)}　${G.army.singleDetachment?'单分队制':'按分队点编军'}</small></p></div>`
}
function switchEdition40(no){
 if(!other40||+no!==other40.editionNo||unsaved)return
 const next=new URL(location.href)
 next.searchParams.set('edition',no)
 const preview=['army','build','opts'].includes(page)&&army().fac
 next.hash=page==='impact'?'impact':page==='owned'?'owned':preview?'lists/from/'+armies.active:'lists'
 location.assign(next)
}
// Use source sizes, option names and quantities. Never let the destination's
// default price bracket rewrite a different number of physical models.
const profile40=r=>JSON.stringify([r.u,r.s,!!r.loose,r.g,r.mix||0,r.pins])
// Option numbers move between editions. Match the named choice, then use the
// model and replaced weapon to disambiguate repeated choices, never a position.
function transferGear40(r,source,target){
 const opts=u=>(u.opt||[]).flatMap((group,i)=>group.i.map((x,j)=>{
  const fit={...group.fit,...group.fit?.items?.[j]}
  return {key:gearKey(i,x),name:norm(x[1]),slot:JSON.stringify([fit.who,fit.take])}
 }))
 const old=opts(source),choices=opts(target),g={},pins={}
 for(const [key,n] of Object.entries(r.g||{})){
  const item=old.find(x=>x.key===key)
  if(!item)return
  let matches=choices.filter(x=>x.name===item.name)
  if(matches.length>1)matches=matches.filter(x=>x.slot===item.slot)
  if(matches.length!==1||g[matches[0].key])return
  const dest=matches[0].key
  g[dest]=n
  if(r.pins?.[key])pins[dest]=r.pins[key]
 }
 return {g,pins}
}
// Some display miniatures in the box catalog have independent cards in the
// earlier rules. Convert only complete groups, preserving receipt quantities.
function displayStock40(r){
 const match=G.displayCards?.[r.u]
 if(!match||r.s!=='display'||!r.loose)return
 const [k,s]=match,size=units.get(k).buy.s.find(x=>x[0]===s)[2]
 const n=int(r.n,1,9999)
 if(n%size)return
 const x={u:k,s,n:n/size,g:{},note:String(r.note||'').slice(0,420),...stockFlags(r)}
 if(typeof r.lot40==='string'&&r.lot40.length<=100)x.lot40=r.lot40
 const hold=!x.stockMode&&!units.get(k).stockOnly
 if(hold)x.stockMode='old'
 return {...x,edSource:{raw:r,view:profile40(x),scale:size,hold}}
}
function displayLink40(r){
 const ref=other40?.displayCards?.[r.u]
 if(!ref)return ''
 const u=otherCards40.get(ref[0])
 return `<a class="more" href="?edition=${other40.editionNo}#owned">查看${esc(other40.edition)}${u.stockOnly?'传奇卡':'对应单位'} · ${esc(u.n)} ›</a>`
}
function projectStock40(r,a){
 const u=otherCards40.get(r.u)
 const size=u?.buy&&(patrol(a)?rosterSizes(u):u.buy.s).find(s=>s[0]===r.s)
 if(!size&&!r.loose||!u?.buy)return null
 const n=int(r.n,1,9999),count=r.loose?1:size[2]
 const from={raw:r}
 const showOnly=reason=>{
  const k='@edition/'+profile40(r)
  display40.set(k,{kind:'display',n:u.n,en:u.en,f:facs.has(u.f)?u.f:'NA'})
  return {u:k,s:'display',loose:true,n:n*count,note:String(r.note||'').slice(0,420),g:{},...stockFlags(r),edSource:{...from,reason}}
 }
 const alias=alternateKeys40.get(r.u)
 const target=units.get(alias||r.u)
 if(!target?.buy||target.boardingOnly||target.f!==u.f)return showOnly('本版没有对应的建军卡')
 const sizes=(patrol(a)?rosterSizes(target):target.buy.s).filter(x=>x[2]===count)
 const match=sizes.find(x=>x[0]===r.s)||(sizes.length===1?sizes[0]:null)
 if(!r.loose&&!match)return showOnly('本版没有对应的人数规格')
 const gear=transferGear40(r,u,target)
 if(!gear)return showOnly('本版没有能唯一对应的换装')
 const changed=new Set()
 const x=readRow({...r,...gear,u:target.k,s:r.loose?target.buy.s[0][0]:match[0]},changed,a)
 if(changed.size||!x)return showOnly('本版换装选项不同')
 if(!r.loose){
  const src=u.load?.sizes[r.s]?.[r.mix||0],dest=counts40(x)
  if((r.mix||r.pins||!alias&&(src?.length>1||dest?.length>1))&&JSON.stringify(src)!==JSON.stringify(dest))
   return showOnly('本版模型组成不同')
  if((r.mix&&!x.mix)||(r.pins&&!x.pins&&Object.keys(r.pins).length))return showOnly('本版逐模型配置不同')
  if(!a&&(gearWarnings({rows:[x]}).length||target.load&&plan40(x).issues.length))
   return showOnly('配置未通过本版换装校验')
 }
 if(r.loose)x.loose=true
 if(typeof r.lot40==='string'&&r.lot40.length<=100)x.lot40=r.lot40
 return {...x,...stockFlags(r),n,edSource:{...from,view:profile40(x)}}
}
function storedStock40(r){
 const {edSource:src,...row}=r
 if(src?.reason){
  const {craft,...raw}=src.raw
  return {...raw,...bench.fields(r)}
 }
 if(src&&profile40(r)===src.view&&r.n*(src.scale||1)<=9999){
  const {stockMode,craft,...raw}=src.raw
  return {...raw,n:r.n*(src.scale||1),...(r.note||raw.note!=null?{note:r.note}:{}),...(!src.hold||r.stockMode!=='old'?stockFlags(r):bench.fields(r))}
 }
 if(G.editionNo===10&&!supply40(r.u))row.stockEdition=10
 return row
}
const storageRows40=()=>other40?owned.map(storedStock40):owned
// Switching an existing roster previews a copy. Nothing in either list bank
// changes until the user explicitly accepts the recalculated roster.
let pendingCopy40
function previewEdition40(index){
 pendingCopy40=null
 const bank=other40.editionNo===10?'codex.40k.10.army.v1':'codex.40k.army.v1'
 let source
 try{source=JSON.parse(localStorage.getItem(bank))?.lists?.[index]}
 catch{return desk('lists',`<p class="warn6">无法读取原军表。</p>${jump('lists','返回军表')}`)}
 if(!source?.fac||!facs.has(source.fac)||A.allyOnly?.includes(source.fac)||!Array.isArray(source.rows)||!Array.isArray(source.dets))
  return desk('lists',`<p class="warn6">原军表或对应派系不可用。</p>${jump('lists','返回军表')}`)
 const notes=[],rows=[]
 const a={...source,name:String(source.name).slice(0,42)+' · '+G.edition,rows}
 if(!musterSizes().some(s=>s.k===source.size)&&source.size!=='x'){
  a.size='x'
  a.limit=other40.army.sizes.find(s=>s.k===source.size)?.pts||source.limit
  notes.push('本版无原对战规模，改用自定义分数上限。')
 }
 const allowed=d=>patrol(a)?patrolDets(facs.get(a.fac)).some(t=>patrolKey(t)===d):detOf(a.fac,d)
 a.dets=source.dets.filter(allowed)
 if(A.singleDetachment&&a.dets.length>1)a.dets=[]
 if(a.dets.length!==source.dets.length)notes.push('分队未全部沿用，请在本版重新选择。')
 for(const r of source.rows){
  const u=otherCards40.get(r.u),x=projectStock40(r,a)
  if(!x||x.edSource.reason){
   notes.push(`未带入 ${u?.n||r.u} · ${x?.edSource.reason||'原规格不可用'}`)
   continue
  }
  const target=units.get(x.u)
  const row={...r,u:x.u,s:x.s,g:x.g,pins:x.pins,mix:x.mix}
  const legal=patrol(a)?patrolAllowed(a,target).includes(row.s):!!joins(a,target)
  if(!legal&&(!patrol(a)||a.dets.length)){
   notes.push('未带入 '+u.n+' · 本版派系或分队不允许该配置')
   continue
  }
  if(row.e&&!enhOf(a,row.e)){notes.push(u.n+' · 移除原强化 '+row.e);row.e=''}
  if(row.character&&!charChoices40(a,row).length)delete row.character
  rows.push(row)
 }
 for(const row of rows)for(const k of ['to','ride','split']){
  if(row[k]>0&&!rows.some(x=>x.id===row[k])){
   notes.push(units.get(row.u).n+' · 原附属或搭乘目标未带入')
   delete row[k]
  }
 }
 const list=readArmies({lists:[a]},new Set()).lists[0]
 const issues=warnings(list)
 pendingCopy40=list
 const back=`<a class="act6" href="?edition=${other40.editionNo}#army/${index}">返回原军表</a>`
 return desk('lists',`<section class="copy40"><h2>${esc(source.name)} · 切换至${esc(G.edition)}</h2>
 <p class="hint6">按${esc(G.edition)}重新计分并检查编制。另存副本后，可在军表中继续修改。原表与收藏保持不变。</p>
 ${meter(list)}${ruleImpact.crossPrice(bank,index,source,total(list))}
 <p>${esc(facs.get(a.fac).n)} · 已带入 ${rows.length} / ${source.rows.length} 支单位</p>
 ${[...notes,...issues].map(t=>`<p class="warn6">${esc(t)}</p>`).join('')}
 <div class="tools6">${act('editioncopy','另存为'+G.edition+'军表','copy','solid6',unsaved||!!source.rows.length&&!rows.length)}${jump('lists','查看本版军表')}${back}</div>
 <pre>${esc(armyText(list,false))}</pre></section>`)
}
function adoptEdition40(){
 if(unsaved||!pendingCopy40)return
 armies.active=armies.lists.push(pendingCopy40)-1
 pendingCopy40=null
 openRow=0;freshOffer();save();go('army')
}
function editionBrief40(b){
 if(!other40)return b
 const prior=JSON.parse(localStorage.getItem(mineKey)||'{}')
 b.own.editionNo=G.editionNo
 if(G.editionNo===10){
  b.lists10=b.lists
  b.lists=prior.lists||[]
 }else b.lists10=prior.lists10||[]
 return b
}
