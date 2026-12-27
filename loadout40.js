// 40K. Unit.load names model types, their starting stock and the count vectors
// allowed at each price. A choice may override the group's fit (e.g. a nested list).
// Keys for weapons, types and rows are data, never parsed from translated labels.
const mixes40=r=>units.get(r.u).load?.sizes[r.s]||[]
const counts40=r=>mixes40(r)[r.mix||0]||mixes40(r)[0]
const eligible40=(f,b)=>!f.who||f.who.includes(b.type)
const howMany40=(r,types)=>counts40(r)?.reduce((t,n,i)=>t+(!types||types.includes(i)?n:0),0)??models(r)
function bodies40(r){
 const q=units.get(r.u).load
 // Number within type stays stable when a sergeant or a specialist is added.
 return (counts40(r)||[]).flatMap((n,type)=>Array.from({length:n},(_,j)=>({
  id:1000*type+j+1,type,name:q.names[type]+(n>1?' '+(j+1):''),stock:q.fixed?.[type]?.[j]||q.stock[type],jobs:[]
 })))
}
function max40(g,r,limit){
 const f=g.fit
 if(f.size&&(models(r)<f.size[0]||models(r)>f.size[1]))return 0
 if(f.per&&g.m?.[0]==='p')limit=Math.floor(howMany40(r,f.per)/g.m[1])*g.m[2]
 return Math.min(limit,howMany40(r,f.who)*(f.max||1))
}
function each40(g,r,limit){
 const f=g.fit
 if(f?.itemCap){
  const [n,at,next]=f.itemCap
  limit=Math.min(limit,(models(r)>=at?next:n)*(f.itemPer?Math.floor(models(r)/f.itemPer):1))
 }
 return limit
}
function readLoad40(u,r,out,changed){
 if(r.mix&&mixes40(out)[r.mix])out.mix=+r.mix
 else if(r.mix)changed?.add(u.n)
 for(const [key,n] of Object.entries(out.g)){
  if(!Array.isArray(r.pins?.[key]))continue
  const ids=r.pins[key].slice(0,n).map(v=>int(v,0,999999))
  if(ids.some(Boolean))(out.pins??={})[key]=ids
 }
}
function trimLoad40(r,k){
 if(!r.pins?.[k])return
 const ids=r.pins[k].slice(0,r.g[k]||0)
 if(ids.some(Boolean))r.pins[k]=ids
 else delete r.pins[k]
}
function editLoad40(r,d,el){
 if(d.set==='s'||d.set==='mix'){
  if(d.set==='mix'&&+el.value)r.mix=+el.value
  else delete r.mix
 }
 if(d.set==='pin'){
  const ids=((r.pins??={})[d.key]??=[])
  while(ids.length<=+d.index)ids.push(0)
  ids[+d.index]=+el.value
  trimLoad40(r,d.key)
 }
 if(d.set==='character')r.character=el.checked
}
// Try the possible exchanges on one model. A replacement can supply the stock
// needed by another option. Retained items are checked against the final loadout.
function equipped40(b,q,spend){
 function apply(stock,todo){
  if(!spend())return false
  if(!todo.length){
   if(q.ranged&&b.jobs.reduce((n,j)=>n+(j.f.ranged||0),stock.filter(x=>x===q.ranged[1]).length)>q.ranged[0])return false
   b.equipped=stock
   return b.jobs.every(({f,i})=>(!f.need||f.need.every(t=>stock.includes(t)))&&(!f.perGun||stock.filter(t=>t===f.perGun).length>=b.jobs.filter(j=>j.i===i).length))
  }
  for(const job of todo){
   const f=job.f
   if(f.no?.some(t=>stock.includes(t)||b.jobs.some(j=>j!==job&&j.f.give?.includes(t))))continue
   for(const cost of f.either||[f.take||[]]){
    const rest=stock.slice()
    if(!cost.every(t=>{const i=rest.indexOf(t);if(i<0)return false;rest.splice(i,1);return true}))continue
    rest.push(...(f.give||[]).filter(t=>!f.lock?.includes(t)))
    if(apply(rest,todo.filter(j=>j!==job)))return true
   }
  }
  return false
 }
 return apply(b.stock,b.jobs)
}
function plan40(r){
 const u=units.get(r.u),q=u.load,bodies=bodies40(r),jobs=[],issues=[],lines=gears(r)
 if(!bodies.length)return {bodies,jobs,issues:[q.check?.size===r.s?q.check.note:'当前点数档和卡面人数不符，模型组成与装备归属需人工核对。']}
 for(const [i,g] of (u.opt||[]).entries()){
  if(!g.fit)continue
  const rows=lines.filter(l=>l.i===i),n=rows.reduce((s,l)=>s+l.n,0),f=g.fit
  if(f.required&&howMany40(r,f.who)!==n)issues.push('可选模型和随身装备的数量不一致，请核对「'+g.i[0][0]+'」。')
  if(!n)continue
  if(f.all&&n!==howMany40(r,f.who))issues.push('「'+rows[0].x[0]+'」需要所有符合条件的模型一起换装。')
  if(f.bundle&&n!==f.bundle[0])issues.push('此组合须一次选择 '+f.bundle[0]+' 项。')
  let first=true
  for(const {x,n:qty} of rows){
   const key=gearKey(i,x),fit={...f,...f.items[g.i.indexOf(x)]}
   if(fit.review){
    const msg=q.check?.kind==='equipment'?q.check.note:'「'+x[0]+'」的替换目标与初始装备不一致，需人工核对。'
    if(!issues.includes(msg))issues.push(msg)
    continue
   }
   // Keep stale assignments editable, even if the roster has since shrunk.
   for(let j=0;j<Math.min(qty,Math.max(1,bodies.length*(f.max||1)));j++){
    const pin=r.pins?.[key]?.[j]||0,job={key,i,j,pin,label:x[0]+(qty>1?' #'+(j+1):''),f:fit}
    if(f.bundle)job.f={...fit,take:first?fit.take:[],give:first?[...fit.give,f.bundle[1]]:fit.give}
    jobs.push(job)
    if(fit.pair)jobs.push({...job,pin:0,partner:true,f:{...fit,give:fit.pair}})
    first=false
   }
  }
 }
 if(!jobs.length)return {bodies,jobs,issues}
 const pinned=new Set(jobs.map(j=>j.pin).filter(Boolean))
 for(const j of jobs){
  j.options=bodies.filter(b=>eligible40(j.f,b))
  if(j.pin&&!j.options.some(b=>b.id===j.pin))issues.push('「'+j.label+'」的指定模型已移除或不符合条件，请重新分配。')
 }
 // Constrain symmetric choices and bound work on large or corrupt imports.
 const order=jobs.slice().sort((a,b)=>!!b.pin-!!a.pin||a.options.length-b.options.length||+(!!b.f.all)-+(!!a.f.all))
 let budget=30000
 const spend=()=>--budget>0
 function place(pos){
  if(!spend())return false
  if(pos===order.length)return bodies.every(b=>!b.jobs.length||equipped40(b,q,spend))
  const job=order[pos],{f,i,pin}=job,seen=new Set()
  for(const b of job.options){
   if(pin&&pin!==b.id)continue
   const xs=b.jobs,group=xs.filter(j=>j.i===i)
   if(group.length>=(f.max||1)||f.unique&&group.some(j=>j.key===job.key)||f.mutex&&xs.some(j=>j.f.mutex===f.mutex))continue
   if(!pinned.has(b.id)){
    const state=JSON.stringify([b.type,b.stock,xs.map(j=>j.key)])
    if(seen.has(state))continue
    seen.add(state)
   }
   xs.push(job)
   // Never spend the same original weapon twice unless a selected exchange can replenish it.
   const ok=(f.take||[]).every(t=>xs.reduce((s,j)=>s-(j.f.take||[]).filter(x=>x===t).length,b.stock.filter(x=>x===t).length)>=0||jobs.some(j=>j.f.give?.includes(t)))
   if(ok&&place(pos+1)){job.body=b;return true}
   xs.pop()
   if(budget<=0)return false
  }
  return false
 }
 if(!place(0))issues.push(budget<=0?'自动分配达到上限，请指定部分模型后重试。':'无法同时分配这些装备，请检查模型类型、原武器、前置装备和互斥条件。')
 return {bodies,jobs,issues}
}
function mixLabel40(q,counts){
 return counts.map((n,i)=>n?q.names[i]+' ×'+n:'').filter(Boolean).join('、')
}
function mixEditor40(r){
 const q=units.get(r.u).load,xs=mixes40(r)
 if(!q||xs.length<2)return ''
 return field('模型组成',`<select data-set="mix">${xs.map((v,i)=>opt(i,mixLabel40(q,v),r.mix||0)).join('')}</select>`)
}
function assignEditor40(r){
 const {bodies,jobs,issues}=plan40(r)
 if(!r.id)issues.push(...gearWarnings({rows:[r]}))
 const u=units.get(r.u),check=u.load.check
 let notes=issues.map(t=>`<p class="warn6">${esc(t)}</p>`).join('')
 if(check){
  if(!issues.includes(check.note)&&check.kind!=='transport')notes+=`<p class="hint6">${esc(check.note)}</p>`
  notes+=`<p class="hint6">${link(u.url,'Wahapedia 单位卡')}　${link(check.pack,'官方分册 · 第 '+esc(check.page)+' 页')}　${link(check.points,'官方分表')}</p>`
 }
 if(!jobs.length||bodies.length<2)return notes
 return notes+`<details class="bundle6" open><summary>装备分配 · ${jobs.length} 项</summary><p class="hint6">默认自动分配。手动指定后，其他装备会按剩余名额重新分配。</p><div class="tools6">${jobs.filter(j=>!j.partner).map(j=>{
  const v=j.pin
  return field(j.label,`<select data-set="pin" data-key="${esc(j.key)}" data-index="${j.j}">${opt(0,'自动'+(j.body?' · '+j.body.name:''),v)}${v&&!j.options.some(b=>b.id===v)?opt(v,'原模型不可用',v):''}${j.options.map(b=>opt(b.id,b.name,v)).join('')}</select>`)
 }).join('')}</div>${jobs.filter(j=>j.partner&&j.body).map(j=>`<p class="hint6">搭档 · ${esc(j.body.name)}</p>`).join('')}</details>`
}
function summary40(r){
 const u=units.get(r.u)
 if(!u.load)return ''
 const {bodies,jobs}=plan40(r)
 return [r.character?'获得角色':'',mixes40(r).length>1?mixLabel40(u.load,counts40(r)):'',bodies.length>1?jobs.filter(j=>j.body).map(j=>j.body.name+' · '+(j.partner?'武器组搭档':j.label)).join('、'):''].filter(Boolean).join('　·　')
}
// The second leader can be unlocked by the bodyguard or a specific leader pair.
// A unit's ordinary Support slot is independent from these exceptions.
function pair40(u,led){
 if(led.length<2)return true
 if(led.length>2)return false
 if(u.leadPair)return led.filter(r=>u.leadPair.limit.includes(r.u)).length<=1
 if(!u.load)return led.some(r=>has(units.get(r.u),'+'))
 return led.some((r,i)=>{
  const p=units.get(r.u).otherLeader,other=led[1-i]
  return p&&(!p.to||p.to.includes(u.k))&&(!p.with||p.with.includes(other.u))&&(!p.different||r.u!==other.u)
 })
}
const charChoices40=(a,r)=>detsOf(a).filter(d=>d.m.char?.[1].includes(r.u))
function army40(a,ds,at,conf){
 const rows=a.rows,matching=ks=>rows.filter(r=>ks.includes(r.u))
 for(const [left,right] of A.exclusive||[]){
  const x=matching(left)[0],y=matching(right)[0]
  if(x&&y)at(y,which(a,x)+' 与 '+which(a,y)+' 不能同时编入军队。')
 }
 for(const d of ds){
  const m=d.m
  if(m.lordKeys)for(const r of rows)if(r.w&&!m.lordKeys.includes(r.u))at(r,d.n+' 要求军阀属于本派系。')
  if(!m.char)continue
  const [max,keys]=m.char,n=matching(keys).filter(r=>r.character).length
  if(n>max||m.exactChar&&n!==m.exactChar)conf(`${d.n}${m.exactChar?'必须':'最多'}指定 ${max} 支单位获得角色，已指定 ${n} 支。`)
 }
 for(const r of rows){
  const u=units.get(r.u)
  if(u.mustAttach&&!r.to)at(r,u.n+' 必须附属到一支护卫单位。')
  if(!u.load)continue
  if(r.character&&!charChoices40(a,r).length)at(r,u.n+' 已不能从当前分队获得角色。')
  if((r.w||r.e)&&!has(u,'C')&&!r.character&&charChoices40(a,r).length)at(r,u.n+' 需要先指定为角色才能担任军阀或获得强化。')
  const plan=plan40(r)
  for(const msg of plan.issues)at(r,u.n+' · '+msg)
  const host=r.to&&rows.find(v=>v.id===r.to),required=host&&u.leadGear?.[host.u]
  if(required&&!plan.bodies.some(b=>(b.equipped||b.stock).includes(required)))
   at(r,u.n+' 率领'+units.get(host.u).n+' 时必须装备 '+(A.leadGearNames?.[required]?A.leadGearNames[required]+'（'+required+'）':required)+'。')
 }
}
function retinue40(a,rows){
 return (A.freeRetinue||[]).reduce((sum,[followers,leaders])=>sum+Math.min(rows.filter(x=>followers.includes(x.u.k)).length,a.rows.filter(r=>leaders.includes(r.u)).length),0)
}
