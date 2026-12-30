// The journal owns the history and borrower. A stock row only stores the
// outstanding quantities, so that each game's roster solver can work offline.
const kitCare=(()=>{
 const a=chronicleData
 const qty=n=>Number.isSafeInteger(n)&&n>0&&n<=999999
 const kind=k=>a.str(k,12)&&Object.hasOwn(bench.holdNames,k)
 const left=x=>x.n-x.log.reduce((n,r)=>n+r.n,0)
 const pending=(rows,ticket)=>ticket?(rows||[]).filter(x=>(x.id===ticket||x.ticket===ticket)&&left(x)):[]
 const complete={loan:'已归还',lost:'已找回',repair:'已修复',paint:'已补漆'}
 const issue={丢失:'lost',损坏:'repair',补漆:'paint'}
 function valid(rows){
  return Array.isArray(rows)&&rows.every(x=>x&&a.id(x.id)&&a.game(x.game)&&kind(x.kind)&&a.name(x.name,500)&&a.date(x.date)&&
   (x.ticket===undefined||a.id(x.ticket)&&x.ticket!==x.id)&&(x.due===''||a.date(x.due)&&x.due>=x.date)&&(!x.friend||a.id(x.friend))&&a.str(x.person,160)&&(x.kind!=='loan'||!!x.person.trim())&&
   a.str(x.note,1000)&&qty(x.n)&&(x.tag===''||a.id(x.tag))&&a.str(x.origin,650)&&Array.isArray(x.log)&&
   x.log.every(y=>y&&qty(y.n)&&a.date(y.date)&&y.date>=x.date&&a.str(y.note,800)&&
    (y.to===undefined||a.id(y.to))&&(y.next===''||kind(y.next)&&y.next!=='loan'&&y.next!==x.kind))&&left(x)>=0)&&new Set(rows.map(x=>x.id)).size===rows.length
 }
 function consistent(rows,game,stock){
  const records=new Map()
  for(const x of rows||[])if(x.game===game&&x.tag&&left(x))records.set(x.id,x)
  const seen=new Set()
  for(const r of stock){
   const c=r.craft
   for(const h of c?.holds||[]){
    const x=records.get(h.id)
    if(!x||x.tag!==c.tag||h.n!==left(x)||h.kind!==x.kind||seen.has(h.id))return false
    seen.add(h.id)
   }
  }
  return seen.size===records.size
 }
 function change(source,old,x,follow){
  if(!source)return []
  const c=structuredClone(source.r.craft||bench.fresh(source.n))
  c.tag=x.tag
  if(old&&!c.holds?.some(h=>h.id===old.id&&h.n===left(old)&&h.kind===old.kind))throw Error('原批次的未结数量不一致，请先核对完整档案。')
  c.holds=(c.holds||[]).filter(h=>h.id!==x.id)
  for(const v of [x,follow])if(v&&left(v)>0)c.holds.push({id:v.id,n:left(v),kind:v.kind})
  if(!c.holds.length)delete c.holds
  if(bench.away(c)>c.total)throw Error('该批次尚在手的数量不足。')
  if(c.state!=='home'){
   if(old||x.n!==c.total||!(c.state==='lent'&&x.kind==='loan'||c.state==='repair'&&x.kind==='repair'))throw Error('该批次不在手。可把原整批借出或维修记录按全数转到这里。')
   c.state='home'
  }
  return [{source,craft:c}]
 }
 function overlaps(team,teams,plan,data){
  const a=chronicleData,notes=new Set()
  const active=t=>modelChecks.forTeam(t,plan).active
  const mine=active(team),tags=new Set(mine.items.flatMap(r=>r.lots.map(x=>x.tag)))
  if(!tags.size)return []
  const meets=(data.chronicle?.meets||[]).filter(m=>['yes','pending'].includes(m.status)&&
   !data.battles.some(b=>b.meetId===m.id&&b.done)&&clubCards.end(m)>Date.now())
  const current=meets.filter(m=>a.teamOf(m,teams)===team)
  for(const other of teams){
   if(!other.field)continue
   const trip=supplyPlan.trip(other,plan)
   const matches=active(other).items.filter(r=>r.lots.some(x=>tags.has(x.tag)))
   if(!matches.length)continue
   const name=kitLabel(other.game)+' · '+other.name
   if(other!==team&&matches.some(r=>trip.items[r.i]?.out&&!trip.items[r.i].back))notes.add('同批模型仍在「'+name+'」的装箱清单中，尚未收回。')
   for(const m of meets)if(a.teamOf(m,teams)===other&&current.some(x=>a.overlap(x,m)))
    notes.add('同批模型也用于时间重叠的约战「'+m.name+'」 · '+name+'。')
  }
  return [...notes]
 }
 return {left,pending,issue,complete,valid,consistent,change,overlaps}
})()
function carePage(root,game,ref,data,teams,commit){
 const api=kitCare,id=supplyPlan.id,kinds=bench.holdNames
 const now=new Date(),today=new Date(+now-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
 const records=()=>data.planning?.care||[]
 const name=k=>kitGame(k).n
 const options=(xs,v)=>Object.entries(xs).map(([k,t])=>`<option value="${esc(k)}"${k===v?' selected':''}>${esc(t)}</option>`).join('')
 const select=(k,label,xs,v)=>`<label>${label}<select name="${k}">${options(xs,v)}</select></label>`
 const entry=(k,t,v='',max=160,attrs='')=>`<label>${esc(t)}<input name="${k}" value="${esc(v)}" maxlength="${max}" ${attrs}></label>`
 const count=(n,max)=>entry('qty','处理数量',n,7,`type="number" min="1" max="${max}" required`)
 const buttons=(k,t,solid=false)=>`<button type="button" data-care="${k}" class="act6 ${solid?'solid6':''}">${t}</button>`
 const friends=data.chronicle?.friends||[]
 const due=x=>!!x.due&&x.due<today&&api.left(x)>0
 const description=x=>[x.date,x.person,x.due&&'预计 '+x.due,x.origin].filter(Boolean).join(' · ')
 const el=q=>root.querySelector(q)
 const field=(e,k)=>e.namedItem(k).value.trim()
 const versions=Object.fromEntries(GAMES.map(g=>[g.k,g.n]))
 let source=[],errors=[],focus=ref?.startsWith('view-')?ref.slice(5):''
 root.className='saga care'
 root.innerHTML=`<div class="sc-head sc-all"><i class="mark" aria-hidden="true"></i><div><h1>借还与维修</h1><p>按模型数量记录每次借出、找回与维修，保留原购买记录。</p></div></div>
  <div class="sc-actions">${buttons('loan','登记借出',true)}${buttons('repair','报修或补漆')}${buttons('lost','登记遗失')}${act('#planning/pack','装箱清单')}</div>
  <div class="pl-flex care-filters">${select('scope','来源游戏',{'':'全部游戏',...versions},game||'')}
   ${select('mode','待办',{'':'全部记录',open:'未完成',late:'已逾期',...kinds,done:'已完成'},'')}
   ${entry('query','搜索','',150,'type="search" placeholder="模型、借用人或备注"')}</div>
  <p data-care-status role="status"></p><div data-care-body></div>`
 const announce=s=>{el('[data-care-status]').textContent=s}
 function load(){
  source=[];errors=[]
  for(const g of GAMES)try{
   const list=read(g.own)||[],brief=read(g.mine)?.own?.items
   if(!api.consistent(records(),g.k,list))throw Error('未结记录与实物不符，请核对完整备份。')
   if(!list.length)continue
   if(brief?.length!==list.length)throw Error('请先打开对应收藏更新摘要。')
   const lots=[]
   list.forEach((r,i)=>{
    const item=brief[i],n=item.models
    if(!n)return
    const c=bench.fields(r).craft||bench.fresh(n)
    if(c.total!==n||!Number.isSafeInteger(n)||n<1)throw Error('请核对实物数量。')
    lots.push({game:g.k,i,r,n,item,c,free:n-bench.away(c)})
   })
   source.push(...lots)
  }catch(e){errors.push(g.n+' · '+e.message)}
 }
 const lotText=x=>[name(x.game)+' #'+(x.i+1),x.item.name,x.c.place,x.r.note,x.c.state==='home'?'可登记 '+x.free:bench.state[x.c.state]+' '+x.n].filter(Boolean).join(' · ')
 function render(){
  const g=el('[name=scope]').value,mode=el('[name=mode]').value,query=el('[name=query]').value.toLowerCase().trim().split(/\s+/)
  const list=records().filter(x=>(!g||x.game===g)&&query.every(q=>[x.name,x.person,x.note,x.origin].join(' ').toLowerCase().includes(q)))
  const total=xs=>xs.reduce((n,x)=>n+api.left(x),0)
  const shown=list.filter(x=>!mode||mode==='open'&&api.left(x)||mode==='done'&&!api.left(x)||mode==='late'&&due(x)||mode===x.kind)
  shown.sort((x,y)=>Number(due(y))-Number(due(x))||Number(!api.left(x))-Number(!api.left(y))||(x.due||'9999').localeCompare(y.due||'9999'))
  el('[data-care-body]').innerHTML=errors.map(e=>`<p class="warn6">${esc(e)}</p>`).join('')+
   `<div class="pl-totals"><span>待归还 <b>${total(list.filter(x=>x.kind==='loan'))}</b></span>
    <span>待找回 <b>${total(list.filter(x=>x.kind==='lost'))}</b></span><span>维修与补漆 <b>${total(list.filter(x=>['repair','paint'].includes(x.kind)))}</b></span>
    <span>逾期 <b>${list.filter(due).length} 笔</b></span></div>`+
   (shown.map(x=>{
    const n=api.left(x),label=n?kinds[x.kind]:x.log.some(y=>y.next)?'已处理或转入后续事项':api.complete[x.kind]
    const parent=x.ticket?act('#care/'+x.game+'/view-'+x.ticket,'查看最初记录'):''
    const batch=source.find(l=>l.c.tag===x.tag&&l.game===x.game)
    const link=batch?act(kitGame(x.game).href+(batch.r.stockEdition===10?'?edition=10':'')+'#owned/'+batch.i,'查看批次'):''
    return `<article class="sc-sheet ${focus===x.id?'care-selected':''}" data-case="${x.id}">
     <div class="sc-totals"><small>${esc(name(x.game))}　·　${x.tag?'关联库存':'仅记事项'}　·　${label}</small>
     <b class="${due(x)?'warn6':''}">${due(x)?'已逾期 · ':''}${n?'剩余 '+n+' / '+x.n:'已结清 · '+x.n}</b></div>
     <h2>${esc(x.name)}</h2><small>${esc(description(x))}</small>
     ${x.note?`<p class="sc-prose">${esc(x.note)}</p>`:''}
     ${x.log.length?`<details><summary>操作记录 · ${x.log.length}</summary>${x.log.map(y=>`<p>${esc(y.date)} · ${y.next?'转为'+kinds[y.next]:api.complete[x.kind]} × ${y.n}　${esc(y.note)}${y.to?act('#care/'+x.game+'/view-'+y.to,'查看后续'):''}</p>`).join('')}</details>`:''}
     <div class="sc-actions">${n?buttons('settle-'+x.id,({loan:'登记归还',lost:'登记找回',repair:'维修进度',paint:'补漆进度'})[x.kind],true)+buttons('edit-'+x.id,'修改期限与备注'):''}${parent}${link}</div>
     </article>`
   }).join('')||'<div class="sc-empty">没有符合条件的事项。可从制作进度选择一批实物，也可以从装箱清单跟进返程异常。</div>')
 }
 function after(x,msg){
  focus=x.id;el('[name=scope]').value=x.game;el('[name=mode]').value='';el('[name=query]').value=''
  load();render();announce(msg)
  el('.care-selected')?.scrollIntoView({block:'nearest'})
 }
 function create(kind,seed,trip){
  const fallback=seed?.game||trip?.team.game||el('[name=scope]').value||GAMES[0].k
  const preferred=seed||null
  const d=journalForm('登记实物去向',select('kind','事项',kinds,kind)+select('game','实物来源游戏',versions,fallback)+
   entry('searchLot','查找实物','',160,'type="search" placeholder="批次、名称、位置或备注"')+
   '<label>对应批次<select name="lot"></select></label><p data-care-lot class="hint6"></p>'+
   entry('label','实物名称',seed?.item.name||trip?.name,500,'required')+
   '<div class="wk-pair">'+count(1,999999)+entry('date','登记日期',today,10,'type="date" required')+'</div>'+
   select('friend','关联好友',{'':'手动填写',...Object.fromEntries(friends.map(f=>[f.id,f.name]))},'')+
   '<div class="wk-pair">'+entry('person','借用人或经手人')+entry('due','预计归还或完成','',10,'type="date"')+'</div>'+
   entry('note','备注',trip?.note,1000)+'<p class="hint6">关联库存后，登记的数量会暂停用于建军和跨游戏借用。优先扣除完成度最高的模型，整队不足时按本版人数向下取整。</p>','保存事项',e=>{
    const lot=selected(),kind=e.kind.value,person=field(e,'person')
    if(!lot&&kind==='loan')return '借出时请先选择收藏中的实物批次。'
    if(!field(e,'label')||kind==='loan'&&!person)return '请填写实物名称和借用人。'
    if(e.due.value&&e.due.value<e.date.value)return '预计日期不能早于登记日期。'
    const x={id:id(),name:field(e,'label'),tag:lot?lot.c.tag||id():'',n:+e.qty.value,game:e.game.value,kind,
     friend:e.friend.value,person,due:e.due.value,date:e.date.value,note:field(e,'note'),log:[],origin:trip?trip.team.name+' · '+trip.name:''}
    let changes
    try{changes=api.change(lot,null,x)}catch(err){return err.message}
    if(!commit(plan=>{
     ;(plan.care??=[]).unshift(x)
     if(trip){
      const t=supplyPlan.trip(trip.team,plan)
      const row=t.items.concat(t.extra)[trip.i]
      row.care=x.id
     }
    },'',changes))return '请检查页面保存提示。'
    after(x,'已登记 '+x.name+' × '+x.n)
    return true
   })
  d.classList.add('sc-form')
  const e=d.querySelector('form').elements
  const selected=()=>e.lot.value===''?null:source[+e.lot.value]
  function lotInfo(){
   const l=selected(),legacy=l&&l.c.state!=='home'
   e.qty.max=l?l.free:999999
   e.qty.min=legacy?l.n:1
   e.qty.value=legacy?l.n:Math.min(+e.qty.value||1,+e.qty.max)
   if(l)e.label.value=l.item.name
   e.label.readOnly=!!l
   d.querySelector('[data-care-lot]').textContent=legacy?'原整批状态将转入本台账，按整批记录。':l?lotText(l):'不关联库存时只记事项，不会影响建军。'
  }
  function sync(preselect){
   const q=e.searchLot.value.trim().toLowerCase(),opts={'':'不关联库存，只记事项'}
   source.forEach((l,i)=>{
    if(l.game!==e.game.value||!l.free||!lotText(l).toLowerCase().includes(q))return
    if(l.c.state==='home'||l.c.state==='lent'&&e.kind.value==='loan'||l.c.state==='repair'&&e.kind.value==='repair')opts[i]=lotText(l)
   })
   const key=String(source.indexOf(preselect))
   e.lot.innerHTML=options(opts,Object.hasOwn(opts,key)?key:'')
   e.person.required=e.kind.value==='loan'
   lotInfo()
  }
  e.friend.onchange=()=>{e.person.value=friends.find(f=>f.id===e.friend.value)?.name||''}
  e.lot.onchange=lotInfo;e.game.onchange=()=>sync(null);e.kind.onchange=()=>sync(selected())
  e.searchLot.oninput=()=>sync(selected())
  sync(preferred)
 }
 function settle(x,edit=false){
  const n=api.left(x),finish=api.complete[x.kind]
  const choices={'':finish}
  for(const k of ['lost','repair','paint'])if(k!==x.kind)choices[k]='转入'+kinds[k]
  const body=edit?entry('due','预计归还或完成',x.due,10,'type="date"')+entry('note','事项备注',x.note,1000):
   select('step','本次处理',choices,'')+count(n,n)+entry('date','处理日期',today,10,'type="date" required')+entry('note','处理说明','',800)+
    '<p class="hint6">可分批处理。转入其他事项时继续暂停使用对应数量，直至找回或修复。</p>'
  const d=journalForm(x.name,body,edit?'保存修改':'确认处理',e=>{
   const v=structuredClone(x)
   let changes=[],follow
   if(edit){
    if(e.due.value&&e.due.value<x.date)return '预计日期不能早于登记日期。'
    v.due=e.due.value;v.note=field(e,'note')
   }else{
    const y={n:+e.qty.value,date:e.date.value,note:field(e,'note'),next:e.step.value}
    if(y.date<v.date)return '处理日期不能早于登记日期。'
    if(y.n>n||!Number.isInteger(y.n)||y.n<1)return '请核对剩余数量。'
    v.log.push(y)
    if(y.next){
     y.to=id()
     follow={...v,id:y.to,ticket:v.ticket||v.id,kind:y.next,n:y.n,date:y.date,due:'',log:[],origin:(kinds[v.kind]+'转入 · '+v.name).slice(0,650),note:y.note}
    }
    const lot=v.tag&&source.find(l=>l.game===x.game&&l.c.tag===v.tag&&l.c.holds?.some(h=>h.id===x.id))
    if(v.tag&&!lot)return '关联实物缺失或已变动。请检查原收藏和档案。'
    try{changes=api.change(lot,x,v,follow)}catch(err){return err.message}
   }
   if(!commit(plan=>{
    plan.care[plan.care.findIndex(item=>item.id===x.id)]=v
    if(follow)plan.care.unshift(follow)
   },'',changes))return '未保存，请检查页面提示。'
   after(follow||v,edit?'已更新事项。':follow?'已转入'+kinds[follow.kind]+'。':finish+' × '+v.log.at(-1).n+'，剩余 '+api.left(v)+'。')
   return true
  })
  d.classList.add('sc-form')
 }
 root.onclick=ev=>{
  const k=ev.target.closest('[data-care]')?.dataset.care
  if(!k)return
  if(Object.hasOwn(kinds,k))return create(k)
  const x=records().find(x=>k==='settle-'+x.id||k==='edit-'+x.id)
  if(x)settle(x,k.startsWith('edit-'))
 }
 el('[name=scope]').onchange=el('[name=mode]').onchange=el('[name=query]').oninput=render
 load();render()
 if(focus)el('.care-selected')?.scrollIntoView({block:'nearest'})
 if(ref?.startsWith('lot-')){
  const l=source.find(x=>x.game===game&&String(x.i)===ref.slice(4))
  if(l&&l.free&&l.c.state!=='stored')create(l.c.state==='repair'?'repair':'loan',l)
  else announce('这个批次暂不可登记，请先核对状态或剩余数量。')
 }
 if(ref?.startsWith('trip-')){
  const [index,at]=ref.slice(5).split('.'),i=Number(at)
  const team=teams.find(t=>t.game===game&&String(t.i)===index&&t.field)
  const plan=data.planning||supplyPlan.empty(),trip=team&&supplyPlan.trip(team,plan)
  const r=trip&&trip.items.concat(trip.extra)[i],kind=api.issue[r?.issue]
  if(!kind||!Number.isInteger(i)||i<0||api.pending(records(),r.care).length)announce('该清单已变化或已有待处理记录，请回到装箱清单核对。')
  else{
   const unit=team.field.units[i]
   const name=unit?.n||supplyPlan.gear[i-team.field.units.length]||r.n
   const ids=modelChecks.forTeam(team,plan).active.items.find(x=>x.i===i)?.lots||[]
   const lot=ids.length===1?source.find(x=>x.game===ids[0].game&&x.c.tag===ids[0].tag&&x.free):null
   create(kind,lot,{team,i,name,note:r.note})
  }
 }
 if(ref&&!focus)history.replaceState(null,'','#care/'+game)
}
