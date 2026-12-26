// 40K points games. Work on a detached copy. Reuse the editor's rules and
// the real nth-copy cost, including required upgrades and selected options.
function draftDet40(a){
 const ds=(facs.get(a.fac).dets||[]).filter(d=>d.m)
 if(!ds.length)return
 for(const r of a.rows){
  const u=units.get(r.u),j=joins(a,u)
  if(!j)continue
  if(j.d&&!anyDet(a,j.d))a.dets.push(j.d[0])
  if(j.nw&&r.w&&!mayRule(a,u)){
   const d=ds.find(x=>x.m.wl&&u.fk.includes(x.m.wl))
   if(d&&!a.dets.includes(d.en))a.dets.push(d.en)
  }
 }
 if(a.dets.length)return
 const chapter=chaptersIn(a)[0]
 const score=d=>Number(!!(d.m.need||d.m.ban||d.m.all))*10+(chapter&&d.m.ch===chapter?-2:d.m.ch?3:0)-d.m.dp
 const best=ds.filter(d=>!d.m.ch||!chapter||chapter===d.m.ch).sort((x,y)=>score(x)-score(y))[0]
 if(best)a.dets.push(best.en)
}
function draftUpgrade40(ds,r){
 if(r.e)return
 for(const d of ds)if(d.m.all){
  const e=d.m.e.find(x=>x[4].includes(r.u))
  if(e){r.e=e[1];return}
 }
}
// Reserve existing rows before filling gaps. A roster note may have been
// edited since enlistment. Size, gear, composition and pins still must match.
function draftStock40(a,inventory){
 const stock=new Map()
 for(const r of inventory){
  const key=sameRow(r),x=stock.get(key)
  if(x)x.n+=r.n
  else stock.set(key,{key,r,n:r.n,first:a.rows.length})
 }
 const unmatched=[]
 for(const r of a.rows){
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
 const supports=a.rows.filter(r=>!r.to&&has(units.get(r.u),'S')).sort((x,y)=>leadsOf(a,x).length-leadsOf(a,y).length)
 for(const r of supports){
  const keys=leadsOf(a,r)
  const host=a.rows.find(x=>keys.includes(x.u)&&!x.to&&x!==r&&!attached(a,x).some(z=>has(units.get(z.u),'S'))&&
   (!r.e||!x.e&&!attached(a,x).some(z=>z.e))&&(!r.ride||r.ride===x.ride))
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
   if(has(x.u,'S')||has(x.u,'D')||!Object.hasOwn(carrierOf(v).seats,x.u.k)||!available40(a,x))continue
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
   const x=pool.filter(x=>x.regular&&legal(x.u)&&!has(x.u,'S')&&available40(a,x)).sort((l,r)=>Number(r.focus)-Number(l.focus)||Number(has(l.u,'E'))-Number(has(r.u,'E')))[0]
   if(x)chief=draftAdd40(a,x)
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
 const cap=sizeRule(a)?Infinity:candidates.reduce((n,x)=>n+(x.stock?.n||1),0)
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
function standardDraft40(source,inventory){
 const a=structuredClone(source)
 const stock=inventory&&draftStock40(a,inventory)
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
function startStandard40(a,inventory){
 const {next,issue}=standardDraft40(a,inventory)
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
 <p class="hint6">仅用收藏时，已选单位也计入库存。按整支单位匹配人数、装备及逐模型分配，不拆队或修改收藏。<a href="#owned">查看收藏</a></p>`
}
