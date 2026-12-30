// Army lists, collection and backup for the generic reader. Bundled only when the data has an `army` section.
// All limits, detachments and ally rules come from the data; see codex-demo.js for the shape.
// Games that build lists in another way replace the functions named in `mode`; see squad.js, regiment.js and ranks.js.
// The page itself, the same for every game, is roster.js.
const A=G.army,armyKey='codex.'+G.id+(G.editionNo===10?'.10':'')+'.army.v1',ownKey='codex.'+G.id+'.owned.v1',mineKey='codex.'+G.id+'.mine.v1',backupApp='codex-'+G.id+(G.editionNo===10?'-10':'')+'-backup'
Object.assign(paths,{copy:'M8 8h13v13H8zM16 8V3H3v13h5',box:'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10',plus:'M12 5v14M5 12h14',close:'M5 5l14 14M19 5L5 19',save:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',file:'M5 2h9l5 5v15H5zM14 2v6h5M8 12h8m-8 4h6',list:'M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1'})
const opt=(v,n,b)=>`<option value="${esc(v)}" ${String(v)===String(b)?'selected':''}>${esc(n)}</option>`
const field=(s,x)=>`<label class="field6"><span>${esc(s)}</span>${x}</label>`
const act=(id,s,ic='',cls='',off)=>`<button class="act6 ${cls}" data-run="${esc(id)}" ${off?'disabled':''}>${ic?icon(ic,16):''}${esc(s)}</button>`
const jump=(h,s,ic='',cls='')=>`<a class="act6 ${cls}" href="#${h}">${ic?icon(ic,16):''}${esc(s)}</a>`
const desk=(k,body)=>crumbs([names[k]])+`<div class="inside catalog desk6"><h1>${names[k]}</h1>${body}</div>`
const num=n=>n.toLocaleString('zh-CN')
// Games with battle sizes spend points; the others fill the slots of a team.
const scored=!!A.sizes,mode=A.regs?hosts:A.cats?ranks:scored?{}:teams,W=scored?{army:'军队',unit:'单位',list:'军表',n:'支'}:{army:'小队',unit:'特工',list:'名单',n:'名'}
const passengers=new Set(G.units.flatMap(u=>u.transport?Object.keys(u.transport.seats):[]))
const int=(v,min,max)=>Math.min(max,Math.max(min,Math.trunc(+v||0)))
const has=(u,c)=>(u.fl||'').includes(c)
const usualSize=A.size||A.sizes?.at(-1).k||''
const blankArmy=n=>({name:`第 ${n} 支${W.army}`,size:usualSize,limit:3000,fac:'',dets:[],rows:[],next:1})
let armies={active:0,lists:[blankArmy(1)]},owned=[],unsaved=false,openRow=0,openOwn=-1,undo=null,incoming=null,beforeImport=null
let ownFind={q:'',fac:''}

// Wargear is stored as "<option index>:<English item>", sizes by model count, so a list survives small data updates.
const gearKey=(i,x)=>i+':'+x[1]
const sizeOf=r=>{if(mode.size)return mode.size(r);const s=rosterSizes(units.get(r.u));return s.find(x=>x[0]===r.s)||s[0]}
const models=r=>sizeOf(r)[2]
const gears=r=>(units.get(r.u).opt||[]).flatMap((g,i)=>g.i.map(x=>({g,i,x,n:r.g[gearKey(i,x)]||0}))).filter(l=>l.n)
function gearCost(r){
 if(mode.gear)return mode.gear(r)
 const [flat,each]=units.get(r.u).buy.b||[0,0]
 return flat+each*models(r)+gears(r).reduce((s,l)=>s+l.n*(l.x[2]||0),0)
}
const describe=r=>mode.describe?mode.describe(r):gears(r).map(l=>l.x[0]+(l.n>1?' ×'+l.n:'')).join('、')
function readRow(r,changed,a){
 const u=units.get(String(r?.u));if(!u?.buy)return null
 if(mode.read)return mode.read(u,r,changed)
 const out={u:u.k,s:sizeOf({u:u.k,s:r.s})[0],g:{},note:String(r.note||'').slice(0,420)}
 if(!patrol(a)&&u.boardingSizes?.some(s=>s[0]===out.s))out.s=u.buy.s[0][0]
 if(out.s!==r.s)changed?.add(u.n)
 const keys=new Set((u.opt||[]).flatMap((g,i)=>g.i.map(x=>gearKey(i,x))))
 for(const [k,v] of Object.entries(r.g||{}))if(keys.has(k)&&v>0)out.g[k]=int(v,1,999);else changed?.add(u.n)
 if(u.load)readLoad40(u,r,out,changed)
 return out
}
// Shared by local storage and imported files. `lost` collects units that the current data no longer has.
function readArmies(raw,lost,changed){
 if(!Array.isArray(raw?.lists)||!raw.lists.length)throw Error('no army')
 const lists=raw.lists.map(a=>{
  const fac=facs.has(a.fac)&&(mode.open?.(facs.get(a.fac))??true)?a.fac:'',rows=a.rows.map(r=>{
   const x=readRow(r,changed,a);if(!x){lost.add(r.u);return null}
   if(!scored&&r.autoKit===x.s)x.autoKit=x.s
   return {...x,...patrol(a)&&patrolRead(r),...!scored&&[1,2,3].includes(r.wave)&&{wave:r.wave},...units.get(x.u).load&&r.character&&{character:true},id:int(r.id,1,1e9),e:String(r.e||''),w:!!r.w,to:int(r.to,A.regs?-1:0,1e9),...passengers.has(x.u)&&r.ride&&!r.to&&{ride:int(r.ride,0,1e9),...r.split&&{split:int(r.split,-1,1e9)},...r.extraSeats!=null&&{extraSeats:int(r.extraSeats,0,999)}}}
  }).filter(Boolean)
  if(new Set(rows.map(r=>r.id)).size<rows.length)throw Error('duplicate id')
  const size=scored?(a.size==='x'||musterSizes().some(s=>s.k===a.size)?a.size:usualSize):facs.get(fac)?.team.v.some(v=>v[0]===a.size)?a.size:''
  const out={name:String(a.name||'未命名'+W.army).slice(0,54),size,limit:int(a.limit,1,999999),fac,dets:[...new Set(a.dets)].filter(d=>patrol(a)?patrolDets(facs.get(fac)).some(t=>patrolKey(t)===d):detOf(fac,d)),rows,next:Math.max(int(a.next,1,1e9),1,...rows.map(r=>r.id+1))}
  if(typeof a.trialId==='string'&&/^[a-z0-9-]{1,90}$/.test(a.trialId))out.trialId=a.trialId
  if(A.classified&&a.classified===true)out.classified=true
  if(hasArchiveCards&&a.showArchive===true)out.showArchive=true
  if(patrol(out)&&a.zones>0)out.zones=int(a.zones,1,99)
  if(fac)mode.tidy?.(out)
  return out
 })
 return {active:int(raw.active,0,lists.length-1),lists}
}
const supply40=k=>G.goods40&&Object.hasOwn(G.goods40,k)?G.goods40[k]:display40.get(k)
const hasArchiveCards=(G.id==='40k'||G.id==='aos')&&G.units.some(u=>u.stockOnly&&!u.buy?.own)
const showUnit=(a,u)=>!u.stockOnly||a.showArchive||patrol(a)
const stockUnit=r=>units.get(r.u)||supply40(r.u)
const stockFac=G.goods40||other40?[...G.fac,{id:'NA',n:'其他收藏'}]:G.fac
const readOwned=(raw,lost,changed)=>raw.map(r=>{
 if(G.id==='40k'&&r.stockEdition===10&&!other40)throw Error('Missing 10th edition')
 if(other40&&(r.stockEdition||11)!==G.editionNo&&!G.goods40?.[r.u]){
  const projected=projectStock40(r)
  if(!projected)lost.add(r.u)
  return projected
 }
 const good=supply40(r?.u)
 if(other40&&good?.kind==='display'){
  const matching=displayStock40(r)
  if(matching)return matching
 }
 const x=good?{u:r.u,s:good.kind,loose:true,note:'',g:{}}:readRow(r,changed)
 if(!x){lost.add(r.u);return null}
 if(typeof r.lot40==='string'&&r.lot40.length<=100)x.lot40=r.lot40
 if(r.loose===true&&scored)x.loose=true
 return {...x,...stockFlags(r),n:int(r.n,1,9999)}
}).filter(Boolean)
let lastStock40,lastView40,lastBank40
const detOf=(fac,en)=>!facs.has(fac)?undefined:mode.det?mode.det(fac,en):facs.get(fac).dets?.find(d=>d.m&&d.en===en)
function save(){
 if(unsaved)return
 try{
  if(ruleImpact.changedBank(armyKey,lastBank40)){
   unsaved=true;notice('另一页面已更新军表，本次修改未保存。请刷新后核对。');return
  }
  if(lastStock40!==localStorage.getItem(ownKey)){
   unsaved=true;notice('另一页面已更新收藏，本次修改未保存。请刷新后核对。');return
  }
  const text=JSON.stringify(armies)
  localStorage.setItem(armyKey,text);lastBank40=text
  bench.sync(owned)
  const view=JSON.stringify(owned)
  if(!other40||view!==lastView40){
   const data=other40?JSON.stringify(storageRows40()):view
   localStorage.setItem(ownKey,data)
   lastStock40=data;lastView40=view
  }
 }
 catch{unsaved=true;notice('浏览器存储不可用，请导出备份')}
 saveBrief()
}

const army=()=>armies.lists[armies.active]
const sizeRule=a=>patrol(a)?A.patrol:A.sizes?.find(s=>s.k===a.size)
const ruleLimits=a=>sizeRule(a)||(A.singleDetachment?{...A.sizes[scale(a)],n:'自定义规模'}:null)
const limitOf=a=>sizeRule(a)?.pts||a.limit
// Ally allowances are listed per battle size; a custom total uses the nearest row, and the last row above 2,000 points.
const scale=a=>{const i=A.sizes.findIndex(s=>limitOf(a)<=s.pts);return i<0?A.sizes.length-(A.singleDetachment?1:0):i}
const detsOf=a=>mode.det||patrol(a)?[]:a.dets.map(d=>detOf(a.fac,d))
const anyDet=(a,names)=>names.some(n=>a.dets.includes(n))
// How a unit may join an army: {} for its own units, a rule for allies, null when it cannot be taken.
function joins(a,u){
 if(patrol(a))return patrolAllowed(a,u).length?{}:null
 if(u.boardingOnly)return null
 if(mode.joins)return mode.joins(a,u)
 const inside=u.fk.length&&A.in.find(x=>x.f===u.f&&u.fk.includes(x.k))
 if(u.f===a.fac)return inside||{}
 if(inside||!a.fac)return null
 return A.out.find(x=>x.s===u.f&&(Array.isArray(x.to)?x.to.includes(a.fac):x.to===A.group[a.fac]))||null
}
const native=(a,u)=>{const j=joins(a,u);return !!j&&(!j.n||!!j.own)}
const enhOf=(a,en)=>patrol(a)?patrolEnh(a).find(t=>t.e[1]===en):detsOf(a).flatMap(d=>(d.m.e||[]).map(e=>({e,d}))).find(x=>x.e[1]===en)
const enhName=(a,en)=>facs.get(a.fac).dets?.flatMap(d=>d.m?.e||[]).find(e=>e[1]===en)?.[0]||en
const enhFor=(a,u)=>u.noEnhancement||joins(a,u)?.ne?[]:detsOf(a).flatMap(d=>(d.m.e||[]).filter(e=>e[4].includes(u.k)).map(e=>({e,d})))
const leadsOf=(a,r)=>[...units.get(r.u).lead||[],...(enhOf(a,r.e)?.e[5]||[])]
const canLead=(a,r)=>leadsOf(a,r).length>0
function mayRule(a,u){
 const j=joins(a,u),ds=detsOf(a)
 if(!scored||!j||has(u,'N')||u.noWarlord)return false
 if(j.nw&&!ds.some(d=>d.m.wl&&u.fk.includes(d.m.wl)))return false
 return has(u,'C')||!facs.get(a.fac).dets?.some(d=>d.m)||ds.some(d=>d.m.char?.[1].includes(u.k))
}
// The nth unit with the same name may cost more than the first ones.
function costOf(a,r){
 if(mode.cost)return mode.cost(a,r)
 const u=units.get(r.u),s=sizeOf(r),nth=a.rows.filter(x=>units.get(x.u).en===u.en).findIndex(x=>x.id===r.id)+1
 const tier=u.buy.t.findLastIndex(t=>nth>=t),row=u.f!==a.fac&&s[4]||s[3]
 return row[Math.max(0,tier)]+gearCost(r)+(enhOf(a,r.e)?.e[2]||0)
}
const total=(a,rows)=>(rows||a.rows).reduce((s,r)=>s+costOf(a,r),rows?0:mode.extra?.(a)||0)
const attached=(a,r)=>a.rows.filter(x=>x.to===r.id)
// Attached models follow their host. Split units keep one roster entry and two independent destinations.
const carrierOf=r=>units.get(r.u).transport
const vehicleName=(a,v)=>[which(a,v),...(units.get(v.u).fk||[]).map(k=>A.chapters?.[k]||k)].join(' · ')
const activeCarrier=v=>{const t=carrierOf(v);return t&&t.capacity&&!v.g[t.disables]?t:null}
const rideOf=(a,r)=>r.to?a.rows.find(o=>o.id===r.to)?.ride:r.ride
const vehicleOf=(a,id)=>id&&a.rows.find(v=>v.id===id&&activeCarrier(v))
const canSplit=(v,r)=>!!v&&carrierOf(v).split?.includes(r.u)
const mixedLimit=(m,r)=>Math.min(m.max,Math.max(0,models(r)-m.base))
function autoSeats(m,r){
 const counts=m.types&&units.get(r.u).load&&counts40(r)
 if(!counts||!m.types.every(i=>Number.isInteger(counts[i])))return
 return m.types.reduce((n,i)=>n+counts[i],0)
}
function placesOf(vehicle,r,count=models(r)){
 const t=carrierOf(vehicle),cost=t.seats[r.u],m=t.mixed?.[r.u]
 if(r.to&&t.escort?.includes(r.u))return count
 if(typeof cost!=='number')return cost?.[r.s]
 return count*cost+(m?int(r.extraSeats??autoSeats(m,r),0,mixedLimit(m,r)):0)
}
function loadOf(a,vehicle){
 const t=carrierOf(vehicle),cap=t.expands,capacity=cap&&vehicle.g[cap.gear]?cap.capacity:t.capacity
 const bays=(t.bays||(t.bay?[t.bay]:[])).map(b=>({...b,used:0}))
 const denied=[],riders=[],groups=new Set()
 let used=0
 for(const r of a.rows){
  const half=r.split&&canSplit(vehicleOf(a,r.ride),r),second=half&&r.split===vehicle.id
  if(rideOf(a,r)!==vehicle.id&&!second)continue
  const n=half?(second?Math.floor:Math.ceil)(models(r)/2):models(r),places=placesOf(vehicle,r,n)
  riders.push(r)
  if(places==null||t.requireHost?.includes(r.u)&&(!r.to||!a.rows.some(x=>x.id===r.to&&t.seats[x.u]!=null&&!t.requireHost.includes(x.u)))){denied.push(r);continue}
  if(t.byUnit)groups.add(r.to||r.id)
  else used+=places
  for(const b of bays)if(b.units.includes(r.u))b.used+=n
 }
 if(t.byUnit)used=groups.size
 const meter=`${t.byUnit?'单位':'占位'} ${used} / ${capacity}`+bays.map(b=>`　${b.label} ${b.used} / ${b.max}`).join('')
 return {used,capacity,bays,riders,denied,meter}
}
function transportWarnings(a,at){
 for(const r of a.rows){
  const v=vehicleOf(a,r.ride)
  if(r.ride){
   if(!v||r.id===r.ride)at(r,which(a,r)+' 的搭乘目标不可用，请重新选择。')
   else if(r.split&&(!canSplit(v,r)||r.split!==-1&&(!vehicleOf(a,r.split)||r.split===r.ride||r.split===r.id)))at(r,which(a,r)+' 的拆分搭乘目标无效，请重新选择。')
   if(v){
    const mix=carrierOf(v).mixed?.[r.u],max=mix&&mixedLimit(mix,r)
    if(mix){
     const auto=autoSeats(mix,r)
     if(max&&r.extraSeats==null&&auto==null||r.extraSeats>max)at(r,`请核对${which(a,r)}的${mix.label}人数（0–${max}），每名额外占 1 位。`)
     else if(r.extraSeats!=null&&auto!=null&&r.extraSeats!==auto)at(r,`${which(a,r)}的${mix.label}按原记录计 ${r.extraSeats} 名，当前模型组成有 ${auto} 名，可在搭乘选项中切换为自动计算。`)
    }
   }
  }
  const t=carrierOf(r)
  if(!t)continue
  const name=vehicleName(a,r)
  if(t.review){at(r,name+' '+t.review);continue}
  if(!activeCarrier(r))continue
  if(t.expands?.size&&!!r.g[t.expands.gear]!==(r.s===t.expands.size))at(r,name+' 的防御平台与模型数不符，请同时核对规格和换装。')
  const seen=new Set()
  for(let x=r;x;x=vehicleOf(a,x.ride)){
   if(seen.has(x.id)){at(r,name+' 的搭乘安排形成循环，请重新选择。');break}
   seen.add(x.id)
  }
  const {riders,used,capacity,denied,bays}=loadOf(a,r)
  if(!riders.length&&has(units.get(r.u),'D'))at(r,name+' 尚未分配乘客，宣告战斗编组结束时空载的专属运输会被摧毁。')
  if(riders.filter(x=>x.ride===r.id&&x.split&&canSplit(r,x)).length>1)at(r,name+' 最多可拆分 1 个单位。')
  for(const o of denied)at(a.rows.find(x=>x.id===o.to)||o,`${name} 不能搭载${which(a,o)}。${o.to?'请核对附属单位。':''}`)
  if(used>capacity)at(r,`${name} 占用 ${used} 个${t.byUnit?'单位名额':'模型位'}，容量 ${capacity}，超出 ${used-capacity} 个。`)
  for(const b of bays)if(b.used>b.max)at(r,`${name} 最多搭载 ${b.max} 个${b.label}，现有 ${b.used} 个。`)
 }
}
function transportInfo(a,r){
 const t=carrierOf(r),vehicle=vehicleOf(a,rideOf(a,r)),second=vehicleOf(a,r.split)
 const info=t?[t.review||(activeCarrier(r)?loadOf(a,r).meter:'已卸下运输舱')]:[]
 if(vehicle){
  const half=r.split&&canSplit(vehicle,r),mix=carrierOf(vehicle).mixed?.[r.u]
  info.push((r.to?'随队搭乘 ':half?Math.ceil(models(r)/2)+' 名搭乘 ':'搭乘 ')+vehicleName(a,vehicle))
  if(half)info.push(Math.floor(models(r)/2)+(second?' 名搭乘 '+vehicleName(a,second):r.split===-1?' 名独立部署':' 名待分配'))
  if(mix&&mixedLimit(mix,r))info.push(mix.label+' '+(r.extraSeats??autoSeats(mix,r)??'待确认'))
 }
 return info.join(' · ')
}
function transportMeter(a,r){
 const t=carrierOf(r)
 if(!t)return ''
 let text=t.review
 if(!text){
  if(!activeCarrier(r))text='已卸下运输舱'
  else{
   const {riders,meter}=loadOf(a,r)
   const names=riders.map(o=>which(a,o)+(o.split?'（半队）':'')).join('、')
   text=meter+' · '+(names?'已搭载 '+names:t.note||'在乘客单位的「搭乘」中选择此车，附属模型随队登车。')
  }
 }
 return `<p class="hint6" data-transport>${esc(text)}</p>`
}
function transportEditor(a,r){
 let html=transportMeter(a,r)
 if(r.to||!passengers.has(r.u))return html
 const choices=a.rows.filter(v=>v!==r&&activeCarrier(v))
 if(!choices.length&&!r.ride)return html
 if(carrierOf(r)&&!r.ride&&!choices.some(v=>placesOf(v,r)!=null))return html
 const v=vehicleOf(a,r.ride),t=v&&carrierOf(v)
 const choice=(v,id,rows)=>opt(v.id,vehicleName(a,v)+' · '+(rows.some(o=>placesOf(v,o)==null)?'不可搭载':loadOf(a,v).meter),id)
 html+=field('搭乘',`<select data-set="ride">${opt(0,'不搭乘',r.ride)}${r.ride&&!v?opt(r.ride,'原运输单位不可用',r.ride):''}${choices.map(x=>choice(x,r.ride,[r,...attached(a,r)])).join('')}</select>`)
 if(canSplit(v,r)){
  html+=field('另一半',`<select data-set="split">${opt(0,'不拆分',r.split)}${opt(-1,'独立部署',r.split)}${choices.filter(x=>x!==v).map(x=>choice(x,r.split,[r])).join('')}</select>`)
  if(r.split)html+=`<p class="hint6">两队各 ${models(r)/2} 名。附属角色随第一队搭乘，请在备注中写明两队成员。${esc(t.splitNote||'')}</p>`
 }
 const mix=t?.mixed?.[r.u],max=mix&&mixedLimit(mix,r)
 if(mix&&(max||r.extraSeats!=null)){
  const auto=autoSeats(mix,r)
  if(auto!=null&&r.extraSeats==null)html+=`<p class="hint6">按模型组成计入${esc(mix.label)} ${auto} 名，额外占 ${auto} 位。</p>`
  else{
   const options=auto!=null?opt(r.extraSeats,'原记录 '+r.extraSeats+' 名',r.extraSeats):Array.from({length:max+1},(_,i)=>opt(i,i+' 名 · 额外占 '+i+' 位',r.extraSeats)).join('')
   html+=field(mix.label,`<select data-set="extraSeats">${opt(-1,auto==null?'确认人数':'按模型组成自动计算 · '+auto+' 名',r.extraSeats??-1)}${options}</select>`)
  }
 }
 return html
}
function optionMax(g,r){
 if(!g.m)return Infinity
 const [k,a,b]=g.m
 const n=k==='n'?a:k==='m'?a*models(r):Math.floor(models(r)/a)*b
 return g.fit?max40(g,r,n):n
}
// Options without duplicates: one of each item, or one per model when every model chooses for itself.
const itemMax=(g,r)=>each40(g,r,!g.u?optionMax(g,r):g.m?.[0]==='m'?howMany40(r,g.fit?.who):1)
// Wargear and other choices noted on a unit, one option at a time
function gearWarnings(a){
 const w=[],once=new Map(),name=r=>units.get(r.u).n
 for(const r of a.rows)(units.get(r.u).opt||[]).forEach((g,i)=>{
  const ls=gears(r).filter(l=>l.i===i),n=ls.reduce((t,l)=>t+l.n,0),max=optionMax(g,r),what=ls.map(l=>l.x[0]).join('、'),at=t=>w.push(r.id?spot('open:'+r.id,t):t)
  if(n>max)at(g.t?`${name(r)} 的${g.t}选了 ${n} 项，上限 ${max} 项。`:`${name(r)} 的换装「${what}」选了 ${n} 件，现有人数最多 ${max} 件。`)
  if(g.u||g.fit?.itemCap)for(const l of ls)if(l.n>itemMax(g,r))at(`${name(r)} 的「${l.x[0]}」不能重复，选了 ${l.n} 件，最多 ${itemMax(g,r)} 件。`)
  if(g.r&&!n)at(`${name(r)} 还没有选择${g.t}。`)
  if(g.x)for(const l of ls){const k=g.t+'「'+l.x[0]+'」',o=once.get(k)||{n:0};once.set(k,{n:o.n+l.n,id:r.id})}
 })
 for(const [t,{n,id}] of once)if(n>1)w.push(spot('open:'+id,`${t}只能选 1 次，现有 ${n} 次。`))
 return w
}
// Most copies of a datasheet in one army
function mostOf(a,u){
 const s=ruleLimits(a),ds=detsOf(a),line=has(u,'B')||has(u,'D')||A.lineIf?.some(([lords,keys])=>keys.includes(u.k)&&a.rows.some(r=>r.w&&lords.includes(r.u)))||ds.some(d=>d.m.bl?.includes(u.k)||d.m.lineIf?.[1].includes(u.k)&&a.rows.some(r=>r.w&&d.m.lineIf[0].includes(r.u)))
 return has(u,'E')?1:has(u,'U')?(ds.some(d=>d.m.three?.includes(u.k))?3:1):s?s.cap*(line?2:1):Infinity
}
// Sub-factions in the list and in its detachments. Units lent by a detachment do not count.
const isLent=(a,u)=>u.fk.includes(A.lend?.k)&&anyDet(a,[A.lend?.d])
const chaptersIn=a=>[...new Set([...detsOf(a).map(d=>d.m.ch),...a.rows.map(r=>units.get(r.u)).filter(u=>!isLent(a,u)&&native(a,u)).flatMap(u=>u.fk)].filter(c=>A.chapters?.[c]))]
// What a detachment has to do with an ally rule: [missing detachments, detachments that forbid it]
const allyBar=(a,j)=>[j.d&&!anyDet(a,j.d)?j.d.map(d=>detOf(a.fac,d)?.n||d):null,j.no&&anyDet(a,j.no)?j.no.map(d=>detOf(a.fac,d)?.n||d):null]
const allyCap=(a,j)=>(j.c2&&anyDet(a,[j.c2[0]])?j.c2[1]:j.c)?.[scale(a)]
function warnings(a){
 const w=[],s=ruleLimits(a),ds=detsOf(a),name=r=>units.get(r.u).n,rows=a.rows,of=c=>rows.filter(r=>has(units.get(r.u),c))
 if(!a.fac)return ['先选择军队派系。']
 if(A.allyOnly?.includes(a.fac))return ['该派系只能作为盟军，请选择其他军队派系。']
 if(patrol(a))return patrolChecks(a)
 if(mode.warn)return [...new Set([...mode.warn(a),...gearWarnings(a)])]
 const pts=total(a),count=f=>{const m=new Map();for(const x of f)m.set(x,(m.get(x)||0)+1);return m}
 const conf=t=>w.push(spot('conf:det',t)),at=(r,t)=>w.push(spot('open:'+r.id,t))
 if(pts>limitOf(a))w.push(spot('conf:size',`全军超出 ${pts-limitOf(a)} 分。`))
 // Detachments
 const dp=ds.reduce((n,d)=>n+(d.m.dp||0),0)
 if(A.singleDetachment&&ds.length>1)conf('十版只能选择 1 个分队。')
 if(!ds.length&&facs.get(a.fac).dets?.some(d=>d.m))conf('还没有选择分队。')
 if(s?.dp!=null&&dp>s.dp&&!(ds.length===1&&dp<=(s.solo||0)))conf(`分队点用了 ${dp}，${s.n}上限为 ${s.dp}。`+(s.solo?`只选 1 个分队时可用 ${s.solo} 点的分队。`:''))
 for(const [t,n] of count(ds.map(d=>d.m.tag).filter(Boolean)))if(n>1)conf(`所选分队中有 ${n} 个带「${t}」标签，同标签只能选 1 个。`)
 for(const d of ds){
  const [n,ks,lord]=d.m.need||[0,[]],got=rows.filter(r=>ks.includes(r.u))
  if(got.length<n)conf(`分队「${d.n}」至少需要 ${n} 支：${[...new Set(ks.map(k=>units.get(k).n))].join('、')}。`)
  else if(lord&&rows.some(r=>r.w)&&!got.some(r=>r.w))conf(`分队「${d.n}」要求以${ks.map(k=>units.get(k).n).join('或')}为军阀。`)
  for(const r of rows)if(d.m.ban?.includes(r.u))at(r,`${name(r)}：分队「${d.n}」不能包含该单位。`)
 }
 army40(a,ds,at,conf)
 // Chapters: one per army, unless a detachment lends a few units of another one
 const lent=rows.filter(r=>isLent(a,units.get(r.u))),chapters=chaptersIn(a)
 if(chapters.length>1){const r=rows.findLast(r=>units.get(r.u).fk.some(c=>chapters.includes(c))),t='一支军队只能属于一个战团，现有：'+chapters.map(c=>A.chapters[c]).join('、')+'。';if(r)at(r,t);else conf(t)}
 for(const [c,d] of A.forbiddenDets||[])if(chapters.includes(c)&&a.dets.includes(d))conf(`${A.chapters[c]}不能选择「${detOf(a.fac,d).n}」分队。`)
 for(const [c,ks,t] of A.ban||[])if(chapters.includes(c)&&rows.some(r=>ks.includes(r.u)))at(rows.find(r=>ks.includes(r.u)),t+'现有：'+[...new Set(rows.filter(r=>ks.includes(r.u)).map(name))].join('、')+'。')
 if(lent.length&&!chapters.includes(A.lend.k))for(const c of ['C',''])if(lent.filter(r=>has(units.get(r.u),'C')===!!c).length>1)at(lent.at(-1),`分队「${detOf(a.fac,A.lend.d).n}」只能带 1 支${A.chapters[A.lend.k]}${c?'角色单位':'杀戮小队'}。`)
 for(const r of lent)if(r.w&&!chapters.includes(A.lend.k))at(r,`${name(r)} 不能担任军阀。`)
 // Copies of a datasheet
 for(const [en,n] of count(rows.map(r=>units.get(r.u).en))){
  const r=rows.findLast(r=>units.get(r.u).en===en),max=mostOf(a,units.get(r.u))
  if(n>max)at(r,`${name(r)} 有 ${n} 支，上限 ${max} 支。`)
 }
 // Warlord
 const lords=rows.filter(r=>r.w),able=rows.find(r=>mayRule(a,units.get(r.u))),must=of('M').filter(r=>mayRule(a,units.get(r.u)))
 if(rows.length&&!lords.length)w.push(spot(able?'open:'+able.id:'slot:|'+G.units.find(u=>u.f===a.fac&&has(u,'C')&&!has(u,'E'))?.r,'还没有指定军阀。'))
 if(lords.length>1)at(lords[1],'只能有 1 个军阀。')
 for(const r of lords)if(!mayRule(a,units.get(r.u)))at(r,`${name(r)} 不能担任军阀。`)
 if(must.length&&lords.length&&!lords.some(r=>must.includes(r)))at(must[0],`军阀必须是${must.map(name).join('或')}。`)
 // Enhancements
 const taken=rows.filter(r=>r.e).map(r=>({r,...enhOf(a,r.e)})),plain=taken.filter(x=>x.e&&!x.d.m.all)
 for(const x of taken)if(!x.e)at(x.r,`${name(x.r)} 的强化「${enhName(a,x.r.e)}」不在所选分队中。`);else if(!enhFor(a,units.get(x.r.u)).some(y=>y.e===x.e))at(x.r,`${name(x.r)} 不能使用强化「${x.e[0]}」。`)
 for(const [e,n] of count(plain.map(x=>x.e)))if(n>(e[3]===1?3:1))at(plain.findLast(x=>x.e===e).r,`强化「${e[0]}」用了 ${n} 次，上限 ${e[3]===1?3:1} 次。`)
 const slots=new Set(plain.map(x=>x.e)).size
 if(s&&slots>s.enh)at(plain.at(-1).r,`强化用了 ${slots} 个，${s.n}上限为 ${s.enh} 个。`)
 for(const d of ds)if(d.m.all)for(const r of rows)if(d.m.e.some(e=>e[4].includes(r.u))&&!r.e)at(r,`${name(r)}：分队「${d.n}」要求为它选择一项强化。`)
 // Attached units
 for(const r of rows){
  const with_=attached(a,r),to=r.to&&rows.find(x=>x.id===r.to)
  if(r.to&&(!to||!leadsOf(a,r).includes(to.u)))at(r,`${name(r)} 不能加入所选的护卫单位。`)
  if(has(units.get(r.u),'S')&&!r.to)at(r,`${name(r)} 是支援单位，必须附属到一支护卫单位。`)
  const sup=with_.filter(x=>has(units.get(x.u),'S')),led=with_.filter(x=>!sup.includes(x))
  if(sup.length>1||!pair40(units.get(r.u),led))at(with_.at(-1),`${name(r)} 附属了过多角色或组合不符合条件：${with_.map(name).join('、')}。${units.get(r.u).leadPair?'最多 2 名领袖，其中至多 1 支指挥小队。':'一般限 1 个领袖和 1 个支援单位，第二位领袖须满足特例。'}`)
  if(!A.singleDetachment&&[r,...with_].filter(x=>x.e).length>1)at(r,`${name(r)} 与附属角色合计只能有 1 个强化。`)
 }
 if(passengers.size)transportWarnings(a,at)
 // Allies
 const groups=new Map()
 for(const r of rows){
  const u=units.get(r.u),j=joins(a,u)
  if(!j){at(r,`${u.n} 不能加入${facs.get(a.fac).n}军队。`);continue}
  const [need,no]=allyBar(a,j)
  if(need)at(r,`${u.n}（${j.n}）需要选择分队「${need.join('」或「')}」。`)
  if(no)at(r,`${u.n}（${j.n}）不能与分队「${no.join('、')}」同时使用。`)
  if(j.n)groups.set(j.g||j.n,[...(groups.get(j.g||j.n)||[]),{r,u,j}])
 }
 for(const [g,xs] of groups){
  const {j}=xs[0],i=scale(a),cap=allyCap(a,j),sum=total(a,xs.map(x=>x.r)),n=c=>xs.filter(x=>has(x.u,c)).length,at=t=>w.push(spot('slot:|+'+g,t))
  if(cap!=null&&sum>cap)at(`${[...new Set(xs.map(x=>x.j.n))].join('、')}合计 ${sum} 分，上限 ${cap} 分。`)
  if(j.one&&xs.length>1)at(`${j.n}只能带 1 个模型。`)
  if(j.k===1&&(n('T')>1||n('T')&&xs.length>1||!n('T')&&xs.reduce((t,x)=>t+models(x.r),0)>3))at(`${j.n}只能带 1 个泰坦级模型，或最多 3 个较小的骑士。`)
  if(j.r)['扈从','角色','征用'].forEach((t,k)=>{const c=n('RCQ'[k])-(k===0?retinue40(a,xs):0);if(c>j.r[i][k])at(`${j.n}的${t}单位有 ${c} 支，上限 ${j.r[i][k]} 支。`)})
  if(j.bal)['恐虐','奸奇','纳垢','色孽'].forEach((t,k)=>{const g=xs.filter(x=>has(x.u,String(k+1))),b=g.filter(x=>has(x.u,'B')).length;if(g.length-b>b)at(`${j.n}中，${t}的非战线单位（${g.length-b}）不能多于战线单位（${b}）。`)})
 }
 return [...new Set([...w,...gearWarnings(a)])]
}

const meter=a=>{
 if(patrol(a))return patrolMeter(a)
 if(mode.meter)return mode.meter(a)
 const sum=total(a),max=limitOf(a),left=max-sum,s=sizeRule(a),dp=detsOf(a).reduce((n,d)=>n+(d.m.dp||0),0)
 return `<div class="meter6"><div><strong>${num(sum)}</strong> / ${num(max)} 分</div><span class="${left<0?'warn6':''}">${a.rows.length} 个单位　·　${A.singleDetachment?'十版 · 分队 '+a.dets.length+'/1':`分队点 ${dp}${s?'/'+s.dp:''}`}　·　${left<0?'超出 '+num(-left):'剩余 '+num(left)} 分</span><div class="track6"><i style="width:${Math.min(100,100*sum/max)}%"></i></div></div>`
}
const hint=a=>patrol(a)?`<p class="hint6">跳帮行动 · 选择一个分队，按征召表编入单位。无需角色，有角色时由角色担任军阀。领袖独立行动。分组只影响部署，整队计分。<a href="${esc(A.patrol.url)}" target="_blank" rel="noopener">征召总则 ↗</a></p>`:mode.hint?mode.hint(a):`<p class="hint6">${A.singleDetachment?'十版限 1 个分队。常规同名单位限 3 支，战线和专属运输限 6 支，史诗英雄限 1 支。最多 3 项不同的普通强化。':sizeRule(a)?'自动检查分数、分队点、同名单位、军阀、强化、附属、盟军和各条换装的数量。':'官方只给出 '+A.sizes.map(s=>num(s.pts)+' 分').join('和 ')+' 的限制。自定义分数不检查分队点、强化数量和同名单位上限，盟军上限按最接近的一档计算。'}${A.transportNote?esc(A.transportNote):''}${A.exclusive?'装备会自动分配到模型，也可手动指定。标为待核对的选项请查看单位卡。':'换装之间的互斥和单位卡上的特殊限制请按条文核对。'}</p>`
// Datasheets that describe the same models, for example a unit listed in two categories, count together.
const keepOnShelf=r=>heldStock(r,units.get(r.u))
const cardOf=k=>mode.card?.(units.get(k))??k,ownedAs=(k,rows=owned)=>{const c=cardOf(k);return rows.filter(r=>!r.loose&&!keepOnShelf(r)&&cardOf(r.u)===c)}
function lack(a){
 const stock=bench.supply(owned)
 if(!owned.length&&!stock.length||!a.rows.length)return ''
 const need=new Map();for(const [k,n] of [...a.rows.map(r=>[r.u,models(r)]),...(mode.needs?.(a)||[])]){const c=cardOf(k),x=need.get(c)||{k,n:0};x.n+=n;need.set(c,x)}
 const miss=[...need.values()].map(({k,n})=>({u:units.get(k),need:n,have:ownSum(ownedAs(k,stock)).models})).filter(x=>x.need>x.have)
 return `<details class="check6" id="lack6"><summary>${miss.length?`收藏缺口 · ${miss.length} 种${W.unit}`:'收藏中的模型数量足够'}</summary>${miss.map(x=>`<p>${esc(x.u.n)} · ${W.list}需要 ${x.need} 个模型，已有 ${x.have} 个，还差 ${x.need-x.have} 个</p>`).join('')}<p>只比较模型数量，不核对武器装备。按可用整队计算，含已核对的跨游戏借用，跳过仅收藏、暂不可用和未拼齐的批次。</p></details>`
}
// Options of a unit by group, each with what is taken of what is allowed. One choice at most: ticking another replaces it.
const tallyOf=(r,i)=>{const g=units.get(r.u).opt[i],n=gears(r).filter(l=>l.i===i).reduce((t,l)=>t+l.n,0),max=optionMax(g,r);return `<small data-tally="${i}" class="${n>max||g.r&&!n?'warn6':''}">${max===Infinity?n?'已选 '+n:'数量按条文核对':n+' / '+max}</small>`}
function gearEditor(r){
 if(mode.editor)return mode.editor(r)
 const u=units.get(r.u),lines=(u.li||[]).find(l=>l.h==='换装选项')?.l||[]
 return (u.opt||[]).map((g,i)=>{
  const h=g.t||lines[g.l].split('\n')[0].replace(/^• /,''),max=optionMax(g,r),each=itemMax(g,r),lone=g.i.length===1,solo=max===1&&!lone&&g.i.every(x=>(r.g[gearKey(i,x)]||0)<2),one=solo||each===1&&(g.u||lone)
  const list=g.i.map(x=>{
   const k=gearKey(i,x),n=r.g[k]||0
   return `<div class="opt6">${one?`<input type="checkbox" data-gear="${esc(k)}" ${solo?`data-solo="${i}"`:''} ${n?'checked':''} aria-label="${esc(x[0])}">`:`<input type="number" min="0" max="${each===Infinity?999:each}" data-gear="${esc(k)}" value="${n}" aria-label="${esc(x[0])}数量">`}<div>${lone?esc(h)+(max>1?' '+tallyOf(r,i):''):esc(x[0])}</div><b>${x[2]?(x[2]>0?'+':'')+x[2]+' 分':''}</b></div>`
  }).join('')
  return lone?list:`<details class="bundle6" ${g.r||g.i.length<8||g.i.some(x=>r.g[gearKey(i,x)])?'open':''}><summary>${esc(h)} ${tallyOf(r,i)}${g.u&&each>1?`<small>每种最多 ${each} 件</small>`:''}</summary>${list}</details>`
 }).join('')
}
const sizeField=(r,a)=>{if(mode.count)return mode.count(r);const u=units.get(r.u),s=patrol(a)?patrolSizes(a,u):u.buy.s,stale=patrol(a)&&!s.some(x=>x[0]===r.s);if(stale)s.unshift([r.s,'原档不可用 · '+models(r)+' 人',models(r),sizeOf(r)[3]]);return s.length>1?field(scored?'人数':'装备',`<select data-set="s">${s.map(x=>opt(x[0],x[1]+(scored?' · '+x[3][0]+' 分':''),r.s)).join('')}</select>`):''}
const baseGear=u=>u.buy.b?`<p class="hint6">初始装备另计：${esc(u.buy.b[2])}${u.buy.b[1]?'，每个模型 '+u.buy.b[1]+' 分':'，共 '+u.buy.b[0]+' 分'}。换掉时会扣回。</p>`:''
const notes=u=>(u.mn||[]).map(t=>`<div class="ruletext note6">${text(t)}</div>`).join('')
// Squads of the same kind are told apart by their order in the list.
const which=(a,x)=>{const xs=a.rows.filter(y=>y.u===x.u);return units.get(x.u).n+(xs.length>1?`（第 ${xs.indexOf(x)+1} 支）`:'')}
function rowInfo(a,r){
 if(mode.info)return mode.info(a,r).filter(Boolean).join('　·　')
 const u=units.get(r.u),to=a.rows.find(x=>x.id===r.to),e=enhOf(a,r.e)
 return [scored?models(r)+' 个模型':loadout(r),r.w?'军阀':'',e?'强化：'+e.e[0]:'',to?'附属于 '+which(a,to):'',attached(a,r).length?'附属角色：'+attached(a,r).map(x=>units.get(x.u).n).join('、'):'',patrol(a)?patrolInfo(a,r):passengers.size&&transportInfo(a,r),describe(r),r.note].filter(Boolean).join('　·　')||u.r
}
function rowEditor(a,r){
 const u=units.get(r.u),es=mode.fields?[]:enhFor(a,u),bodies=a.rows.filter(x=>x.id!==r.id&&leadsOf(a,r).includes(x.u)),now=enhOf(a,r.e)

 return `<div class="edit6" data-row="${r.id}"><div class="opthead6"><div><small>${esc(u.r)}${u.f!==a.fac?'　/　'+esc(facs.get(u.f).n):''}</small><h2>${esc(u.n)}</h2></div><b data-cost>${price(a,r)}</b></div>${mini(u)}
 <div class="tools6">${act('edit:'+r.id,'完成','','solid6')}${act('copy:'+r.id,'复制','copy')}${jump('u/'+u.k,'单位卡','book')}${act('remove:'+r.id,'移出','close')}</div><div class="tools6">${sizeField(r,a)}
 ${patrol(a)?patrolFields(a,r):mode.fields?mode.fields(a,r):`${es.length||r.e?field('强化',`<select data-set="e">${opt('','不使用',r.e)}${r.e&&!es.some(x=>x.e[1]===r.e)?opt(r.e,(now?now.e[0]:enhName(a,r.e))+'（不可用）',r.e):''}${es.map(({e})=>opt(e[1],`${e[0]} · ${e[2]} 分${e[3]?' · 升级':''}`,r.e)).join('')}</select>`):''}
 ${canLead(a,r)?field('附属到',`<select data-set="to">${opt(0,bodies.length?'不附属':'军中没有可加入的单位',r.to)}${bodies.map(x=>opt(x.id,which(a,x),r.to)).join('')}</select>`):''}
 ${passengers.size?transportEditor(a,r):''}
 ${u.load&&(r.character||charChoices40(a,r).length)?`<label class="lord6"><input type="checkbox" data-set="character" ${r.character?'checked':''}> 获得角色</label>`:''}
 ${mayRule(a,u)||r.w?`<label class="lord6"><input type="checkbox" data-set="w" ${r.w?'checked':''}> 军阀</label>`:''}`}</div>
 ${mode.notes?mode.notes(a,r):''} ${now&&!patrol(a)?`<div class="ruletext note6">${text(facs.get(a.fac).dets.find(d=>d===now.d).sec.flatMap(s=>s.items).find(x=>x[1]===now.e[1])?.[2]||'')}</div>`:''}${notes(u)}${baseGear(u)}${mixEditor40(r)}${gearEditor(r)}${u.load?`<div data-load40>${assignEditor40(r)}</div>`:''}
 <div class="tools6">${field('备注',`<input data-set="note" value="${esc(r.note)}" maxlength="420" placeholder="涂装、归属等">`)}</div></div>`
}
const price=(a,r)=>scored?costOf(a,r)+' 分':''
const armyRow=(a,r,inner)=>{const u=units.get(r.u);return entryView({id:r.id,on:openRow===r.id,n:u.n,sub:rowInfo(a,r),pts:price(a,r),img:modelsView.thumb(u,'small')},inner)}
// A unit on offer, with what a new one would cost.
function offered(a,u,x){
 const r={...fresh(u,a),id:0,e:'',to:0,w:false}
 return {k:u.k,n:u.n,img:modelsView.thumb(u,'small'),sub:[u.en,u.stockLabel||(u.leg?G.legWord:'')].filter(Boolean).join('　·　'),pts:scored?costOf({...a,rows:[...a.rows,r]},r)+' 分':'',have:a.rows.filter(y=>y.u===u.k).length,view:'u/'+u.k,star:prefs.stars.includes('u/'+u.k),own:ownedAs(u.k).length>0,hay:()=>norm([u.n,u.en,...u.kw||[]].join(' ')),...x}
}
// The whole army as one block: its categories, then every group of allies that may join.
function board(a){
 if(patrol(a))return patrolBoard(a)
 const ds=detsOf(a),parts=new Map(),chapters=chaptersIn(a),only=chapters.length===1&&chapters[0],banned=(A.ban||[]).filter(([c])=>chapters.includes(c)).flatMap(b=>b[1])
 const part=(u,j)=>{
  const own=j&&native(a,u),id=!j?'?':own?u.r:'+'+(j.g||j.n)
  if(!parts.has(id))parts.set(id,{id,o:!j?200:own?u.o:100,t:!j?'不能加入本军':own?u.r:'',j,names:new Set(),units:[],rs:[]})
  if(j&&!own)parts.get(id).names.add(j.n)
  return parts.get(id)
 }
 for(const u of G.units){
  const j=u.buy&&showUnit(a,u)&&joins(a,u);if(!j)continue
  const p=part(u,j),mine=u.fk.filter(c=>A.chapters?.[c]),hidden=native(a,u)&&(only&&mine.length&&!mine.includes(only)&&!isLent(a,u)||banned.includes(u.k)||ds.some(d=>d.m.ban?.includes(u.k)))
  if(!hidden&&!allyBar(a,j).some(Boolean))p.units.push(u)
 }
 for(const r of a.rows){const u=units.get(r.u);part(u,joins(a,u)).rs.push(r)}
 return [{id:'',t:facs.get(a.fac).n,place:1,tools:standardTools40(a),note:only?`只列出通用单位和「${A.chapters[only]}」的单位。`:'',parts:[...parts.values()].sort((x,y)=>x.o-y.o).map(p=>{
  const {j,rs}=p,ally=p.o===100,sum=total(a,rs),cap=ally&&allyCap(a,j),n=c=>rs.filter(r=>has(units.get(r.u),c)).length,[need,no]=ally?allyBar(a,j):[]
  const lim=!ally?rs.length||'':cap!=null?`${num(sum)} / ${num(cap)} 分`:j.one?`${rs.length} / 1`:j.r?['扈从','角色','征用'].map((t,k)=>`${t} ${n('RCQ'[k])}/${j.r[scale(a)][k]}`).join('　'):j.k===1?`${rs.length} / ${n('T')?1:3}`:rs.length||''
  const note=!ally?'':need?`需要选择分队「${need.join('」或「')}」。`:no?`不能与分队「${no.join('、')}」同时使用。`:j.k===1?'1 个泰坦级模型，或最多 3 个较小的骑士。':j.bal?'每位神祇的非战线单位不能多于战线单位。':''
  return {id:p.id,t:p.t||'盟军：'+[...p.names].join('、'),lim,sum:cap==null&&rs.length?num(sum)+' 分':'',note,bad:p.o===200,rows:rs.map(r=>armyRow(a,r)),
   units:p.o===200?undefined:p.units.sort((x,y)=>x.leg-y.leg).map(u=>offered(a,u,{have:a.rows.filter(r=>units.get(r.u).en===u.en).length,max:mostOf(a,u),sub:[u.en,...u.fk.map(c=>A.chapters?.[c]),p.names.size>1?joins(a,u).n:'',u.stockLabel||(u.leg?G.legWord:'')].filter(Boolean).join('　·　')}))}
 })}]
}
// Settings: rows on top of the list, edited in the options column. mode.slots gives the ones with one choice each: {q, t, now, opts: [[value, text]]}
const slotsNow=a=>mode.slots?.(a)||[]
const teamKinds=a=>scored?[]:teamOf(a).v
function detConf(a){
 if(patrol(a))return [{at:'det',t:'跳帮分队',v:patrolDet(a)?.n||'请选择'}]
 const s=sizeRule(a),ds=detsOf(a);if(!facs.get(a.fac).dets?.some(d=>d.m))return []
 return [{at:'det',t:A.singleDetachment?'分队（单选）':`${G.detWord} ${ds.reduce((n,d)=>n+d.m.dp,0)}${s?' / '+s.dp:''} 点`,v:ds.map(d=>d.n).join('、')||'未选择'}]
}
const listScope=a=>A.classified?(a.classified?A.classified.name:'全部三版队伍'):
 hasArchiveCards&&!patrol(a)?(a.showArchive?'含扩展 · 手动选择':'本版常规'):''
const confRows=a=>[...(other40?[{at:'edition',t:'规则版本',v:G.edition}]:[]),...(listScope(a)?[{at:'rules',t:'建军范围',v:listScope(a)}]:[]),{at:'fac',t:G.facWord||'派系',v:facs.get(a.fac).n},
 ...(scored?[{at:'size',t:'对战规模',v:(sizeRule(a)?.n||'自定义')+' · '+num(limitOf(a))+' 分'}]:teamKinds(a).length>1?[{at:'size',t:'编制方式',v:planOf(a)[1]}]:[]),
 ...slotsNow(a).map(x=>({at:'slot-'+x.q,t:x.t,v:(x.now||x.opts[0][1]!=='不选择')&&x.opts.find(o=>o[0]===x.now)?.[1]||'未选择'})),...(mode.conf||detConf)(a)]
const spotted=(at,x)=>`<div data-at="${at}">${x}</div>`
// Any number of choices, ticked: detachments, equipment, ploys
const tickList=(a,t,taken,xs)=>`<h3>${esc(t)} <small>${taken}</small></h3>${xs.map(x=>`<div class="opt6"><input type="${A.singleDetachment?'radio':'checkbox'}" ${A.singleDetachment?'name="det40"':''} data-army="det" value="${esc(x.k)}" ${a.dets.includes(x.k)?'checked':''} aria-label="${esc(x.n)}"><div>${x.body||esc(x.n)}</div><b>${esc(x.right||'')}</b></div>`).join('')}`
function detPicker(a){
 if(patrol(a))return patrolPicker(a)
 const f=facs.get(a.fac),s=sizeRule(a),ds=(f.dets||[]).filter(d=>d.m);if(!ds.length)return ''
 return spotted('det',tickList(a,G.detWord,A.singleDetachment?'选择 1 个':detsOf(a).reduce((n,d)=>n+d.m.dp,0)+(s?' / '+s.dp:'')+' 点',ds.map(d=>({k:d.en,n:d.n,right:A.singleDetachment?'':d.m.dp+' 点',body:`<a href="#f/${f.id}/det/${f.dets.indexOf(d)}">${esc(d.n)}</a><small>${esc([d.m.ch&&A.chapters[d.m.ch],d.m.tag&&'标签 '+d.m.tag,d.m.n].filter(Boolean).join('　·　'))}</small>`}))))
}
const facOptions=(now,list=G.fac)=>{const gs=[...new Set(list.map(f=>f.group))],of=g=>list.filter(f=>f.group===g).map(f=>opt(f.id,f.n,now)).join('');return opt('','选择'+(G.facWord||'派系'),now)+(gs[0]?gs.map(g=>`<optgroup label="${esc(g)}">${of(g)}</optgroup>`).join(''):of(gs[0]))}
const openFacs=a=>G.fac.filter(patrol(a)?f=>patrolDets(f).length:mode.open||(()=>true))
 .filter(f=>!A.allyOnly?.includes(f.id))
 .filter(f=>!a.classified||f.id===a.fac||A.classified.teams.includes(f.id))
function rulesField(a){
 if(hasArchiveCards&&!patrol(a)){
  const extra=A.regs?'传奇与上赛季战卷':'传奇卡'
  return field('可选单位 · '+G.edition,`<select data-army="archive"><option value="current">本版常规</option><option value="extended" ${a.showArchive?'selected':''}>另列${extra}（手选）</option></select>`)+
   `<p class="hint6">只切换本版卡片范围。已有单位保留，自动补齐不新增扩展卡。${A.regs?'混沌兽群和碎骨帮按各自传奇军队处理。':''}</p>`
 }
 if(!A.classified)return `<p class="hint6">建军规则 · ${esc(G.edition)}　仅用收藏时跳过「仅收藏」的模型和散模。</p>`
 return field('建军范围 · '+G.edition,`<select data-army="classified">${opt('all','全部三版队伍',!a.classified?'all':'')}${opt('event',A.classified.name+' · '+A.classified.teams.length+' 支队伍',a.classified?'event':'')}</select>`)+
  `<p class="hint6">赛事名单按主队判断，审判庭征调特工仍按编制检查。<a class="more" target="_blank" rel="noopener noreferrer" href="${esc(A.classified.source)}">核对赛事名单 ↗</a></p>`
}
const nameField=a=>field(W.list+'名称',`<input data-army="name" value="${esc(a.name)}" maxlength="54">`)
const limitField=a=>a.size==='x'?field('分数上限',`<input type="number" min="1" max="999999" data-army="limit" value="${a.limit}">`):''
function confPanel(a){
 return `<div class="opthead6"><h2>${W.list}设置</h2></div><div class="sets6">${nameField(a)}${other40?spotted('edition',editionField()+'<p class="hint6">切换后先预览新版本的分值和限制，可另存副本。原表保留，收藏共用。</p>'):''}${spotted('rules',rulesField(a))}
 ${spotted('fac',field(G.facWord||'派系',`<select data-army="fac" ${scored&&a.rows.length?'disabled title="已有单位时不能更换，请新建军表"':''}>${facOptions(a.fac,openFacs(a))}</select>`))}
 ${scored?spotted('size',field('对战规模',`<select data-army="size">${musterSizes().filter(s=>s!==A.patrol||patrolDets(facs.get(a.fac)).length).map(s=>opt(s.k,`${s.n} · ${num(s.pts)} 分`,a.size)).join('')+opt('x','自定义分数',a.size)}</select>`)+limitField(a)):teamKinds(a).length>1?spotted('size',field('编制方式',`<select data-army="size">${teamKinds(a).map(v=>opt(v[0],v[1],planOf(a)[0])).join('')}</select>`)):''}
 ${slotsNow(a).map(x=>spotted('slot-'+x.q,field(x.t,`<select data-army="slot" data-slot="${x.q}">${x.opts.map(([v,n])=>opt(v,n,x.now)).join('')}</select>`))).join('')}</div>${(mode.picker||detPicker)(a)}`
}
// What roster.js shows
function stockNotice(a){
 const extra=a.rows.filter(r=>units.get(r.u).stockOnly).length
 const held=owned.filter(r=>!r.loose&&keepOnShelf(r)).reduce((n,r)=>n+r.n,0)
 return (extra?`<p class="hint6">已选 ${extra} 项扩展卡，切换范围不会将它们移出军表。请先核对对局许可。</p>`:'')+
  (held?`<p class="hint6">${esc(G.edition)} · <a href="#owned">收藏</a>中有 ${held} ${scored?'支单位':'名特工'}未参与补齐，计入实物总数。</p>`:'')
}
function plan(){
 const a=army();spots.clear()
 const issues=warnings(a),row=a.rows.find(r=>r.id===openRow)
 return {word:W.list,name:a.name,count:a.rows.length,meter:meter(a),issues,hint:stockNotice(a)+hint(a),conf:confRows(a),blocks:(mode.board||board)(a),tail:lack(a),opts:()=>row?rowEditor(a,row):confPanel(a),
  top:unsaved?'<p class="warn6">本地保存不可用，离开前请导出备份。</p>':'',undo:undo?.at==='army'?act('undo','撤销 · '+undo.t,'back'):'',tools:a.rows.length?act('text','导出','save')+(unsaved?'':jump('tactics/list-'+armies.active,'战术试算','lab')+journalLink('planning','备战清单',G.editionNo===10?'10-'+armies.active:armies.active)+journalLink('battles','开始对战',G.editionNo===10?'10-'+armies.active:armies.active)):''}
}
const select=id=>{openRow=+id||0;redraw()}
const showCard=k=>unitPlate(units.get(k))+unitCard(units.get(k))
const listPath=()=>[names.lists,'lists']
function benchPage(){const a=army();return a.fac?crumbs(listPath(),[a.name])+deskPage():startPage(a)}
// A new list: name, size and faction, as in BattleScribe's dialog. The faction opens it.
function startPage(a){
 const open=openFacs(a),gs=[...new Set(open.map(f=>f.group||''))]
 return crumbs(listPath(),['新建'+W.list])+`<div class="inside catalog desk6 start6"><h1>新建${W.list}</h1>${unsaved?'<p class="warn6">本地保存不可用，离开前请导出备份。</p>':''}<span id="undo6">${undo?.at==='army'?act('undo','撤销 · '+undo.t,'back'):''}</span>
 ${editionBar()}<div class="settings6">${nameField(a)}${limitField(a)}${rulesField(a)}</div>${scored?`<div class="sizes6" role="radiogroup" aria-label="对战规模">${[...musterSizes().map(s=>[s.k,s.n,num(s.pts)+' 分']),['x','自定义','任意分数']].map(([k,n,t])=>`<label><input type="radio" name="size" data-army="size" value="${k}" ${a.size===k?'checked':''}><b>${esc(n)}</b><small>${t}</small></label>`).join('')}</div>`:''}
 <div class="startfac6"><h2>选择${G.facWord||'派系'}</h2><input type="search" data-start placeholder="查找${G.facWord||'派系'}" aria-label="查找${G.facWord||'派系'}"></div>${gs.map(g=>`<section>${g?head(g):''}<div class="armies dense">${open.filter(f=>(f.group||'')===g).map(f=>plate(f,'button',f.n,f.en)).join('')}</div></section>`).join('')}${page==='lists'?backupBox():''}</div>`
}
function listsPage(){
 if(other40&&args[0]==='from'&&/^\d+$/.test(args[1]))return previewEdition40(+args[1])
 const xs=brief().lists.filter(l=>!l.none);if(!xs.length)return startPage(army())
 return crumbs([names.lists])+`<div class="inside catalog desk6"><div class="head6"><h1>${names.lists}</h1>${act('new','新建'+W.list,'plus','solid6')}</div>${unsaved?'<p class="warn6">本地保存不可用，离开前请导出备份。</p>':''}<span id="undo6">${undo?.at==='army'?act('undo','撤销 · '+undo.t,'back'):''}</span>
 ${editionBar()}${ruleImpact.links(false)}${listsView(xs.map(l=>({...l,hue:hue(armies.lists[l.i].fac)})),W.list)}${backupBox()}</div>`
}
const ownSum=rows=>rows.reduce((s,r)=>{
 const kind=supply40(r.u)?.kind
 if(kind&&kind!=='display')s[kind]=(s[kind]||0)+r.n
 else if(!kind&&keepOnShelf(r)){
  const n=r.loose?r.n:models(r)*r.n
  s.models+=n;s.held=(s.held||0)+n
 }
 else if(r.loose)s.models+=r.n
 else{s.models+=models(r)*r.n;s.squads+=r.n;s.pts+=(sizeOf(r)[3][0]+gearCost(r))*r.n}
 return s
},{pts:0,squads:0,models:0})
function stockExtras(s,rows){
 // The displayed subtotal includes both withheld units and standalone display models.
 const held=rows.reduce((n,r)=>r.loose&&r.s==='display'?n+r.n:n,s.held||0)
 return [held&&'仅收藏 '+num(held)+' 个',s.part&&num(s.part)+' 件配件',s.box&&num(s.box)+' 盒待清点'].filter(Boolean)
}
const ownText=rows=>{
 const s=ownSum(rows)
 return [...(scored?[num(s.pts)+' 分',num(s.squads)+' 支']:[]),num(s.models)+' 个模型',...stockExtras(s,rows)].join('　·　')
}
const goodLabel40={part:'配件',box:'待清点',display:'展示模型'}
const ownDescription=r=>supply40(r.u)?goodLabel40[r.s]+' × '+r.n:r.loose?[r.n+' 个散模 · 不计分，不参与自动建军',r.note].filter(Boolean).join(' · '):[...(scored?[models(r)*r.n+' 个模型',r.n>1?sizeOf(r)[1]+' × '+r.n:'']:[loadout(r)]),describe(r),r.note].filter(Boolean).join('　·　')
const ownInfo=r=>[r.edSource?.reason,useNote(r,units.get(r.u)),ownDescription(r)].filter(Boolean).join(' · ')
const ownBtn=u=>{const n=owned.filter(r=>!r.loose&&cardOf(r.u)===cardOf(u.k)).reduce((n,r)=>n+r.n,0);return act('own:'+u.k,n?`已拥有 ${n} ${scored?'支':'个'}，再加`:'加入收藏','box')}
function ownHits(){
 const ws=ownFind.q.trim().split(/\s+/).map(norm).filter(Boolean)
 if(!ws.length&&!ownFind.fac)return `<p class="hint6">输入${W.unit}名或选择${G.facWord||'派系'}，把已有的模型加进来。</p>`
 const hit=G.units.filter(u=>u.buy&&(!ownFind.fac||u.f===ownFind.fac)&&(t=>ws.every(w=>t.includes(w)))(norm([u.n,u.en,facs.get(u.f).n].join(' '))))
 return `<p class="hint6">${hit.length} 个${W.unit}${hit.length>30?'，显示前 30 个，可输入名称缩小范围':''}</p>`+hit.slice(0,30).map(u=>`<div class="ownhit6"><a href="#u/${u.k}">${esc(u.n)}<small>${esc(u.en)}　·　${esc(facs.get(u.f).n)}　·　${esc(u.r)}${u.stockLabel?' · '+esc(u.stockLabel):''}${u.stockOnly?' · 仅收藏':''}</small></a>${cost(u)}${ownBtn(u)}</div>`).join('')
}
const ownPrice=r=>scored&&!keepOnShelf(r)&&!units.get(r.u).buy.own?num(ownSum([r]).pts)+' 分':''
const assemblySizes=u=>A.cats?[[String(u.buy.a),'',models(fresh(u))]]:u.buy.s
function ownRow(r,i){
 const u=stockUnit(r)
 if(r.edSource?.reason)return `<section class="line6" id="own-${i}"><div class="linehead6 bare6"><div><small>仅收藏 · ${esc(r.edSource.reason)}</small><h3>${esc(u.n)}</h3><small>${esc([u.en,r.note].filter(Boolean).join(' · '))}</small></div>
  <b>${r.n} 个</b><a class="act6" href="?edition=${other40.editionNo}#owned">到${esc(other40.edition)}编辑</a></div>${bench.row(r,i)}</section>`
 if(supply40(r.u))return `<section class="line6" id="own-${i}"><div class="linehead6 bare6"><div><small>${r.stockMode==='old'?'旧盒 · ':''}${goodLabel40[u.kind]} · 不参与建军</small>
  <h3>${esc(u.n)}</h3><small>${esc(u.en)}</small>${displayLink40(r)}${u.kind==='box'?'<a class="more" href="me.html#purchases">去购买记录编辑清单 ›</a>':''}</div>
  <b>${r.n} ${u.kind==='box'?'盒':u.kind==='part'?'件':'个'}</b>${act('owndrop:'+i,'移出收藏')}</div>${bench.row(r,i)}</section>`
 if(r.loose){
  const n=owned.filter(x=>x.loose&&!keepOnShelf(x)&&!bench.blocked(x)&&!bench.held(x)&&x.u===r.u).reduce((s,x)=>s+x.n,0)
  return `<section class="line6" id="own-${i}"><div class="linehead6 bare6 photographed">${modelsView.thumb(u)}<div><small>散模</small><h3><a href="#u/${u.k}">${esc(u.n)}</a></h3><small>${esc(ownInfo(r))}</small>
  <div class="tools6">${stockControl(r,i,act,u)}${assemblySizes(u).filter(s=>!keepOnShelf(r)&&s[2]<=n).map(s=>act('assemble40:'+i+'|'+s[0],'凑成 '+s[2]+' 人队','plus')).join('')}</div></div><b>${r.n} 个</b>${act('owndrop:'+i,'移出收藏')}</div>${bench.row(r,i)}</section>`
 }
 return `<section class="line6" id="own-${i}"><div class="linehead6 bare6 photographed">${modelsView.thumb(u)}<div><small>${esc(u.r)}</small><h3><a href="#u/${u.k}">${esc(u.n)}</a></h3><small data-info>${esc(ownInfo(r))}</small><div class="qty6"><button class="act6" data-run="ownless:${i}" aria-label="减少一个" ${r.n<2?'disabled':''}>−</button><b>${r.n} ${scored?'支':'个'}</b><button class="act6" data-run="ownmore:${i}" aria-label="增加一个">＋</button></div></div><b data-cost>${ownPrice(r)}</b>${act('ownedit:'+i,openOwn===i?'收起':'编辑')}</div>
 ${bench.row(r,i)}${openOwn===i?`<div class="edit6" data-own="${i}"><p class="hint6">以下为${scored?'每支单位':'每个模型'}的配置。</p><div class="tools6">${sizeField(r)}${field('备注',`<input data-set="note" value="${esc(r.note)}" maxlength="420" placeholder="涂装进度、存放位置等">`)}</div>${baseGear(u)}${mixEditor40(r)}${gearEditor(r)}${u.load?`<div data-load40>${assignEditor40(r)}</div>`:''}<div class="tools6">${stockControl(r,i,act,u)}${keepOnShelf(r)||!bench.local([r]).length?'':act('deploy:'+i,'加入当前'+W.list,'plus','solid6')}${r.n>1?act('ownsplit:'+i,`分出一${scored?'支':'个'}另行配置`,'list'):''}${unsaved?'':journalLink('purchases','登记购买',r.edSource?.raw.u||u.k)}${act('owndrop:'+i,'移出收藏','close')}</div></div>`:''}</section>`
}
// Part packs occupy shelf space but never reserve or supply squads. Each socket consumes one pack.
function fitParts40(recipe,picks=[]){
 const available=new Map(),used=[],missing=[]
 for(const r of owned)if(r.s==='part')available.set(r.u,(available.get(r.u)||0)+r.n)
 const u=units.get(recipe.u),row={...fresh(u),n:1}
 const controls=recipe.slots.map(({n,parts},i)=>{
  const keys=Object.keys(parts),k=keys.includes(picks[i])?picks[i]:keys.find(k=>(available.get(k)||0)>0)||keys[0]
  const select=field(n,`<select data-part40>${keys.map(id=>opt(id,supply40(id).n+' × '+(available.get(id)||0),k)).join('')}</select>`)
  if(!(available.get(k)>0))missing.push(n)
  else available.set(k,available.get(k)-1)
  used.push(k)
  if(parts[k])row.g[parts[k]]=(row.g[parts[k]]||0)+1
  return select
 }).join('')
 const warning=missing.length?'还缺 '+missing.join('、'):row.g&&u.load?[...plan40(row).issues,...gearWarnings({rows:[row]})].join('、'):''
 return {row,used,warning,controls}
}
function partsPanel40(i,picks){
 const recipe=G.assemble40[i],{controls,warning,row}=fitParts40(recipe,picks)
 return `<section class="line6 assembly40" data-assembly40="${i}"><div class="edit6">
 <h3>组装 · ${esc(units.get(row.u).n)} · ${esc(facs.get(units.get(row.u).f).n)}</h3>
 <p class="hint6">每栏使用一件配件，数量按选择顺序扣减。确认后将配件合为一个单位，购买记录保留。</p>
 <div class="tools6">${controls}</div>
 <p class="hint6" role="status">${esc(warning||'配件齐全 · '+num(ownSum([row]).pts)+' 分')}</p>
 <div class="tools6">${act('forge40:'+i,'组装并加入收藏','plus','solid6',!!warning)}</div></div></section>`
}
const chosenParts40=el=>[...el.querySelectorAll('[data-part40]')].map(s=>s.value)
// Count by physical model. Keep edited squads intact and spend loose models before opening squads.
function fitTeam40(team){
 const need={...team.needs},taken=new Map()
 if(team.kit)need[team.kit]=1
 // This is a manual physical conversion, not a draft. A legacy sculpt can supply a legacy result.
 // Respect personal reservations and carry unverified models through to the finished unit.
 for(const loose of [true,false])for(const r of owned){
  if(r.stockMode==='shelf'||bench.blocked(r)||bench.held(r)||!need[r.u]||!!r.loose!==loose||r.note||r.mix||Object.keys(r.g).length||Object.keys(r.pins||{}).length)continue
  const n=Math.min(need[r.u],r.n*(loose?1:models(r)))
  taken.set(r,n)
  need[r.u]-=n
 }
 const unverified=[...taken.keys()].some(r=>!supply40(r.u)&&keepOnShelf(r))
 return {need,taken,unverified,ready:Object.values(need).every(n=>!n)}
}
function takeTeam40(r,n,spare){
 if(!n)return [r]
 if(r.loose)return n===r.n?[]:bench.spread(r.craft,[{...r,n:r.n-n}])
 const size=models(r),opened=Math.ceil(n/size),rest=r.n-opened
 const out=rest?[{...r,n:rest}]:[]
 // Some squads include a support model that cannot receive the infantry upgrade.
 if(spare)out.push({u:spare,s:'display',n:1,g:{},loose:true,note:''})
 return bench.spread(r.craft,out.concat(packModels40(r,opened*size-n-(spare?1:0))))
}
function packModels40(r,left){
 const out=[]
 const sizes=units.get(r.u).buy.s.slice().sort((a,b)=>b[2]-a[2])
 for(const [s,,count] of sizes)if(left>=count){
  out.push({...r,s,n:Math.floor(left/count)})
  left%=count
 }
 if(left)out.push({...r,s:sizes.at(-1)[0],n:left,loose:true})
 return out
}
function teamPanels40(){
 const panels=(G.mixed40||[]).map((team,i)=>{
  const {need,taken,ready,unverified}=fitTeam40(team)
  if(!taken.size||team.kit&&need[team.kit])return
  const u=units.get(team.u),items=Object.entries(team.needs).map(([k,n])=>
   `<li>${esc(units.get(k).n)} × ${n}${need[k]?`<b>还缺 ${need[k]}</b>`:'<span>已齐</span>'}</li>`).join('')
  const missing=Object.values(need).reduce((n,x)=>n+x,0)
  const kit=team.kit?`<li>${esc(supply40(team.kit).n)} × 1<span>已齐</span></li>`:''
  const title=team.kit?`改装 ${Object.values(team.needs)[0]} 个模型`:'从收藏组建一队'
  const keep=team.spare?`<li>拆队时保留${esc(supply40(team.spare).n)}</li>`:''
  return {missing,html:`<section><h3><a href="#u/${u.k}">${esc(u.n)}</a>${team.kit?' · '+esc(facs.get(u.f).n):''}</h3><ul>${kit}${items}${keep}</ul>${u.stockOnly||unverified?'<p class="hint6">改装后先记为仅收藏。'+esc(u.stockLabel||'请核对现版武器与底座。')+'</p>':''}
   ${act('combine40:'+i,ready?title:`还差 ${missing} 个模型`,ready?'plus':'',ready?'solid6':'',!ready)}</section>`}
 }).filter(Boolean).sort((a,b)=>a.missing-b.missing)
 const count=panels.filter(x=>!x.missing).length
 return panels.length?`<details class="line6 teams40"><summary>从收藏混编或改装 · ${count?count+' 种可组建':'查看缺少的模型'}</summary>
  <p class="hint6">优先使用散模，再依照收藏顺序拆队。只使用在手且没有备注、自选装备或展示标记的模型。保留制作进度与购买记录，改装或混编后请重新核对跨游戏关联。</p>
  <div>${panels.map(x=>x.html).join('')}</div></details>`:''
}
function ownList(){
 const have=new Set(owned.filter(r=>r.s==='part').map(r=>r.u))
 const assembly=have.size?(G.assemble40||[]).map((a,i)=>a.slots.some(s=>Object.keys(s.parts).some(k=>have.has(k)))?partsPanel40(i):'').join(''):''
 const groups=stockFac.map(f=>{
  const rows=owned.filter(r=>stockUnit(r).f===f.id)
  if(!rows.length)return ''
  return head(f.n,`<span class="hint6" data-group="${f.id}">${ownText(rows)}</span>`)+owned.map((r,i)=>stockUnit(r).f===f.id?ownRow(r,i):'').join('')
 }).join('')
 return `<span id="undo6">${undo?.at==='owned'?act('undo','撤销 · '+undo.t,'back'):''}</span>`+assembly+teamPanels40()+
  (groups||`<div class="empty">${icon('box',34)}<strong>还没有登记模型</strong>在上方查找${W.unit}，或在单位卡上点「加入收藏」。</div>`)
}
function ownedPage(){
 return desk('owned',`${editionBar()}<div class="head6"><div class="kicker">${esc(G.edition)} · 实物全计，标为「仅收藏」的模型不计建军分数或可用库存</div><div id="ownsum" class="meter6">${ownText(owned)}</div></div>${unsaved?'<p class="warn6">本地保存不可用，本次修改在关闭页面后会丢失。</p>':''}
 <div class="tools6"><input type="search" data-ownfind="q" placeholder="查找要添加的${W.unit}，中英文均可" aria-label="查找要添加的${W.unit}" value="${esc(ownFind.q)}">${field(G.facWord||'派系',`<select data-ownfind="fac">${facOptions(ownFind.fac)}</select>`)}${G.boxCatalog&&!unsaved?journalLink('purchases','购入盒装','new-box'):''}${journalLink('purchases','购买记录')}</div>
 <div id="ownhit">${ownHits()}</div>${bench.totals()}<div id="ownlist">${ownList()}</div><p class="hint6">在「编辑」里切换建军用途。旧盒请先核对所选规则下的单位、装备与底座。仅收藏的模型不参加补齐、拆并或缺口计算。${scored?'分数按首支单位的价格和所选换装累计，不含强化。':''}</p>${backupBox()}`)
}
// Use the same expressions as the roster and the stock check, including
// handler models and any extra units supplied by a regiment of renown.
function fieldList(a){
 const list=fieldGuide.make(G.id)
 function include(k,q,r){
  const u=units.get(k),i=list.units.length
  if(!u||!q)return
  const hp=fieldGuide.life((u.stats||[]).flatMap(s=>{
   const at=s.c.indexOf('生命')
   return at<0?[]:s.r.map(row=>row[at+1])
  }))
  const relation=[]
  if(r)for(const [id,t] of [[r.ride,'搭乘'],[r.to,A.regs?'编入':A.cats?'隶属':'附属']]){
   const target=id&&a.rows.find(x=>x.id===id&&x!==r)
   if(target)relation.push(t+' '+which(a,target))
  }
  const gear=r?fieldGuide.clean(rowInfo(a,r)): '著名兵团'
  const bases=new Set((u.stats||[]).flatMap(s=>s.c.includes('底座')?s.r.map(row=>row[s.c.indexOf('底座')+1]).filter(Boolean):[]))
  list.units.push({k,n:u.n,q,hp,gear,...(bases.size?{baseSize:[...bases].join('、')}:{}),...(!scored&&r?{weapon:r.s}:{}),
   ...(relation.length?{relation:relation.join('、')}:{})})
  list.sections(u.sec,i,s=>!['武器特性','受损','附属限制'].includes(s.h))
  if(!r)return
  if(G.id==='40k'&&r.e){
   const selected=enhOf(a,r.e)
   for(const s of selected?.d?.sec||[])if(s.h?.includes('强化'))
    for(const [n,en,body,tag] of s.items||[])if(en===r.e)list.rule(n,body,tag,s.h,i)
  }
  if(G.id==='aos')for(const x of powersOf(a,r))if(x.at)selectedPower(x,i)
  if(G.id==='tow'&&A.cats)for(const item of carried(r))list.rule(item.i[0],rankItemText(item.i),'','已选物品',i)
 }
 function selectedPower(x,i,whole=false){
  const p=x.at.split('/'),[s,j]=p.at(-1).split('-')
  const section=(p[0]==='det'?f.dets[p[1]].sec:f.sec)[s]
  if(whole)list.sections([section],i)
  else{
   const row=section.items[j]
   if(row)list.rule(row[0],row[2],row[3],section.h,i)
  }
 }
 const f=facs.get(a.fac)
 for(const r of a.rows)include(r.u,models(r),r)
 for(const [k,q] of mode.needs?.(a)||[])include(k,q)
 if(G.id==='40k'){
  list.sections(f?.sec,-1,s=>!s.h||s.h==='派系规则')
  for(const d of patrol(a)?[patrolDet(a)]:detsOf(a))if(d)
   list.sections(d.sec,-1,s=>!s.h?.includes('强化'))
 }else if(G.id==='aos'&&A.regs){
  const det=f.dets?.[hostOf(a)?.d]
  list.sections((det||f).sec,-1,s=>s.h==='战斗特性')
  for(const key of a.dets){
   const x=detOf(a.fac,key)
   if(x?.at)selectedPower(x,-1,['S','P','M'].includes(key[0]))
   else if(x?.note)list.rule(x.n,x.note,'','已选学派')
  }
 }else if(G.id==='kt'&&A.kit){
  list.sections(f.sec,-1,s=>s.h==='派系规则'||!f.team?.ploy&&['战略计策','交火计策'].includes(s.h))
  for(const key of a.dets){
   const x=detOf(a.fac,key)
   if(x?.t)list.rule(x.n,x.t,'',x.g||'组队选项')
  }
 }else{
  list.sections(f?.sec,-1,s=>['派系规则','军队特殊规则'].includes(s.h))
  if(A.cats)list.sections(f.dets?.[hostOf(a)?.d]?.sec,-1,s=>s.h==='军队特殊规则')
 }
 return list.result()
}
// The personal page uses a snapshot instead of opening all the game readers.
const brief=()=>({list:W.list,
 lists:armies.lists.map((a,i)=>({i,n:a.name,trialId:a.trialId,f:facs.get(a.fac)?.n||'',u:`${a.rows.length} ${W.n}${W.unit}`,p:scored?[total(a),limitOf(a)]:null,field:a.fac&&a.rows.length?fieldList(a):undefined,operation:a.fac&&a.rows.length?mode.operation?.(a):undefined,text:a.fac&&a.rows.length?armyText(a,false):'',none:!a.fac&&!a.rows.length})),
 own:{items:owned.map(r=>{const u=stockUnit(r);return {card:r.edSource?.raw.u||r.u,name:u.n,fac:facs.get(u.f)?.n||'其他收藏',models:ownSum([r]).models,pts:ownSum([r]).pts,detail:ownInfo(r)}}),
  t:ownText(owned),n:ownSum(owned).models,f:stockFac.map(f=>[f.n,owned.filter(r=>stockUnit(r).f===f.id)]).filter(x=>x[1].length).map(([n,rows])=>[n,ownText(rows)])}})
// When it cannot be made or stored it is removed, so that the personal page never shows an outdated one.
function saveBrief(){
 if(unsaved)return
 try{localStorage.setItem(mineKey,JSON.stringify(editionBrief40(brief())))}catch{localStorage.removeItem(mineKey)}
 ruleImpact.capture(false)
}
// Shown on the home page of the game: the list in work and the collection.
const mineStrip=()=>{
 const a=army(),s=ownSum(owned)
 return `<div class="minestrip"><a href="#${a.fac?'army':'lists'}">${picture('战线')}<b>${names.army}</b><small>${a.fac?esc(a.name)+'　·　'+esc(facs.get(a.fac).n):`选好${G.facWord||'派系'}和单位，写一份能上桌的${W.list}`}</small>${a.fac&&scored?`<strong>${num(total(a))} / ${num(limitOf(a))}</strong>`:''}</a><a href="#owned">${picture('物品')}<b>我的收藏</b><small>${s.models?'手里已有的模型':'登记手里已有的模型'}</small>${s.models?`<strong>${num(s.models)}</strong>`:''}</a></div>`
}
// #army/2 opens the third list. Only the choice is written: units missing from the current data stay in storage until the list is edited.
function openList(i){
 if(armies.lists[i]&&!unsaved){const raw=JSON.parse(localStorage.getItem(armyKey));if(raw){raw.active=+i;localStorage.setItem(armyKey,JSON.stringify(raw))}}
 if(armies.lists[i]){armies.active=+i;openRow=0;freshOffer()}
 history.replaceState(null,'','#army')
}
const musterPages={army:()=>{if(args.length)openList(args[0]);return benchPage()},build:benchPage,opts:benchPage,lists:listsPage,owned:ownedPage}

// Backup of all lists and the collection. Unit names are included so that a missing unit can be reported.
function download(name,body,type){
 const a=document.createElement('a');a.download=name.replace(/[\\/:*?"<>|]/g,'_')
 a.href=URL.createObjectURL(new Blob([body],{type:type+';charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6000)
}
function exportBackup(){
 const now=new Date(),day=[now.getFullYear(),now.getMonth()+1,now.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
 const names=Object.fromEntries([...owned,...armies.lists.flatMap(a=>a.rows)].map(r=>[r.edSource?.raw.u||r.u,stockUnit(r).n]))
 download(`${G.title}${other40?G.edition:""}备份-${day}.json`,JSON.stringify({app:backupApp,version:1,at:now.toISOString(),names,owned:storageRows40(),armies},null,1),'application/json')
}
async function readBackup(f){
 if(!f)return
 incoming=null
 try{
  const d=JSON.parse(await f.text())
  if(d?.app!==backupApp)notice(`这不是${G.title}${other40?G.edition:''}的备份文件`)
  else if(d.version!==1)notice('备份来自更新的版本，请先更新网页')
  else{
   const lost=new Set(),changed=new Set(),o=readOwned(d.owned,lost,changed),a=readArmies(d.armies,lost,changed),at=new Date(d.at)
   incoming={owned:o,armies:a,file:f.name,at:isNaN(at)?'时间未知':at.toLocaleString('zh-CN'),lost:[...lost].map(k=>String(d.names?.[k]||k)),changed:[...changed]}
  }
 }catch{notice('备份文件无法读取或内容不完整，没有导入任何内容')}
 if($('backup6'))$('backup6').outerHTML=backupBox()
}
function backupBox(){
 const about=(rows,lists)=>{const s=ownSum(rows);return `收藏 ${scored?num(s.squads)+' 支、':''}${[num(s.models)+' 个模型',...stockExtras(s,rows)].join('、')}，${W.list} ${lists.length} 份`}
 const b=incoming,blank=!owned.length&&!armies.lists.some(a=>a.rows.length)&&!unsaved,warn=(xs,s)=>xs.length?`<p class="warn6">${s}${esc(xs.join('、'))}</p>`:''
 return `<section id="backup6">${head(other40?G.edition+'军表与共用收藏备份':'备份')}`+(b?`<p>${esc(b.file)}　·　${esc(b.at)}</p><p>备份内容：${about(b.owned,b.armies.lists)}<br>现有内容：${about(owned,armies.lists)}</p>
 ${warn(b.lost,'当前资料里没有这些单位，将跳过：')}${warn(b.changed,'这些单位的配置选项与备份时不同，导入后请核对：')}
 <div class="tools6">${blank?act('importall','导入','save','solid6'):act('importall','替换现有内容','save')+act('importadd','合并到现有内容','plus')}${act('importcancel','取消','close')}</div>
 ${blank?'':'<p class="hint6">替换会清空现有的收藏和'+W.list+'。合并会保留现有内容，配置相同的收藏取较多的数量，相同或空白的'+W.list+'不重复添加。</p>'}`
 :`<div class="tools6">${act('backup','导出备份','save')}${journalLink('backup','完整档案与照片')}${act('restore','导入备份','file')}${beforeImport?act('importundo','撤销导入','back'):''}<input hidden type="file" id="backupFile" accept=".json,application/json"></div>
 <p class="hint6">备份包含${esc(G.title)}的全部${other40?'共用收藏和'+esc(G.edition):'收藏和'}${W.list}，不含星标。${beforeImport?'撤销会回到导入前的状态，导入后所做的修改也会一并撤销。':'清除浏览器数据或更换设备前，请先导出一份。'}</p>`)+'</section>'
}
function applyBackup(merge){
 if(owned.some(bench.held)||incoming.owned.some(bench.held))return notice('有未完成的借还或维修。请用完整档案一起恢复实物和记录。')
 const sameArmy=a=>JSON.stringify([a.name.replace(/（导入）$/,''),a.size,a.limit,a.fac,a.dets,a.rows.map(r=>[r.id,sameRow(r),r.e,r.w,r.to,r.ride||0,r.split||0,r.extraSeats??null,r.flight||0,r.tow||0,!!r.character,r.autoKit,patrol(a)&&patrolRead(r)])])
 const next=incoming;beforeImport=structuredClone({owned,armies})
 if(merge){
  mergeStock6(owned,next.owned,sameRow)
  const have=new Set(armies.lists.map(sameArmy)),add=next.armies.lists.filter(a=>a.rows.length&&!have.has(sameArmy(a)))
  if(add.length&&armies.lists.length===1&&sameArmy(army())===sameArmy(blankArmy(1)))armies={active:0,lists:[]}
  for(const a of add){if(armies.lists.some(o=>o.name===a.name))a.name+='（导入）';armies.lists.push(a)}
 }else{owned=next.owned;armies=next.armies;unsaved=false}
 afterImport(merge?'已合并备份内容':'已导入备份')
}
function afterImport(t){
 incoming=undo=null;openRow=0;openOwn=-1;freshOffer();redraw()
 notice(unsaved?t+'，但无法保存到浏览器，关闭页面后会丢失':t)
}

function exportTeam(a,review){
 const w=review?warnings(a):[],got=extrasOf(a),line=r=>{const s=rowInfo(a,r);return '- '+units.get(r.u).n+(s?'：'+s:'')},list=xs=>xs.map(x=>x.n).join('、')||'未选择'
 const {gs,lost}=seat(a)
 return [`${a.name}　|　${facs.get(a.fac).n}`,`${G.title} ${G.edition}${planOf(a)[1]?'　'+planOf(a)[1]:''}　${a.rows.length} 名特工`,...pickedRules(a).map(({t,x})=>t+'：'+(x?.n||'未选择')),'装备：'+list(got.filter(x=>!x.ploy)),...(teamOf(a).ploy?['免费计策：'+list(got.filter(x=>x.ploy))]:[]),'',...[...gs.flatMap(g=>g.rows),...lost].map(line),...(w.length?['','待核对：',...w.map(x=>'- '+x)]:[]),'','数据更新于 '+G.updated]
}
function armyText(a,review){
 if(!scored)return exportTeam(a,review).join('\r\n')
 const f=facs.get(a.fac),w=review?warnings(a):[]
 const line=r=>`${units.get(r.u).n}（${units.get(r.u).en}） ${costOf(a,r)} 分\r\n    ${rowInfo(a,r)}${units.get(r.u).load?'　'+summary40(r):''}${patrol(a)&&patrolSplit(a,r)?'\r\n    '+patrolInfo(a,r,true):''}`
 return [`${a.name}　|　${total(a)} / ${limitOf(a)} 分`,`${G.title} ${G.edition}　${f.n}　${sizeRule(a)?.n||'自定义分数'}`,...(mode.text?mode.text(a):['分队：'+(patrolDet(a)?.n||detsOf(a).map(d=>d.tag?`${d.n}（${d.tag}）`:d.n).join('；')||'未选择'),'',...a.rows.map(line),...(patrolDet(a)?patrolLandingText(a):[])]),...(w.length?['','待核对：',...w.map(x=>'- '+x)]:[]),'','分数数据更新于 '+G.updated].join('\r\n')
}
function exportText(){
 const a=army()
 download(a.name+'.txt','\uFEFF'+armyText(a,true),'text/plain')
}
function redraw(){save();drawNav();inPlace(()=>{$('main').innerHTML=page==='owned'?ownedPage():page==='lists'?listsPage():benchPage()})}
// Refresh figures in place so that the field being edited keeps its focus.
function refresh(box,r){
 save()
 const panel=box.querySelector('[data-load40]')
 if(panel)panel.innerHTML=assignEditor40(r)
 box.querySelectorAll('[data-tally]').forEach(n=>n.outerHTML=tallyOf(r,+n.dataset.tally))
 if(box.dataset.own){
  const line=box.closest('.line6')
  bench.update(line,r,+box.dataset.own)
  line.querySelector('[data-info]').textContent=ownInfo(r);line.querySelector('[data-cost]').textContent=ownPrice(r)
  document.querySelectorAll('[data-group]').forEach(n=>n.textContent=ownText(owned.filter(x=>stockUnit(x).f===n.dataset.group)));$('ownsum').textContent=ownText(owned);if(A.cats)mode.refresh?.(box,r);return
 }
 const weapon=box.querySelector('[data-set="gun"]')
 if(weapon)weapon.innerHTML=patrolGunOptions(r)
 const meter=box.querySelector('[data-transport]')
 if(meter)meter.outerHTML=transportMeter(army(),r)
 box.querySelector('[data-cost]').textContent=price(army(),r);drawDesk();mode.refresh?.(box,r)
}
function addRow(a,r){const x={...structuredClone(r),id:a.next++,e:'',w:false,to:0};delete x.n;delete x.craft;delete x.lot40;delete x.stockMode;delete x.edSource;delete x.stockEdition;delete x.ride;delete x.split;delete x.extraSeats;a.rows.push(x);return x}
const fresh=(u,a,e)=>mode.fresh?mode.fresh(u,a):({u:u.k,s:patrol(a)?patrolAllowed(a,u)[0]||u.buy.s[0][0]:scored||!a?u.buy.s[0][0]:e?.[1]?.length===1?e[1][0]:firstLoad(a,u),g:{},note:''})
// A new list takes the faction of the first unit. Teams already contain their fixed operatives then.
function enlist(a,u,r){
 if(!showUnit(a,u)&&!u.buy?.own)return notice('这张卡不在常规范围内。可在军表设置中选择显示扩展卡。')
 if(r&&!bench.local([r]).length)return notice('这批实物暂时不能凑成可用整队。')
 if(r&&keepOnShelf(r))return notice('这批模型仅作收藏，不参与建军。')
 if(!a.fac&&A.allyOnly?.includes(u.f))return notice('此单位仅可作为盟军，请先选择军队派系。')
 if(!a.fac&&a.classified&&!A.classified.teams.includes(u.f))return notice('主队不在当前赛事名单内，可切换为全部三版队伍。')
 const first=!a.fac,set=id=>scored?a.fac=id:pickTeam(a,id)
 if(first){set(u.f);mode.start?.(a,u)}
 if(!joins(a,u)){
  notice(u.boardingOnly?'这张传奇卡仅用于对应跳帮分队。':u.f===a.fac?mode.why?.(u)||`${u.n} 不能在组队时选择`:`${u.n} 不能加入当前的${facs.get(a.fac).n}${W.list}，请先新建${W.list}`)
  if(first)set('')
  return
 }
 let at='';if(!first||!a.rows.some(x=>x.u===u.k)){const x=addRow(a,r||fresh(u,a));offer.to='';at=mode.place?.(a,x)||''}
 save();notice(`已加入「${a.name}」 · ${u.n}${at?' · '+at:''}`)
}
const sameRow=r=>JSON.stringify([r.u,r.s,r.note,Object.entries(r.g).sort(),r.mix||0,Object.entries(r.pins||{}).sort()])
function addOwn(u){const r=fresh(u),o=owned.find(x=>!x.loose&&!x.lot40&&!x.stockMode&&!x.craft&&sameRow(x)===sameRow(r));if(o)o.n++;else owned.push({...r,n:1})}
const removed=(t)=>{undo={at:page==='owned'?'owned':'army',t,state:structuredClone({owned,armies})}}
function run(b,ev){
 const [act_,...rest]=b.dataset.run.split(':'),v=rest.join(':'),a=army(),row=a.rows.find(r=>r.id===+v),o=owned[+v],u=units.get(v)
 if(bench.held(o)&&['ownmore','ownless','ownsplit','owndrop','ownmode'].includes(act_))return notice(bench.holdTip)
 if(deskRun(act_,v,ev))return
 if(!['edit','ownedit','undo','backup','restore','text'].includes(act_))undo=null
 switch(act_){
 case 'patrol':case 'draft':return startPatrol(a,v,act_==='draft')
 case 'completepatrol':return startPatrol(a,v,true,true)
 case 'ownedpatrol':return startPatrol(a,v,true,true,bench.supply(owned),$('regroupPatrol')?.checked)
 case 'editioncopy':return adoptEdition40()
 case 'draft40':return startStandard40(a)
 case 'draftowned40':return startStandard40(a,bench.supply(owned),$('regroup40')?.checked)
 case 'remedy40':return remedy40(a,v)
 case 'resetentries':for(const r of a.rows)delete r.entry;break
 case 'resplit':delete row.first;break
 case 'clearstandard':row.to=0;delete row.ride;delete row.split;delete row.extraSeats;delete row.character;break
 case 'fac':chooseFac(a,v);freshOffer();save();return page==='army'?redraw():go('army')
 case 'add':{
  // On a wide page the new unit is chosen at once and its options open; on narrow ones the units stay, so that several can be added.
  const at=b.closest('[data-to]');if(at)offer.to=at.dataset.to
  const x=addRow(a,fresh(u,a)),where=mode.place?.(a,x);if(wide.matches)openRow=x.id
  notice(`已加入 · ${u.n}${where?' · '+where:''}`);redraw();const el=$('row-'+x.id);el?.classList.add('new6');if(wide.matches)el?.scrollIntoView({block:'nearest'});return
 }
 case 'take':return enlist(a,u)
 case 'own':addOwn(u);save();notice('已加入收藏 · '+u.n);if(page==='owned'){$('ownsum').textContent=ownText(owned);$('ownhit').innerHTML=ownHits();$('ownlist').innerHTML=ownList();bench.refresh()}else b.outerHTML=ownBtn(u);return drawNav()
 case 'edit':openRow=openRow===+v&&wide.matches?0:+v;if(!wide.matches)return go(viewOf()==='opts'?'army':'opts');break
 case 'copy':{const i=a.rows.indexOf(row),x=addRow(a,row);if(A.regs)x.to=row.to;a.rows.splice(i+1,0,a.rows.pop());mode.copy?.(a,x,row);if(openRow)openRow=x.id;break}
 case 'remove':removed('移出 '+units.get(row.u).n);a.rows=a.rows.filter(r=>r!==row&&!(mode.whole&&r.to===row.id));a.rows.forEach(r=>{if(r.to===row.id)r.to=0;if(r.ride===row.id){delete r.ride;delete r.split;delete r.extraSeats}else if(r.split===row.id)r.split=-1});if(!a.rows.some(r=>r.id===openRow))openRow=0;save();if(viewOf()==='opts'&&!wide.matches)return go('army');break
 case 'unpower':row.e=powersOf(a,row).filter(x=>!x.lost).map(x=>x.key).join('|');break
 // A list without a faction is still a blank sheet: use it before adding another.
 case 'new':{let i=armies.lists.findIndex(a=>!a.fac&&!a.rows.length);if(i<0)i=armies.lists.push(blankArmy(armies.lists.length+1))-1;armies.active=i;openRow=0;freshOffer();save();return go('army')}
 case 'dup':{const l=structuredClone(armies.lists[v]);delete l.trialId;l.name=(l.name+'（副本）').slice(0,54);armies.lists.splice(+v+1,0,l);if(armies.active>+v)armies.active++;break}
 case 'drop':removed('删除 '+armies.lists[v].name);armies.lists.splice(+v,1);if(!armies.lists.length)armies.lists.push(blankArmy(1));if(armies.active>=+v)armies.active=Math.max(0,armies.active-1);openRow=0;freshOffer();break
 case 'undo':({owned,armies}=undo.state);undo=null;openRow=0;openOwn=-1;break
 case 'text':return exportText()
 case 'combine40':{
  const team=G.mixed40[+v],{taken,ready,unverified}=fitTeam40(team),unit=units.get(team.u)
  if(!ready)return notice('可用模型不足，请核对收藏。')
  removed((team.kit?'改装 ':'混编 ')+unit.n)
  const parts=[...taken].filter(([r])=>r.craft).map(([r,n])=>bench.slice(r.craft,r.craft.total-n,n))
  owned=owned.flatMap(r=>takeTeam40(r,taken.get(r),team.spare))
  openOwn=owned.length
  const result=fresh(unit)
  if(unverified)result.stockMode='old'
  const rows=team.kit?packModels40(result,Object.values(team.needs)[0]):[{...result,n:1}]
  if(parts.length)bench.spread(bench.combine(parts,ownSum(rows).models,true),rows)
  owned.push(...rows)
  break
 }
 case 'forge40':{
  const {row,used,warning}=fitParts40(G.assemble40[+v],chosenParts40(b.closest('[data-assembly40]')))
  if(warning)return notice(warning)
  removed('组装 '+units.get(row.u).n)
  for(const k of used)owned.find(r=>r.u===k&&r.n>0).n--
  owned=owned.filter(r=>r.n>0)
  row.craft=bench.fresh(1);row.craft.stages[2]=1
  owned.push(row)
  openOwn=owned.length-1
  break
 }
 case 'assemble40':{
  const [i,s]=v.split('|'),unit=units.get(owned[i].u),parts=owned.filter(x=>x.loose&&!keepOnShelf(x)&&!bench.blocked(x)&&!bench.held(x)&&x.u===unit.k)
  if(keepOnShelf(owned[i]))return
  let need=assemblySizes(unit).find(x=>x[0]===s)[2]
  if(need>parts.reduce((n,r)=>n+r.n,0))return
  removed('散模编队')
  const packed=bench.pack(parts,need,{...fresh(unit),s,n:1})
  owned=owned.filter(x=>x.n)
  owned.push(packed)
  openOwn=owned.length-1
  break
 }
 case 'ownmore':o.n++;break
 case 'ownless':if(o.n>1)o.n--;break
 case 'ownmode':if(o&&!units.get(o.u)?.stockOnly)switchStock(o);break
 case 'ownedit':openOwn=openOwn===+v?-1:+v;break
 case 'ownsplit':if(o.n<2)return;owned.splice(+v+1,0,bench.split(o,1));openOwn=+v+1;break
 case 'owndrop':removed('移出 '+stockUnit(o).n);owned.splice(+v,1);openOwn=-1;break
 case 'deploy':return enlist(a,units.get(o.u),o)
 case 'backup':return exportBackup()
 case 'restore':return $('backupFile').click()
 case 'importcancel':incoming=null;$('backup6').outerHTML=backupBox();return
 case 'importundo':({owned,armies}=beforeImport);beforeImport=null;return afterImport('已恢复到导入前')
 case 'importall':case 'importadd':return applyBackup(act_==='importadd')
 default:mode.run?.(act_,v,a,row)
 }
 redraw()
}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-run]');if(b&&!b.disabled)run(b,ev)})
function chooseFac(a,v){
 if(scored){a.fac=v;a.dets=[]}else{if(a.rows.length)removed('更换队伍');pickTeam(a,v);openRow=0}
}
// An edit makes the last removal final, so its button goes away.
function dropUndo(){undo=null;if($('undo6'))$('undo6').innerHTML=''}
function edit(ev){
 const el=ev.target,d=el.dataset,done=ev.type==='change',a=army()
 if('part40' in d){
  if(done){
   const group=el.closest('[data-assembly40]'),i=+group.dataset.assembly40
   const at=[...group.querySelectorAll('select')].indexOf(el)
   group.outerHTML=partsPanel40(i,chosenParts40(group))
   document.querySelectorAll(`[data-assembly40="${i}"] select`)[at].focus({preventScroll:true})
  }
  return
 }
 if(el.id==='backupFile'){if(done)readBackup(el.files[0]);return}
 // A text field also fires `change` when it loses focus; redrawing then would swallow the click that took the focus.
 if(done&&el.type==='search')return
 if(d.find)return deskFind(el)
 if('start' in d){const q=norm(el.value);document.querySelectorAll('.start6 [data-run^="fac:"]').forEach(x=>{x.hidden=!norm(x.textContent).includes(q)});document.querySelectorAll('.start6 section').forEach(x=>{if(x.querySelector('.army'))x.hidden=!x.querySelector('.army:not([hidden])')});return}
 if(d.ownfind){ownFind[d.ownfind]=el.value;$('ownhit').innerHTML=ownHits();return}
 if(d.army){
  if(!done)return
  if(d.army==='edition'){
   const no=el.value;el.value=String(G.editionNo)
   return switchEdition40(no)
  }
  dropUndo()
  if(d.army==='archive'&&hasArchiveCards){
   if(el.value==='extended')a.showArchive=true
   else delete a.showArchive
   freshOffer();return redraw()
  }
  if(d.army==='classified'&&A.classified){
   if(el.value==='event')a.classified=true
   else delete a.classified
   return redraw()
  }
  if(d.army==='name'){a.name=el.value.trim().slice(0,54)||'未命名'+W.army;save();if($('rows6'))drawDesk();return}
  if(d.army==='size'){
   const was=patrol(a);a.size=el.value
   if(patrol(a)!==was){
    delete a.zones;for(const r of a.rows)delete r.entry
    a.dets=[];openRow=0;freshOffer()
    if(!patrol(a))for(const r of a.rows)if(units.get(r.u).boardingSizes?.some(x=>x[0]===r.s)){
     const fallback=units.get(r.u).buy.s.find(x=>x[2]>=models(r))||units.get(r.u).buy.s[0]
     r.s=fallback[0];delete r.mix
     notice('跳帮专用人数已调整为常规计分档，请核对装备和人数。')
    }
   }
  }
  if(d.army==='patrol'){a.dets=el.value?[el.value]:[];freshOffer()}
  if(d.army==='zones'){
   a.zones=int(el.value,0,99)
   if(!a.zones)for(const r of a.rows)delete r.entry
  }
  if(d.army==='entry'){
   const r=a.rows.find(x=>x.id===+d.id)
   r.entry??=[]
   r.entry[+d.part]=el.value==='-1'?null:+el.value
  }
  if(d.army==='limit'){a.limit=int(el.value,1,999999);save();if($('rows6'))drawDesk();return}
  if(d.army==='fac'){chooseFac(a,el.value);freshOffer()}
  if(d.army==='det')a.dets=A.singleDetachment?[el.value]:el.checked?[...a.dets,el.value]:a.dets.filter(x=>x!==el.value)
  mode.set?.(a,d,el)
  return redraw()
 }
 const box=el.closest('[data-row],[data-own]');if(!box||!(d.set||d.gear))return
 const r=box.dataset.own?owned[box.dataset.own]:a.rows.find(x=>x.id===+box.dataset.row)
 if(bench.held(r)&&d.set!=='note'){notice(bench.holdTip);redraw();return}
 if(!done)dropUndo()
 if(d.set==='note'){if(!done){r.note=el.value;refresh(box,r)}return}
 if(d.gear==='#'){if(done)el.value=r.s;else{r.s=String(int(el.value,1,999));refresh(box,r)}return}
 if(d.gear){
  if(done){if(el.type==='number')el.value=r.g[d.gear]||0;return}
  const n=el.type==='checkbox'?+el.checked:int(el.value,0,999)
  if(n&&d.solo)for(const x of box.querySelectorAll(`[data-solo="${d.solo}"]`))if(x!==el){x.checked=false;delete r.g[x.dataset.gear];trimLoad40(r,x.dataset.gear)}
  if(n)r.g[d.gear]=n;else delete r.g[d.gear]
  if(units.get(r.u).load)trimLoad40(r,d.gear)
  return refresh(box,r)
 }
 if(!done)return
 mode.set?.(a,d,el,r)
 if(patrol(a)&&!box.dataset.own)patrolEdit(a,r,d,el)
 if(units.get(r.u).load)editLoad40(r,d,el)
 if(d.set==='s')r.s=el.value
 if(d.set==='e')r.e=el.value
 if(d.set==='to'){r.to=+el.value;if(r.to){delete r.ride;delete r.split;delete r.extraSeats}}
 if(d.set==='ride'){delete r.split;delete r.extraSeats;if(+el.value)r.ride=+el.value;else delete r.ride}
 if(d.set==='split'){if(+el.value)r.split=+el.value;else delete r.split}
 if(d.set==='extraSeats'){if(+el.value>=0)r.extraSeats=+el.value;else delete r.extraSeats}
 if(d.set==='w'){a.rows.forEach(x=>x.w=false);r.w=el.checked}
 redraw()
}
document.addEventListener('input',edit);document.addEventListener('change',edit)

bench.setup({game:G.id,edition:G.id==='40k'?G.editionNo||11:0,rows:()=>owned,count:r=>ownSum([r]).models,
 unit:r=>units.get(r.u)||{...stockUnit(r),k:r.edSource?.raw.u||r.u},
 save:()=>{undo=null;redraw();return !unsaved},
 profile:l=>{
  const u=units.get(l.unit)
  if(!u?.buy||u.stockOnly||u.boardingOnly||u.buy.own||u.buy.feature||u.buy.mixed)return
  const row=fresh(u)
  if(l.size){
   if(A.cats||!u.buy.s.some(s=>s[0]===l.size))return
   row.s=l.size
  }
  return {row,each:models(row),href:'#u/'+u.k}
 }})
try{
 const raw=localStorage.getItem(ownKey)
 lastStock40=raw
 lastBank40=localStorage.getItem(armyKey)
 const lost=new Set(),a=JSON.parse(lastBank40||'null'),o=JSON.parse(raw||'[]')
 if(a)armies=readArmies(a,lost)
 const missingStock=new Set()
 owned=readOwned(o,missingStock);bench.sync(owned)
 if(other40&&missingStock.size)throw Error('unknown shared stock card')
 for(const k of missingStock)lost.add(k)
 lastView40=JSON.stringify(owned)
 if(lost.size)notice(`有 ${lost.size} 种单位已不在当前资料中，未载入`)
}catch{unsaved=true;notice(`无法读取已存的${W.list}或收藏，本次修改不会保存`)}

// A receipt can arrive while this game is open in another tab or the browser's back cache.
{
 const syncStock40=()=>{
  if(unsaved)return
  try{
   const raw=localStorage.getItem(ownKey)
   if(raw===lastStock40)return
   const lost=new Set(),latest=readOwned(JSON.parse(raw||'[]'),lost)
   if(lost.size)throw Error('unknown stock card')
   owned=latest;bench.sync(owned);lastStock40=raw;lastView40=JSON.stringify(owned);openOwn=-1;undo=beforeImport=null
  }catch{unsaved=true;notice('无法读取另一页面的收藏更改，未覆盖数据。请刷新后核对。');return}
  render()
 }
 window.addEventListener('storage',ev=>{if(ev.key===ownKey)syncStock40()})
 window.addEventListener('pageshow',ev=>{if(ev.persisted)syncStock40()})
}
if(!unsaved&&(localStorage.getItem(armyKey)||localStorage.getItem(ownKey)))saveBrief()
