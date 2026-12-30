// An inspection records what was physically seen. It never changes roster
// legality or promotes an old kit to eligible inventory.
const modelChecks=(()=>{
 const a=chronicleData
 const whole=n=>Number.isSafeInteger(n)&&n>=0
 const unique=(rows,key)=>new Set(rows.map(key)).size===rows.length
 const tag=x=>x.source.r.craft?.tag
 const sameLot=(x,l)=>x.source.game===l.game&&tag(x)===l.tag
 const marks={wait:'待核对',yes:'相符',no:'有差异'}
 const shapes={wait:'待核对',original:'原模型',conversion:'改装',proxy:'代模'}
 const mark=v=>['wait','yes','no'].includes(v)
 function valid(list){
  return Array.isArray(list)&&list.every(x=>x&&a.str(x.id,130)&&a.name(x.title,500)&&a.version(x)&&a.str(x.signature,500000)&&
   Array.isArray(x.items)&&x.items.every(r=>r&&whole(r.i)&&a.name(r.name,500)&&a.date(r.date)&&whole(r.count)&&
    mark(r.base)&&a.str(r.spec,120)&&a.str(r.actual,120)&&mark(r.weapon)&&a.str(r.gear,1000)&&a.str(r.shape,12)&&Object.hasOwn(shapes,r.shape)&&
    a.str(r.note,1200)&&a.str(r.by,180)&&['','opponent','judge'].includes(r.authority)&&a.str(r.terms,900)&&
    (r.photo===null||a.file(r.photo))&&Array.isArray(r.lots)&&r.lots.every(l=>l&&a.id(l.tag)&&a.game(l.game)&&whole(l.n)&&l.n>0)&&
    unique(r.lots,l=>l.tag)&&r.lots.reduce((s,l)=>s+l.n,0)<=r.count)&&unique(x.items,r=>r.i))&&unique(list,x=>x.id+'\n'+x.signature)
 }
 const files=plan=>(plan?.inspections||[]).flatMap(x=>x.items.filter(r=>r.photo).map(r=>[r.photo.hash,r.photo.type]))
 // Defer stock writes until the existing journal transaction has validated all
 // inputs. A stale row index must never tag a different purchase or a split lot.
 function writes(changes){
  const touched=new Map()
  for(const {source:s,craft} of changes){
   const key=kitGame(s.game).own
   if(!touched.has(key))touched.set(key,read(key))
   const r=touched.get(key)?.[s.i]
   if(!r||JSON.stringify(r)!==JSON.stringify(s.r))throw Error('实物批次已被另一页面修改。请刷新后再登记。')
   if(craft.total!==s.n||!bench.valid(craft))throw Error('实物批次的数量或状态已变化，请重新核对。')
   bench.set(r,craft)
  }
  return [...touched].map(([key,rows])=>[key,JSON.stringify(rows)])
 }
 const signature=t=>JSON.stringify([t.name,t.fac,t.points,t.text,t.field.units.map(u=>[u.k,u.q,u.gear,u.weapon,u.relation,u.baseSize])])
 function forTeam(t,plan){
  const id=supplyPlan.teamKey(t),key=signature(t)
  const old=plan.inspections||[]
  const active=old.find(x=>x.id===id&&x.signature===key)
  const previous=old.filter(x=>x!==active&&(x.id===id||x.game===t.game&&x.title===t.name))
  return {active:active||{id,signature:key,title:t.name,game:t.game,edition:a.edition(t),items:[]},previous}
 }
 function markBase(spec,actual,base){
  const clean=s=>s.toLowerCase().replace(/\s|毫米|mm/g,'').replace(/[×*]/g,'x')
  const x=clean(spec),y=clean(actual)
  if(x&&y&&/^\d+(?:\.\d+)?(x\d+(?:\.\d+)?)?$/.test(x)&&/^\d+(?:\.\d+)?(x\d+(?:\.\d+)?)?$/.test(y))
   return x===y&&base!=='no'?'yes':'no'
  return base
 }
 function grade(u,r,lots){
  if(!r)return '待验模'
  if(r.count!==u.q)return '数量不符'
  if(r.lots.some(l=>!lots.some(x=>sameLot(x,l)&&x.ready>=x.assigned+l.n)))return '批次待复核'
  const base=markBase(u.baseSize||r.spec,r.actual,r.base)
  if([base,r.weapon,r.shape].includes('wait'))return '待核对'
  const diff=base==='no'||r.weapon==='no'||r.shape!=='original'
  if(!diff)return '已核对'
  return r.authority&&r.by&&r.terms?'已记例外':'差异待确认'
 }
 function list(team,inv,plan){
  const {active,previous}=forTeam(team,plan)
  const groups=new Map(inv.groups.map(g=>[g.key,g]))
  const rows=team.field.units.map((u,i)=>{
   const r=active.items.find(x=>x.i===i),group=groups.get(inv.key(u.k))
   const lots=[]
   for(const x of group.lots){
    const l=lots.find(l=>l.source.game===x.source.game&&l.source.i===x.source.i)
    if(l){l.ready+=x.ready;l.n+=x.n}
    else lots.push({...x})
   }
   // A loan may shrink the same batch below the combined count of several squads.
   // Cross-game links already divide availability between distinct unit profiles.
   const peers=active.items.filter(v=>v.i!==i&&inv.key(team.field.units[v.i]?.k)===group.key)
   for(const l of lots)l.assigned=tag(l)?peers.flatMap(x=>x.lots).reduce((s,x)=>s+(sameLot(l,x)?x.n:0),0):0
   const state=grade(u,r,lots)
   return {u,i,r,lots,group,state,done:['已核对','已记例外'].includes(state)}
  })
  return {active,previous,rows}
 }
 return {valid,files,writes,tag,sameLot,marks,shapes,forTeam,markBase,list}
})()

function inspectionPage(area,team,inv,plan,commit,render){
 const api=modelChecks,{active,previous,rows}=api.list(team,inv,plan)
 const savedSummary=localStorage.getItem(kitGame(team.game).mine)
 const rowLink=u=>supplyPlan.unitURL(team,u)
 const now=new Date(),day=new Date(+now-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
 const passed=rows.filter(x=>x.done).length
 const photos=[]
 const image=(r,thumb)=>{
  if(!r?.photo)return thumb?`<img loading="lazy" src="media/${esc(thumb)}" alt="">`:''
  const i=photos.push(r.photo)-1
  return `<button type="button" class="mi-image" data-model-photo="${i}" aria-label="查看${esc(r.name)}的验模实拍"><img alt="验模实拍"></button>`
 }
 const ruling=r=>r?.authority?(r.authority==='judge'?'赛事方':'对手')+' · '+r.by+' · '+r.terms:''
 const origins=(r,lots)=>r.lots.map(l=>{
  const selected=lots.find(x=>api.sameLot(x,l))
  return [kitLabel(l.game),selected?'#'+(selected.source.i+1):'原批次缺失',selected?.place,'× '+l.n].filter(Boolean).join(' ')
 }).join(' · ')
 const notes=r=>r?[r.date,'实点 '+r.count+' 个',r.actual&&'底座 '+r.actual,r.gear,api.shapes[r.shape],r.note,ruling(r)].filter(Boolean).join(' · '):''
 area.innerHTML=`<div class="pl-summary"><h2>逐队验模　<small>${passed} / ${rows.length} 已核对</small></h2>
  <div class="pl-flex"><button class="act6" data-mi-filter aria-pressed="false">只看待处理</button><button class="act6" data-plan="tab-pack">去装箱 ›</button></div></div>
  <div class="track6"><i style="width:${Math.round(100*passed/(rows.length||1))}%"></i></div>
  <p class="hint6">对照军表和实物，逐队检查人数、底座、装备与代模。例外只适用于记录的场次或赛事，不改变建军资格和实物数量。</p>
  ${previous.length?`<details class="mi-archive"><summary>${active.items.length?'其他版次或配置':'军表或版次有变动，请重新核对'} · 查看 ${previous.length} 份验模记录</summary>
   ${previous.map(x=>`<h3>${esc(x.title)}${x.edition?' · '+x.edition+' 版':''}</h3>${x.items.map(r=>`<div class="pl-flex">${image(r)}<p>${esc(r.name)}<small>${esc(notes(r))}</small></p></div>`).join('')}`).join('')}</details>`:''}
  ${rows.map(({u,i,r,lots,group,state,done})=>`<article class="mi-line" data-mi-row="${i}" data-done="${done}">
   <div class="mi-origin">${image(r,inv.current(group.key)?.photo)}<div><small>第 ${i+1} 队　·　同类可用 ${group.ready} / 需要 ${group.need}</small>
   <h3><a href="${esc(rowLink(u))}" class="more" target="_blank" rel="noopener">${esc(u.n)} × ${u.q} ↗</a></h3>
   ${esc([u.baseSize&&'卡面底座 '+u.baseSize,u.gear,u.relation].filter(Boolean).join(' · ')||'请对照单位卡')}
   ${r?`<small>${esc(notes(r))}</small><small>${esc(origins(r,lots)||'实物未绑定库存批次')}</small>`:''}</div></div>
   <div class="pl-flex"><b class="${done?'pl-highlight':'warn6'}">${state}</b><button type="button" class="act6" data-mi-edit="${i}">${r?'复查':'验模'}</button></div>
  </article>`).join('')}<p class="hint6" data-mi-no hidden>当前军表已逐项核对。</p>`
 const filter=area.querySelector('[data-mi-filter]')
 filter.onclick=()=>{
  const hide=filter.getAttribute('aria-pressed')!=='true'
  filter.setAttribute('aria-pressed',String(hide));filter.textContent=hide?'显示全部':'只看待处理'
  for(const el of area.querySelectorAll('[data-done=true]'))el.hidden=hide
  area.querySelector('[data-mi-no]').hidden=!(hide&&passed===rows.length)
 }
 for(const btn of area.querySelectorAll('[data-mi-edit]'))btn.onclick=()=>edit(rows[+btn.dataset.miEdit])
 for(const btn of area.querySelectorAll('[data-model-photo]')){
  const img=btn.querySelector('img')
  archiveFiles.attachment(photos[+btn.dataset.modelPhoto].hash).then(blob=>{
   if(!btn.isConnected)return
   if(!blob)throw Error('实拍缺失，请从备份恢复')
   const url=URL.createObjectURL(blob)
   img.onload=img.onerror=()=>URL.revokeObjectURL(url);img.src=url
   btn.onclick=()=>{
    const d=bench.modal('验模实拍'),url=URL.createObjectURL(blob)
    d.innerHTML=`<header><h2>验模实拍</h2><button class="act6">关闭</button></header><img class="mi-full" src="${url}" alt="验模实拍">`
    d.addEventListener('close',()=>URL.revokeObjectURL(url));d.querySelector('button').onclick=()=>d.close();d.showModal()
   }
  }).catch(e=>{btn.replaceWith(e.message)})
 }
 function edit({u,i,r,lots}){
  const select=(k,label,opts,v)=>`<label>${label}<select name="${k}">${Object.entries(opts).map(([n,t])=>`<option value="${n}" ${v===n?'selected':''}>${t}</option>`).join('')}</select></label>`
  const entry=(k,t,v='',max=120,attrs='')=>`<label>${esc(t)}<input name="${k}" value="${esc(v)}" maxlength="${max}" ${attrs}></label>`
  const picks=lots.map(x=>r?.lots.find(l=>api.sameLot(x,l))?.n||0)
  const body=`<p class="hint6">军表需要 ${u.q} 个　·　${esc(u.gear||'装备见单位卡')}</p>
   <div class="wk-pair">${entry('count','实际带来（个）',r?.count??u.q,9,'type="number" min="0" max="99999" required')}
   ${entry('date','核对日期',day,10,'type="date" required')}</div>
   ${lots.length?`<fieldset><legend>来自收藏的批次（可选）</legend>${lots.map((x,j)=>entry('lot'+j,
    [kitLabel(x.source.game)+' #'+(x.source.i+1),x.place,x.status,'可用 '+x.ready,x.assigned?'其他队已选 '+x.assigned:''].filter(Boolean).join(' · '),
    picks[j],9,'type="number" required min="0" max="'+Math.max(0,x.ready-x.assigned)+'"')).join('')}
    <small>可分摊到多个批次。未绑定部分只按手动实点记录。选择的批次会保存关联编号。</small></fieldset>`:''}
   <fieldset><legend>底座</legend><div class="wk-pair">${entry('spec',u.baseSize?'单位卡规格':'约定规格（可空）',u.baseSize||r?.spec,120,u.baseSize?'readonly':'placeholder="如 25×50 mm"')}
   ${entry('actual','实物尺寸',r?.actual,120,'placeholder="如 40 mm"')}</div>
   ${select('base','人工检查',api.marks,r?.base)}<p class="hint6" data-size-verdict></p></fieldset>
   <div class="wk-pair">${select('weapon','武器与装备',api.marks,r?.weapon)}${select('shape','实物类型',api.shapes,r?.shape)}</div>
   ${entry('gear','实际装备或武器差异',r?.gear,1000)}
   ${entry('note','改装、代模或其他说明',r?.note,1200)}
   <label>本队实拍（可选，存入个人档案）<input type="file" accept="image/jpeg,image/png,image/webp" name="photo"></label>
   ${r?.photo?'<label class="sc-tick"><input name="removePhoto" type="checkbox">移除原实拍</label>':''}
   <fieldset data-ruling><legend>例外认可</legend>
    ${select('authority','认可方',{'':'尚未认可',opponent:'对手',judge:'赛事方'},r?.authority)}
    ${entry('by','认可人或赛事名称',r?.by,180)}
    ${entry('terms','认可的事项及适用范围',r?.terms,900)}
   </fieldset>`
  const d=journalForm('验模 · '+u.n,body,'保存验模',async e=>{
   const field=k=>e.namedItem(k).value.trim()
   const next={i,name:u.n,date:e.date.value,count:+e.count.value,photo:e.removePhoto?.checked?null:r?.photo||null,lots:[]}
   for(const k of ['spec','actual','base','weapon','shape','gear','note','authority','by','terms'])next[k]=field(k)
   if(d.querySelector('[data-ruling]').hidden||!next.authority)next.authority=next.by=next.terms=''
   if(next.authority&&(!next.by||!next.terms))return '请填写认可方和本次例外的适用范围。'
   if(next.weapon==='no'&&!next.gear)return '请写明实际装备与军表的差异。'
   if(['proxy','conversion'].includes(next.shape)&&!next.note)return '请说明代模或改装的内容。'
   const changes=[]
   for(const [j,l] of lots.entries()){
    const n=+e['lot'+j].value
    if(!n)continue
    const source=l.source,tag=api.tag(l)||supplyPlan.id()
    next.lots.push({tag,game:source.game,n})
    if(!api.tag(l))changes.push({source,craft:{...source.r.craft||bench.fresh(source.n),tag}})
    else changes.push({source,craft:source.r.craft})
   }
   if(next.lots.reduce((s,l)=>s+l.n,0)>next.count)return '选择的批次合计超过实点人数。'
   if(e.photo.files.length)next.photo=await archiveFiles.storeFile(e.photo.files[0],true)
   if(!d.open)return '已取消'
   const g=kitGame(team.game)
   if(localStorage.getItem(g.mine)!==savedSummary)return '军表或收藏已更新，请刷新后按最新记录核对。'
   if(!commit(copy=>{
    const record={...active,items:[...active.items.filter(x=>x.i!==i),next].sort((a,b)=>a.i-b.i)}
    copy.inspections=[record,...(copy.inspections||[]).filter(x=>x.id!==active.id||x.signature!==active.signature)]
   },'已保存 '+u.n+' 的验模记录。',changes))return '未保存。请关闭后检查页面提示。'
   render()
   area.closest('.planning')?.querySelector('[data-mi-edit="'+i+'"]')?.focus()
   return true
  })
  d.classList.add('sc-form')
  const e=d.querySelector('form').elements
  const sync=()=>{
   const base=api.markBase(e.spec.value,e.actual.value,e.base.value)
   d.querySelector('[data-size-verdict]').textContent='底座 · '+api.marks[base]+(u.baseSize?'（对照本版单位卡）':'（没有统一卡面尺寸，请核实约定）')
   d.querySelector('[data-ruling]').hidden=!(base==='no'||e.weapon.value==='no'||['conversion','proxy'].includes(e.shape.value))
  }
  d.querySelector('form').addEventListener('input',sync);sync()
 }
}
