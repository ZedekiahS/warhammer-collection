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
const scouting=s=>s?Array.from({length:s.max},(_,i)=>({q:'scout-'+(i+1),scout:true,t:s.t+' · 第 '+(i+1)+' 项',i:s.i})):[]
const teamChoices=f=>[...(f.team.pick?.t||[]).map((t,j)=>({...f.team.pick,t,q:String(j),team:true})),...(A.kit.steps||[]),...(f.team.steps||[]),...scouting(f.team.scout)]
const choicesFor=p=>p.i.map(([n,en,t])=>({en:p.q+':'+en,n,t,pick:p.q,value:en}))
const teamPicks=f=>teamChoices(f).flatMap(choicesFor)
// Pregame choices belong to the Select Operatives step. An unfinished choice
// is shown in the roster and text export without invalidating the composition.
function pickedRules(a,empty=false){
 return teamChoices(facs.get(a.fac)).filter(p=>(!p.scout||empty||a.dets.some(d=>d.startsWith(p.q+':')))&&(!p.need||hasOperative(a,p.need))&&(!p.item||a.dets.includes(p.item))).map(p=>{
  const opts=choicesFor(p),xs=opts.filter(x=>a.dets.includes(x.en))
  // Only default an unanswered choice. A conflicting saved pick remains
  // visible and editable until the player corrects it or removes the item.
  const rule=teamOf(a).kitForce
  const forced=rule?.q===p.q&&a.dets.includes(rule.item)?opts.find(y=>y.value===rule.value):null
  const x=xs[0]||forced,before=!p.team||p.before,missing=before&&!x&&!p.scout
  return {...p,t:(missing?p.roll?'待记录 · ':'出战前待选 · ':'')+p.t,x,count:xs.length,opts,before,forced}
 })
}
const hasOperative=(a,k)=>a.rows.some(r=>r.u===k)
// Omen belongs to the assassin's roster row, not to another operative's
// equipment. The target stores an id so two identical agents are distinct.
const omenTargets=(a,r)=>a.rows.filter(x=>x.id!==r.id&&units.get(x.u).f===a.fac)
const omenOf=(a,r)=>omenTargets(a,r).find(x=>r.e==='ally:'+x.id)
// Per-operative equipment. A card with a stronger weapon only takes priority
// if that loadout was actually chosen. Do not apply the boost to similar names.
function issuedWeapon(a,r){
 const g=teamOf(a).grant
 if(!g||!a.dets.includes(g.item)||!g.allow.includes(r.u))return ''
 if(units.get(r.u).buy.grenade?.personal===g.item)return ''
 const specific=g.better?.[r.u],own=specific&&(!specific.loads.length||specific.loads.includes(r.s))
 const [n,,atk,hit,dmg,traits]=own?specific.profile:g.profile,plus=g.attackBonus?.includes(r.u)
 return [(own?'沿用原配':'装备增配')+' · '+n,'攻击 '+(+atk+(plus?1:0))+(plus?'（含 +1）':''),'命中 '+hit,'伤害 '+dmg,traits,own&&g.balance?'平衡':'',g.shared?'全队每场共 '+g.shared+' 次':''].filter(Boolean).join('　')
}
// Personal access never consumes one of the selected team's grenades. The
// adaptive allowance is shared by all copies of that particular operative.
function grenadeInfo(a,r){
 const {grenade:g,noGrenade:deny}=units.get(r.u).buy,lines=[]
 if(g){
  const source=g.shared?'同类特工每转折点共用，各 1 次':'自带手雷'
  const items=g.hit?[g.items.slice(0,2).join('、')+'（命中 '+g.hit+'）',...g.items.slice(2)]:g.items
  lines.push(source+' · '+items.join('、')+'，不扣全队额度。'+(g.note||''))
 }
 const shots=a.dets.includes('EXPLOSIVE GRENADES'),actions=a.dets.some(k=>['UTILITY GRENADES','ADDITIONAL UTILITY GRENADES','PSYK-OUT GRENADES'].includes(k))
 const restricted=[]
 if(shots&&(deny==='both'||deny==='weapon'))restricted.push('爆炸手雷')
 if(actions&&(deny==='both'||deny==='action'))restricted.push('战术手雷')
 if(restricted.length)lines.push('不能使用全队的'+restricted.join('、')+'。')
 return lines.join(' ')
}
// Only count starting models relevant to the opponent's Kill Op. Retain
// every model for composition, deployment and inventory. Tac Ops are
// secret, so the briefing shows eligible cards without saving a selection.
function teamOpBrief(a){
 const {ops}=A,{types,aspects}=teamOf(a)
 if(!ops||!types)return
 const ignored=a.rows.filter(r=>units.get(r.u).buy.ignoreKill)
 const size=a.rows.length-ignored.length,limits=ops.grades[size],allowed=types.slice()
 const info=[`我方 ${a.rows.length} 名特工，对手按 ${size} 名计算击杀行动。`]
 if(ignored.length)info.push('不计入击杀的特工 · '+[...new Set(ignored.map(r=>units.get(r.u).n))].join('、')+'。')
 if(limits)info.push('对手达到击杀等级 1–5 所需的累计失能人数 · '+limits.join(' / ')+'。')
 else info.push('当前人数超出 5–14 名计分表范围。')
 if(aspects){
  const counts=Object.entries(aspects).map(([kw,[deck,keys]])=>({kw,deck,n:a.rows.filter(r=>keys.includes(r.u)).length}))
  const top=Math.max(...counts.map(x=>x.n))
  info.push(counts.map(x=>x.kw+' '+x.n+' 名').join('，')+'。可选人数最多的支派对应的原型，并列时可任选其一。')
  if(top)allowed.push(...counts.filter(x=>x.n===top).map(x=>x.deck))
  if(top===a.rows.length&&top)info.push('全队同一支派，每种支派战技每转折点限两次。')
 }
 return {id:a.fac,size,allowed,info}
}
function approvedOps(a){
 const brief=teamOpBrief(a)
 if(!brief)return ''
 const {size,allowed,info}=brief,{ops}=A
 const cards=allowed.map(deck=>'<p><b>'+esc(deck)+'</b></p>'+ops.decks[deck].map(([name,t])=>
  '<details><summary>'+esc(name)+'</summary><div class="ruletext note6">'+text(t)+'</div></details>').join('')).join('')
 return '<details class="note6" data-ops><summary>核准任务 2026 · 击杀计数 '+size+' 名 · 可用战术行动 '+(allowed.length*3)+' 张</summary>'+
  info.map(t=>'<p class="hint6">'+esc(t)+'</p>').join('')+'<p class="hint6">秘密选一张战术行动。展开可查阅，选择不记入公开名单。</p>'+cards+'</details>'
}
function astralTarget(a,r){
 const s=teamOf(a).astral,opts=s?.targets[r.u]
 if(!opts||!gears(r).some(l=>l.x[1]===s.boon))return null
 const chosen=opts.length===1?opts[0]:opts.find(x=>r.e===x[1])
 return {pending:!chosen,n:s.t+' · '+(chosen?chosen[0]+'，'+chosen[2]:'出战前待选灵能远程武器')}
}
// Deployment choices are per model and use the existing row choice field.
// r.e is disjoint across these teams, the sorcerer boon and the assassin.
const canDeploy=(d,r)=>d.options.length&&(!d.only||r.u===d.only)&&r.u!==d.leader&&!d.exclude?.includes(r.u)
const deployName=(d,r)=>d.options.find(([k])=>r.e===k)?.[1]
function deployment(a,r){
 const d=teamOf(a).deploy
 if(!d)return ''
 if(d.mounted)return d.mounted.includes(r.u)?'预备队 · 首个交火阶段入场':'首组正常部署'
 if(d.leader){
  if(r.u===d.leader)return '军士 · 正常部署'
  if(!a.rows.some(x=>canDeploy(d,x)&&deployName(d,x)))return '待指定一名军士随行者'
  if(!r.e)return '预备队'
 }
 if(r.e)return canDeploy(d,r)&&deployName(d,r)?d.t+' · '+deployName(d,r):'部署选择不可用'
 return ''
}
function deploymentPlan(a){
 const d=teamOf(a).deploy
 if(!d||d.only&&!hasOperative(a,d.only)&&!a.rows.some(r=>r.e))return null
 const rows=a.rows.filter(r=>r.e&&canDeploy(d,r)&&deployName(d,r)),n=rows.length
 const w=[],lines=[d.t+' · '+d.hint]
 for(const r of a.rows)if(r.e&&(!canDeploy(d,r)||!deployName(d,r)))w.push(spot('open:'+r.id,units.get(r.u).n+'不能使用此部署选项。'))
 const warnRow=(r,t)=>w.push(spot('open:'+r.id,d.t+' · '+t))
 if(d.kind==='legion'){
  if(!n)lines.push('出战前待选 · 指定一名随军士正常部署的特工。')
  else if(n>1)warnRow(rows.at(-1),'军士随行者只能选 1 名，已选 '+n+' 名。')
 }else if(d.kind==='burrow'||d.kind==='hide'){
  const max=d.kind==='hide'?Math.ceil(a.rows.length/3):Math.max(0,a.rows.length-d.minimum),label=d.options[0][1]
  lines.push(`当前可选${label} ${n} / ${max} 名。`)
  if(n>max)warnRow(rows.at(-1),`${label}已选 ${n} 名，最多 ${max} 名。`)
 }else if(d.kind==='drop'){
  // Approved Ops: each group is a third (rounded up), the last takes the rest.
  const total=slotsOf(a).reduce((n,s)=>n+s[0],0),third=Math.ceil(total/3)
  let markers=0
  const counts=d.options.map(([key,label],j)=>{
   const chosen=rows.filter(r=>r.e===key),size=j?total-2*third:third
   if(chosen.length===size)markers++
   else if(chosen.length)warnRow(chosen.at(-1),`${label}须整组 ${size} 名，当前 ${chosen.length} 名。`)
   return `${label} ${chosen.length} / ${size}`
  })
  lines.push([...counts,'空降标记 '+markers+' 个'].join('，')+'。')
  const land=n-Math.floor((total-1)/2)
  if(land>0)lines.push(`首个转折点结束前须至少有 ${land} 名空中特工落地。`)
 }
 return {w,lines}
}
// Approved Ops step 3 uses actual models, including expendable models,
// regardless of the slots they occupy or their contribution to the Kill Op.
function setupItems(a){
 const {stock,markers}=teamOf(a),items=[]
 for(const k of a.dets){
  const item=A.ops?.setup?.[k]
  if(!item)continue
  const [label,n]=item
  items.push({label,n:n+(stock?.item===k&&hasOperative(a,stock.by)?1:0)})
 }
 if(markers&&hasOperative(a,markers.by))items.push(markers)
 return items
}
function wavePlan(a){
 if(!A.ops?.setup||!a.rows.length)return null
 const {gs,lost}=seat(a)
 if(lost.length||gs.some(g=>Math.ceil(g.used)!==g.n))return null
 const n=a.rows.length,third=Math.ceil(n/3),d=teamOf(a).deploy
 const groups=[third,Math.min(third,n-third),Math.max(0,n-2*third)].map((cap,i)=>({no:i+1,cap,rows:[]}))
 const airborne=d?.kind==='drop'?d.options.map(([k])=>a.rows.some(r=>r.e===k)):[]
 function allowed(r){
  if(d?.kind==='mounted')return d.mounted.includes(r.u)?[2,3]:[1]
  if(d?.kind==='burrow'&&r.e==='burrow')return [2,3]
  if(d?.kind==='drop'){
   const i=d.options.findIndex(([k])=>r.e===k)
   return i>=0?[i+2]:[1,2,3].filter(j=>!airborne[j-2])
  }
  return [1,2,3]
 }
 // Allocate fixed and restricted models first. A conflicting manual choice
 // stays visible, so changing another model never silently moves it.
 const byRow=new Map(),issues=[]
 const picks=a.rows.map(r=>({r,choices:allowed(r)})).sort((x,y)=>Number(!!y.r.wave)-Number(!!x.r.wave)||x.choices.length-y.choices.length)
 for(const {r,choices} of picks){
  const g=r.wave?groups[r.wave-1]:groups.find(g=>choices.includes(g.no)&&g.rows.length<g.cap)
  if(!g){
   if(r.wave||a.rows.some(x=>x.wave))issues.push([r,'无法排入部署组，请调整已指定的批次。'])
   continue
  }
  if(r.wave&&!choices.includes(r.wave))issues.push([r,d.t+'与指定的第 '+r.wave+' 组冲突。'])
  g.rows.push(r)
  byRow.set(r,g.no)
  if(g.rows.length>g.cap)issues.push([r,'部署第 '+g.no+' 组最多 '+g.cap+' 名。'])
 }
 return {groups,byRow,issues}
}
function waveBoard(a){
 if(!A.ops?.setup)return ''
 const plan=wavePlan(a),items=setupItems(a)
 if(!plan&&!items.length)return ''
 const count=items.reduce((n,x)=>n+x.n,0)
 const lines=['双方均由先攻方开始。先轮流放置单件装备，再轮流部署一组特工。']
 if(count)lines.push('战前可放置至多 '+count+' 件 · '+items.map(x=>x.label+' × '+x.n).join('、')+'。')
 if(plan){
  lines.push('默认完全在己方部署区内，以隐蔽命令入场。特殊部署按小队规则处理。可在特工配置中指定批次。')
  for(const g of plan.groups)if(g.cap)lines.push('第 '+g.no+' 组 · '+g.rows.length+' / '+g.cap+' 名　'+g.rows.map(r=>{
   const note=deployment(a,r)
   return which(a,r)+(note?'（'+note+'）':'')
  }).join('、'))
  const missing=a.rows.filter(r=>!plan.byRow.has(r))
  if(missing.length)lines.push('待调整 · '+missing.map(r=>which(a,r)).join('、'))
 }else lines.push('编制名额填满后自动分组。')
 const title=plan?'部署分组 '+plan.groups.map(g=>g.cap).join(' / '):'战前布置'
 return '<details class="note6" data-waves><summary>核准任务 2026 · '+title+(count?' · 装备至多 '+count+' 件':'')+'</summary>'+
  lines.map(t=>'<p class="hint6">'+esc(t)+'</p>').join('')+(a.rows.some(r=>r.wave)?act('resetwaves','恢复自动分组'):'')+'</details>'
}
function teamFields(a,r){
 const {deploy:d,astral}=teamOf(a),targets=astral?.targets[r.u]
 const select=(t,choices,placeholder)=>field(t,`<select data-set="e">${opt('',placeholder,r.e)}${r.e&&!choices.some(([k])=>r.e===k)?opt(r.e,'原选择不可用',r.e):''}${choices.map(([k,n])=>opt(k,n,r.e)).join('')}</select>`)
 if(targets?.length>1)return select(astral.t+'（选此恩赐时生效）',targets.map(([n,k])=>[k,n]),'未指定')
 if(d&&(canDeploy(d,r)||r.e))return select(d.t,canDeploy(d,r)?d.options:[],d.leader&&r.u!==d.leader?'未指定随行':'正常部署')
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
 info.push(issuedWeapon(a,r),grenadeInfo(a,r),astralTarget(a,r)?.n,deployment(a,r))
 if(units.get(r.u).buy.ignoreKill)info.push('不计入对手的击杀行动')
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
 const wave=wavePlan(a)?.byRow.get(r)
 if(wave)info.push('部署第 '+wave+' 组'+(r.wave?'（指定）':''))
 return [...info,r.note]
}
function teamHint(a){
 const {n,stim,demote,warrant,kitForce,stock}=teamOf(a),lines=[...(n||[])],extra=activeKit(a)
 if(extra)lines.push(units.get(extra.by).n+' · '+extra.title+'　'+extra.hint)
 if(stock&&hasOperative(a,stock.by)&&a.dets.includes(stock.item))lines.push(stock.note)
 if(kitForce&&a.dets.includes(kitForce.item))lines.push(kitForce.note)
 const selected=pickedRules(a),scout=teamOf(a).scout
 if(scout){
  const plans=selected.filter(p=>p.scout&&p.x)
  lines.push(scout.t+' · '+plans.length+' / '+scout.max+' 项。部署结束后依序结算，重新部署位置与绊发警报各限两次，其余各限一次。刺探仅用于 Approved Ops。')
 }
 const plan=deploymentPlan(a)
 if(plan)lines.push(...plan.lines)
 if(teamOf(a).astral)for(const r of a.rows){
  const target=astralTarget(a,r)
  if(target?.pending)lines.push(units.get(r.u).n+' · '+target.n+'。')
 }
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
 const grenades=grenadeInfo(a,r)
 const wave=wavePlan(a)?.byRow.get(r)
 const order=wave||r.wave?field('核准任务 · 部署批次','<select data-set="wave">'+opt(0,'自动分组'+(!r.wave&&wave?' · 第 '+wave+' 组':''),r.wave||0)+[1,2,3].map(j=>opt(j,'第 '+j+' 组',r.wave)).join('')+'</select>'):''
 return order+(grenades?'<p class="hint6">'+esc(grenades)+'</p>':'')+operativeNotes(a,r)
}
function operativeNotes(a,r){
 const {stim,omen,deploy}=teamOf(a),weapon=issuedWeapon(a,r)
 if(weapon||deploy)return [weapon,deploy&&(!deploy.only||deploy.only===r.u)?deploy.hint:''].filter(Boolean).map(t=>`<p class="hint6">${esc(t)}</p>`).join('')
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
// The tournament restriction applies to the primary team, not to requisitioned operatives.
const eventIssue=a=>a.classified&&!A.classified.teams.includes(a.fac)?'主队不在当前 Classified 赛事名单内。请改选主队或切换至全部三版队伍。':''
function teamWarnings(a){
 const w=[],{gs,lost}=seat(a),label=r=>units.get(r.u).n+(loadText(r.u,r.s)&&units.get(r.u).buy.s.length>1?`（${loadText(r.u,r.s)}）`:''),got=extrasOf(a),kit=got.filter(x=>!x.ploy).length,ploys=got.length-kit
 if(eventIssue(a))w.push(spot('rules',eventIssue(a)))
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
 const scout=teamOf(a).scout
 if(scout)for(const [key,max] of Object.entries(scout.limits)){
  const chosen=own.filter(p=>p.scout&&p.x?.value===key)
  if(chosen.length>max)w.push(spot('conf:slot-'+chosen.at(-1).q,`${scout.t} · ${chosen[0].x.n}最多 ${max} 次，已选 ${chosen.length} 次。`))
 }
 const plan=deploymentPlan(a)
 if(plan)w.push(...plan.w)
 for(const [r,t] of wavePlan(a)?.issues||[])w.push(spot('open:'+r.id,which(a,r)+' · '+t))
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
 if(id)for(const [n,,es] of slotsOf(a))if(es.length===1)for(let i=0;i<n;i++){
  const u=units.get(es[0][0]),r=addRow(a,fresh(u,a,es[0]))
  // A fixed operative is automatic, but its weapon can be a placeholder.
  // Old rosters do not carry this marker and keep their recorded weapons.
  if((es[0][1]||u.buy.s).length>1)r.autoKit=r.s
 }
}
function teamMeter(a){
 const {gs}=seat(a),used=gs.reduce((n,g)=>n+Math.ceil(g.used),0),n=gs.reduce((n,g)=>n+g.n,0),kit=extrasOf(a).filter(x=>!x.ploy).length
 return `<div class="meter6"><div><strong>${a.rows.length}</strong> 名特工</div><span>名额 <b class="${used>n?'warn6':''}">${used}/${n}</b>　·　装备 <b class="${kit>kitMax(a)?'warn6':''}">${kit}/${kitMax(a)}</b></span><div class="track6"><i style="width:${Math.min(100,100*used/n)}%"></i></div></div>`+approvedOps(a)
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
// Reserve the selected operatives before searching. Required pregame picks
// (e.g. marks or boons) need not be recorded on a model in the collection.
function ownedTeam(a,inventory){
 if(eventIssue(a))return {issue:eventIssue(a)}
 const entries=slotsOf(a).flatMap(g=>g[2])
 const key=r=>sameRow({...r,note:''})
 const stock=inventory.filter(r=>!r.loose&&!keepOnShelf(r)&&entries.some(e=>fits(e,r))).map(r=>({r,n:r.n,key:key(r)}))
 if(!stock.length)return {issue:'收藏中没有适用本编制的特工，请先在「我的收藏」登记模型和武器。'}
 const base=structuredClone(a)
 const compatible=(r,v)=>gears(r).every(({i,g,x,n})=>v.g[gearKey(i,x)]===n||(g.r||g.stim)&&!gears(v).some(l=>l.i===i))
 // Try marked models first. An undecided sorcerer may have several stock
 // copies, only one of which has a boon not already used on this team.
 const fixed=slotsOf(a).filter(g=>g[2].length===1).map(g=>g[2][0])
 const flexible=r=>r.autoKit===r.s&&!gears(r).length&&fixed.find(e=>fits(e,r))
 const rows=[...base.rows].sort((x,y)=>Number(!!flexible(x))-Number(!!flexible(y))||gears(y).length-gears(x).length)
 let missing,checked=false
 function reserve(i){
  if(i===rows.length){checked=true;return draftTeam(base,stock)}
  const r=rows[i],g=r.g,s=r.s,k=key(r),used=new Set(),slot=flexible(r)
  const options=stock.filter(x=>x.n&&x.r.u===r.u&&(x.r.s===s||slot&&fits(slot,x.r))&&compatible(r,x.r)&&compatible(x.r,r))
  options.sort((a,b)=>Number(b.r.s===s)-Number(a.r.s===s)||Number(b.key===k)-Number(a.key===k))
  if(!options.length)missing=units.get(r.u).n
  for(const x of options){
   if(used.has(x.key))continue
   used.add(x.key)
   x.n--;r.s=x.r.s;r.g={...g,...x.r.g}
   const result=reserve(i+1)
   if(result)return result
   r.g=g;r.s=s;x.n++
  }
 }
 const next=reserve(0)
 if(next)return {next}
 return {issue:checked?'剩余收藏无法满足当前名额、搭档、武器或装备要求。':missing+' 的收藏数量或配置不符，请核对武器和改装。'}
}
// Complete a copy of the selected variant. Resolve companions and minimum
// counts first, including slots already spent on ploys or granted by equipment.
function draftTeam(a,stock){
 if(eventIssue(a))return
 const next=structuredClone(a),team=teamOf(next),rules=planOf(next)[3]
 const tried=stock&&new Set()
 const required=[]
 if(team.extraKit&&extrasOf(next).filter(x=>!x.ploy).length>baseKit(next))required.push(team.extraKit.by)
 function missing(){
  for(const k of required)if(!hasOperative(next,k))return r=>r.u===k
  if(team.stim&&!hasOperative(next,team.stim.by)&&next.rows.some(r=>gears(r).some(l=>l.g.stim)))return r=>r.u===team.stim.by
  for(const c of rules){
   if(c.need&&c.if.some(k=>hasOperative(next,k))&&!c.need.some(k=>hasOperative(next,k)))return r=>c.need.includes(r.u)
   if(c.min&&tally(next,c)<c.min||c.set&&!c.set.includes(tally(next,c)))return r=>counts(c,r)
  }
 }
 function fillSlots(){
  if(stock){
   // One state per remaining multiset. A team one model short should not
   // explore every permutation of the models it does have.
   const key=stock.map(x=>x.n).join(',')
   if(tried.has(key))return null
   tried.add(key)
  }
  const {gs,lost}=seat(next)
  if(lost.length||gs.some(g=>g.used>g.n)||overLimits(next).length)return false
  const need=missing(),open=gs.filter(g=>g.used<g.n)
  const finish=()=>stock?finishTeam(structuredClone(next)):next
  if(!open.length)return !need&&finish()
  if(stock&&open.some(g=>Math.ceil(g.used+stock.reduce((sum,x)=>sum+x.n*(g.es.find(e=>fits(e,x.r))?.[3]||0),0))<g.n))return null
  // Try each permitted loadout. Shared weapon caps may forbid the first
  // one, and a half-slot specialist can make its handler mandatory.
  const entries=need?open.flatMap(g=>g.es):open[0].es.slice()
  const copies=e=>next.rows.filter(r=>r.u===e[0]).length
  entries.sort((x,y)=>copies(x)-copies(y)||Number(!x[2])-Number(!y[2]))
  for(const [k,loads] of entries){
   const u=units.get(k)
   for(const s of loads||u.buy.s.map(x=>x[0])){
    const options=stock?stock.filter(x=>x.n&&x.r.u===k&&x.r.s===s):[{r:{...fresh(u),s}}]
    for(const x of options){
     if(need&&!need(x.r))continue
     if(stock)x.n--
     addRow(next,x.r)
     const done=fillSlots()
     if(done)return done
     next.rows.pop();next.next--
     if(stock)x.n++
    }
   }
  }
  // A single half-selection may occupy the final slot. Paired selections
  // must still pass their own set constraint and the final list checks.
  return !need&&open.every(g=>Math.ceil(g.used)===g.n)&&finish()
 }
 const filled=fillSlots()
 return filled?(stock?filled:finishTeam(filled)):null
}
function finishTeam(next){
 // Only complete required choices. Leave optional deployment, scouting,
 // equipment and rolled results for the player.
 const picks=pickedRules(next).filter(p=>!p.before)
 for(const p of picks)if(!p.x){
  p.x=p.opts.find(x=>!picks.some(y=>y.x?.n===x.n))
  if(!p.x)return null
  next.dets.push(p.x.en)
 }
 for(const r of next.rows)for(const [i,g] of (units.get(r.u).opt||[]).entries()){
  if(!g.r||gears(r).some(l=>l.i===i))continue
  const x=g.i.find(x=>!g.x||!next.rows.some(v=>gears(v).some(l=>l.g.t===g.t&&l.x[0]===x[0])))
  if(!x)return null
  r.g[gearKey(i,x)]=1
 }
 if(warnings(next).length)return null
 for(const r of next.rows)delete r.autoKit
 return next
}
function teamRun(action,v,a){
 if(action==='resetwaves'){for(const r of a.rows)delete r.wave;return}
 const fromStock=action==='ownedteam'
 if(!fromStock&&action!=='completeteam')return
 if(eventIssue(a))return notice(eventIssue(a))
 const {next,issue}=fromStock?ownedTeam(a,bench.supply(owned)):{next:draftTeam(a)}
 if(!next)return notice(fromStock?'仅用收藏未能补齐，原名单已保留。'+issue:'保留已选配置时无法补齐，请检查名额、武器和装备限制。')
 const changes=fromStock?next.rows.filter((r,i)=>a.rows[i]&&r.s!==a.rows[i].s).length:0
 if(next.rows.length===a.rows.length&&!changes&&!warnings(a).length)return notice('当前名单已满足编制要求。')
 next.name=a.name.slice(0,40)+(fromStock?' · 收藏补齐 ':' · 补齐 ')+(armies.lists.length+1)
 armies.active=armies.lists.push(next)-1
 freshOffer();openRow=0
 notice('已另建名单 · '+(next.rows.length>a.rows.length?'新增 '+(next.rows.length-a.rows.length)+' 名特工':'补齐必选配置')+(changes?'，已按收藏匹配 '+changes+' 名固定成员的武器':'')+'，原名单已保留。')
}
function teamBoard(a){
 const {gs,lost}=seat(a),parts=new Map()
 for(const g of gs){const p=parts.get(heading(g))||{n:0,used:0,rows:[],es:[]};p.n+=g.n;p.used+=g.used;p.rows.push(...g.rows);p.es.push(...g.es);parts.set(heading(g),p)}
 const tools=`<div class="tools6">${act('completeteam','保留已选并补齐','plus','solid6')}${act('ownedteam','仅用收藏补齐','box')}</div>
 <p class="hint6">${A.classified?esc(a.classified?A.classified.name:'全部三版队伍')+' · ':''}按当前编制另建名单，保留已选武器和装备。仅用收藏时，已选特工也要有对应的模型、武器和改装。${a.rows.some(r=>r.autoKit===r.s&&!gears(r).length)?'固定成员尚未手选的默认武器可按收藏调整。':''}印记和恩赐可在编队时补选。战前决定和掷骰由你完成。</p>`+waveBoard(a)
 return [{id:'',t:'编制',place:1,tools,parts:[...[...parts].map(([h,p])=>({id:h,t:h,lim:`${Math.ceil(p.used)} / ${p.n}`,bad:Math.ceil(p.used)!==p.n,rows:p.rows.map(r=>armyRow(a,r)),
  units:[...new Set(p.es.map(e=>e[0]))].map(k=>{const u=units.get(k),es=p.es.filter(e=>e[0]===k),part=es[0][3];return offered(a,u,{max:mostOperatives(a,k,es,h==='固定成员'?gs.filter(g=>g.es.length===1&&g.es[0][0]===k).reduce((s,g)=>s+g.n,0):Infinity),sub:[u.en,part!==1?'占'+(part===.5?'半':' '+part+' ')+'个名额':''].filter(Boolean).join('　·　')})})})),
  ...(lost.length?[{id:'?',t:'不在编制中',bad:1,rows:lost.map(r=>armyRow(a,r))}]:[])]}]
}
const teamSlots=a=>pickedRules(a,true).map(({q,t,x,roll,opts,forced,count})=>{
 const choices=forced?[...(count>1?[['','清除重复配置']]:[]),...(x===forced?[]:[[x.en,'原选择不符 · '+x.n]]),[forced.en,forced.n+'（限定）']]:[['',roll?'尚未掷骰':'不选择'],...opts.map(y=>[y.en,y.n])]
 return {q,t,now:x?.en||'',opts:choices}
})
const teamSet=(a,d,el,r)=>{
 if(d.set==='s')delete r.autoKit
 if(d.army==='slot')a.dets=[...a.dets.filter(x=>!x.startsWith(d.slot+':')),...(el.value?[el.value]:[])]
 if(d.set==='wave'){if(+el.value)r.wave=+el.value;else delete r.wave}
}
const teams={operation:a=>{const b=teamOpBrief(a);if(b)return {id:b.id,size:b.size,allowed:b.allowed}},
 det:(id,en)=>[...extras(id),...teamPicks(facs.get(id))].find(x=>x.en===en),slots:teamSlots,set:teamSet,joins:(a,u)=>a.fac&&planOf(a)[2].some(s=>s[2].some(e=>e[0]===u.k))?{}:null,warn:teamWarnings,meter:teamMeter,picker:extraPicker,conf:extraConf,board:teamBoard,
 fields:teamFields,info:teamInfo,hint:teamHint,notes:teamNotes,run:teamRun,copy:(a,r)=>delete r.autoKit}
