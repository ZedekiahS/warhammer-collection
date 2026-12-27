// 40K points games. Work on a detached copy. Reuse the editor's rules and
// the real nth-copy cost, including required upgrades and selected options.
function draftDet40(a){
 const ds=(facs.get(a.fac).dets||[]).filter(d=>d.m)
 if(!ds.length)return
 for(const r of a.rows){
  const u=units.get(r.u),j=joins(a,u)
  if(!j||A.singleDetachment&&a.dets.length)continue
  if(j.d&&!anyDet(a,j.d))a.dets.push(j.d[0])
  if(j.nw&&r.w&&!mayRule(a,u)&&(!A.singleDetachment||!a.dets.length)){
   const d=ds.find(x=>x.m.wl&&u.fk.includes(x.m.wl))
   if(d&&!a.dets.includes(d.en))a.dets.push(d.en)
  }
 }
 if(a.dets.length)return
 const chapter=chaptersIn(a)[0]
 const score=d=>Number(!!(d.m.need||d.m.ban||d.m.all))*10+(chapter&&d.m.ch===chapter?-2:d.m.ch?3:0)-(d.m.dp||0)
 const best=ds.filter(d=>(!d.m.ch||!chapter||chapter===d.m.ch)&&!A.forbiddenDets?.some(([c,k])=>c===chapter&&k===d.en)).sort((x,y)=>score(x)-score(y))[0]
 if(best)a.dets.push(best.en)
}
function draftUpgrade40(ds,r){
 if(r.e)return
 for(const d of ds)if(d.m.all){
  const e=d.m.e.find(x=>x[4].includes(r.u))
  if(e){r.e=e[1];return}
 }
}
// In split/merge mode a model keeps its type, initial kit (including fixed
// variants) and all its exchanges together. Model numbers are local to a row.
const bodySlot40=b=>JSON.stringify([b.type,b.stock])
function modelParts40(r){
 const plan=plan40(r)
 if(plan.issues.length||gearWarnings({rows:[r]}).length||plan.bodies.length!==models(r))return
 const parts=new Map()
 for(const b of plan.bodies){
  const slot=bodySlot40(b),keys=b.jobs.filter(j=>!j.partner).map(j=>j.key).sort()
  const id=JSON.stringify([slot,keys,(b.equipped||b.stock).slice().sort()])
  if(!parts.has(id))parts.set(id,{id,slot,keys,n:0})
  parts.get(id).n++
 }
 return parts
}
function regroupStock40(a,u,rows){
 const available=new Map(),sources=[]
 for(const r of rows){
  const parts=modelParts40(r)
  if(!parts)continue
  sources.push([r,parts])
  for(const p of parts.values()){
   if(!available.has(p.id))available.set(p.id,{...p,n:0})
   available.get(p.id).n+=p.n*r.n
  }
 }
 for(const r of a.rows)if(r.u===u.k){
  const parts=modelParts40(r)
  if(!parts)return {issue:u.n+' 的模型分配有冲突，请先核对原表。'}
  for(const p of parts.values()){
   const have=available.get(p.id)
   if(!have||have.n<p.n)return {issue:u.n+' 的同类模型或对应装备不足，无法按原配置拆并。'}
   have.n-=p.n
  }
 }
 const choices=[],usage=new Map(),recipes=new Set(),first=a.rows.length
 function offer(r,parts){
  if(!parts)return
  const ids=[...parts.values()],n=Math.min(...ids.map(p=>Math.floor((available.get(p.id)?.n||0)/p.n)))
  if(!n)return
  const key=JSON.stringify([r.s,r.mix||0,ids.map(p=>[p.id,p.n]).sort()])
  if(recipes.has(key))return
  recipes.add(key)
  usage.set(sameRow(r),parts)
  choices.push({r,first,n,parts,usage,available})
 }
 // Keep the original row (and its notes and manual assignments) when possible.
 for(const [r,parts] of sources)offer(r,parts)
 const slots=new Map()
 for(const p of available.values())if(p.n){
  if(!slots.has(p.slot))slots.set(p.slot,[])
  slots.get(p.slot).push(p)
 }
 const whole=choices.length
 // Choose counts of identical models, not permutations. Rebuild explicit
 // pins, then let the regular loadout solver verify the new squad as a whole.
 for(const [s] of patrol(a)?patrolSizes(a,u):u.buy.s)for(const [mix] of mixes40({u:u.k,s}).entries()){
  const row={u:u.k,s,note:'',g:{},...mix&&{mix}},bodies=bodies40(row)
  if(!bodies.length||bodies.length!==models(row))continue
  const groups=new Map()
  for(const b of bodies){
   const id=bodySlot40(b)
   if(!groups.has(id))groups.set(id,[])
   groups.get(id).push(b.id)
  }
  const groupsToFill=[...groups].map(([id,ids])=>({ids,opts:slots.get(id)||[]}))
  if(groupsToFill.some(g=>g.opts.reduce((n,p)=>n+p.n,0)<g.ids.length))continue
  const assignment=new Map(),start=choices.length
  // Bound exploration when a collection has many different specialists.
  let remaining=3000
  function select(group,index,used){
   if(--remaining<0||choices.length-start>=24)return
   if(group===groupsToFill.length){
    const r={...row,g:{}}
    for(const [p,ids] of assignment)for(const k of p.keys){
     r.g[k]=(r.g[k]||0)+ids.length
     ;((r.pins??={})[k]??=[]).push(...ids)
    }
    const parts=modelParts40(r)
    if(parts&&parts.size===assignment.size&&[...assignment].every(([p,ids])=>parts.get(p.id)?.n===ids.length))offer(r,parts)
    return
   }
   const {ids,opts}=groupsToFill[group]
   if(used===ids.length)return select(group+1,0,0)
   const p=opts[index]
   if(!p)return
   const max=Math.min(ids.length-used,p.n)
   for(let count=max;count>=0;count--){
    if(count)assignment.set(p,ids.slice(used,used+count))
    select(group,index+1,used+count)
    assignment.delete(p)
   }
  }
  select(0,0,0)
 }
 // Among equally priced new squads prefer an even distribution so that
 // per-squad weapon caps don't strand every specialist in the remainder.
 const generated=choices.splice(whole)
 for(const x of generated){
  x.imbalance=0
  for(const opts of slots.values()){
   if(opts.length===1)continue
   const taken=p=>x.parts.get(p.id)?.n||0
   const ratio=opts.reduce((n,p)=>n+taken(p),0)/opts.reduce((n,p)=>n+p.n,0)
   for(const p of opts)x.imbalance+=Math.abs(taken(p)-ratio*p.n)
  }
 }
 choices.push(...generated.sort((x,y)=>x.imbalance-y.imbalance))
 return {choices}
}
// Reserve existing rows before filling gaps. A roster note may have been
// edited since enlistment. Size, gear, composition and pins still must match.
function draftStock40(a,inventory,regroup){
 const stock=new Map(),split=new Map()
 for(const r of inventory){
  if(r.loose||keepOnShelf(r))continue
  const u=units.get(r.u)
  if(regroup&&u.load&&(u.buy.s.length>1||patrol(a)&&u.boardingSizes?.length)){
   if(!split.has(r.u))split.set(r.u,[])
   split.get(r.u).push(r)
   continue
  }
  const key=sameRow(r),x=stock.get(key)
  if(x)x.n+=r.n
  else stock.set(key,{key,r,n:r.n,first:a.rows.length})
 }
 const unmatched=[]
 for(const r of a.rows){
  if(split.has(r.u))continue
  const x=stock.get(sameRow(r))
  if(x?.n)x.n--
  else unmatched.push(r)
 }
 for(const r of unmatched){
  const key=sameRow({...r,note:''})
  const x=[...stock.values()].find(x=>x.n&&x.r.u===r.u&&sameRow({...x.r,note:''})===key)
  if(!x)return {issue:units.get(r.u).n+' 的收藏数量或配置与已选单位不符，请核对人数、装备和逐模型分配。'}
  x.n--
 }
 const byUnit=new Map()
 for(const [k,rows] of split){
  const {choices,issue}=regroupStock40(a,units.get(k),rows)
  if(issue)return {issue}
  if(choices.length)byUnit.set(k,choices)
 }
 for(const x of stock.values())if(x.n){
  if(!byUnit.has(x.r.u))byUnit.set(x.r.u,[])
  byUnit.get(x.r.u).push(x)
 }
 return {byUnit}
}
// Count additions in this trial only. Failed transport and point-budget
// trials roll back rows and therefore release their stock automatically.
function available40(a,x){
 if(!x.stock)return true
 const {first,key,n}=x.stock
 if(x.stock.parts){
  const {available,usage,parts}=x.stock
  const need=new Map([...parts].map(([id,p])=>[id,p.n]))
  for(const r of a.rows.slice(first))if(r.u===x.u.k){
   for(const [id,p] of usage.get(sameRow(r)))need.set(id,(need.get(id)||0)+p.n)
  }
  return [...need].every(([id,count])=>available.get(id).n>=count)
 }
 let used=0
 for(let i=first;i<a.rows.length;i++)if(a.rows[i].u===x.u.k&&sameRow(a.rows[i])===key&&++used>=n)return false
 return true
}
function draftPool40(a,ds,stock){
 const chapters=chaptersIn(a),ban=(A.ban||[]).filter(([c])=>chapters.includes(c)).flatMap(x=>x[1])
 const out=[]
 for(const u of G.units){
  if(!u.buy||u.leg||stock&&!stock.has(u.k)||ban.includes(u.k)||ds.some(d=>d.m.ban?.includes(u.k)))continue
  if(u.f!==a.fac&&!(stock&&joins(a,u)?.bal))continue
  if((!stock||chapters.length)&&u.fk.some(k=>A.chapters?.[k]&&!chapters.includes(k)))continue
  const j=joins(a,u)
  if(!j||allyBar(a,j).some(Boolean))continue
  const regular=native(a,u),line=has(u,'B')||ds.some(d=>d.m.bl?.includes(u.k))
  const focus=ds.some(d=>d.m.wl&&u.fk.includes(d.m.wl))
  const choices=stock?stock.get(u.k):u.buy.s.map(([s])=>({r:{...fresh(u,a),s}}))
  for(const choice of choices){
   const r={...choice.r,e:''}
   draftUpgrade40(ds,r)
   out.push({u,r,line,regular,focus,price:costOf(a,r),stock:stock&&choice})
  }
 }
 return out.sort((x,y)=>x.price-y.price)
}
function draftAdd40(a,x){
 const r=addRow(a,x.r)
 r.e=x.r.e
 return r
}
// Attach unplaced supports and supply empty dedicated transports before
// spending the remaining points. Never reassign a player's existing links.
function draftLinks40(a,pool){
 const supports=a.rows.filter(r=>!r.to&&(has(units.get(r.u),'S')||units.get(r.u).mustAttach)).sort((x,y)=>leadsOf(a,x).length-leadsOf(a,y).length)
 for(const r of supports){
  const keys=leadsOf(a,r),leader=units.get(r.u)
  const fits=x=>leader.mustAttach?pair40(units.get(x.u),[...attached(a,x),r]):!attached(a,x).some(z=>has(units.get(z.u),'S'))
  const host=a.rows.find(x=>keys.includes(x.u)&&!x.to&&x!==r&&fits(x)&&
   (A.singleDetachment||!r.e||!x.e&&!attached(a,x).some(z=>z.e))&&(!r.ride||r.ride===x.ride))
  if(host)r.to=host.id
  else{
   const body=pool.find(x=>keys.includes(x.u.k)&&available40(a,x)&&a.rows.filter(v=>units.get(v.u).en===x.u.en).length<mostOf(a,x.u))
   if(!body)continue
   const added=draftAdd40(a,body)
   if(r.ride)added.ride=r.ride
   r.to=added.id
  }
 }
 for(const v of a.rows){
  if(!has(units.get(v.u),'D')||!activeCarrier(v)||loadOf(a,v).riders.length)continue
  const accepts=r=>{
   if(r.to||r.ride||r.split||r===v||!Object.hasOwn(carrierOf(v).seats,r.u))return false
   r.ride=v.id
   const fits=()=>{
    let ok=true
    transportWarnings(a,x=>{if(x===v||x===r)ok=false})
    return ok
   }
   if(fits())return true
   if(canSplit(v,r)){
    r.split=-1
    if(fits())return true
    delete r.split
   }
   delete r.ride
   return false
  }
  if(a.rows.some(accepts))continue
  for(const x of pool){
   if(x.u.mustAttach||has(x.u,'S')||has(x.u,'D')||!Object.hasOwn(carrierOf(v).seats,x.u.k)||!available40(a,x))continue
   if(!x.regular&&joins(a,x.u)!==joins(a,units.get(v.u)))continue
   if(a.rows.filter(r=>units.get(r.u).en===x.u.en).length>=mostOf(a,x.u))continue
   if(accepts(draftAdd40(a,x)))break
   a.rows.pop();a.next--
  }
 }
}
function draftBase40(a,ds,pool,stock){
 for(const r of a.rows)draftUpgrade40(ds,r)
 for(const {m} of ds){
  if(!m.need)continue
  const [n,ks]=m.need,have=a.rows.filter(r=>ks.includes(r.u))
  const opts=pool.filter(x=>ks.includes(x.u.k))
  while(have.length<n){
   const x=opts.find(x=>!have.some(r=>r.u===x.u.k)&&available40(a,x))||opts.find(x=>available40(a,x))
   if(!x)break
   have.push(draftAdd40(a,x))
  }
  if(m.exactChar){
   let left=m.exactChar-have.filter(r=>r.character).length
   for(const r of have.filter(r=>!r.character).sort((x,y)=>Number(!!(y.w||y.e))-Number(!!(x.w||x.e))))
    if(left>0){r.character=true;left--}
  }
 }
 // Daemonic allies require a matching battleline for each other unit.
 for(const god of ['1','2','3','4']){
  const allied=a.rows.map(r=>units.get(r.u)).filter(u=>has(u,god)&&joins(a,u)?.bal)
  const deficit=allied.length-2*allied.filter(u=>has(u,'B')).length
  if(deficit<=0)continue
  if(stock){
   for(let i=0;i<deficit;i++){
    const x=pool.find(x=>has(x.u,'B')&&has(x.u,god)&&joins(a,x.u)?.bal&&available40(a,x))
    if(x)draftAdd40(a,x)
   }
   continue
  }
  const line=G.units.find(u=>u.buy&&!u.leg&&has(u,'B')&&has(u,god)&&joins(a,u)?.bal)
  if(line)for(let i=0;i<deficit;i++)addRow(a,fresh(line,a))
 }
 draftLinks40(a,pool)
 const required=ds.find(d=>d.m.need?.[2])?.m.need[1]
 const legal=u=>mayRule(a,u)&&(!required||required.includes(u.k))&&ds.every(d=>!d.m.lordKeys||d.m.lordKeys.includes(u.k))
 const mandatory=a.rows.filter(r=>has(units.get(r.u),'M')&&mayRule(a,units.get(r.u)))
 let chief=a.rows.find(r=>r.w)
 if(!chief){
  chief=(mandatory.length?mandatory:a.rows).find(r=>legal(units.get(r.u)))
  if(!chief&&!mandatory.length){
   const x=pool.filter(x=>x.regular&&legal(x.u)&&!has(x.u,'S')&&available40(a,x)).sort((l,r)=>Number(r.focus)-Number(l.focus)||Number(!!l.u.mustAttach)-Number(!!r.u.mustAttach)||Number(has(l.u,'E'))-Number(has(r.u,'E')))[0]
   if(x){
    chief=draftAdd40(a,x)
    if(x.u.mustAttach)draftLinks40(a,pool)
   }
  }
  if(chief)chief.w=true
 }
 for(const r of a.rows)if((r.w||r.e)&&!has(units.get(r.u),'C')&&charChoices40(a,r).length)r.character=true
 return chief
}
// Prefer varied units and battleline, trying a few different price targets.
// Each proposed addition has to pass the same checks as a hand-built list.
function draftFill40(base,pool,target){
 const a=structuredClone(base),limit=limitOf(a),used=new Map()
 for(const r of a.rows){const n=units.get(r.u).en;used.set(n,(used.get(n)||0)+1)}
 const candidates=pool.filter(x=>x.regular&&!has(x.u,'S')&&!has(x.u,'D')&&!has(x.u,'M'))
 const minimum=candidates[0]?.price
 let left=limit-total(a)
 const cap=ruleLimits(a)?Infinity:candidates.reduce((n,x)=>n+(x.stock?.n||1),0)
 for(let i=0;i<cap&&left>0;i++){
  const opts=[]
  for(const x of candidates){
   const n=used.get(x.u.en)||0
   if(n>=mostOf(a,x.u)||!available40(a,x))continue
   const row={...x.r,id:a.next}
   const pts=n?costOf({...a,rows:[...a.rows,row]},row):x.price
   if(pts>left||pts<=0)continue
   const rank=(x.focus?-2:0)+(x.line?-1:0)+n*2+Number(has(x.u,'C'))+Number(has(x.u,'E'))
   const score=pts===left?-100:rank+Math.abs(pts-target)/target+(pts<left&&left-pts<minimum?3:0)
   opts.push({x,score})
  }
  opts.sort((x,y)=>x.score-y.score)
  let added=false
  for(const {x} of opts){
   draftAdd40(a,x)
   if(!warnings(a).length){
    used.set(x.u.en,(used.get(x.u.en)||0)+1)
    left=limit-total(a);added=true;break
   }
   a.rows.pop();a.next--
  }
  if(!added)break
 }
 return a
}
function standardDraft40(source,inventory,regroup=false){
 const a=structuredClone(source)
 const stock=inventory&&draftStock40(a,inventory,regroup)
 if(stock?.issue)return stock
 draftDet40(a)
 const ds=detsOf(a),pool=draftPool40(a,ds,stock?.byUnit)
 if(stock&&!pool.length&&!a.rows.length)return {issue:'收藏里没有适用的常规单位，请先在收藏中登记本军。'}
 if(!a.rows.length&&pool[0]?.price>limitOf(a))return {issue:'本派系最低需要 '+pool[0].price+' 分，请提高对战规模。'}
 const chief=draftBase40(a,ds,pool,stock)
 if(!chief)return {issue:'未找到可用的军阀，请核对派系、分队及剩余分数。'}
 const errors=warnings(a)
 if(errors.length)return {issue:errors[0]}
 let best=a
 for(const target of [150,105,210]){
  const next=draftFill40(a,pool,target)
  if(total(next)>total(best))best=next
  if(total(best)===limitOf(a))break
 }
 return {next:best}
}
function startStandard40(a,inventory,regroup=false){
 const {next,issue}=standardDraft40(a,inventory,regroup)
 if(issue)return notice((inventory?'仅用收藏未能补齐，原表已保留。':'未补齐，原表已保留。')+issue)
 if(JSON.stringify(next)===JSON.stringify(a))return notice('未找到可追加的合法单位，原表已保留。')
 const added=next.rows.length-a.rows.length,copy=a.rows.length>0
 if(a.rows.length){
  next.name=a.name.slice(0,40)+(inventory?' · 收藏补齐 ':' · 补齐 ')+(armies.lists.length+1)
  armies.active=armies.lists.push(next)-1
 }else Object.assign(a,next)
 openRow=0;freshOffer();save()
 if(page==='army')redraw();else go('army')
 if(!unsaved)notice((copy?'已另建军表，原表保留。':'')+(added?'新增 '+added+' 支单位':'已补齐编制')+'，合计 '+num(total(next))+' 分。')
}
function standardTools40(a){
 const title=a.rows.length?'保留已选并补齐':'自动建军'
 return `<div class="tools6">${act('draft40',title,'plus','solid6')}${act('draftowned40','仅用收藏补齐','box')}</div>
 <p class="hint6">${a.rows.length?'保留原表，在副本中补齐。':''}按已选分队和分数上限补足军阀、必选单位及必要的附属和搭乘。未选分队时自动选择。新增单位默认使用初始装备，跳过传奇。</p>
 <label class="lord6"><input type="checkbox" id="regroup40"> 允许按模型拆分、合并同卡收藏</label>
 <p class="hint6">仅用收藏时，已选单位也占用库存。默认整支匹配。勾选拆并后，按同卡、同兵种、同装备重新编组，军士等必选模型须足数。原表和<a href="#owned">收藏</a>均保留。</p>`
}
