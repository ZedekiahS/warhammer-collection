// Coordinates in pins are "optionCode:copy" -> "bodyType:instance". Leaving a copy
// unpinned lets the planner place it without changing the roster or its points.
function modelPins6(r){
 const pins={}
 for(const [key,value] of Object.entries(r.pins||{})){
  const m=/^(\d+-\d+):(\d+)$/.exec(key)
  if(m&&+m[2]<r.count[m[1]]&&typeof value==='string'&&/^\d{1,3}:\d{1,3}$/.test(value))pins[key]=value
 }
 return pins
}

function modelPlan6(r){
 const p=byID[r.id].roster,members=[],jobs=[],lines=lines6(r).filter(l=>l.g.fit)
 const result={members,jobs,issue:'',placed:{}}
 if(!p.equipment)return result
 const counts=bodies(r)
 if(counts.some(n=>n<0)||counts.reduce((a,b)=>a+b,0)>200){
  result.issue='模型数量异常，请先核对增编和替换。'
  return result
 }
 counts.forEach((n,i)=>{
  for(let j=0;j<n;j++)members.push({key:i+':'+j,type:i,name:p.names[i]+(n>1?' '+(j+1):''),gear:p.equipment[i],codes:[],used:{}})
 })
 const pins=modelPins6(r),locked=new Set(Object.values(pins))
 for(const l of lines){
  const {v,g}=l,fit=g.fit,types=v.arm?.models||fit.types||g.pool
  const candidates=members.filter(m=>!types||types.includes(m.type))
  const per=fit.each||v.arm?.pack||1
  // Bound bad quantities before expanding them, including counts from older imports.
  if(l.n>members.length*per){
   result.issue=v.name+' 的数量超过可分配上限。'
   return result
  }
  const need=v.needs||(g.unitNeed?null:g.needs)
  const costs=v.arm?.from?v.arm.from.map(k=>Array(v.arm.uses||1).fill(k)):v.replace||fit.take||[[]]
  for(let j=0;j<l.n;j++){
   const key=l.code+':'+j,pin=pins[key]
   jobs.push({l,key,pin,need,per,costs,candidates,choices:pin?candidates.filter(m=>m.key===pin):candidates})
  }
 }
 if(!jobs.length)return result
 // First place specified swaps and their prerequisites. Use a separate ordering for
 // search so the editable copies keep the same indices as the options list.
 const priority=j=>j.l.g.fit.keep?4:j.l.v.arm?3:j.need?2:1
 const order=jobs.slice().sort((a,b)=>priority(a)-priority(b)||a.l.i-b.l.i||Number(!!b.pin)-Number(!!a.pin))
 // A pinned follow-up may depend on an automatic assignment, and vice versa.
 // Move prerequisites ahead of the consuming choice even within one group.
 for(const job of order.slice())if(job.need){
  const after=order.findLastIndex(o=>job.need.includes(o.l.code)),at=order.indexOf(job)
  if(at<after){order.splice(at,1);order.splice(after,0,job)}
 }
 const charge=(m,j,from)=>{
  const {g,v,i,code}=j.l,bin=g.fit.distinct?code:i,weight=v.weight||1
  if((m.used[bin]||0)+weight>j.per)return
  if(j.need&&!j.need.some(k=>m.codes.includes(k)))return
  const gear={...m.gear}
  for(const k of from){if(!gear[k])return;gear[k]--}
  if(g.fit.keep&&!g.fit.keep.some(k=>gear[k]>0))return
  for(const [k,n] of Object.entries(v.supply||{}))gear[k]=(gear[k]||0)+n
  return {gear,codes:[...m.codes,code],used:{...m.used,[bin]:(m.used[bin]||0)+weight}}
 }
 let high=0,steps=0
 // Exchangeable models in the same state need to be tried only once. A pinned
 // model is distinct even before the search reaches its pinned choice.
 function place(i){
  if(i===order.length)return true
  high=Math.max(high,i)
  const job=order[i],seen=new Set()
  for(const m of job.choices){
   if(!locked.has(m.key)){
    const signature=JSON.stringify([m.type,m.codes,m.gear])
    if(seen.has(signature))continue
    seen.add(signature)
   }
   for(const from of job.costs){
    const next=charge(m,job,from)
    if(!next)continue
    const {gear,codes,used}=m
    Object.assign(m,next)
    result.placed[job.key]={m,from}
    if(++steps<=12000&&place(i+1))return true
    delete result.placed[job.key]
    Object.assign(m,{gear,codes,used})
    if(steps>12000)return false
   }
  }
  return false
 }
 if(!place(0)){
  const j=order[high],name=j.l.v.name
  if(steps>12000)result.issue='分配组合过多，请先指定部分模型后重新检查。'
  else if(j.pin&&!j.choices.length)result.issue=name+' 指定的模型已不在队内或不符合资格，请重新分配。'
  else if(!j.choices.length)result.issue=name+' 没有符合条件的模型。'
  else result.issue=name+' 无法分给合适的模型，请核对同一模型的原装武器、前置换装和已占位置。'
 }
 return result
}

function modelEditor6(r,open=false){
 const plan=modelPlan6(r),p=byID[r.id].roster
 if(!plan.jobs.length&&!plan.issue)return '<div data-models6></div>'
 const rows=plan.jobs.map(({key,pin,l,candidates})=>{
  const assigned=plan.placed[key],caption=l.v.name+(l.n>1?' · '+(+key.split(':')[1]+1):'')
  const auto=assigned?'自动 · '+assigned.m.name:'自动分配'
  const stale=pin&&!candidates.some(m=>m.key===pin)
  const option=opt6('',auto,pin)+(stale?opt6(pin,'原模型不可用',pin):'')+candidates.map(m=>opt6(m.key,m.name,pin)).join('')
  const from=assigned?.from.map(k=>p.weapons[k]).join('、')
  return `<label class="assign6"><span>${esc(caption)}${from?`<small>换下 ${esc(from)}</small>`:''}</span><select aria-label="${esc(caption)} 分配模型" data-pin6="${key}">${option}</select></label>`
 }).join('')
 return `<div data-models6><details class="bundle6 assignList6" ${open||plan.issue?'open':''}><summary>逐模型分配 <small>${plan.members.length} 个模型 · ${plan.jobs.length} 项</small></summary>${plan.issue?`<p class="warn6">${esc(plan.issue)}</p>`:'<p class="hint6">可指定装备归属，其余自动分配。</p>'}${rows}</details></div>`
}
function updateModels6(r,box,el){
 const key=el.dataset.pin6,wrap=box.querySelector('[data-models6]')
 if(!wrap)return
 const pins=modelPins6(r)
 if(key){
  if(el.value)pins[key]=el.value
  else delete pins[key]
 }
 if(Object.keys(pins).length)r.pins=pins
 else delete r.pins
 wrap.outerHTML=modelEditor6(r,!!wrap.querySelector('details[open]'))
 if(key)box.querySelector('[data-pin6="'+key+'"]')?.focus({preventScroll:true})
}
function modelText6(r){
 const plan=modelPlan6(r)
 if(!plan.jobs.length&&!plan.issue)return []
 if(plan.issue)return ['  待核对　'+plan.issue]
 return plan.members.filter(m=>m.codes.length).map(m=>{
  const gear=m.codes.map(code=>{const [i,j]=code.split('-');return groupsFor(r)[i].items[j].name})
  return '  '+m.name+'　'+gear.join('、')
 })
}
