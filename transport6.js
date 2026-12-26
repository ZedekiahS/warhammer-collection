// HH3. Transport references stay on a carrier when its position changes.
// A passenger always represents a whole roster entry, including extra models.
function transportRows6(){
 if(!org.transport)return []
 const {profiles,capacityBonus}=org.transport
 return force().dets.flatMap((d,i)=>d.rows.map((r,j)=>{
  const spec=profiles[r.id-1000],bay=spec.bay,body=bodies(r)
  const models=spec.models.flatMap((m,k)=>body[k]>0?[{...m,n:body[k]}]:[])
  const total=fn=>models.reduce((s,m)=>s+m.n*fn(m),0)
  const number=total(()=>1),size=total(m=>m.bulk||1)
  const change=bay?.replace&&Object.keys(bay.replace).find(k=>r.count[k])
  const capacity=bay?(change?bay.replace[change]:bay.capacity)+(Object.hasOwn(capacityBonus,r.prime)&&!bay.multi?capacityBonus[r.prime]:0):0
  return {r,bay,capacity,models,number,size,fac:legOf(r,d),key:i+'-'+j,
   name:byID[r.id].t,label:(i+1)+'.'+(j+1)+' '+byID[r.id].t,
   canJoin:number===1&&!!models[0]?.attach,other:total(m=>!m.standard),
   fly:models.every(m=>m.fly),sky:models.every(m=>m.fly||m.grav),
   orbital:models.some(m=>m.orbital),drop:models.every(m=>m.deep||m.orbital||m.fly)||boonOf(r).grants==='Deep Strike'}
 }))
}
function setRide6(r,v){
 const carrier=transportRows6().find(c=>c.bay&&c.key===v&&c.r!==r)
 delete r.ride
 if(!carrier){delete r.joinRide;return}
 if(!carrier.r.transportId||allRows().some(o=>o!==carrier.r&&o.transportId===carrier.r.transportId)){
  const used=new Set(allRows().flatMap(row=>[row.ride,row.transportId]))
  let n=1
  while(used.has('t'+n))n++
  carrier.r.transportId='t'+n
 }
 r.ride=carrier.r.transportId
}
const passengers6=(c,rows)=>c.r.transportId?rows.filter(p=>p.r.ride===c.r.transportId):[]
const cargo6=(c,p)=>c.bay.cargo?.[p.r.id]
const occupied6=(c,ps)=>ps.reduce((s,p)=>s+(cargo6(c,p)?.[1]??p.size),0)
function transportInfo6(r){
 if(!org.transport||!r.ride&&!org.transport.profiles[r.id-1000]?.bay)return ''
 const rows=transportRows6(),self=rows.find(c=>c.r===r)
 if(!self)return ''
 const info=[]
 if(self.bay)info.push('已载 '+occupied6(self,passengers6(self,rows))+' / '+self.capacity)
 if(r.ride){
  const c=rows.find(x=>x.bay&&x.r.transportId===r.ride)
  info.push(c?(r.joinRide==='yes'?'随队搭乘 ':'搭乘 ')+c.label+'（占 '+(cargo6(c,self)?.[1]??self.size)+'）':'原运输已移除')
 }
 return info.join('　·　')
}
function transportEditor6(r,d){
 if(!org.transport)return ''
 const rows=transportRows6(),p=rows.find(o=>o.r===r)
 if(!p)return ''
 const carriers=rows.filter(c=>c.bay&&c!==p&&(!p.bay||c.bay.anyType||cargo6(c,p)||r.ride&&c.r.transportId===r.ride))
 let html=''
 if(carriers.length||r.ride){
  const target=r.ride&&carriers.find(c=>c.r.transportId===r.ride)
  const options=carriers.map(c=>opt6(c.key,c.label+'　'+occupied6(c,passengers6(c,rows))+' / '+c.capacity,target?.key))
  if(r.ride&&!target)options.unshift(opt6('lost','原运输已移除','lost'))
  html+=field('开局搭乘 · 占 '+(target&&cargo6(target,p)?.[1]!==undefined?cargo6(target,p)[1]:p.size)+' 点',
   '<select data-prop="ride">'+opt6('','未指定',r.ride)+options.join('')+'</select>')
  if(r.ride&&(p.canJoin||r.joinRide))html+=field('登车方式','<select data-prop="joinRide">'+opt6('','独立单位',r.joinRide)+opt6('yes','加入同车单位',r.joinRide)+'</select>')
 }
 if(p.bay){
  const ps=passengers6(p,rows)
  html+='<div class="hint6">运输容量 '+occupied6(p,ps)+' / '+p.capacity+'　'+(p.bay.multi?'可载多队':'限一队及附队模型')+(p.bay.light?'，不得搭载庞大模型':'')+
   (ps.length?'<br>'+ps.map(o=>esc(o.label)).join('、'):'，在乘员的「开局搭乘」中指派')+'</div>'
 }
 return html
}

// Individual eligibility before considering the rest of the manifest.
function transportFit6(c,p){
 const b=c.bay,cargo=cargo6(c,p),ms=p.models
 if(c===p)return '不能搭乘自身'
 if(p.fac&&c.fac&&p.fac!==c.fac)return '与运输载具派系不同'
 if(p.r.joinRide==='yes'&&!p.canJoin)return '仅单个指挥、专家或典范模型可以附队登车'
 if(b.only)return b.only.includes(p.r.id)?'':'只允许佩图拉博或铁制统御者登车'
 if(cargo)return ''
 if(b.walker&&(b.walkerOnly||ms.some(m=>m.type==='Walker'))){
  if(p.number!==1||ms[0].type!=='Walker')return '只能搭载一个步行机甲模型'
  return ms[0].bulk>b.walker?'步行机甲的庞大值不得超过 '+b.walker:''
 }
 if(b.light&&ms.some(m=>m.bulk))return '轻型运输不能搭载庞大模型'
 if(ms.some(m=>m.bulk>b.maxBulk||m.wounds>b.maxWounds))return '巨钻不收庞大值超过 '+b.maxBulk+' 或基础生命超过 '+b.maxWounds+' 的模型'
 if(p.other){
  if(!b.other)return '只允许步兵或典范登车'
  if(!b.anyType&&ms.some(m=>m.type==='Vehicle'))return '不得搭载载具'
  if(ms.some(m=>!m.standard&&m.bulk>b.otherBulk))return '非步兵、非典范的庞大值不得超过 '+b.otherBulk
 }
 return ''
}
// Some limits apply to the combined load. A passenger joining a squad still
// takes its own space. Super-heavy carriers may take multiple separate units.
function transportLoad6(c,ps,complete=true){
 const b=c.bay,used=occupied6(c,ps)
 if(used>c.capacity)return '已占 '+used+' / '+c.capacity+'，运输容量超出 '+(used-c.capacity)+' 点'
 const vehicles=ps.filter(p=>cargo6(c,p))
 if(vehicles.length){
  const first=vehicles[0]
  if(vehicles.some(p=>p.r.id!==first.r.id)||vehicles.length>cargo6(c,first)[0])return '超过附加载具舱位，或混用了不同载具'
 }
 if(b.other&&ps.reduce((s,p)=>s+(cargo6(c,p)?0:p.other),0)>b.other)return '非步兵、非典范的模型最多 '+b.other+' 个'
 if(b.walker&&ps.some(p=>p.models.some(m=>m.type==='Walker'))&&ps.length>1)return '步行机甲必须独占整个运输舱'
 const units=ps.filter(p=>p.r.joinRide!=='yes')
 if(!b.multi&&units.length>1)return '普通运输仅限一支单位，随队指挥、专家或典范请选「加入同车单位」'
 if(complete&&ps.length){
  if(b.command&&!ps.some(p=>p.models.some(m=>m.command)))return '指挥运输须搭载含有指挥亚型模型的单位'
  for(const p of ps)if(p.r.joinRide==='yes'&&!units.some(u=>u.models.every(m=>m.type===p.models[0].type||m.standard&&p.models[0].standard)))return '附队模型必须有可以加入的同车单位'
 }
 return ''
}

// In mandatory deployment modes an old roster may have no explicit assignments.
// Try whole units, keeping all manually assigned passengers fixed. Identical
// empty carriers are interchangeable. Never persist a trial assignment.
function transportPlan6(carriers,waiting,manifest,drop){
 const loads=carriers.map(c=>({c,ps:[...manifest.get(c)]}))
 const trial=(p,{c,ps})=>p.canJoin&&!c.bay.multi&&ps.some(o=>o.r.joinRide!=='yes')?{...p,r:{...p.r,joinRide:'yes'}}:p
 const work=waiting.map(p=>({p,options:loads.filter(x=>!transportFit6(x.c,p)&&!transportLoad6(x.c,[...x.ps,trial(p,x)],false))}))
 work.sort((a,b)=>a.p.canJoin-b.p.canJoin||a.options.length-b.options.length||b.p.size-a.p.size)
 const pending=[],mustFill=c=>drop&&c.orbital
 let best=null,budget=12000
 function visit(index){
  if(--budget<0||best&&pending.length>best.missing.length)return
  if(index===work.length){
   if(loads.some(x=>transportLoad6(x.c,x.ps)))return
   const empty=loads.filter(x=>mustFill(x.c)&&!x.ps.length).map(x=>x.c)
   if(!best||pending.length<best.missing.length||pending.length===best.missing.length&&empty.length<best.empty.length)best={missing:[...pending],empty}
   return
  }
  const {p,options}=work[index],seen=new Set()
  for(const x of options){
   if(budget<0||best&&!best.missing.length&&!best.empty.length)return
   const {c,ps}=x
   if(!ps.length){
    const key=c.r.id+'-'+c.capacity
    if(seen.has(key))continue
    seen.add(key)
   }
   ps.push(trial(p,x))
   if(!transportLoad6(c,ps,false))visit(index+1)
   ps.pop()
  }
  if(!best||pending.length<best.missing.length){
   pending.push(p)
   visit(index+1)
   pending.pop()
  }
 }
 visit(0)
 return budget<0?null:best
}
function transportWarnings6(shortage){
 if(!org.transport)return []
 const rows=transportRows6(),carriers=rows.filter(x=>x.bay),manifest=new Map(carriers.map(c=>[c,[]]))
 const t=chartIndex(force().dets[0]),route=org.transport.routes[t.en],drop=route==='drop'
 const deploys=p=>drop?p.drop:p.sky,eligible=c=>drop?c.drop:c.fly
 const out=[],warn=(p,s)=>out.push({r:p.r,text:p.label+' · '+s+'。'})
 const invalid=new Set()
 for(const p of rows)if(p.r.ride){
  const matches=carriers.filter(c=>c.r.transportId===p.r.ride)
  if(matches.length!==1){warn(p,'指定的运输已移除或编号重复，请重新指派');continue}
  const c=matches[0]
  manifest.get(c).push(p)
  const reason=transportFit6(c,p)
  if(reason){warn(p,c.label+' '+reason);invalid.add(c)}
  let next=c
  const seen=new Set([p])
  while(next){
   if(seen.has(next)){warn(p,'运输指派形成循环，请重新指派');invalid.add(c);break}
   seen.add(next)
   next=next.r.ride&&carriers.find(o=>o.r.transportId===next.r.ride)
  }
  if(route&&!deploys(p)&&!eligible(c))warn(p,t.cn+'下指定运输不具备'+(drop?'预备队部署资格，部署时会被摧毁':'飞行器亚型，部署时会被移除'))
 }
 for(const [c,ps] of manifest){
  const b=c.bay,reason=transportLoad6(c,ps)
  if(reason){warn(c,reason);invalid.add(c)}
  if(b.mandatory&&!ps.some(p=>p.r.id===b.mandatory))warn(c,'须编入'+byID[b.mandatory].t+'并指定其开局搭乘本机')
  if(b.checkSubtype&&ps.length)warn(c,'巨钻有运力与运输舱规则，单位卡未标运输亚型，请核对参赛裁定')
 }
 if(!route)return out
 const options=carriers.filter(c=>eligible(c)&&!invalid.has(c))
 const waiting=rows.filter(p=>!deploys(p)&&!p.r.ride)
 const result=drop?'部署时会被摧毁':'部署时会被移除'
 if(waiting.length&&!carriers.some(eligible)){
  if(shortage)shortage.missing=waiting.length
  const names=[...new Set(waiting.map(p=>p.name))].join('、')
  warn(waiting[0],t.cn+' · '+names+'不是'+t.ride[1]+'，须搭乘'+(drop?'可进入预备队的运输载具':'飞行运输载具')+'，军中还没有，'+result)
  return out
 }
 const plan=transportPlan6(options,waiting,manifest,drop)
 if(!plan){
  if(waiting.length)warn(waiting[0],'自动分配未能核定全部乘员，请在「开局搭乘」中指派运输')
  return out
 }
 if(shortage)shortage.missing=plan.missing.length
 for(const p of plan.missing){
  const reasons=[...new Set(options.map(c=>transportFit6(c,p)).filter(Boolean))]
  const detail=options.length&&options.every(c=>transportFit6(c,p))?reasons.join('、'):'没有足够整队登车的合法舱位'
  warn(p,t.cn+' · 未指派的 '+waiting.length+' 支中最多可搭载 '+(waiting.length-plan.missing.length)+' 支，缺 '+plan.missing.length+' 支。本队需 '+p.size+' 点，'+detail+'，'+result)
 }
 for(const c of plan.empty)warn(c,'轨道空降突击要求轨道突袭运输载具不得空舱，部署时会被摧毁')
 return out
}
