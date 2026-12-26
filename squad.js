// Skirmish teams for muster.js: a list fills a fixed number of slots from the faction's own selection list instead of spending points.
// Used when `army` has no battle sizes. Rows have the same shape as in points games; `s` is the chosen loadout.
//  faction.team.v     variants [key, name, slots, limits]; a slot is [count, heading, entries, equipment that opens it]
//                     and an entry [unit, loadout keys or 0, most copies or 0, slots it takes]
//  limits             {t: text, s: [[unit, loadout key or 0, weight]…]} with n: most, min: least or set: allowed counts, p: ploys count too;
//                     or {t, if: units, need: units}
//  faction.team.pick  {t: [heading…], i: [[name, English, text]]}: rules chosen for the whole team, one under each heading, kept as <index>:<English>
//  faction.team.ploy  [slot, most]: ploys chosen in place of an operative; .kit: normal equipment limit; .n: reminders
//  faction.team.extraKit: {by: operative, allow?: equipment keys, title, hint}; .exclusive: incompatible gear pair
//  faction.team.kitForce: {item, q, value, note} restricts the given pregame choice if the item is present
const teamOf=a=>facs.get(a.fac)?.team
const planOf=a=>{const v=teamOf(a).v;return v.find(x=>x[0]===a.size)||v[0]}
const slotsOf=a=>planOf(a)[2].filter(s=>!s[3]||a.dets.includes(s[3]))
const fits=(e,r)=>e[0]===r.u&&(!e[1]||e[1].includes(r.s))
// Equipment and ploys of a faction. The chosen ones are kept by English name in `dets`, like detachments in points games.
function extras(id){
 const f=facs.get(id),k=A.kit,own=h=>(f.sec||[]).filter(s=>s.h===h).flatMap(s=>s.items).map(([n,en,t])=>({n,en,t}))
 return [...G.rules.filter(r=>r.c===k.uni).map(r=>({n:r.n,en:r.en,t:r.t,g:k.uni})),...own(k.own).map(x=>({...x,g:k.own})),...(f.team.ploy?k.ploys.flatMap(h=>own(h).map(x=>({...x,g:h,ploy:true}))):[])]
}
const extrasOf=a=>a.dets.map(d=>detOf(a.fac,d)).filter(x=>x.pick==null)
const teamChoices=f=>[...(f.team.pick?.t||[]).map((t,j)=>({...f.team.pick,t,q:String(j),team:true})),...(A.kit.steps||[]),...(f.team.steps||[])]
const choicesFor=p=>p.i.map(([n,en,t])=>({en:p.q+':'+en,n,t,pick:p.q,value:en}))
const teamPicks=f=>teamChoices(f).flatMap(choicesFor)
// Pregame choices belong to the Select Operatives step. An unfinished choice
// is shown in the roster and text export without invalidating the composition.
function pickedRules(a){
 return teamChoices(facs.get(a.fac)).filter(p=>(!p.need||hasOperative(a,p.need))&&(!p.item||a.dets.includes(p.item))).map(p=>{
  const opts=choicesFor(p),xs=opts.filter(x=>a.dets.includes(x.en))
  // Only default an unanswered choice. A conflicting saved pick remains
  // visible and editable until the player corrects it or removes the item.
  const rule=teamOf(a).kitForce
  const forced=rule?.q===p.q&&a.dets.includes(rule.item)?opts.find(y=>y.value===rule.value):null
  const x=xs[0]||forced,before=!p.team||p.before,missing=before&&!x
  return {...p,t:(missing?p.roll?'待记录 · ':'出战前待选 · ':'')+p.t,x,count:xs.length,opts,before,forced}
 })
}
const hasOperative=(a,k)=>a.rows.some(r=>r.u===k)
// Omen belongs to the assassin's roster row, not to another operative's
// equipment. The target stores an id so two identical agents are distinct.
const omenTargets=(a,r)=>a.rows.filter(x=>x.id!==r.id&&units.get(x.u).f===a.fac)
const omenOf=(a,r)=>omenTargets(a,r).find(x=>r.e==='ally:'+x.id)
function teamFields(a,r){
 if(teamOf(a).omen?.by!==r.u)return ''
 const lost=r.e&&r.e!=='enemy'&&!omenOf(a,r)
 return field('凶兆目标（可选）',`<select data-set="e">${opt('','不指定',r.e)}${lost?opt(r.e,'原目标已不可用',r.e):''}${opt('enemy','敌方特工（名称填入备注）',r.e)}${omenTargets(a,r).map(x=>opt('ally:'+x.id,'友方 · '+which(a,x),r.e)).join('')}</select>`)
}
function runeResult(a){
 const dice=pickedRules(a).filter(p=>p.rune&&p.x).map(p=>+p.x.value)
 if(dice.length!==3)return '待记录三枚符文骰'
 return [dice.some(d=>d>=5)?'+1CP':'',...[1,2,3,4].map(j=>{
  const n=dice.filter(d=>d===j).length
  return n?`第 ${j} 转折点免费指挥重掷 ${n} 次`:''
 })].filter(Boolean).join('、')
}
function teamInfo(a,r){
 const {pick,demote,warrant,omen,steps,stock,cloak,extraKit}=teamOf(a),info=[loadout(r),describe(r)]
 if(extraKit?.by===r.u){
  const item=bonusItem(a,extraKit)
  info.push(extraKit.title+' · '+(item?'加选「'+item.n+'」':extraKit.hint))
 }
 if(stock?.by===r.u&&a.dets.includes(stock.item))info.push(stock.note)
 if(cloak?.by===r.u)info.push(cloak.note+(pickedRules(a).some(p=>p.team&&p.x?.value===cloak.value)?' · '+cloak.bonus:''))
 if(steps?.some(p=>p.agent&&p.need===r.u)){
  const p=pickedRules(a).find(p=>p.agent&&p.need===r.u)
  info.push(p.x?p.t+' · '+p.x.n:p.t)
 }
 if(omen?.by===r.u&&r.e){
  const target=omenOf(a,r)
  info.push('凶兆 · '+(r.e==='enemy'?'敌方特工':target?'友方 '+which(a,target):'原目标不可用'))
 }
 if(omen&&a.rows.some(x=>x.u===omen.by&&x.e==='ally:'+r.id))info.push('凶兆 · 攻防骰可重掷 1')
 if(steps?.some(p=>p.rune&&p.need===r.u))info.push(runeResult(a))
 if(demote?.who===r.u&&demote.if.some(k=>hasOperative(a,k)))info.push('本场失去领袖关键词')
 if(pick?.need===r.u&&(!pick.weapon||r.s.split('; ').includes(pick.weapon))){
  const rule=pickedRules(a)[0]?.x
  if(rule)info.push(pick.t[0]+' · '+rule.n)
 }
 if(warrant?.by===r.u){
  const kit=extrasOf(a).filter(x=>!x.ploy)
  if(kit.length>warrant.max)info.push('贸易特许状 · 报酬加选「'+kit[warrant.max].n+'」')
 }
 const dose=teamOf(a).stim&&gears(r).find(l=>l.g.stim)
 if(dose)info[1]='战前兴奋剂 · '+dose.x[0]
 return [...info,r.note]
}
function teamHint(a){
 const {n,stim,demote,warrant,kitForce,stock}=teamOf(a),lines=[...(n||[])],extra=activeKit(a)
 if(extra)lines.push(units.get(extra.by).n+' · '+extra.title+'　'+extra.hint)
 if(stock&&hasOperative(a,stock.by)&&a.dets.includes(stock.item))lines.push(stock.note)
 if(kitForce&&a.dets.includes(kitForce.item))lines.push(kitForce.note)
 const selected=pickedRules(a)
 for(const p of selected){
  if(p.before&&!p.x&&!p.roll)lines.push(p.t+'。')
  if(p.hint)lines.push(p.hint)
 }
 if(selected.some(p=>p.roll))lines.push('战前骰请按实际掷骰结果登记。')
 if(teamOf(a).omen&&hasOperative(a,teamOf(a).omen.by))lines.push('可在裂天刺客的配置中指定凶兆目标，揭示装备时一并公开。')
 if(stim&&hasOperative(a,stim.by))lines.push('可在另一名特工的配置中选择一种战前兴奋剂。回春只能在战斗中使用。')
 if(demote&&demote.if.some(k=>hasOperative(a,k)))lines.push('已选巢群密会成员，指挥官本场失去领袖关键词。')
 if(warrant&&extrasOf(a).filter(x=>!x.ploy).length>warrant.max)lines.push('已将第 5 项装备记为报酬，揭示装备后再加选。')
 return lines.map(t=>`<p class="hint6">${esc(t)}</p>`).join('')+'<p class="hint6">自动检查名额、每种特工和武器的上限，以及装备数量。装备选项按编制清单列出。</p>'
}
function teamNotes(a,r){
 const {stim,omen}=teamOf(a)
 if(omen?.by===r.u)return `<div class="ruletext note6"><b>凶兆</b>${text(omen.t)}</div>`
 if(!stim||r.u===stim.by)return ''
 return hasOperative(a,stim.by)?stim.items.map(([n,,t])=>`<p class="hint6"><b>${esc(n)}</b>　${esc(t)}</p>`).join(''):'<p class="hint6">选择战前兴奋剂需要带上叛徒收尸兵。</p>'
}
const activeKit=a=>{const extra=teamOf(a).extraKit;return extra&&hasOperative(a,extra.by)?extra:null}
const baseKit=a=>teamOf(a).kit||A.kit.max
const kitMax=a=>baseKit(a)+(activeKit(a)?1:0)
// An allowed item in any position may use the bonus slot.
function bonusItem(a,extra){
 const kit=extrasOf(a).filter(x=>!x.ploy)
 return kit.length>baseKit(a)?kit.findLast(x=>!extra.allow||extra.allow.includes(x.en)):null
}
const loadText=(k,s)=>units.get(k).buy.s.find(x=>x[0]===s)?.[1]||''
// Operatives without a choice show the weapons on their card.
const loadout=r=>{const u=units.get(r.u);return u.buy.s.length>1?loadText(r.u,r.s):[...new Set((u.wp||[]).flatMap(h=>h.r.map(w=>w[0].replace(/（.*/,''))))].join('、')}
const entryName=e=>units.get(e[0]).n+(e[1]&&e[1].length<units.get(e[0]).buy.s.length?`（${e[1].map(s=>loadText(e[0],s)).join(' / ')}）`:'')
// Seat the rows: operatives that fit only one slot first, then the others wherever room is left.
function seat(a){
 const all=slotsOf(a),gs=all.map(([n,h,es])=>({n,es,used:0,rows:[],h:es.length===1?entryName(es[0]):h+(all.filter(s=>s[1]===h&&s[2].length>1).length>1?`（${n} 个名额）`:'')})),ploy=teamOf(a).ploy,lost=[]
 if(ploy)gs[ploy[0]].used+=extrasOf(a).filter(x=>x.ploy).length
 for(const {r,c} of a.rows.map(r=>({r,c:gs.filter(g=>g.es.some(e=>fits(e,r)))})).sort((x,y)=>x.c.length-y.c.length)){
  const takes=g=>g.es.find(e=>fits(e,r))[3],g=c.find(g=>g.used+takes(g)<=g.n)||c[0]
  if(g){g.used+=takes(g);g.rows.push(r)}else lost.push(r)
 }
 for(const g of gs)g.rows.sort((x,y)=>a.rows.indexOf(x)-a.rows.indexOf(y))
 return {gs,lost}
}
const counts=(c,r)=>c.s.find(x=>x[0]===r.u&&(!x[1]||x[1]===r.s))
const tally=(a,c)=>a.rows.reduce((n,r)=>n+(counts(c,r)?.[2]||0),c.p?extrasOf(a).filter(x=>x.ploy).length:0)
function overLimits(a){
 const w=[]
 for(const e of slotsOf(a).flatMap(s=>s[2])){const n=e[2]&&a.rows.filter(r=>fits(e,r)).length;if(n>e[2])w.push(spot('open:'+a.rows.findLast(r=>fits(e,r)).id,`${entryName(e)} 有 ${n} 名，上限 ${e[2]} 名。`))}
 for(const c of planOf(a)[3])if(c.n){const n=tally(a,c),r=a.rows.findLast(r=>counts(c,r));if(n>c.n)w.push(spot(r?'open:'+r.id:'conf:kit',`${c.t}，现有 ${n}。`))}
 return w
}
function teamWarnings(a){
 const w=[],{gs,lost}=seat(a),label=r=>units.get(r.u).n+(loadText(r.u,r.s)&&units.get(r.u).buy.s.length>1?`（${loadText(r.u,r.s)}）`:''),got=extrasOf(a),kit=got.filter(x=>!x.ploy).length,ploys=got.length-kit
 for(const g of gs){const left=g.n-Math.ceil(g.used);if(left)w.push(spot('slot:|'+heading(g),`${g.h}：${left>0?'还差':'超出'} ${Math.abs(left)} 个名额。`))}
 for(const r of lost)w.push(spot('open:'+r.id,`${label(r)} 不在当前的编制清单中。`))
 w.push(...overLimits(a))
 for(const c of planOf(a)[3]){
  if(c.need){const r=a.rows.find(r=>c.if.includes(r.u));if(r&&!a.rows.some(r=>c.need.includes(r.u)))w.push(spot('open:'+r.id,c.t+'。'))}
  else if(c.min?tally(a,c)<c.min:c.set&&!c.set.includes(tally(a,c)))w.push(c.t+'。')
 }
 const own=pickedRules(a)
 own.forEach(({t,x,q,before,count,forced},i)=>{
  const at=s=>w.push(spot('conf:slot-'+q,s))
  if(count>1)at(t+'只能选择 1 项。')
  else if(forced&&x!==forced)at(teamOf(a).kitForce.note)
  else if(!x){if(!before)at(`还没有选择${t}。`)}
  else if(!before&&own.slice(0,i).some(y=>!y.before&&y.x?.n===x.n))at(`${own.filter(y=>!y.before).map(y=>y.t).join('和')}都选了「${x.n}」，效果不叠加。`)
 })
 const omen=teamOf(a).omen
 if(omen)for(const r of a.rows)if(r.u===omen.by&&r.e&&r.e!=='enemy'&&!omenOf(a,r))w.push(spot('open:'+r.id,'凶兆必须指定敌方特工或另一名仍在队中的友方特工。'))
 const stim=teamOf(a).stim
 if(stim){
  const rows=a.rows.filter(r=>gears(r).some(l=>l.g.stim))
  if(rows.length&&!hasOperative(a,stim.by))w.push(spot('open:'+rows[0].id,'选择战前兴奋剂需要叛徒收尸兵。'))
  if(rows.length>1)w.push(spot('open:'+rows.at(-1).id,`收尸兵的战前兴奋剂只能给另 1 名特工，已选 ${rows.length} 名。`))
 }
 const {exclusive}=teamOf(a),extra=activeKit(a)
 if(exclusive?.every(k=>a.dets.includes(k)))w.push(spot('conf:kit',exclusive.map(k=>'「'+detOf(a.fac,k).n+'」').join('与')+'不能同时选择。'))
 if(extra?.allow&&kit>baseKit(a)&&!bonusItem(a,extra))w.push(spot('conf:kit',extra.title+' · '+extra.hint))
 if(kit>kitMax(a))w.push(spot('conf:kit',`装备选了 ${kit} 项，上限 ${kitMax(a)} 项。`))
 if(ploys>(teamOf(a).ploy?.[1]||0))w.push(spot('conf:ploy',`免费计策选了 ${ploys} 个，上限 ${teamOf(a).ploy[1]} 个。`))
 return w
}
// Some operatives have separate fixed slots for different loadouts. When adding
// one back to the team, prefer an open slot even if neither weapon has a copy cap.
function firstLoad(a,u){
 const options=slotsOf(a).flatMap(s=>s[2]).filter(e=>e[0]===u.k).flatMap(e=>e[1]||u.buy.s.map(x=>x[0]))
 const score=s=>{
  const next={...a,rows:[...a.rows,{u:u.k,s,g:{}}]}, {gs,lost}=seat(next)
  return lost.length+gs.reduce((n,g)=>n+Math.max(0,g.used-g.n),0)+overLimits(next).length
 }
 return [...new Set(options)].map(s=>[score(s),s]).sort((x,y)=>x[0]-y[0])[0]?.[1]??u.buy.s[0][0]
}
function pickTeam(a,id){
 Object.assign(a,{fac:id,size:'',dets:[],rows:[]})
 if(id)for(const [n,,es] of slotsOf(a))if(es.length===1)for(let i=0;i<n;i++)addRow(a,fresh(units.get(es[0][0]),a,es[0]))
}
function teamMeter(a){
 const {gs}=seat(a),used=gs.reduce((n,g)=>n+Math.ceil(g.used),0),n=gs.reduce((n,g)=>n+g.n,0),kit=extrasOf(a).filter(x=>!x.ploy).length
 return `<div class="meter6"><div><strong>${a.rows.length}</strong> 名特工</div><span>名额 <b class="${used>n?'warn6':''}">${used}/${n}</b>　·　装备 <b class="${kit>kitMax(a)?'warn6':''}">${kit}/${kitMax(a)}</b></span><div class="track6"><i style="width:${Math.min(100,100*used/n)}%"></i></div></div>`
}
// Equipment and the ploys that take the place of an operative, ticked in the options column
function extraGroups(a){
 const got=extrasOf(a),ploy=teamOf(a).ploy,of=p=>got.filter(x=>!!x.ploy===p)
 return [{at:'kit',t:'装备',got:of(false),max:kitMax(a),gs:[A.kit.own,A.kit.uni]},...(ploy?[{at:'ploy',t:'免费计策',got:of(true),max:ploy[1],gs:A.kit.ploys}]:[])]
}
const extraConf=a=>extraGroups(a).map(g=>({at:g.at,t:`${g.t} ${g.got.length} / ${g.max}`,v:g.got.map(x=>x.n).join('、')||'未选择'}))
const extraPicker=a=>pickedRules(a).filter(({x})=>x).map(({t,x})=>`<div class="ruletext note6"><b>${esc(t)}：${esc(x.n)}</b>${text(x.t)}</div>`).join('')+extraGroups(a).map(g=>spotted(g.at,g.gs.map((h,i)=>{const xs=extras(a.fac).filter(x=>x.g===h);return xs.length?tickList(a,h,`${g.t} ${g.got.length} / ${g.max}`,xs.map(x=>({k:x.en,n:x.n,body:`<details><summary>${esc(x.n)}</summary><div class="ruletext note6">${text(x.t)}</div></details>`}))):''}).join(''))).join('')
// Operatives that every list includes share one heading.
const heading=g=>g.es.length===1?'固定成员':g.h
// Most copies of an operative: from the selection list, or from a shared limit that names nobody else.
function mostOperatives(a,k,es,seats){
 const own=es.every(e=>e[2])?es.reduce((s,e)=>s+e[2],0):seats
 return Math.min(own,...planOf(a)[3].filter(c=>c.n&&c.s.every(x=>x[0]===k&&!x[1]&&x[2]===1)).map(c=>c.n))
}
function teamBoard(a){
 const {gs,lost}=seat(a),parts=new Map()
 for(const g of gs){const p=parts.get(heading(g))||{n:0,used:0,rows:[],es:[]};p.n+=g.n;p.used+=g.used;p.rows.push(...g.rows);p.es.push(...g.es);parts.set(heading(g),p)}
 return [{id:'',t:'编制',place:1,parts:[...[...parts].map(([h,p])=>({id:h,t:h,lim:`${Math.ceil(p.used)} / ${p.n}`,bad:Math.ceil(p.used)!==p.n,rows:p.rows.map(r=>armyRow(a,r)),
  units:[...new Set(p.es.map(e=>e[0]))].map(k=>{const u=units.get(k),es=p.es.filter(e=>e[0]===k),part=es[0][3];return offered(a,u,{max:mostOperatives(a,k,es,h==='固定成员'?gs.filter(g=>g.es.length===1&&g.es[0][0]===k).reduce((s,g)=>s+g.n,0):Infinity),sub:[u.en,part!==1?'占'+(part===.5?'半':' '+part+' ')+'个名额':''].filter(Boolean).join('　·　')})})})),
  ...(lost.length?[{id:'?',t:'不在编制中',bad:1,rows:lost.map(r=>armyRow(a,r))}]:[])]}]
}
const teamSlots=a=>pickedRules(a).map(({q,t,x,roll,opts,forced,count})=>{
 const choices=forced?[...(count>1?[['','清除重复配置']]:[]),...(x===forced?[]:[[x.en,'原选择不符 · '+x.n]]),[forced.en,forced.n+'（限定）']]:[['',roll?'尚未掷骰':'不选择'],...opts.map(y=>[y.en,y.n])]
 return {q,t,now:x?.en||'',opts:choices}
})
const teamSet=(a,d,el)=>{if(d.army==='slot')a.dets=[...a.dets.filter(x=>!x.startsWith(d.slot+':')),...(el.value?[el.value]:[])]}
const teams={det:(id,en)=>[...extras(id),...teamPicks(facs.get(id))].find(x=>x.en===en),slots:teamSlots,set:teamSet,joins:(a,u)=>a.fac&&planOf(a)[2].some(s=>s[2].some(e=>e[0]===u.k))?{}:null,warn:teamWarnings,meter:teamMeter,picker:extraPicker,conf:extraConf,board:teamBoard,
 fields:teamFields,info:teamInfo,hint:teamHint,notes:teamNotes}
