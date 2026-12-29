// Trial armies use the same position, points, transport and mission checks
// as the editor. No trial may update the active list or spend real inventory.
function stockKey6(r){
 return JSON.stringify([r.id,r.adj||0,Object.entries(r.count).sort(),Object.entries(r.pins||{}).sort()])
}
function reserve6(inventory){
 const bins=new Map()
 for(const r of inventory){
  const key=stockKey6(r)
  if(!bins.has(key))bins.set(key,[])
  bins.get(key).push({r,n:r.n})
 }
 for(const d of force().dets)for(const r of d.rows){
  const binsForRow=bins.get(stockKey6(r))||[],fac=legOf(r,d)
  const entry=binsForRow.find(x=>x.n&&x.r.fac===fac)||binsForRow.find(x=>x.n&&!x.r.fac)
  if(!entry)return {issue:byID[r.id].t+' 的收藏不足，请核对所属派系、人数、装备和逐模型分配。'}
  entry.n--
 }
 return {left:[...bins.values()].flat().filter(x=>x.n)}
}
function mandatoryKit6(r){
 // Keep every existing selection. Complete only mandatory groups.
 const options=groupsFor(r)
 for(const [i,g] of options.entries()){
  if(!g.must&&!g.perModel)continue
  const ls=lines6(r)
  if(g.when&&!g.when.every(k=>ls.some(l=>l.i===k))||g.unless?.some(k=>ls.some(l=>l.i===k)))continue
  const pool=g.pool?g.pool.reduce((n,k)=>n+bodies(r)[k],0):nModels(r)
  let need=(g.perModel?pool:g.cap||1)-ls.filter(l=>l.i===i).reduce((n,l)=>n+l.n*(l.v.weight||1),0)
  const choices=g.items.map((v,j)=>({v,key:i+'-'+j})).filter(({v})=>!v.unknown&&!v.denied)
  for(const {v,key} of choices.sort((x,y)=>x.v.v-y.v.v)){
   if(need<=0)break
   const weight=v.weight||1,n=Math.min(Math.floor(need/weight),(g.each==='models'?pool:g.each||pool+need)-(r.count[key]||0))
   if(n>0){r.count[key]=(r.count[key]||0)+n;need-=n*weight}
  }
 }
}
function draftRow6(e,src,d,k){
 const t=chartIndex(d),r={id:e.id,adj:src?.adj||0,count:{...src?.count},note:src?.note||'',prime:t.requiredPrime?.[k]||'',extra:''}
 if(src?.pins)r.pins=structuredClone(src.pins)
 if(k!==e.role){
  if(src){r.seat=k;if(!seated(r,d))return}
  else sit(r,d,k)
 }
 if(hasTag(e,'selectCult'))r.cult=t.leaderCult||d.rows.map(cultOf).find(Boolean)||Object.keys(policy.cultures)[0]
 if(!src){
  if(t.requiredUpgrade){
   const g=groupsFor(r).findIndex(g=>g.tag===t.requiredUpgrade)
   if(g>=0)r.count[g+'-0']=1
  }
  mandatoryKit6(r)
 }
 if(missionRule6()?.patrol)r.missionGroup='reaction'
 return r
}
function draftRoutes6(stock){
 const a=force(),primary=chartIndex(a.dets[0]),m=missionRule6(),result=[...a.dets]
 const first=unlocks()[0]
 for(const [k,t] of charts.entries()){
  if(!missionChart6(t)||!mayJoin(t)||t.fac&&t.fac!==a.fac||t.side&&t.side!==a.side)continue
  if(t.i&&t.i!==orgId(a.fac)||t.doctrine&&t.doctrine!==a.doctrine||t.army&&!matchesArmy(t))continue
  if(t.typ==='辅助'){
   if(t.by&&!a.dets[0].rows.some(r=>t.by[0].includes(r.id)))continue
   if(!t.by&&t.from==null&&first.aux>=first.cap)continue
  }else if(t.typ==='顶级'){
   if(first.apex>=first.top)continue
  }else if(t.typ==='附加'&&t.rank){
   if(primary.i!==policy.books.knights||t.guests&&!stock)continue
  }else if(t.typ==='战争之王'||t.typ==='统帅'){
   if(primary.i===policy.books.knights||a.dets.some(d=>chartIndex(d).typ===t.typ))continue
   if(t.typ==='统帅'&&a.limit<policy.points.warlordMinimum)continue
   if(!stock&&t.typ==='统帅'&&m?.requireRole!=='Warlord')continue
  }else continue
  if(a.dets.filter(d=>d.k===k).length>=chartAllowance(t)&&!(t.rank&&rankSponsor6(t)))continue
  // Prefer common charts. Specialist charts remain available when already
  // selected, or when they offer a slot for an actual collected model.
  if(!stock&&t.i&&t.typ!=='顶级'&&!primary.also&&!t.rank)continue
  result.push({k,fac:'',rows:[]})
 }
 return result
}
function rankSponsor6(t){
 const d=force().dets[0]
 return d.rows.find(r=>!r.prime&&!noPrime(r,d,t.rank))
}
function draftOptions6(ds,stock,target,filter=()=>true){
 const a=force(),rows=allRows(),m=missionRule6(),options=[],counts=new Map(),seen=new Set()
 for(const r of rows)counts.set(r.id,(counts.get(r.id)||0)+1)
 const entries=stock?stock.left.map(x=>[byID[x.r.id],x.r]):cards.map(e=>[e])
 const left=a.limit-sum6(rows),types=org.missions?.models
 for(const d of ds){
  const t=chartIndex(d),added=!a.dets.includes(d),{slots,used,kept}=slotsOf(d),f=factionOf(d)
  const open=k=>slots[k]>(used[k]||0)
  if(added&&t.typ==='盟军')continue
  for(const [e,src] of entries){
   const n=counts.get(e.id)||0
   if(!open(e.role)&&!t.seat||!inDet(e,d)||barred(e,d)||e.roster.side&&e.roster.side!==a.side)continue
   if(src?.fac&&e.fac==='Common'&&src.fac!==f)continue
   if(t.requiredTag&&!hasTag(e,t.requiredTag)||n&&(single6(e)||hasTag(e,'unique')))continue
   if(m?.excludeUnit===e.id||m?.mobile&&types.immobile.includes(e.id)||m?.noFly&&types.flyers.includes(e.id))continue
   if(e.roster.domain&&a.domain&&e.roster.domain!==a.domain&&orgId(a.fac)===policy.books.daemons)continue
   if(t.typ==='统帅'&&!d.rows.length&&!hasTag(e,'paragon'))continue
   const rolesHere=[e.role,...Object.keys(t.seat||{}).filter(k=>k!==e.role&&open(k)&&seatFor(e,d,k))]
   for(const k of rolesHere){
    if(!open(k)||!named6(e,d,k)||kept[k]?.left<=0&&!kept[k].ens.includes(e.en)||!filter(e,k,d))continue
    const price=src?price6(src):e.pt
    if(price>left||price<=0)continue
    const key=added&&[e.id,k,src?stockKey6(src):'',t.i,t.typ,t.rank,t.by?.[1],t.requiredPrime?.[k],t.requiredUpgrade,t.requiredTag].join('|')
    if(key&&seen.has(key))continue
    if(key)seen.add(key)
    const score=target?Math.abs(price-Math.min(target,left))/target+n*.8+(added?0.42:0)
     +(e.fac==='Common'?0.12:0)+(k==='Troops'&&n===0?-.36:0)+(k==='Transport'||k==='Heavy Transport'?0.65:0)
     +(['High Command','Command'].includes(k)&&rows.length>2?0.5:0)+(price===left?-5:0):price
    options.push({d,e,k,src,score})
   }
  }
 }
 return options.sort((x,y)=>x.score-y.score)
}
// Try choices in order. The detachment and its first unit are one change:
// a rejected attempt must not consume a slot, unlock or collected model.
function placeDraft6(options,stock,complete,routeNeed=0){
 const a=force(),m=missionRule6()
 for(const {d,e,k,src} of options){
  const r=draftRow6(e,src,d,k)
  if(!r||price6(r)<=0||m?.types&&!missionTypes6(r).every(t=>m.types.includes(t)))continue
  const added=!a.dets.includes(d),t=chartIndex(d)
  const sponsor=added&&t.rank&&a.dets.filter(x=>x.k===d.k).length>=chartAllowance(t)&&rankSponsor6(t)
  if(sponsor)sponsor.prime=t.rank
  if(added)a.dets.push(d)
  d.rows.push(r)
  let bad=sum6(allRows())>a.limit||noPrime(r,d)||chartIndex(d).typ==='盟军'&&sum6(a.dets.filter(x=>chartIndex(x).typ==='盟军').flatMap(x=>x.rows))>Math.ceil(a.limit/policy.points.alliedDivisor)
  if(!bad&&!complete){
   checkOptions(r,d,()=>bad=true)
   bad=bad||modelPlan6(r).issue
   if(chartIndex(d).requiredUpgrade&&!lines6(r).some(l=>l.g.tag===chartIndex(d).requiredUpgrade))bad=true
   if(chartIndex(a.dets[0]).ride){
    const seats={}
    if(transportWarnings6(seats).some(w=>w.r===r)&&routeNeed!==-1)bad=true
    if(routeNeed>0&&!(seats.missing<routeNeed))bad=true
   }
  }
  if(!bad&&complete)bad=warnings().length>0
  if(!bad&&(!stock||!reserve6(stock).issue))return r
  d.rows.pop()
  if(added)a.dets.pop()
  if(sponsor)sponsor.prime=''
 }
}
function seedDraft6(stock){
 const a=force(),m=missionRule6(),main=a.dets[0],primary=chartIndex(main)
 const add=(ds,test,target=0,need=0)=>placeDraft6(draftOptions6(ds,stock&&reserve6(stock),target,test),stock,false,need)
 if(m?.points&&m.points!==a.limit)return '该任务要求分数上限为 '+m.points+' 分。'
 if(m?.side&&m.side!==a.side)return '该任务的所选一方须为'+m.side+'。'
 if(primary.i===policy.books.titans&&!m?.titan)return '泰坦序列须先选择明确允许泰坦的任务。'
 for(const d of a.dets){
  const t=chartIndex(d)
  if(!missionChart6(t))return t.cn+'不能用于当前任务或攻守方。'
  if(t.doctrine&&!a.doctrine)a.doctrine=t.doctrine
  if(t.typ==='盟军'){
   if(!d.fac&&m?.allyFac)d.fac=m.allyFac
   if(!d.fac||d.fac===a.fac)return '请为盟军分队指定与主力不同的派系。'
   if(!a.doctrine&&m?.doctrine)a.doctrine=m.doctrine
  }
  for(const r of d.rows){
   if(m?.patrol&&!r.missionGroup)r.missionGroup='reaction'
   if(!stock)mandatoryKit6(r)
  }
 }
 if(m?.requireUnit&&!allRows().some(r=>r.id===m.requireUnit)){
  if(!add(a.dets,e=>e.id===m.requireUnit))return '当前派系、编制或可用单位无法满足任务必选的'+byID[m.requireUnit].t+'。'
 }
 if(m?.tzeentchMinimum){
  const ids=org.missions.models.tzeentch,fac=byID[ids[0]].fac
  let ally=a.dets.find(d=>chartIndex(d).typ==='盟军'&&factionOf(d)===fac&&d.rows.every(r=>ids.includes(r.id)))
  if(!ally){
   ally={k:charts.findIndex(t=>t.typ==='盟军'&&!t.i),fac,rows:[]}
   a.dets.push(ally)
  }
  while(sum6(ally.rows)<m.tzeentchMinimum)if(!add([ally],e=>ids.includes(e.id),m.tzeentchMinimum-sum6(ally.rows)))return '须为任务补足至少 '+m.tzeentchMinimum+' 分的奸奇恶魔盟军。'
 }
 for(const d of a.dets){
  const t=chartIndex(d)
  if(t.army&&!matchesArmy(t)){
   const r=add([main,d],(e,k)=>t.army[0].includes(e.id)&&(!t.leaderCult||k==='High Command'&&(!e.roster.cult||e.roster.cult===t.leaderCult)))
   if(!r)return t.cn+'须有'+t.army[1]+'，请核对分数和可用单位。'
   if(t.leaderCult&&!byID[r.id].roster.cult)r.cult=t.leaderCult
  }
  if(t.typ==='统帅'&&!d.rows.some(r=>hasTag(byID[r.id],'paragon'))&&!add([d],e=>hasTag(e,'paragon')))return t.cn+'须有可用的典范模型。'
 }
 // Named officers take precedence over generic command slots. Always
 // recalculate after placing an officer, as one can unlock several charts.
 for(const u of unlocks()){
  const leads=u.f?a.dets.filter(d=>chartIndex(d).typ==='盟军'&&factionOf(d)===u.f):[main,...a.dets.filter(d=>chartIndex(d).typ==='顶级'&&factionOf(d)===a.fac)]
  for(const d of u.lone){
   const t=chartIndex(d)
   if(!add(leads,(e,k)=>k==='Command'&&t.by[0].includes(e.id)))return t.cn+'需要'+t.by[1]+'占用指挥位。'
  }
  if(!u.f&&[policy.books.knights,policy.books.titans].includes(primary.i))continue
  for(;;){
   const state=unlocks().find(x=>x.f===u.f),apex=state.apex>state.top
   if(!apex&&state.aux<=state.cap)break
   if(!add(leads,(e,k)=>apex?k==='High Command'||k==='Command'&&envoy6(e):k==='Command'||k==='High Command'))return '没有足够的可用指挥位解锁已有分队。'
  }
 }
 for(const d of a.dets)if(!d.rows.length){
  const t=chartIndex(d),target=Math.min(240,a.limit/8)
  if(t.typ==='主力'&&primary.i===policy.books.titans)add([d],(e,k)=>k==='Lords of War',a.limit)
  if(!d.rows.length&&t.typ==='主力'&&!m?.types&&!primary.ride)add([d],(e,k)=>k==='High Command'||k==='Command',target)
  if(!d.rows.length&&!add([d],()=>true,target)){
   // A passenger can open the first transport slot in a drop formation.
   if(!primary.ride||!add([d],()=>true,target,-1))return t.cn+'没有能在剩余分数内编入的'+(stock?'收藏':'')+'单位。'
  }
 }
 if(primary.ride&&org.transport){
  const shortage={}
  transportWarnings6(shortage)
  while(shortage.missing){
   if(!add(draftRoutes6(stock),e=>org.transport.profiles[e.id-1000].bay,0,shortage.missing))break
   transportWarnings6(shortage)
  }
 }
 for(const d of a.dets){
  const t=chartIndex(d)
  if(t.rank&&a.dets.filter(x=>x.k===d.k).length>chartAllowance(t)){
   const sponsor=rankSponsor6(t)
   if(sponsor)sponsor.prime=t.rank
  }
 }
 if(m?.requireRole&&!allRows().some(r=>byID[r.id].role===m.requireRole)){
  if(!add(draftRoutes6(stock),e=>e.role===m.requireRole))return '任务要求编入'+roles[m.requireRole]+'，请检查分数、编制与可用单位。'
 }
 if(m?.moreVehicles){
  const balance=()=>allRows().map(missionTypes6).reduce((s,ts)=>s+(ts.every(t=>t==='Vehicle')?1:ts.includes('Vehicle')?0:-1),0)
  while(balance()<=0)if(!add(a.dets,e=>missionTypes6({id:e.id,count:{}}).every(t=>t==='Vehicle')))return '本任务需要更多纯载具单位。'
 }
 if(m?.patrol){
  const points=()=>sum6(allRows().filter(r=>r.missionGroup==='patrol'))
  while(2*points()>sum6(allRows()))if(!add(a.dets,()=>true,2*points()-sum6(allRows())))return '反应部队的分数不足，请检查巡逻队分组。'
 }
 return warnings()[0]
}
// Spend small remainders on optional extra bodies in newly raised units.
// Never grow an existing choice or a row sourced from the collection.
function growDraft6(original){
 const a=force()
 for(const [i,d] of a.dets.entries())for(const r of d.rows.slice(original.dets[i]?.rows.length||0)){
  const left=a.limit-sum6(allRows())
  if(!left)return
  for(const [g,group] of groupsFor(r).entries()){
   if(!group.cap||group.must||group.perModel)continue
   for(const [j,v] of group.items.entries()){
    if(!v.delta?.some(n=>n>0)||v.delta.some(n=>n<0)||v.unknown||v.v<=0)continue
    const key=g+'-'+j
    if(r.count[key])continue
    for(let n=Math.min(group.cap,Math.floor((a.limit-sum6(allRows()))/v.v));n>0;n--){
     r.count[key]=n
     if(!warnings().length)break
     delete r.count[key]
    }
   }
  }
 }
}
function draftArmy6(source,stock){
 if(stock)stock=stock.filter(r=>!r.loose&&!heldStock(r))
 if(!source.fac)return {issue:'请先选择主力派系。'}
 const previous=draftView6
 try{
  const a=draftView6=structuredClone(source),m=missionRule6(),main=a.dets[0],book=orgId(a.fac)
  if(sum6(allRows())>a.limit)return {issue:'已有单位超出分数上限。'}
  if(stock){
   const {issue}=reserve6(stock)
   if(issue)return {issue}
  }
  // A mission can require a particular allegiance. Never change a side
  // that the player already chose, or assume a mission permits Titans.
  const fixed=stock?.filter(r=>inArmy(byID[r.id],a.fac)).map(r=>byID[r.id].roster.side).filter(Boolean)||[]
  if(!a.side)a.side=m?.side||a.dets.map(d=>chartIndex(d).side).find(Boolean)||allRows().map(r=>byID[r.id].roster.side).find(Boolean)
    ||armyChoices(a).map(([k,s])=>choiceSpec(s).sides?.[a[k]]).find(Boolean)||(new Set(fixed).size===1&&fixed[0])
    ||(foes.includes(a.fac)||book===policy.books.daemons?'叛乱派':'忠诚派')
  if(!main.k&&!main.rows.length&&(book===policy.books.knights||book===policy.books.titans&&m?.titan)){
   const k=charts.findIndex(t=>t.i===book&&t.typ==='主力')
   if(k>=0)main.k=k
  }
  const issue=seedDraft6(stock)
  if(issue)return {issue}
  let best=a
  for(const target of [Math.min(285,a.limit/10),160,365]){
   const b=draftView6=structuredClone(a)
   while(sum6(allRows())<b.limit){
    const entries=stock&&reserve6(stock)
    if(entries&&!entries.left.length)break
    const choices=draftOptions6(draftRoutes6(stock),entries,target)
    if(!placeDraft6(choices,stock,true))break
   }
   if(!stock)growDraft6(source)
   const bad=warnings()[0]||(stock&&reserve6(stock).issue)
   if(bad)return {issue:bad}
   if(sum6(allRows())>sum6(best.dets.flatMap(d=>d.rows)))best=b
   if(sum6(allRows())===a.limit)break
  }
  return {next:best}
 }finally{draftView6=previous}
}
function startDraft6(only){
 const original=force(),{next,issue}=draftArmy6(original,only?bench.supply(owned):undefined)
 if(issue)return showNotice((only?'仅用收藏未能补齐。':'未能补齐。')+issue)
 const before=allRows().length,after=next.dets.flatMap(d=>d.rows)
 if(JSON.stringify(original.dets)===JSON.stringify(next.dets))return showNotice('未找到可追加的合法单位，原表已保留。')
 if(before){
  next.name=original.name.slice(0,38)+(only?' · 收藏补齐 ':' · 补齐 ')+(armies.lists.length+1)
  armies.active=armies.lists.push(next)-1
 }else Object.assign(original,next)
 recentRemove=null;opened='';previewOffer=null
 redraw6()
 if(!saveError)showNotice((before?'已另建副本，原表保留。':'')+'新增 '+(after.length-before)+' 支单位，共 '+num6(sum6(after))+' 分，剩余 '+num6(next.limit-sum6(after))+' 分。')
}
function draftTools6(a){
 if(!a.fac)return ''
 return `<div class="tools6">${btn6('draft6',hasRows(a)?'保留已选并补齐':'自动建军','plus','solid6')}${btn6('stock6','仅用收藏补齐','box')}</div>
 <p class="hint6">${hasRows(a)?'保留原表，在副本中补齐。':''}按当前主力、任务和分数尝试补足单位及可解锁的分队。仅用收藏时按整队匹配军团、人数和装备，未指定军团的通用模型可共用。<a href="#owned">查看收藏</a></p>`
}
