// Regiment games for muster.js: heroes lead regiments, every other unit joins one of them or is an auxiliary.
// Used when `army` has `regs`. Lists of unit keys are shared: a number in the data points into `army.sets`.
//  army          regs: most regiments, aux: surcharge per extra auxiliary, lores: [name, English, points, note] open to every faction,
//                ror: ready-made regiments {k, n, p, f: factions, u: [[unit key, models, name, points when chosen one by one]], url},
//                single: [[text, units, heroes]]: at most one of these units in a regiment led by any other hero
//                tac: {t, n: most, c: chapter of the rules, k: [English]}: cards chosen for the army, kept as B:<English>
//  faction.host  the normal army first, then each themed army {k: English, n, d: index in faction.dets, u: allowed units}
//                ch: [{t, q: letter, i: [[name, English, points, where to read it]]}]  one choice each (formation, lores)
//                e:  [{t: type, h: table, k: English, a:1 replaces the other tables of its type, n: most (0 any), u: units, i: like ch}]
//                no: R no ready-made regiments, T no terrain, M no manifestation lore; must / gen / most / per / eq / apart: roster rules
//                add: [[leaders, joiners]], lead: units that lead like a hero, unless: not beside these, o: {unit: {p: points, ro}}
//  unit.ro       regiment options [most (0 any, 1, -1 required), units, text]
//  unit.by       per: one for each of these, not: never beside these, with: only in a regiment with these, free: takes no place, only: themed army
//  unit.fl       C hero, U unique, M must be the general, T terrain, L cannot be an auxiliary, O printed for last season
//  unit.buy.own  collection only
// In a list `to` is the row of the regiment's leader, 0 for a leader itself or an auxiliary, -1 for a hero taken as an auxiliary.
const setCache=[],within=(i,k)=>(setCache[i]??=new Set(A.sets[i])).has(k)
const hostsOf=id=>facs.get(id)?.host||[]
const hostOf=a=>hostsOf(a.fac).find(h=>a.dets.includes('A:'+h.k))||hostsOf(a.fac)[0]
const renowned=(id,h)=>h.no.includes('R')?[]:A.ror.filter(x=>x.f.includes(id))
// Everything chosen once per army, kept by English name in `dets`: A themed army, R ready-made regiment, J its parts, others from `ch`.
function choices(id,h){
 const own=h.ch.map(c=>({t:c.t,q:c.q,i:[...c.i.map(([n,en,p,at])=>({key:`${c.q}:${h.k}/${en}`,n,en,p,at})),...(c.q==='M'?A.lores.map(([n,en,p,note])=>({key:'M:*/'+en,n,en,p,note})):[])]}))
 const ror=renowned(id,h).map(x=>({key:'R:'+x.k,n:x.n,en:x.k,p:x.p,x}))
 return [...own,...(ror.length?[{t:'著名兵团',q:'R',i:ror}]:[])].filter(c=>c.i.length)
}
const parts=x=>x.u.filter(u=>u[3]).map(u=>({key:'J:'+u[0],n:u[2],en:u[0],p:u[3]}))
const tacCards=()=>(A.tac?.k||[]).map(k=>G.rules.find(r=>r.c===A.tac.c&&r.en===k)).map(r=>({key:'B:'+r.en,n:r.n,en:r.en,p:0,r}))
const pickMaps=new Map()
// Deployment order matters only for reserve abilities that count every friendly
// unit already set up. V stores the contingent's fielded unit count, not models.
const renownChoices=n=>Array.from({length:n+1},(_,i)=>({key:'V:'+i,n:i+' 支',count:i,p:0}))
function picksOf(id){
 if(!pickMaps.has(id))pickMaps.set(id,new Map([...tacCards().map(x=>[x.key,x]),...hostsOf(id).flatMap(h=>[...stages(h),...(h.k?[{key:'A:'+h.k,n:h.n,en:h.k,p:0}]:[]),...choices(id,h).flatMap(c=>c.i.flatMap(x=>[x,...(x.x?parts(x.x):[])]))]).map(x=>[x.key,x])]))
 const map=pickMaps.get(id)
 if(!map.has('V:0')&&hostsOf(id).some(h=>h.reserve?.field==='all')){
  const max=Math.max(0,...A.ror.filter(x=>x.f.includes(id)).map(x=>x.u.length))
  for(const v of renownChoices(max))map.set(v.key,v)
 }
 return map
}
const picked=(a,q)=>a.dets.filter(d=>d[0]===q).map(d=>picksOf(a.fac).get(d))
const renown=a=>picked(a,'R')[0]?.x
const renownUnits=a=>{const x=renown(a);return x?x.u.filter(u=>!u[3]||a.dets.includes('J:'+u[0])):[]}
const renownField=a=>picked(a,'V')[0]?.count??renownUnits(a).length
const renownFieldNote=a=>hostOf(a)?.reserve?.field==='all'&&renownUnits(a).length?'著名兵团按 '+renownField(a)+' / '+renownUnits(a).length+' 支已上场计算。':''
// Drop choices that the current kind of army does not offer.
function prune(a){const h=hostOf(a),ok=new Set(choices(a.fac,h).flatMap(c=>c.i.map(x=>x.key)))
 if(renownFieldNote(a)&&ok.has('R:'+renown(a).k)&&renownField(a)<=renownUnits(a).length)ok.add('V:'+renownField(a))
 a.dets=a.dets.filter(d=>d==='A:'+h.k||d[0]==='B'||h.plan&&d[0]==='G'||ok.has(d)||d[0]==='J'&&renown(a)?.u.some(u=>'J:'+u[0]===d))}

const terrain=u=>has(u,'T')
const mayLead=(a,u)=>{const h=hostOf(a);return has(u,'C')||h.lead!=null&&within(h.lead,u.k)&&!(h.unless!=null&&a.rows.some(r=>within(h.unless,r.u)))}
// In the Magnate's Crew, only the Ironclad actually appointed general
// becomes a hero. Other Ironclads remain ordinary units.
const generalShip=(a,k)=>hostOf(a).generalOnly&&within(hostOf(a).lead,k)
const leadsRegiment=(a,r)=>!r.to&&mayLead(a,units.get(r.u))&&(!generalShip(a,r.u)||r.w)
const leadRows=a=>a.rows.filter(r=>leadsRegiment(a,r))
const auxRows=a=>a.rows.filter(r=>r.to<1&&!terrain(units.get(r.u))&&!leadsRegiment(a,r))
const mayEnhance=(a,r,t)=>within(t.u,r.u)||generalShip(a,r.u)&&leadsRegiment(a,r)
const strays=a=>{const ids=new Set(leadRows(a).map(r=>r.id));return a.rows.filter(r=>r.to>0&&!ids.has(r.to))}
const freeRide=r=>!!units.get(r.u).by?.free
const roomOf=r=>r.w?4:3
function optionsOf(a,k){
 const h=hostOf(a)
 return [...(h.o?.[k]?.ro||units.get(k).ro||[]),...(h.add||[]).filter(x=>within(x[0],k)).map(x=>[0,x[1],'著名军队另行允许的单位'])]
}
const together=(a,lead,u)=>[lead,...attached(a,lead)].some(r=>within(u.by.with,r.u))
const accepts=(a,lead,u)=>!terrain(u)&&(u.by?.free?together(a,lead,u):optionsOf(a,lead.u).some(o=>within(o[1],u.k)))
// Units that find no place: those without any option, and those left over once each limited option holds one unit.
function misfits(a,lead,rows=attached(a,lead)){
 const os=optionsOf(a,lead.u),held=new Map(),wrong=[],extra=[]
 const seatIn=(r,seen)=>os.some((o,i)=>{
  if(!o[0]||seen.has(i)||!within(o[1],r.u))return false
  seen.add(i);if(held.has(i)&&!seatIn(held.get(i),seen))return false
  held.set(i,r);return true
 })
 for(const r of rows)if(!accepts(a,lead,units.get(r.u)))wrong.push(r);else if(!freeRide(r)&&!os.some(o=>!o[0]&&within(o[1],r.u))&&!seatIn(r,new Set()))extra.push(r)
 return {wrong,extra,held}
}
const fitsIn=(a,lead,r)=>{const rows=[...attached(a,lead).filter(x=>x.id!==r.id),r],m=misfits(a,lead,rows);return !m.wrong.length&&!m.extra.length&&(freeRide(r)||rows.filter(x=>!freeRide(x)).length<=roomOf(lead))}
// Put a new row where it may go: the place it was taken from, its own regiment, the first one with room, or the auxiliaries.
// The units of a new regiment are offered next.
function place(a,x){
 const u=units.get(x.u),leads=leadRows(a).filter(r=>r!==x),want=offer.to==='aux'?null:leads.find(r=>r.id===+offer.to)
 if(terrain(u))return '派系地形'
 const canStart=mayLead(a,u)&&(!generalShip(a,u.k)||!a.rows.some(r=>r.w))
 const host=want&&accepts(a,want,u)?want:offer.to==='aux'?null:u.by?.with!=null||!canStart||leads.length>=A.regs?leads.find(r=>fitsIn(a,r,x)):null
 if(host){x.to=host.id;return `第 ${leads.indexOf(host)+1} 团`}
 if(canStart&&offer.to!=='aux'&&(leads.length<A.regs||has(u,'L'))){if(!a.rows.some(r=>r.w))x.w=true;offer.to=String(x.id);return `第 ${leads.length+1} 团`}
 x.to=mayLead(a,u)?-1:0;return '辅助单位'
}

// Enhancements: one string per unit, "table/English" joined with "|".
const tablePowers=t=>t.i.map(([n,en,p,at,u])=>({t:u==null?t:{...t,u},table:t,n,en,p,at,key:t.k+'/'+en}))
const powers=a=>hostOf(a).e.flatMap(tablePowers)
const powerKeys=r=>r.e?r.e.split('|'):[]
// An enhancement of another kind of army of the same faction
const nameOf=(a,en)=>hostsOf(a.fac).flatMap(h=>h.e.flatMap(t=>t.i)).find(i=>i[1]===en)?.[0]||en
const powersOf=(a,r)=>powerKeys(r).filter(k=>!k.startsWith('@')).map(k=>powers(a).find(x=>x.key===k)||{key:k,n:nameOf(a,k.split('/').at(-1)),lost:true})
const clause=(a,at)=>{const p=at.split('/'),f=facs.get(a.fac),[i,j]=p.at(-1).split('-');return (p[0]==='det'?f.dets[p[1]].sec:f.sec)[i].items[j]?.[2]||''}
const unitCost=(a,r)=>{const p=hostOf(a).o?.[r.u]?.p;return p??sizeOf(r)[3][0]}
const auxCost=(a,r)=>A.aux*Math.max(0,auxRows(a).indexOf(r))
const hostCost=(a,r)=>unitCost(a,r)+auxCost(a,r)+powersOf(a,r).reduce((n,x)=>n+(x.p||0),0)
const hostJoins=(a,u)=>{
 if(!a.fac||u.buy?.own||!hostOf(a))return null
 const h=hostOf(a)
 return (terrain(u)?u.f===a.fac&&!h.no.includes('T'):h.k?within(h.u,u.k):u.f===a.fac&&!u.by?.only)?{}:null
}
// War scroll kit. g.wN selects the Nth model's loadout (one-based, 0 means ordinary).
// g.cN, mN, bN, jN hold the model assigned to command slot N. A denominator
// scales with actual size. A missing fraction gives just one seat in the unit.
const commandName={c:'冠军',m:'乐手',b:'旗手',j:'乐手兼旗手'}
function hostKit(r){
 const u=units.get(r.u),kit=u.kit||{},size=models(r),base=u.buy.s[0][2],groups=kit.groups||[],opts=groups.flatMap(g=>g.items.map(n=>({n,g}))),fields=[],summary=[...(kit.fixed||[])],issues=[]
 const roles=new Map(),loadouts=[],slots=new Set(),add=(key,t,n,max,list)=>{
  slots.add(key)
  const v=r.g[key]??n
  fields.push({key,t,n,v,max,list})
  return v
 }
 for(const [role,den] of Object.entries(kit.roles||{})){
  const count=den?Math.floor(size/den):1,label=commandName[role]
  for(let j=0;j<count;j++){
   const val=add(role+j,label+(count>1?' '+(j+1):''),role==='c'?1+j*den:0,size)
   if(!val)continue
   const assigned=roles.get(val)||''
   if(val>size)issues.push(`${label}指定的 ${val} 号超出了当前人数。`)
   if(assigned.includes(role))issues.push(`${val} 号重复占用了${label}名额。`)
   roles.set(val,assigned+role)
   summary.push(`${label} ${val} 号`+(role==='c'&&kit.champ?'（'+kit.champ+'）':''))
  }
 }
 // Initial mandatory loadouts are filled once per base unit. Reinforcing
 // leaves existing model numbers and individual edits intact.
 const required=groups.filter(g=>g.must).flatMap(g=>Array(g.n*base/g.per).fill(opts.findIndex(o=>o.g===g)+1))
 const all=required.length===base
 if(groups.length)for(let i=1;i<=size;i++){
  const n=required[(i-1)%base-base+required.length]||0
  const labels=[...(roles.get(i)||'')].map(k=>commandName[k])
  const v=add('w'+i,i+' 号'+(labels.length?' · '+labels.join('、'):''),n,opts.length,[all?'待分配':'标准配置',...opts.map(o=>o.n)])
  if(v)loadouts.push({...opts[v-1],i})
 }
 for(const g of groups){
  const chosen=loadouts.filter(o=>o.g===g),lim=g.n*size/g.per
  if(chosen.length>lim||g.must&&chosen.length!==lim)issues.push(`${g.items.join(' / ')}${g.must?'须选':'最多选'} ${lim} 个，已选 ${chosen.length} 个。`)
  for(const o of chosen)for(const k of g.ban||'')if(roles.get(o.i)?.includes(k))issues.push(`${o.i} 号是${commandName[k]}，不能选用${o.n}。`)
  if(g.lastPer&&chosen.filter(o=>o.n===g.items.at(-1)).length>Math.floor(chosen.length/g.lastPer))issues.push(`每 ${g.lastPer} 名扭根守望者至多 1 名装备守望者之弓。`)
 }
 for(const {n} of opts){
  const ids=loadouts.filter(o=>o.n===n).map(o=>o.i)
  if(ids.length)summary.push(n+' · '+ids.join('、')+' 号')
 }
 if(kit.pledge){
  const v=add('pledge','混沌誓约',0,kit.pledge.length,['不宣誓',...kit.pledge])
  if(v)summary.push('效忠'+kit.pledge[v-1])
 }
 const spare=Object.keys(r.g).filter(k=>!slots.has(k))
 return {fields,summary,issues,spare}
}
function readHost(u,r,changed){
 const out={u:u.k,s:sizeOf({u:u.k,s:r.s})[0],g:{},note:String(r.note||'').slice(0,420)}
 if(out.s!==r.s)changed?.add(u.n)
 if(u.kit){
  // Keep assignments on currently inactive models when downsizing and reloading.
  const keys=new Map(u.buy.s.flatMap(([s])=>hostKit({...out,s}).fields.map(f=>[f.key,f.max])))
  for(const [k,v] of Object.entries(r.g||{}))if(keys.has(k)&&Number.isInteger(v)&&v>=0&&v<=keys.get(k))out.g[k]=v;else changed?.add(u.n)
 }
 if(r.id&&r.reserve){
  if(typeof r.reserve==='string'&&r.reserve.length<=100)out.reserve=r.reserve
  else changed?.add(u.n)
 }
 if(r.id&&r.flight&&Number.isSafeInteger(r.flight)&&Math.abs(r.flight)<=1e9)out.flight=r.flight
 return out
}
function hostKitEditor(r){
 const u=units.get(r.u)
 if(!u.kit)return ''
 const {fields,issues,spare}=hostKit(r)
 const hint=u.li.find(l=>l.h==='模型与换装').l.map(esc).join('<br>')
 return `<details class="bundle6" open><summary>模型与换装 · ${models(r)} 个模型</summary>
 <p class="hint6">${hint}</p>
 ${fields.some(f=>f.n)?'<p class="hint6">已按战卷预填初始配置，可按模型编号调整。</p>':''}
 ${spare.length?'<p class="hint6">已保留增编时的额外分配，当前人数不计入这些配置。</p>':''}
 ${issues.map(t=>`<p class="warn6">${esc(t)}</p>`).join('')}
 <div class="tools6">${fields.map(f=>{
  const labels=f.list||['不指定',...Array.from({length:f.max},(_,i)=>(i+1)+' 号')]
  const lost=f.v>f.max?opt(f.v,f.v+' 号（超出当前人数）',f.v):''
  return field(f.t,`<select data-set="kit" data-key="${f.key}">${lost}${labels.map((n,i)=>opt(i,n,f.v)).join('')}</select>`)
 }).join('')}</div></details>`
}

// A flight is a plan for one activation or one deployment, never a roster
// requirement. Negative ship IDs are Flying High, positive IDs are Transport Skyfarers.
const liftName=id=>id<0?'高空部署':'战中转运'
const shipName=r=>units.get(r.u).n+' #'+r.id
function shipRoom(a,r){
 const u=units.get(r.u)
 return u.rapid&&picked(a,'F')[0]?.en==='Rapid Redeployment Squadron'?u.rapid:u.deck
}
function liftInfo(a,r){
 if(r.flight){
  const ship=a.rows.find(x=>x.id===Math.abs(r.flight))
  return liftName(r.flight)+' · '+(ship?shipName(ship):'原舰已移除')
 }
 if(!units.get(r.u).deck)return ''
 const [n,m]=shipRoom(a,r)
 if(!n)return '不可运载'
 const active=(hostOf(a).lift||[]).map(q=>q==='cloud'?-r.id:r.id)
 const lines=active.map(id=>{
  const rows=a.rows.filter(x=>x.flight===id)
  return rows.length?`${liftName(id)} ${rows.length}/${n} 支，${rows.reduce((s,x)=>s+models(x),0)}/${m} 个模型`:''
 }).filter(Boolean)
 return active.length?'#'+r.id+' · '+(lines.join('，')||`运载上限 ${n} 支，共 ${m} 个模型`):''
}
function liftField(a,r){
 if(!units.get(r.u).crew&&!r.flight)return ''
 const ships=a.rows.filter(x=>units.get(x.u).deck?.[0])
 const opts=(hostOf(a).lift||[]).flatMap(q=>ships.map(x=>{
  const id=q==='cloud'?-x.id:x.id,[n,m]=shipRoom(a,x)
  return [id,`${liftName(id)} · ${shipName(x)}（${n} 支 / ${m} 个模型）`]
 }))
 if(!opts.length&&!r.flight)return ''
 if(r.flight&&!opts.some(o=>o[0]===r.flight))opts.unshift([r.flight,'原计划不可用'])
 return field('运载计划（可选）',`<select data-set="flight">${opt(0,'不安排',r.flight||0)}${opts.map(([v,n])=>opt(v,n,r.flight)).join('')}</select>`)
}
function liftWarnings(a,at){
 const groups=new Map(),reg=r=>r.to>0?r.to:leadRows(a).includes(r)?r.id:0
 for(const r of a.rows)if(r.flight){
  const ship=a.rows.find(x=>x.id===Math.abs(r.flight))
  if(!ship||!units.get(ship.u).deck?.[0]||!hostOf(a).lift?.includes(r.flight<0?'cloud':'move')){at(r,'当前军队或舰船无法执行原运载计划，请重新选择。');continue}
  if(!units.get(r.u).crew)at(r,'舰船只能运载友方卡拉顿霸主步兵。')
  if(r.flight<0&&(!reg(ship)||reg(r)!==reg(ship)))at(r,`${units.get(r.u).n} 高空部署须与${shipName(ship)}编入同一军团。`)
  if(!groups.has(r.flight))groups.set(r.flight,{ship,n:0,m:0})
  const g=groups.get(r.flight);g.n++;g.m+=models(r)
 }
 const cloud=[...groups.keys()].filter(id=>id<0)
 if(cloud.length>hostOf(a).cloudLimit)at(groups.get(cloud.at(-1)).ship,'「高空飞行」每场战斗全军限一次，只能选择一艘舰船。')
 for(const [id,g] of groups){
  const [n,m]=shipRoom(a,g.ship)
  if(g.n>n||g.m>m)at(g.ship,`${shipName(g.ship)} 的${liftName(id)}计划超载，已安排 ${g.n}/${n} 支步兵、${g.m}/${m} 个模型。`)
 }
}
// A row can have a single pre-battle reserve destination. Compulsory
// deployments follow the warscroll or current themed army without changing
// a saved choice when the roster is edited. Fort passengers use stable row IDs.
// The carrier of a group deployment ability need not lead a regiment.
// Only the ability and the row id are saved. Rebuilding legal targets here
// lets the editor flag both a missing source and a change of regiment.
function ambushOptions(a,r,opts){
 const armyRule=hostOf(a).ambush,u=units.get(r.u)
 for(const src of a.rows){
  const v=units.get(src.u),plans=[v.ambush]
  if(armyRule&&within(armyRule.users,src.u))plans.push(armyRule)
  for(const b of plans){
   if(!b||b.leader&&!leadsRegiment(a,src))continue
   const label=b.n+' · '+v.n+' #'+src.id
   if(r===src&&!b.send){
    opts.push({...b,start:true,n:b.n+(b.whole?' · 整团':' · 发起')})
    if(b.choice)opts.push({...b,start:true,k:b.k+'@field',n:b.n+' · 本单位留场',onField:true,group:b.k})
    continue
   }
   if(!b.send&&src.reserve!==b.k&&!(b.choice&&src.reserve===b.k+'@field'))continue
   if(b.whole){
    if(r.to===src.id)opts.push({k:'@'+src.id+':'+b.k,n:label,note:b.note,required:1})
    continue
   }
   if(b.same){
    const leader=src.to>0?src.to:leadsRegiment(a,src)?src.id:0
    if(!leader||r.id!==leader&&r.to!==leader)continue
   }
   if(b.u!=null&&!within(b.u,r.u)||b.nonHero&&has(u,'C'))continue
   opts.push({k:'@'+src.id+':'+b.k,n:label,note:b.note,src,cap:b.cap})
  }
 }
}
function ambushCount(a,r,rule){
 return a.rows.filter(x=>x.reserve==='@'+r.id+':'+(rule.group||rule.k)).length
}
function reserveOptions(a,r){
 const h=hostOf(a),u=units.get(r.u),rule=h?.reserve
 const opts=[u.reserve,rule&&within(rule.u,r.u)?rule:null].filter(Boolean)
 if(h&&!terrain(u))ambushOptions(a,r,opts)
 const required=opts.find(x=>x.required)
 if(required)return [required]
 if(h&&has(u,'T')===false)for(const fort of a.rows){
  const b=units.get(fort.u).boarding
  if(b&&(within(b.u,r.u)||b.grantedBy===h.k&&h.boarders!=null&&within(h.boarders,r.u)))opts.push({...b,k:'#'+fort.id,n:b.n+' · '+shipName(fort),fort})
 }
 return opts
}
function reserveChoice(a,r,opts=reserveOptions(a,r)){
 return r.reserve?opts.find(x=>x.k===r.reserve)||{lost:1,n:'原预备队计划已失效'}:opts.find(x=>x.required)
}
function reserveField(a,r){
 const opts=reserveOptions(a,r),sel=reserveChoice(a,r,opts)
 if(!sel&&!opts.length)return ''
 const req=opts[0]?.required
 if(req&&!sel?.lost)return '<p class="hint6">必须进入预备队 · '+esc(sel.n)+'</p>'
 return field('部署预备队',`<select data-set="reserve">${opt('',req?'改为指定部署 · '+opts[0].n:'不安排',r.reserve||'')}${sel?.lost?opt(r.reserve,sel.n,r.reserve):''}${req?'':opts.map(x=>opt(x.k,x.n,r.reserve)).join('')}</select>`)
}
function reserveInfo(a,r){
 const sel=reserveChoice(a,r)
 if(sel)return (sel.onField?'部署 · ':sel.required?'强制预备队 · ':'预备队 · ')+sel.n+(sel.start&&sel.cap?' · 随行 '+ambushCount(a,r,sel)+'/'+sel.cap+' 支':'')
 if(!units.get(r.u).boarding)return ''
 const rs=a.rows.filter(x=>x.reserve==='#'+r.id),heroes=rs.filter(x=>has(units.get(x.u),'C')).length
 return `#${r.id} · 乘员英雄 ${heroes}/1，非英雄 ${rs.length-heroes}/1`
}
function reserveNote(a,r){
 const sel=reserveChoice(a,r),u=units.get(r.u),rule=sel||u.boarding||(u.ambush?.send?u.ambush:null)
 const msg=sel?.start&&sel.cap?'在随行单位的预备队菜单中选择「'+(sel.group?u.ambush.n:sel.n.split(' · ')[0])+' · '+u.n+' #'+r.id+'」。已选 '+ambushCount(a,r,sel)+'/'+sel.cap+' 支。':u.ambush?.send?'在目标单位的预备队菜单中指定此召唤师。':''
 return (msg?'<p class="hint6">'+esc(msg)+'</p>':'')+(rule?.note?`<div class="ruletext note6"><b>部署 · ${esc(rule.n)}</b>${text(rule.note)}</div>`:'')
}
function reserveWarnings(a,at){
 const rule=hostOf(a).reserve,groups=new Map(),used=new Set()
 let field=0,missing=0
 for(const r of a.rows){
  const x=reserveChoice(a,r)
  if(x?.start){
   const group=x.group||x.k
   if(x.once&&used.has(group))at(r,'「'+x.n+'」全军部署时只能使用一次。')
   used.add(group)
   if(x.requiredTarget&&!ambushCount(a,r,x))at(r,'「'+x.n+'」还需指定 1 支符合条件的随行单位。')
  }
  if(!x||x.onField){
   if(rule?.field&&!terrain(units.get(r.u))&&hostJoins(a,units.get(r.u))&&(rule.field!=='eligible'||within(rule.u,r.u)))field++
   continue
  }
  if(x.lost){at(r,units.get(r.u).n+' 的预备队计划已失效，请核对军队类型、发起单位、所属军团或载具。');continue}
  if(!groups.has(x.k))groups.set(x.k,{x,rs:[]})
  groups.get(x.k).rs.push(r)
 }
 for(const {x,rs} of groups.values()){
  if(x.src&&rs.length>x.cap)at(rs.at(-1),`「${x.n}」最多指定 ${x.cap} 支随行单位，已选 ${rs.length} 支。`)
  if(x.fort){
   for(const hero of [true,false]){
    const riders=rs.filter(r=>has(units.get(r.u),'C')===hero)
    if(riders.length>1)at(riders.at(-1),`${shipName(x.fort)} 最多搭载 1 支${hero?'英雄':'非英雄'}步兵，已选 ${riders.length} 支。`)
   }
  }
  if(x.limit&&rs.length>x.limit)at(rs.at(-1),`「${x.n}」全军最多安排 ${x.limit} 支，已选 ${rs.length} 支。`)
  // The Unquiet Dead counts every friendly unit in play. The Celestial
  // Realm and similar abilities count only their own faction or themed army.
  if(x.field){
   const max=field+(x.field==='all'?renownField(a):0)
   missing=Math.max(missing,rs.length-max)
   if(rs.length>max)at(rs.at(-1),`「${x.n}」预备队有 ${rs.length} 支，战场上最多只有 ${max} 支符合条件的单位，请减少预备队或增加场上部队。`)
  }
 }
 return missing
}
function reserveHint(a){
 const h=hostOf(a),d=h?.reserve
 const group=h?.ambush||a.rows.some(r=>units.get(r.u).ambush)
 if(!d&&!group&&!a.rows.some(r=>units.get(r.u).reserve||units.get(r.u).boarding))return ''
 const n=a.rows.filter(r=>{const x=reserveChoice(a,r);return x&&!x.lost&&!x.onField}).length
 return `<p class="hint6">已安排 ${n} 支预备队。可在单位中选择部署方式。${group?'联合部署先选发起单位，再在随行单位中指定发起者。':''}${d?.field?'按其余自编单位先上场核算。':''}${renownFieldNote(a)}实际部署顺序、距离和进场时机请在战场核对。</p>`
}
function castingHint(a){
 const can=a.rows.map(r=>units.get(r.u).caster||'').join('')
 const absent=[['S','巫师'],['P','祭司']].filter(([q])=>picked(a,q).length&&!can.includes(q)).map(([,n])=>n)
 return absent.length?`<p class="hint6">已选学派，当前自编单位中未找到${absent.join('或')}关键词，请核对额外授予的施法或祷告能力。</p>`:''
}
// Seraphon's interpretation is recorded during army composition. Keep the
// five stages separate from battle tactics, including in saves and exports.
const stages=h=>(h.plan?.i||[]).map(([n,en,note])=>({key:'G:'+en,n,en,note,p:0}))
function greatPlan(a){
 const p=hostOf(a)?.plan
 if(!p)return null
 const selected=picked(a,'G'),n=selected.length,complete=n===p.n&&new Set(selected).size===n
 const title=p.t+' · '+n+' / '+p.n,summary=selected.map(x=>x.n).join('、')||'待选'
 return {at:'plan',t:title,v:summary,complete,warning:`${p.t}必须选择 ${p.n} 个不同阶段，已选 ${n} 个。`}
}
function planPicker(a){
 const h=hostOf(a),p=greatPlan(a)
 if(!p)return ''
 return spotted(p.at,tickList(a,h.plan.t,picked(a,'G').length+' / '+h.plan.n,stages(h).map(x=>({k:x.key,n:x.n,body:`<details><summary>${esc(x.n)}</summary><div class="ruletext note6">${text(x.note)}</div></details>`}))))
}

// A deployment grant is stored as @<ability>:<table>/<enhancement> in e.
// It never contributes roster points or consumes a roster table slot (FAQ 4.1).
const deploymentKeys=r=>powerKeys(r).filter(k=>k.startsWith('@'))
// The old faction pack is available only when its specific formation is
// selected. Never substitute an enhancement from a similarly named table.
function activeGrants(a){
 const h=hostOf(a),grant=h.history?.grant
 return [...(h.deploy||[]),...(grant?[grant]:[])].filter(g=>!g.formation||picked(a,'F')[0]?.en===g.formation)
}
function historicalNotice(a){
 const history=hostOf(a)?.history
 if(!history)return ''
 const formation=picked(a,'F')[0]?.en
 if(formation===history.grant.formation)return history.notice+' 放纵奇才每场限一次，在部署时指定一名已有力量神器且没有英雄特质的非独特英雄。可选旧表「黑暗王子的旗帜人物」或「享乐执念」，不能用「黑暗王子的宠儿」替代。'
 return history.formations.includes(formation)||a.rows.some(r=>powersOf(a,r).some(x=>x.t?.history))?history.notice:''
}
function deploymentOffers(a,r){
 const out=[],grants=activeGrants(a)
 if(!grants.length)return out
 const mine=powersOf(a,r)
 for(const grant of grants){
  if(grant.requires&&!mine.some(x=>x.t?.k.startsWith(grant.requires)&&mayEnhance(a,r,x.t)))continue
  if(grant.empty&&mine.length)continue
  const list=powers(a).filter(x=>grant.tables.includes(x.t.k)&&mayEnhance(a,r,x.t)),key='@'+grant.k+':'
  if(grant.book&&mayEnhance(a,r,grant.book))list.push(...tablePowers(grant.book))
  if(!list.length)continue
  if(mine.some(y=>list.some(x=>x.t.t===y.t?.t))){
   if(grant.flagship)out.push({grant,key:key+'keep',n:'沿用现有大型引擎改造'})
  }else for(const x of list)out.push({grant,key:key+x.key,n:grant.book?x.t.h+' · '+x.n:x.n,x})
 }
 return out
}
function deployments(a,r){
 const keys=deploymentKeys(r)
 if(!keys.length)return []
 const offers=deploymentOffers(a,r)
 return keys.map(k=>offers.find(x=>x.key===k)||{key:k,n:'原部署计划已失效'})
}
function deploymentField(a,r){
 const opts=deploymentOffers(a,r),keys=deploymentKeys(r)
 if(!opts.length&&!keys.length)return ''
 const now=keys[0]||'',lost=now&&!opts.some(x=>x.key===now)
 return field('部署阶段计划 · 不计分',`<select data-set="deploy">${opt('','不安排',now)}${lost?opt(now,'原计划已失效',now):''}${opts.map(x=>opt(x.key,x.grant.t+' · '+x.n,now)).join('')}</select>`)
}
function deploymentWarnings(a,at,real){
 const used=[]
 for(const r of a.rows){
  const chosen=deployments(a,r),name=units.get(r.u).n
  if(chosen.length>1)at(r,name+' 只能安排一项部署计划。')
  for(const {grant,x} of chosen){
   if(!grant){at(r,name+' 的部署计划已失效，请核对阵型、单位资格和现有强化。');continue}
   used.push({r,grant})
   if(x)real.push({r,x,deploy:true})
  }
 }
 for(const grant of activeGrants(a)){
  const rows=used.filter(g=>g.grant===grant).map(g=>g.r),max=grant.d3?Number(picked(a,'D')[0]?.en||grant.n):grant.n
  if(rows.length>max)at(rows.at(-1),`「${grant.t}」可指定 ${max} 个单位，已选 ${rows.length} 个。`)
  for(const group of grant.each||[]){
   const rs=rows.filter(r=>within(group,r.u))
   if(rs.length>1)at(rs.at(-1),`「${grant.t}」只能各选 1 名铁颚帮英雄和 1 名残酷帮英雄。`)
  }
 }
}

function hostWarnings(a){
 const h=hostOf(a),rows=a.rows,name=r=>units.get(r.u).n,w=[],leads=leadRows(a),aux=auxRows(a),lands=rows.filter(r=>terrain(units.get(r.u)))
 const n=i=>rows.filter(r=>within(i,r.u)).length,names=i=>[...new Set(A.sets[i].map(k=>units.get(k).n))].slice(0,6).join('、')+(A.sets[i].length>6?'等':''),half=limitOf(a)/2
 const at=(r,t)=>w.push(spot('open:'+r.id,t)),block=(i,t)=>w.push(spot('block:'+i,t)),conf=(q,t)=>w.push(spot('conf:slot-'+q,t))
 if(total(a)>limitOf(a))w.push(spot('conf:size',`全军超出 ${num(total(a)-limitOf(a))} 分。`))
 for(const r of rows){
  const u=units.get(r.u),by=u.by||{}
  if(u.kit)for(const issue of hostKit(r).issues)at(r,u.n+' · '+issue)
  if(r.g.pledge&&a.fac!==u.f)at(r,u.n+' 只能在黑暗奴仆军队中选择混沌誓约。')
  if(!hostJoins(a,u))at(r,by.only&&!h.k?`${u.n} 只能编入著名军队「${detOf(a.fac,'A:'+by.only)?.n||by.only}」。`:`${u.n} 不能加入${facs.get(a.fac).n}${h.k?'的「'+h.n+'」':''}军队。`)
  if(unitCost(a,r)>half)at(r,`${u.n} 为 ${unitCost(a,r)} 分，单个单位不能超过总分的一半（${half} 分）。`)
 }
 if(rows.length&&!leads.length)block('new','至少需要 1 个由英雄率领的军团。')
 if(leads.length>A.regs)block(leads.at(-1).id,`现有 ${leads.length} 个军团，上限 ${A.regs} 个。`)
 if(h.ch.some(c=>c.q==='F'&&c.i.length)&&!picked(a,'F').length)conf('F','还没有选择战斗阵型。')
 const plan=greatPlan(a)
 if(plan&&!plan.complete&&picked(a,'G').length)w.push(spot('conf:plan',plan.warning))
 if(picked(a,'B').length>(A.tac?.n||0))w.push(spot('conf:tac',`${A.tac.t}选了 ${picked(a,'B').length} 张，上限 ${A.tac.n} 张。`))
 // The general
 const lords=rows.filter(r=>r.w),marked=rows.filter(r=>has(units.get(r.u),'M')),fixed=h.gen!=null?rows.filter(r=>within(h.gen,r.u)):[]
 if(rows.length&&!lords.length)w.push(spot(leads.length?'open:'+leads[0].id:'block:new','还没有指定将军。'))
 if(lords.length>1)at(lords[1],'只能有 1 名将军。')
 for(const r of lords)if(!leads.includes(r))at(r,`将军${name(r)} 必须率领军团。`)
 if(lords.length&&fixed.length&&!lords.some(r=>fixed.includes(r)))at(fixed[0],`「${h.n}」的将军必须是${[...new Set(fixed.map(name))].join('或')}。`)
 else if(lords.length&&marked.length&&!lords.some(r=>marked.includes(r)))at(marked[0],`军中有战争统帅，将军必须是${[...new Set(marked.map(name))].join('或')}。`)
 // Regiments
 leads.forEach((lead,i)=>{
  const here=`第 ${i+1} 团（${name(lead)}）`,rs=attached(a,lead),count=rs.filter(r=>!freeRide(r)).length,{wrong,extra}=misfits(a,lead)
  if(count>roomOf(lead))block(lead.id,`${here}带了 ${count} 支单位，上限 ${roomOf(lead)} 支。`)
  for(const r of wrong)at(r,`${name(r)} 不能加入${here}。`)
  for(const r of extra)at(r,`${here}的「${optionsOf(a,lead.u).filter(o=>o[0]&&within(o[1],r.u)).map(o=>o[2]).join('」「')}」已有单位，${name(r)} 超出名额。`)
  for(const o of optionsOf(a,lead.u))if(o[0]<0&&!rs.some(r=>within(o[1],r.u)))block(lead.id,`${here}必须带上${names(o[1])}。`)
  for(const [t,us,own] of A.single||[]){const c=rs.filter(r=>within(us,r.u)).length;if(!within(own,lead.u)&&c>1)block(lead.id,`${here}带了 ${c} 支：${t}。`)}
  for(const u of new Set(rs.filter(freeRide).map(r=>r.u)))if(rs.filter(r=>r.u===u).length>1)block(lead.id,`${here}只能带 1 支${units.get(u).n}。`)
 })
 for(const r of strays(a))at(r,`${name(r)} 所属的军团已不存在，请重新选择。`)
 for(const r of aux)if(has(units.get(r.u),'L'))at(r,`${name(r)} 有必选的军团成员，不能作为辅助单位。`)
 if(lands.length>1)block('land',`派系地形有 ${lands.length} 处，上限 1 处。`)
 // Unique units and limits printed on the units
 // Named alternatives use the same unit throughout the army. A RoR's
 // model-kit aliases do not establish its printed warscroll identity.
 const versions=new Map()
 for(const r of rows){
  const u=units.get(r.u),key=u.printed||u.k
  if(!versions.has(key))versions.set(key,new Map())
  versions.get(key).set(u.k,r)
 }
 for(const set of versions.values())if(set.size>1){
  const rs=[...set.values()]
  at(rs.at(-1),`${rs.map(name).join('、')} 是同一单位的不同战卷，全军必须统一使用一个版本。`)
 }
 const all=[...rows.map(r=>r.u),...renownUnits(a).map(u=>u[0])].map(k=>units.get(k)).filter(Boolean)
 for(const en of new Set(all.filter(u=>has(u,'U')).map(u=>u.en))){const c=all.filter(u=>u.en===en);if(c.length>1)w.push(spot(rows.some(r=>units.get(r.u).en===en)?'open:'+rows.findLast(r=>units.get(r.u).en===en).id:'conf:slot-R',`${c[0].n} 是唯一单位，只能带 1 支。`))}
 for(const k of new Set(rows.map(r=>r.u))){
  const u=units.get(k),by=u.by||{},c=rows.filter(r=>r.u===k)
  if(by.per!=null&&c.length>n(by.per))at(c.at(-1),`${u.n} 有 ${c.length} 支，每有 1 支${names(by.per)}才能带 1 支（现有 ${n(by.per)}）。`)
  if(by.not!=null&&n(by.not))at(c[0],`${u.n} 不能与${names(by.not)}同时编入。`)
  if(by.with!=null)for(const r of c){const lead=leads.find(x=>x.id===r.to)||leads.find(x=>x===r);if(!lead||!together(a,lead,u))at(r,`${u.n} 只能编入有${names(by.with)}的军团。`)}
 }
 // Themed army
 for(const i of h.must||[])if(!n(i))conf('A',`「${h.n}」必须包含${names(i)}。`)
 for(const [i,most,t] of h.most||[])if(n(i)>most)at(rows.findLast(r=>within(i,r.u)),`「${h.n}」最多带 ${most} 支${t}，现有 ${n(i)}。`)
 for(const [i,j,k,t] of h.per||[])if(n(i)>k*n(j))at(rows.findLast(r=>within(i,r.u)),`${t}，现有 ${n(i)} 支，上限 ${k*n(j)} 支。`)
 if(h.eq){const [x,y]=h.eq.slice(0,2).map(i=>leads.filter(r=>within(i,r.u)).length);if(x!==y)conf('A',`${h.eq[2]}（现有 ${x} 和 ${y}）。`)}
 if(h.apart!=null)for(const lead of leads)if([lead,...attached(a,lead)].filter(r=>within(h.apart,r.u)).length>1)block(lead.id,`${names(h.apart)}必须分在不同的军团。`)
 // Enhancements
 const got=rows.flatMap(r=>powersOf(a,r).map(x=>({r,x})))
 for(const {r,x} of got)if(x.lost)at(r,`${name(r)} 的强化「${x.n}」不在当前军队的可选范围内。`);else if(!mayEnhance(a,r,x.t))at(r,`${name(r)} 不能使用强化「${x.n}」。`)
 const real=got.filter(g=>!g.x.lost)
 deploymentWarnings(a,at,real)
 for(const r of rows)for(const t of new Set(powersOf(a,r).filter(x=>!x.lost).map(x=>x.t.t)))if(powersOf(a,r).filter(x=>x.t?.t===t).length>1)at(r,`${name(r)} 只能有 1 项${t}。`)
 for(const en of new Set(real.map(g=>g.x.en))){const c=real.filter(g=>g.x.en===en);if(c.length>1)at(c.at(-1).r,`强化「${c[0].x.n}」只能选 1 次，现有 ${c.length} 次。`)}
 for(const t of h.e){const c=real.filter(g=>!g.deploy&&g.x.table===t).length;if(t.n&&c>t.n)at(real.findLast(g=>!g.deploy&&g.x.table===t).r,`强化表「${t.h}」最多选 ${t.n} 项，现有 ${c} 项。`)
  if(t.a&&c&&real.some(g=>!g.deploy&&g.x.table!==t&&g.x.t.t===t.t))at(real.find(g=>!g.deploy&&g.x.table!==t&&g.x.t.t===t.t).r,`选用「${t.h}」后，不能再从其他${t.t}表中选择。`)}
 const x=renown(a);if(x?.u.some(u=>u[3])&&!renownUnits(a).length)conf('R',`著名兵团「${x.n}」至少选择 1 个单位。`)
 liftWarnings(a,at)
 reserveWarnings(a,at)
 return w
}

function hostMeter(a){
 const sum=total(a),max=limitOf(a),left=max-sum,n=leadRows(a).length,aux=auxRows(a).length
 return `<div class="meter6"><div><strong>${num(sum)}</strong> / ${num(max)} 分</div><span class="${left<0?'warn6':''}">军团 ${n}/${A.regs}　·　辅助单位 ${aux}　·　${left<0?'超出 '+num(-left):'剩余 '+num(left)} 分</span><div class="track6"><i style="width:${Math.min(100,100*sum/max)}%"></i></div></div>`
}
function hostHint(a){
 const history=historicalNotice(a)
 const old=[...new Set(a.rows.map(r=>units.get(r.u)).filter(u=>has(u,'O')).map(u=>u.n))],leg=[...new Set([...a.rows.map(r=>units.get(r.u)).filter(u=>u.leg).map(u=>u.n),...(hostOf(a)?.leg?[hostOf(a).n]:[]),...(renown(a)?.leg?[renown(a).n]:[])])]
 return (old.length?`<p class="hint6">以下单位标注为上一赛季可用，参赛前请先确认：${esc(old.join('、'))}。</p>`:'')+(leg.length?`<p class="hint6">含${esc(G.legWord)}内容：${esc(leg.join('、'))}。</p>`:'')
 +(history?'<p class="warn6">'+esc(history)+'</p>':'')
 +(greatPlan(a)&&!greatPlan(a).complete?'<p class="warn6">'+esc(greatPlan(a).warning)+' 请在配置中补全。</p>':'')
 +(hostOf(a)?.deploy?.some(g=>g.d3)&&a.rows.some(r=>deploymentKeys(r).length)&&!picked(a,'D').length?'<p class="hint6">部署计划暂按最多 3 人显示，掷骰后请在配置中登记月疯之王的宫廷 D3 结果。</p>':'')
 +reserveHint(a)+castingHint(a)+'<p class="hint6">自动检查分数、军团成员、将军、唯一单位、强化、模型配置和著名军队的编制。</p>'
 +(hostOf(a)?.lift?'<p class="hint6">可在步兵编辑栏安排一次舰船运载。计划按阶段分别核对容量，高空部署还须同团。实际距离、交战与部署状态请在战场核对。</p>':'')
}
const cardTally=a=>`${picked(a,'B').length} / ${A.tac.n}`
const readAt=(a,x)=>x.at?`#f/${a.fac}/${x.at}`:''
const hostSlots=a=>{
 const h=hostOf(a),hs=hostsOf(a.fac)
 return [...(hs.length>1?[{q:'A',t:'军队类型',now:h.k?'A:'+h.k:'',opts:hs.map(o=>[o.k?'A:'+o.k:'',o.leg?`${o.n}（${G.legWord}）`:o.n])}]:[]),
  ...(renownFieldNote(a)?[{q:'V',t:'安排预备队前已上场的著名兵团单位',now:'V:'+renownField(a),opts:renownChoices(renownUnits(a).length).map(x=>[x.key,x.n])}]:[]),
  ...choices(a.fac,h).map(c=>({q:c.q,t:c.t,now:c.i.find(i=>a.dets.includes(i.key))?.key||'',opts:[['','不选择'],...c.i.map(i=>[i.key,i.n+(i.p?` · ${i.p} 分`:'')])]}))]
}
// Below the settings: links to the chosen rules and the parts of a ready-made regiment
function hostPicker(a){
 const h=hostOf(a),x=renown(a)
 const info=choices(a.fac,h).flatMap(c=>c.i.filter(i=>a.dets.includes(i.key)&&(i.at||i.note)).map(i=>i.at?`<a href="${readAt(a,i)}">${esc(c.t)}：${esc(i.n)}</a>`:`<span>${esc(i.n)} ${esc(i.note)}</span>`))
 return `${planPicker(a)}${A.tac?spotted('tac',tickList(a,A.tac.t,cardTally(a),tacCards().map(x=>({k:x.key,n:x.n,body:`<details><summary>${esc(x.n)}</summary><div class="ruletext note6">${text(x.r.t)}</div></details>`})))):''}${h.k?`<p class="hint6"><a href="#f/${a.fac}/det/${h.d}">查看「${esc(h.n)}」的规则</a></p>`:''}${info.length?`<p class="hint6">${info.join('　·　')}</p>`:''}
 ${x?`<div class="check6" id="renown6"><h3>${esc(x.n)}</h3><p class="hint6">${x.u.filter(u=>!u[3]).map(u=>`${esc(u[2])}（${u[1]} 个模型）`).join('、')}　${link(x.url,'兵团能力见原文')}</p>${parts(x).map(p=>`<div class="opt6"><input type="checkbox" data-army="part" data-part="${esc(p.key)}" ${a.dets.includes(p.key)?'checked':''} aria-label="${esc(p.n)}"><div>${esc(p.n)}</div><b>${p.p} 分</b></div>`).join('')}</div>`:''}`
}
// Build on a copy. Keep the user's general, assignments and pre-battle choices.
// When an army requires partners, take their actual warscrolls from the same
// eligibility pool as the manual picker, including themed point overrides.
const hostLegends=a=>a.fac==='BS'||a.fac==='BoC'
// Army Composition 1.2 applies to each printed points value. A required
// companion costing zero does not divide the leader's cost between them.
function mandatoryHalf(a){
 const h=hostOf(a)
 for(const i of h.must||[]){
  const choices=A.sets[i].map(k=>units.get(k)).filter(u=>hostJoins(a,u)).map(u=>({u,p:unitCost(a,fresh(u,a))})).sort((x,y)=>x.p-y.p)
  const first=choices[0]
  if(first&&first.p>limitOf(a)/2)return '「'+h.n+'」必选的'+first.u.n+'为 '+first.p+' 分，超过总分的一半（'+limitOf(a)/2+' 分）。满足单单位上限至少需 '+(first.p*2)+' 分。'
 }
}
// Model numbers are local to a unit. A command assignment and loadout on
// the same miniature travel together, including defaults not stored in g.
function hostFigures(r){
 const {fields,issues}=hostKit(r)
 if(issues.length)return
 const figures=Array.from({length:models(r)},()=>({weapon:0,roles:''})),counts=new Map()
 for(const {key,v} of fields)if(v){
  if(key[0]==='w')figures[+key.slice(1)-1].weapon=v
  else if(commandName[key[0]])figures[v-1].roles+=key[0]
 }
 for(const f of figures){
  const key=f.roles+'/'+f.weapon
  counts.set(key,(counts.get(key)||0)+1)
 }
 return counts
}
const hostEnough=(left,need)=>need&&[...need].every(([id,n])=>(left.get(id)||0)>=n)
function hostSpend(left,need){
 if(!hostEnough(left,need))return false
 for(const [id,n] of need)left.set(id,left.get(id)-n)
 return true
}
function regroupHost(a,u,rows){
 const left=new Map(),uses=new Map(),choices=[],first=a.rows.length
 for(const r of rows){
  const counts=hostFigures(r)
  if(!counts)continue
  uses.set(sameRow(r),counts)
  for(const [id,n] of counts)left.set(id,(left.get(id)||0)+n*r.n)
 }
 for(const r of a.rows)if(r.u===u.k&&!hostSpend(left,hostFigures(r)))
  return {issue:u.n+' 的模型数量、指挥身份或随身装备与原表不符，不能拆并。'}
 const seen=new Set()
 function offer(r,need){
  if(!hostEnough(left,need))return
  const id=JSON.stringify([r.s,[...need].sort()])
  if(seen.has(id))return
  seen.add(id)
  uses.set(sameRow(r),need)
  choices.push({r,need,left,uses,first})
 }
 for(const r of rows)offer(r,uses.get(sameRow(r)))
 const available=[...left].filter(([,n])=>n).sort((x,y)=>x[1]-y[1])
 const total=available.reduce((n,x)=>n+x[1],0)
 for(const [s,,size] of u.buy.s){
  if(total<size)continue
  const row={u:u.k,s,note:'',g:{}},fields=hostKit(row).fields
  // Search counts of distinct model profiles, never permutations of identical
  // models. Try a balanced share of specialists first to leave a usable rest.
  const counts=new Map(),start=choices.length
  let budget=3000
  function fill(i,remaining){
   if(--budget<0||choices.length-start>=24)return
   if(!remaining){
    const g={},slots={}
    let pos=0
    for(const [id,n] of counts){
     const [roles,weapon]=id.split('/')
     for(let j=0;j<n;j++){
      pos++;g['w'+pos]=+weapon
      for(const role of roles){const k=slots[role]||0;g[role+k]=pos;slots[role]=k+1}
     }
    }
    const r={...row,g:{}}
    for(const {key,n} of fields){
     const v=g[key]||0
     if(v!==n)r.g[key]=v
    }
    // Re-read through the editor. A unit with only one champion slot cannot
    // silently turn the other champion into an ordinary model.
    const actual=hostFigures(r)
    if(actual?.size===counts.size&&[...counts].every(([key,n])=>actual.get(key)===n))offer(r,actual)
    return
   }
   if(i===available.length)return
   const [key,have]=available[i],max=Math.min(remaining,have)
   const min=Math.max(0,remaining-available.slice(i+1).reduce((n,x)=>n+x[1],0))
   const target=have*size/total
   const amounts=[]
   for(let n=max;n>=min;n--)amounts.push(n)
   for(const n of amounts.sort((x,y)=>Math.abs(x-target)-Math.abs(y-target))){
    if(n)counts.set(key,n)
    fill(i+1,remaining-n)
    counts.delete(key)
   }
  }
  fill(0,size)
 }
 return {choices}
}
// Reserve the existing rows and any chosen Regiment of Renown before
// drafting. Notes, enhancements and deployment are not model properties.
function hostStock(a,inventory,regroup=false){
 const stock=new Map(),byCard=new Map(),key=r=>sameRow({...r,note:''})
 for(const r of inventory){
  if(r.loose||keepOnShelf(r))continue
  const u=units.get(r.u)
  if(regroup&&u.buy.s.length>1&&!u.kit?.pledge){
   if(!byCard.has(r.u))byCard.set(r.u,[])
   byCard.get(r.u).push(r)
   continue
  }
  const k=sameRow(r),x=stock.get(k)
  if(x)x.n+=r.n
  else stock.set(k,{key:k,r,n:r.n,first:a.rows.length})
 }
 const rest=[]
 for(const r of a.rows){
  if(byCard.has(r.u))continue
  const x=stock.get(sameRow(r))
  if(x?.n)x.n--
  else rest.push(r)
 }
 const entries=[...stock.values()]
 for(const r of rest){
  const x=entries.find(y=>y.n&&y.r.u===r.u&&key(y.r)===key(r))
  if(!x)return {issue:units.get(r.u).n+' 的收藏数量或配置不足，请核对人数、装备和指挥分配。'}
  x.n--
 }
 for(const [id,rows] of byCard){
  const {choices,issue}=regroupHost(a,units.get(id),rows)
  if(issue)return {issue}
  entries.push(...choices)
 }
 const regiment=renown(a)
 if(regiment){
  const part=([k,n])=>{
   // Some entries count a multi-model warscroll as one unit.
   const sizes=units.get(k).buy.s,size=sizes.find(s=>s[2]===n)||(n===1&&sizes[0])
   return entries.find(x=>x.r.u===k&&x.r.s===size?.[0]&&(x.need?hostEnough(x.left,x.need):x.n&&!hostKit(x.r).issues.length))
  }
  if(!renownUnits(a).length&&parts(regiment).length){
   const option=regiment.u.filter(part).sort((x,y)=>x[3]-y[3])[0]
   if(!option)return {issue:'收藏中没有「'+regiment.n+'」可选的兵团成员。'}
   a.dets.push('J:'+option[0])
  }
  for(const unit of renownUnits(a)){
   const x=part(unit)
   if(!x)return {issue:'收藏中缺少「'+regiment.n+'」需要的'+unit[2]+'。'}
   if(x.need)hostSpend(x.left,x.need)
   else x.n--
  }
 }
 return {entries:entries.filter(x=>x.need?hostEnough(x.left,x.need):x.n)}
}
function hostAvailable(a,x){
 if(!x.stock)return true
 const {first,key,n}=x.stock
 if(x.stock.need){
  const {need,left,uses}=x.stock,rest=new Map(left)
  for(let i=first;i<a.rows.length;i++)if(a.rows[i].u===x.u.k&&!hostSpend(rest,uses.get(sameRow(a.rows[i]))))return false
  return hostEnough(rest,need)
 }
 let used=0
 for(let i=first;i<a.rows.length;i++)if(a.rows[i].u===x.u.k&&sameRow(a.rows[i])===key&&++used>=n)return false
 return true
}
function hostPool(a,stock){
 const allowed=G.units.filter(u=>u.buy&&hostJoins(a,u)&&!terrain(u)&&!has(u,'O')&&(!u.leg||hostLegends(a)))
 if(stock){
  const keys=new Set(allowed.map(u=>u.k))
  return stock.filter(x=>keys.has(x.r.u)).map(x=>({u:units.get(x.r.u),s:x.r.s,p:unitCost(a,x.r),stock:x}))
   .filter(x=>x.p<=limitOf(a)/2&&!hostKit(x.stock.r).issues.length&&(!x.stock.r.g.pledge||a.fac===x.u.f)).sort((x,y)=>x.p-y.p)
 }
 return allowed.flatMap(u=>u.buy.s.map(([s])=>({u,s,p:unitCost(a,{u:u.k,s})}))).sort((x,y)=>x.p-y.p)
}
function hostBase(a,pool,fromStock){
 const firstNew=a.next,h=hostOf(a),base=pool.filter(({u,s,stock})=>stock||s===u.buy.s[0][0]),count=i=>a.rows.filter(r=>within(i,r.u)).length
 const cheap=xs=>xs.slice().sort((x,y)=>x.p-y.p)[0]
 const f=choices(a.fac,h).find(c=>c.q==='F')
 if(f&&!picked(a,'F').length)a.dets.push(cheap(f.i.filter(x=>!h.history?.formations.includes(x.en))).key)
 for(const x of stages(h))if(picked(a,'G').length<h.plan.n&&!a.dets.includes(x.key))a.dets.push(x.key)
 if(renown(a)&&!renownUnits(a).length&&parts(renown(a)).length)a.dets.push(cheap(parts(renown(a))).key)
 const add=test=>{
  const x=base.find(x=>test(x.u)&&(!has(x.u,'U')||!a.rows.some(r=>r.u===x.u.k))&&hostAvailable(a,x))
  if(x)return addRow(a,x.stock?.r||fresh(x.u,a))
 }
 const required=i=>add(u=>within(i,u.k))
 for(const i of h.must||[])if(!count(i)&&!required(i)&&fromStock)return '收藏中缺少「'+h.n+'」可编入的必选单位'+A.sets[i].map(k=>units.get(k).n).join('或')+'。'
 // An attached companion needs its parent even when selected first.
 for(const r of [...a.rows]){
  const by=units.get(r.u).by
  if(by?.with!=null&&!count(by.with))required(by.with)
  if(by?.per!=null&&count(by.per)<a.rows.filter(x=>x.u===r.u).length)required(by.per)
 }
 const canLead=u=>mayLead(a,u)&&u.by?.with==null&&!has(u,'L')&&(!a.rows.some(r=>r.w)||!has(u,'M'))
 if(h.eq){
  const groups=h.eq.slice(0,2),counts=groups.map(i=>leadRows(a).filter(r=>within(i,r.u)).length)
  groups.forEach((i,j)=>{for(let n=counts[j];n<Math.max(1,...counts);n++)add(u=>within(i,u.k)&&canLead(u)&&!has(u,'M'))})
 }
 if(!a.rows.some(r=>r.w)){
  const leaders=a.rows.filter(r=>!r.to&&mayLead(a,units.get(r.u))&&units.get(r.u).by?.with==null)
  const companions=a.rows.filter(freeRide).map(r=>units.get(r.u).by.with)
  const escorts=a.rows.filter(r=>companions.some(i=>within(i,r.u)))
  const general=leaders.find(r=>h.gen!=null&&within(h.gen,r.u))||leaders.find(r=>has(units.get(r.u),'M'))||leaders[0]
   ||escorts.length&&add(u=>canLead(u)&&escorts.every(r=>accepts(a,{u:u.k},units.get(r.u))))
   ||add(u=>canLead(u)&&!(h.per||[]).some(([i,j])=>within(i,u.k)&&!within(j,u.k)))||add(canLead)
   ||fromStock&&add(u=>mayLead(a,u)&&u.by?.with==null&&has(u,'L')&&optionsOf(a,u.k).every(([n,i])=>n>=0||count(i)||base.some(x=>within(i,x.u.k)&&hostAvailable(a,x))))
  if(!general)return fromStock?'收藏中没有可用的将军或缺少其必选成员，请核对当前军队类型与分数上限。':'没有符合当前军队类型的将军，请先选一名领袖。'
  general.w=true
 }
 for(const [i,j,k] of h.per||[])for(let n=count(j);n<Math.ceil(count(i)/k);n++)add(u=>within(j,u.k)&&u.by?.with==null&&!has(u,'L'))
 // Don't move a hand-assigned unit to another regiment to make room.
 for(const lead of leadRows(a))for(const [max,i] of optionsOf(a,lead.u)){
  if(max>=0||attached(a,lead).some(r=>within(i,r.u)))continue
  if(fromStock&&!a.rows.some(r=>!r.w&&!r.to&&within(i,r.u))&&!base.some(x=>within(i,x.u.k)&&hostAvailable(a,x)))
   return '收藏中缺少'+units.get(lead.u).n+'可用的必选成员'+A.sets[i].map(k=>units.get(k).n).join('、')+'。'
  if(!base.some(({u})=>within(i,u.k))&&!a.rows.some(r=>within(i,r.u)))
   return '「'+h.n+'」无法编入'+units.get(lead.u).n+'的必选成员'+A.sets[i].map(k=>units.get(k).n).join('、')+'，请调整领袖或军队类型。'
  const member=a.rows.find(r=>!r.w&&!r.to&&within(i,r.u))||required(i)
  if(member)member.to=lead.id
 }
 const seat=r=>{const lead=leadRows(a).find(l=>l!==r&&fitsIn(a,l,r));if(lead)r.to=lead.id}
 for(const r of a.rows)if(r.id>=firstNew&&!r.to&&!leadsRegiment(a,r))seat(r)
 for(const r of a.rows)if(!r.to&&!r.w&&units.get(r.u).by?.with!=null)seat(r)
 if(h.reserve?.field)for(let i=reserveWarnings(a,()=>{});i>0;i--){
  const r=add(u=>!mayLead(a,u)&&!u.by&&!u.reserve?.required&&(h.reserve.field!=='eligible'||within(h.reserve.u,u.k)))
  if(!r)break
  seat(r)
 }
}
// Prefer different units in existing regiments. Try several price ranges so a
// cheap first pick doesn't always leave the same unusable remainder.
function hostFill(base,pool,target){
 const a=structuredClone(base),limit=limitOf(a)
 const choices=pool.filter(({u,p})=>p>0&&p<=limit/2&&!has(u,'L')&&u.by?.with==null)
 while(total(a)<limit){
  const left=limit-total(a),leads=leadRows(a),aux=auxRows(a).length,seen=new Set(a.rows.map(r=>r.u))
  const opts=[]
  for(const x of choices){
   const {u,s,p}=x
   if(p>left||has(u,'U')&&seen.has(u.k)||!hostAvailable(a,x))continue
   const hero=mayLead(a,u)&&!generalShip(a,u.k),r={u:u.k,s},lead=leads.find(l=>accepts(a,l,u)&&fitsIn(a,l,r))
   if(!lead&&(hero?leads.length>=A.regs:aux>0))continue
   const score=(lead?0:hero?70:240)+(seen.has(u.k)?55:0)+(s===u.buy.s[0][0]?0:25)
    +(p===left?-240:Math.abs(p-Math.min(target,left)))
   opts.push({...x,lead,score})
  }
  // Avoid a small remainder when a different pair would fit exactly.
  const costs=new Set(opts.map(x=>x.p))
  for(const x of opts)if(x.p<left){
   if(costs.has(left-x.p))x.score-=140
   else if(left-x.p<opts[0].p)x.score+=200
  }
  let added=false
  for(const {u,s,lead,stock} of opts.sort((x,y)=>x.score-y.score)){
   const row=addRow(a,stock?.r||fresh(u,a));row.s=s;row.to=lead?.id||0
   if(!warnings(a).length){added=true;break}
   a.rows.pop();a.next--
  }
  if(!added)break
 }
 return a
}
function draftHost(source,inventory,regroup=false){
 if(!hostOf(source))return {issue:'请先选择可建军的派系。'}
 const constraint=mandatoryHalf(source)
 if(constraint)return {issue:constraint}
 const a=structuredClone(source),stock=inventory&&hostStock(a,inventory,regroup)
 if(stock?.issue)return stock
 const pool=hostPool(a,stock?.entries),issue=hostBase(a,pool,!!stock)||warnings(a)[0]
 if(issue)return {issue}
 let best=a
 for(const target of [160,220,340,110,limitOf(a)/2]){
  const next=hostFill(a,pool,target)
  if(total(next)>total(best))best=next
  if(total(best)===limitOf(a))break
 }
 return {next:best}
}
function hostRun(action,v,a){
 const only=action==='ownedhost'
 if(action!=='completehost'&&!only)return
 const {next,issue}=draftHost(a,only?bench.supply(owned):undefined,only&&$('regrouphost')?.checked)
 if(issue)return notice((only?'仅用收藏未能补齐，原表已保留。':'未能补齐，原表已保留。')+issue)
 if(JSON.stringify(next)===JSON.stringify(a))return notice('未找到可追加的合法单位，原表已保留。')
 const added=next.rows.length-a.rows.length,copy=a.rows.length>0
 if(copy){
  next.name=a.name.slice(0,40)+(only?' · 收藏补齐 ':' · 补齐 ')+(armies.lists.length+1)
  armies.active=armies.lists.push(next)-1
 }else Object.assign(a,next)
 openRow=0;freshOffer()
 const left=limitOf(next)-total(next)
 notice((copy?'已另建军表，原表保留。':'')+(added?'新增 '+added+' 支单位':'已补齐编制')+'，合计 '+num(total(next))+' 分'+(left?'，剩余 '+num(left)+' 分':'')+'。')
}
// Regiments one by one, each with what its leader may take, then the way to a new one, auxiliaries and terrain.
function hostBoard(a){
 const leads=leadRows(a),all=G.units.filter(u=>u.buy&&showUnit(a,u)&&hostJoins(a,u)),sum=rs=>rs.length?num(total(a,rs))+' 分':'',by=us=>{const m=new Map();for(const u of us)m.set(u.r,[...(m.get(u.r)||[]),u]);return [...m].sort((x,y)=>x[1][0].o-y[1][0].o)}
 // Most copies: unique units, and units that need others in the army
 const most=u=>Math.min(has(u,'U')?1:Infinity,u.by?.per!=null?a.rows.filter(r=>within(u.by.per,r.u)).length:Infinity,...(hostOf(a).most||[]).filter(m=>within(m[0],u.k)).map(m=>m[1]))
 const offer6=(us,room)=>us.map(u=>offered(a,u,{pts:unitCost(a,{u:u.k,s:u.buy.s[0][0]})+' 分',max:Math.min(most(u),room??Infinity)}))
 const regiment=(r,i)=>{
  const rs=attached(a,r),os=optionsOf(a,r.u),{wrong,held}=misfits(a,r),n=rs.filter(x=>!freeRide(x)).length,seated=new Map([...held].map(([i,x])=>[x,i])),free=all.filter(u=>u.by?.free&&accepts(a,r,u))
  const seat=x=>wrong.includes(x)?'?':freeRide(x)?'free':seated.get(x)??[os.findIndex(o=>!o[0]&&within(o[1],x.u)),os.findIndex(o=>within(o[1],x.u))].find(i=>i>=0)
  const of=k=>rs.filter(x=>seat(x)===k),rows=k=>of(k).map(x=>armyRow(a,x))
  return {id:String(r.id),t:`第 ${i+1} 团${r.w?' · 将军':''}`,sub:`${units.get(r.u).n}　${n}/${roomOf(r)}`,sum:sum([r,...rs]),place:1,bad:n>roomOf(r),parts:[{id:'lead',t:'军团领袖',lim:'1 / 1',rows:[armyRow(a,r)]},
   ...os.map((o,i)=>{const c=of(i).length;return {id:'o'+i,t:o[2],lim:o[0]?`${c} / ${Math.abs(o[0])}`:c||'',bad:o[0]&&c>Math.abs(o[0])||o[0]<0&&!c,rows:rows(i),units:offer6(all.filter(u=>!terrain(u)&&!u.by?.free&&within(o[1],u.k)&&(u.by?.with==null||together(a,r,u))))}}),
   ...(free.length||of('free').length?[{id:'free',t:'不占名额的单位',rows:rows('free'),units:offer6(free)}]:[]),...(wrong.length?[{id:'?',t:'不能加入本团',bad:1,rows:rows('?')}]:[])]}
 }
 const heroes=all.filter(u=>mayLead(a,u)),aux=auxRows(a),lost=strays(a),lands=a.rows.filter(r=>terrain(units.get(r.u)))
 const start={id:'new',t:leads.length?'新的军团':'第 1 团',sub:'先选领袖',place:1,parts:by(heroes).map(([t,us])=>({id:t,t,units:offer6(us)}))}
 const blocks=[...leads.map(regiment),...(leads.length?leads.length<A.regs?[{...start,add:`增设军团（${leads.length} / ${A.regs}）`}]:[]:[{...start,flat:1,sub:'先选军团领袖 0 / 1',bad:1}]),
  ...(lost.length?[{id:'?',t:'待编入',flat:1,bad:1,parts:[{id:'?',t:'',rows:lost.map(r=>armyRow(a,r))}]}]:[]),
  {id:'aux',t:'辅助单位',sub:aux.length?`${aux.length} 支`:'',sum:sum(aux),note:`第 2 支起，每多 1 支比前一支多收 ${A.aux} 分。`,flat:1,place:1,parts:[{id:'',t:'',rows:aux.map(r=>armyRow(a,r))},...by(all.filter(u=>!terrain(u)&&!has(u,'L')&&u.by?.with==null)).map(([t,us])=>({id:t,t,units:offer6(us)}))]},
  ...(lands.length||all.some(terrain)?[{id:'land',t:'派系地形',sub:`${lands.length} / 1`,sum:sum(lands),flat:1,place:1,bad:lands.length>1,parts:[{id:'land',t:'派系地形',rows:lands.map(r=>armyRow(a,r)),units:offer6(all.filter(terrain),1)}]}]:[])]
 const barrier=mandatoryHalf(a)
 blocks[0].tools=`<div class="tools6">${act('completehost',a.rows.length?'保留已选并补齐':'自动建军','plus','solid6')}${act('ownedhost','仅用收藏补齐','box')}</div>
 ${barrier?'<p class="warn6">'+esc(barrier)+'</p>':''}
 <p class="hint6">${a.rows.length?'保留原表，在副本中补齐。':''}按分数上限和军队类型补足阵型、将军、必选单位与军团成员。${hostLegends(a)?'本派系将使用传奇单位。':''}</p>
 <label class="lord6"><input type="checkbox" id="regrouphost"> 允许按模型拆分、合并同卡收藏</label>
 <p class="hint6">仅用收藏时，先预留已选单位及著名兵团。默认整支匹配。勾选拆并后，按战卷允许的人数重新编组，保留每个模型的武器和指挥身份。两名冠军不能合入只允许一名冠军的单位。<a href="#owned">查看收藏</a></p>`
 return blocks
}
const rowPlace=(a,r)=>{const u=units.get(r.u);return terrain(u)?'':auxRows(a).includes(r)?'辅助单位'+(auxCost(a,r)?`（加收 ${auxCost(a,r)} 分）`:''):r.w?'将军':''}
const hostInfo=(a,r)=>[models(r)+' 个模型'+(sizeOf(r)[0]==='2'?'（增编）':''),rowPlace(a,r),...powersOf(a,r).map(x=>x.t?x.t.t+'：'+x.n:'强化：'+x.n),...deployments(a,r).map(d=>'部署 · '+(d.grant?.t||'待核对')+' · '+d.n),describe(r),liftInfo(a,r),reserveInfo(a,r),r.note]
function hostFields(a,r){
 const u=units.get(r.u),lead=mayLead(a,u),mine=powerKeys(r),types=[...new Set(hostOf(a).e.filter(t=>mayEnhance(a,r,t)||powersOf(a,r).some(x=>x.t===t)).map(t=>t.t))],lost=powersOf(a,r).filter(x=>x.lost)
 const where=leadRows(a).filter(x=>x!==r).map((x,i,xs)=>[x.id,`第 ${leadRows(a).indexOf(x)+1} 团 · ${units.get(x.u).n}${accepts(a,x,u)?'':'（不符合）'}`])
 return (terrain(u)?'':field('所属军团',`<select data-set="to">${r.to>0&&!where.some(x=>x[0]===r.to)?opt(r.to,'原军团已移除',r.to):''}${lead?opt(0,generalShip(a,r.u)?r.w?'将军自领一团':'候选将军（勾选将军后领团）':'自领一团',r.to):''}${where.map(([id,n])=>opt(id,n,r.to)).join('')}${opt(lead?-1:0,'辅助单位',r.to)}</select>`))
 +types.map(t=>{const ts=hostOf(a).e.filter(x=>x.t===t),now=powers(a).find(x=>x.t.t===t&&mine.includes(x.key))?.key||'';return field(t,`<select data-set="power" data-type="${esc(t)}">${opt('','不使用',now)}${ts.map(x=>`<optgroup label="${esc(x.h)}">${powers(a).filter(p=>p.table===x&&(p.key===now||mayEnhance(a,r,p.t))).map(p=>opt(p.key,p.n+(p.p?` · ${p.p} 分`:''),now)).join('')}</optgroup>`).join('')}</select>`)}).join('')
 +reserveField(a,r)
 +liftField(a,r)
 +deploymentField(a,r)
 +(lost.length?act('unpower:'+r.id,'移除不可用的强化','close'):'')
 +(lead&&!r.to||r.w?`<label class="lord6"><input type="checkbox" data-set="w" ${r.w?'checked':''}> 将军</label>`:'')
}
const hostNotes=(a,r)=>powersOf(a,r).filter(x=>x.at).map(x=>`<div class="ruletext note6"><b>${esc(x.n)}</b>${text(clause(a,x.at))}</div>`).join('')
 +reserveNote(a,r)
 +deployments(a,r).filter(d=>d.grant).map(d=>`<div class="ruletext note6"><b>部署 · ${esc(d.grant.t)}</b>${text(d.grant.note)}${d.x?'<b>'+esc(d.x.n)+'</b>'+text(clause(a,d.x.at)):''}</div>`).join('')
 +(generalShip(a,r.u)?'<p class="hint6">军中没有布洛克时，只有担任将军的铁甲舰才获得英雄身份、率领军团并选用英雄强化。</p>':'')
 +(leadsRegiment(a,r)?`<p class="hint6">可带成员：${esc(optionsOf(a,r.u).map(o=>o[2]).join('；')||'无')}</p>`:'')
const hostText=a=>{
 const h=hostOf(a),line=(r,t='')=>`${t}${units.get(r.u).n}（${units.get(r.u).en}） ${costOf(a,r)} 分\r\n${t}    ${rowInfo(a,r)}`,x=renown(a),block=(t,rs)=>rs.length?['',t,...rs.map(r=>line(r))]:[]
 return ['类型：'+h.n,...(historicalNotice(a)?[historicalNotice(a)]:[]),...(h.plan?[greatPlan(a).t+' · '+greatPlan(a).v]:[]),...(A.tac?[A.tac.t+'：'+(picked(a,'B').map(x=>x.n).join('、')||'未选择')]:[]),...choices(a.fac,h).flatMap(c=>c.i.filter(i=>a.dets.includes(i.key)).map(i=>`${c.t}：${i.n}（${i.en}）${i.p?' '+i.p+' 分':''}`)),...(x?['兵团组成：'+renownUnits(a).map(u=>`${u[2]} ×${u[1]}`).join('、')]:[]),
  ...(renownFieldNote(a)?[renownFieldNote(a)]:[]),...leadRows(a).flatMap((r,i)=>['',`第 ${i+1} 团${r.w?'（将军）':''}`,line(r),...attached(a,r).map(m=>line(m,'  '))]),...block('待编入',strays(a)),...block('辅助单位',auxRows(a)),...block('派系地形',a.rows.filter(r=>terrain(units.get(r.u))))]
}
function hostSet(a,d,el,r){
 if(d.set==='kit'){
  const f=hostKit(r).fields.find(f=>f.key===d.key)
  if(+el.value===f.n)delete r.g[f.key];else r.g[f.key]=+el.value
 }
 if(d.set==='reserve'){if(el.value)r.reserve=el.value;else delete r.reserve}
 if(d.set==='flight'){if(+el.value)r.flight=+el.value;else delete r.flight}
 if(d.army==='part'||d.army==='slot'&&d.slot==='R')a.dets=a.dets.filter(x=>x[0]!=='V')
 if(d.army==='slot'){a.dets=a.dets.filter(x=>x[0]!==d.slot);if(el.value)a.dets.push(el.value);prune(a)}
 if(d.army==='part')a.dets=el.checked?[...a.dets,d.part]:a.dets.filter(x=>x!==d.part)
 if(d.set==='power')r.e=[...powerKeys(r).filter(k=>powers(a).find(x=>x.key===k)?.t.t!==d.type),el.value].filter(Boolean).join('|')
 if(d.set==='deploy')r.e=[...powerKeys(r).filter(k=>!k.startsWith('@')),el.value].filter(Boolean).join('|')
 // A leader that joins another regiment leaves its own units to the auxiliaries.
 if(d.set==='to'&&+el.value){r.w=false;for(const x of attached(a,r))x.to=mayLead(a,units.get(x.u))?-1:0}
}
const hosts={operation:a=>({cards:picked(a,'B').map(x=>x.en)}),
 det:(id,key)=>picksOf(id).get(key),joins:hostJoins,cost:hostCost,extra:a=>a.dets.reduce((n,d)=>n+picksOf(a.fac).get(d).p,0),warn:hostWarnings,meter:hostMeter,hint:hostHint,picker:hostPicker,slots:hostSlots,conf:a=>[greatPlan(a),...(A.tac?[{at:'tac',t:A.tac.t+' '+cardTally(a),v:picked(a,'B').map(x=>x.n).join('、')||'未选择'}]:[])].filter(Boolean),board:hostBoard,
 run:hostRun,editor:hostKitEditor,read:readHost,describe:r=>units.get(r.u).kit?hostKit(r).summary.join('、'):'',
 info:hostInfo,fields:hostFields,notes:hostNotes,place,text:hostText,set:hostSet,tidy:prune,why:u=>u.by?.only?`${u.n} 只能编入${G.detWord}「${detOf(u.f,'A:'+u.by.only).n}」，请先在军队页选择该类型`:'',needs:a=>renownUnits(a).map(u=>[u[0],u[1]]),open:f=>!!f.host}
