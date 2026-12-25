// Regiment games for muster.js: heroes lead regiments, every other unit joins one of them or is an auxiliary.
// Used when `army` has `regs`. Lists of unit keys are shared: a number in the data points into `army.sets`.
//  army          regs: most regiments, aux: surcharge per extra auxiliary, lores: [name, English, points, note] open to every faction,
//                ror: ready-made regiments {k, n, p, f: factions, u: [[unit key, models, name, points when chosen one by one]], url},
//                single: [[text, units, heroes]]: at most one of these units in a regiment led by any other hero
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
const pickMaps=new Map()
function picksOf(id){
 if(!pickMaps.has(id))pickMaps.set(id,new Map(hostsOf(id).flatMap(h=>[...(h.k?[{key:'A:'+h.k,n:h.n,en:h.k,p:0}]:[]),...choices(id,h).flatMap(c=>c.i.flatMap(x=>[x,...(x.x?parts(x.x):[])]))]).map(x=>[x.key,x])))
 return pickMaps.get(id)
}
const picked=(a,q)=>a.dets.filter(d=>d[0]===q).map(d=>picksOf(a.fac).get(d))
const renown=a=>picked(a,'R')[0]?.x
const renownUnits=a=>{const x=renown(a);return x?x.u.filter(u=>!u[3]||a.dets.includes('J:'+u[0])):[]}
// Drop choices that the current kind of army does not offer.
function prune(a){const h=hostOf(a),ok=new Set(choices(a.fac,h).flatMap(c=>c.i.map(x=>x.key)));a.dets=a.dets.filter(d=>d==='A:'+h.k||ok.has(d)||d[0]==='J'&&renown(a)?.u.some(u=>'J:'+u[0]===d))}

const terrain=u=>has(u,'T')
const mayLead=(a,u)=>{const h=hostOf(a);return has(u,'C')||h.lead!=null&&within(h.lead,u.k)&&!(h.unless!=null&&a.rows.some(r=>within(h.unless,r.u)))}
const leadRows=a=>a.rows.filter(r=>!r.to&&mayLead(a,units.get(r.u)))
const auxRows=a=>a.rows.filter(r=>{const u=units.get(r.u);return !terrain(u)&&(mayLead(a,u)?r.to<0:r.to<1)})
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
 return {wrong,extra}
}
const fitsIn=(a,lead,r)=>{const rows=[...attached(a,lead).filter(x=>x.id!==r.id),r],m=misfits(a,lead,rows);return !m.wrong.length&&!m.extra.length&&(freeRide(r)||rows.filter(x=>!freeRide(x)).length<=roomOf(lead))}
// Put a new row where it may go: the place chosen on the build page, its own regiment, the first one with room, or the auxiliaries.
function place(a,x){
 const u=units.get(x.u),leads=leadRows(a).filter(r=>r!==x),want=find.to==='aux'?null:leads.find(r=>r.id===+find.to)
 if(terrain(u))return '派系地形'
 const host=want&&accepts(a,want,u)?want:find.to==='aux'?null:u.by?.with!=null||!mayLead(a,u)||leads.length>=A.regs?leads.find(r=>fitsIn(a,r,x)):null
 if(host){x.to=host.id;return `第 ${leads.indexOf(host)+1} 团`}
 if(mayLead(a,u)&&find.to!=='aux'&&(leads.length<A.regs||has(u,'L'))){if(!a.rows.some(r=>r.w))x.w=true;return `第 ${leads.length+1} 团`}
 x.to=mayLead(a,u)?-1:0;return '辅助单位'
}
const placeList=a=>leadRows(a).map((r,i)=>[r.id,`第 ${i+1} 团 · ${units.get(r.u).n}`])

// Enhancements: one string per unit, "table/English" joined with "|".
const powers=a=>hostOf(a).e.flatMap(t=>t.i.map(([n,en,p,at])=>({t,n,en,p,at,key:t.k+'/'+en})))
const powerKeys=r=>r.e?r.e.split('|'):[]
const powersOf=(a,r)=>powerKeys(r).map(k=>powers(a).find(x=>x.key===k)||{key:k,n:k.split('/').at(-1),lost:true})
const clause=(a,at)=>{const p=at.split('/'),f=facs.get(a.fac),[i,j]=p.at(-1).split('-');return (p[0]==='det'?f.dets[p[1]].sec:f.sec)[i].items[j]?.[2]||''}
const unitCost=(a,r)=>{const p=hostOf(a).o?.[r.u]?.p;return p??sizeOf(r)[3][0]}
const auxCost=(a,r)=>A.aux*Math.max(0,auxRows(a).indexOf(r))
const hostCost=(a,r)=>unitCost(a,r)+auxCost(a,r)+powersOf(a,r).reduce((n,x)=>n+(x.p||0),0)
const hostJoins=(a,u)=>{
 if(!a.fac||u.buy?.own||!hostOf(a))return null
 const h=hostOf(a)
 return (terrain(u)?u.f===a.fac&&!h.no.includes('T'):h.k?within(h.u,u.k):u.f===a.fac&&!u.by?.only)?{}:null
}
function hostWarnings(a){
 const h=hostOf(a),rows=a.rows,name=r=>units.get(r.u).n,w=[],leads=leadRows(a),aux=auxRows(a),lands=rows.filter(r=>terrain(units.get(r.u)))
 const n=i=>rows.filter(r=>within(i,r.u)).length,names=i=>[...new Set(A.sets[i].map(k=>units.get(k).n))].slice(0,6).join('、')+(A.sets[i].length>6?'等':''),half=limitOf(a)/2
 if(total(a)>limitOf(a))w.push(`全军超出 ${num(total(a)-limitOf(a))} 分。`)
 for(const r of rows){
  const u=units.get(r.u),by=u.by||{}
  if(!hostJoins(a,u))w.push(by.only&&!h.k?`${u.n} 只能编入著名军队「${detOf(a.fac,'A:'+by.only)?.n||by.only}」。`:`${u.n} 不能加入${facs.get(a.fac).n}${h.k?'的「'+h.n+'」':''}军队。`)
  if(unitCost(a,r)>half)w.push(`${u.n} 为 ${unitCost(a,r)} 分，单个单位不能超过总分的一半（${half} 分）。`)
 }
 if(rows.length&&!leads.length)w.push('至少需要 1 个由英雄率领的军团。')
 if(leads.length>A.regs)w.push(`现有 ${leads.length} 个军团，上限 ${A.regs} 个。`)
 if(h.ch.some(c=>c.q==='F'&&c.i.length)&&!picked(a,'F').length)w.push('还没有选择战斗阵型。')
 // The general
 const lords=rows.filter(r=>r.w),marked=rows.filter(r=>has(units.get(r.u),'M')),fixed=h.gen!=null?rows.filter(r=>within(h.gen,r.u)):[]
 if(rows.length&&!lords.length)w.push('还没有指定将军。')
 if(lords.length>1)w.push('只能有 1 名将军。')
 for(const r of lords)if(!leads.includes(r))w.push(`将军${name(r)} 必须率领军团。`)
 if(lords.length&&fixed.length&&!lords.some(r=>fixed.includes(r)))w.push(`「${h.n}」的将军必须是${[...new Set(fixed.map(name))].join('或')}。`)
 else if(lords.length&&marked.length&&!lords.some(r=>marked.includes(r)))w.push(`军中有战争统帅，将军必须是${[...new Set(marked.map(name))].join('或')}。`)
 // Regiments
 leads.forEach((lead,i)=>{
  const at=`第 ${i+1} 团（${name(lead)}）`,rs=attached(a,lead),count=rs.filter(r=>!freeRide(r)).length,{wrong,extra}=misfits(a,lead)
  if(count>roomOf(lead))w.push(`${at}带了 ${count} 支单位，上限 ${roomOf(lead)} 支。`)
  for(const r of wrong)w.push(`${name(r)} 不能加入${at}。`)
  for(const r of extra)w.push(`${at}的「${optionsOf(a,lead.u).filter(o=>o[0]&&within(o[1],r.u)).map(o=>o[2]).join('」「')}」已有单位，${name(r)} 超出名额。`)
  for(const o of optionsOf(a,lead.u))if(o[0]<0&&!rs.some(r=>within(o[1],r.u)))w.push(`${at}必须带上${names(o[1])}。`)
  for(const [t,us,own] of A.single||[]){const c=rs.filter(r=>within(us,r.u)).length;if(!within(own,lead.u)&&c>1)w.push(`${at}带了 ${c} 支：${t}。`)}
  for(const u of new Set(rs.filter(freeRide).map(r=>r.u)))if(rs.filter(r=>r.u===u).length>1)w.push(`${at}只能带 1 支${units.get(u).n}。`)
 })
 for(const r of strays(a))w.push(`${name(r)} 所属的军团已不存在，请重新选择。`)
 for(const r of aux)if(has(units.get(r.u),'L'))w.push(`${name(r)} 有必选的军团成员，不能作为辅助单位。`)
 if(lands.length>1)w.push(`派系地形有 ${lands.length} 处，上限 1 处。`)
 // Unique units and limits printed on the units
 const all=[...rows.map(r=>r.u),...renownUnits(a).map(u=>u[0])].map(k=>units.get(k)).filter(Boolean)
 for(const en of new Set(all.filter(u=>has(u,'U')).map(u=>u.en))){const c=all.filter(u=>u.en===en);if(c.length>1)w.push(`${c[0].n} 是唯一单位，只能带 1 支。`)}
 for(const k of new Set(rows.map(r=>r.u))){
  const u=units.get(k),by=u.by||{},c=rows.filter(r=>r.u===k)
  if(by.per!=null&&c.length>n(by.per))w.push(`${u.n} 有 ${c.length} 支，每有 1 支${names(by.per)}才能带 1 支（现有 ${n(by.per)}）。`)
  if(by.not!=null&&n(by.not))w.push(`${u.n} 不能与${names(by.not)}同时编入。`)
  if(by.with!=null)for(const r of c){const lead=leads.find(x=>x.id===r.to)||leads.find(x=>x===r);if(!lead||!together(a,lead,u))w.push(`${u.n} 只能编入有${names(by.with)}的军团。`)}
 }
 // Themed army
 for(const i of h.must||[])if(!n(i))w.push(`「${h.n}」必须包含${names(i)}。`)
 for(const [i,most,t] of h.most||[])if(n(i)>most)w.push(`「${h.n}」最多带 ${most} 支${t}，现有 ${n(i)}。`)
 for(const [i,j,k,t] of h.per||[])if(n(i)>k*n(j))w.push(`${t}，现有 ${n(i)} 支，上限 ${k*n(j)} 支。`)
 if(h.eq){const [x,y]=h.eq.slice(0,2).map(i=>leads.filter(r=>within(i,r.u)).length);if(x!==y)w.push(`${h.eq[2]}（现有 ${x} 和 ${y}）。`)}
 if(h.apart!=null)for(const lead of leads)if([lead,...attached(a,lead)].filter(r=>within(h.apart,r.u)).length>1)w.push(`${names(h.apart)}必须分在不同的军团。`)
 // Enhancements
 const got=rows.flatMap(r=>powersOf(a,r).map(x=>({r,x})))
 for(const {r,x} of got)if(x.lost)w.push(`${name(r)} 的强化「${x.n}」不在当前军队的可选范围内。`);else if(!within(x.t.u,r.u))w.push(`${name(r)} 不能使用强化「${x.n}」。`)
 const real=got.filter(g=>!g.x.lost)
 for(const r of rows)for(const t of new Set(powersOf(a,r).filter(x=>!x.lost).map(x=>x.t.t)))if(powersOf(a,r).filter(x=>x.t?.t===t).length>1)w.push(`${name(r)} 只能有 1 项${t}。`)
 for(const en of new Set(real.map(g=>g.x.en))){const c=real.filter(g=>g.x.en===en);if(c.length>1)w.push(`强化「${c[0].x.n}」只能选 1 次，现有 ${c.length} 次。`)}
 for(const t of h.e){const c=real.filter(g=>g.x.t===t).length;if(t.n&&c>t.n)w.push(`强化表「${t.h}」最多选 ${t.n} 项，现有 ${c} 项。`)
  if(t.a&&c&&real.some(g=>g.x.t!==t&&g.x.t.t===t.t))w.push(`选用「${t.h}」后，不能再从其他${t.t}表中选择。`)}
 const x=renown(a);if(x?.u.some(u=>u[3])&&!renownUnits(a).length)w.push(`著名兵团「${x.n}」至少选择 1 个单位。`)
 return w
}

function hostMeter(a){
 const sum=total(a),max=limitOf(a),left=max-sum,n=leadRows(a).length,aux=auxRows(a).length
 return `<div class="meter6"><div><strong>${num(sum)}</strong> / ${num(max)} 分</div><span class="${left<0?'warn6':''}">军团 ${n}/${A.regs}　·　辅助单位 ${aux}　·　${left<0?'超出 '+num(-left):'剩余 '+num(left)} 分</span><div class="track6"><i style="width:${Math.min(100,100*sum/max)}%"></i></div></div>`
}
function hostHint(a){
 const old=[...new Set(a.rows.map(r=>units.get(r.u)).filter(u=>has(u,'O')).map(u=>u.n))],leg=[...new Set([...a.rows.map(r=>units.get(r.u)).filter(u=>u.leg).map(u=>u.n),...(hostOf(a)?.leg?[hostOf(a).n]:[]),...(renown(a)?.leg?[renown(a).n]:[])])]
 return (old.length?`<p class="hint6">以下单位标注为上一赛季可用，参赛前请先确认：${esc(old.join('、'))}。</p>`:'')+(leg.length?`<p class="hint6">含${esc(G.legWord)}内容：${esc(leg.join('、'))}。</p>`:'')
 +'<p class="hint6">自动检查分数、军团成员、将军、唯一单位、强化和著名军队的编制。学派只列出可选项，是否有巫师或祭司请自行核对。</p>'
}
const readAt=(a,x)=>x.at?`#f/${a.fac}/${x.at}`:''
function hostPicker(a){
 const h=hostOf(a),hs=hostsOf(a.fac)
 const pts=x=>x.p?` · ${x.p} 分`:'',x=renown(a)
 const info=choices(a.fac,h).flatMap(c=>c.i.filter(i=>a.dets.includes(i.key)&&(i.at||i.note)).map(i=>i.at?`<a href="${readAt(a,i)}">${esc(c.t)}：${esc(i.n)}</a>`:`<span>${esc(i.n)} ${esc(i.note)}</span>`))
 return head('编制')+`<div class="settings6">${hs.length>1?field('军队类型',`<select data-army="slot" data-slot="A">${hs.map(o=>opt(o.k?'A:'+o.k:'',o.k?`${o.n}${o.leg?'（'+G.legWord+'）':''}`:o.n,h.k?'A:'+h.k:'')).join('')}</select>`):''}
 ${choices(a.fac,h).map(c=>field(c.t,`<select data-army="slot" data-slot="${c.q}">${opt('','不选择','')}${c.i.map(i=>`<option value="${esc(i.key)}" ${a.dets.includes(i.key)?'selected':''}>${esc(i.n+pts(i))}</option>`).join('')}</select>`)).join('')}</div>
 ${h.k?`<p class="hint6"><a href="#f/${a.fac}/det/${h.d}">查看「${esc(h.n)}」的规则</a></p>`:''}${info.length?`<p class="hint6">${info.join('　·　')}</p>`:''}
 ${x?`<div class="check6" id="renown6"><h3>${esc(x.n)}</h3><p class="hint6">${x.u.filter(u=>!u[3]).map(u=>`${esc(u[2])}（${u[1]} 个模型）`).join('、')}　${link(x.url,'兵团能力见原文')}</p>${parts(x).map(p=>`<div class="opt6"><input type="checkbox" data-army="part" data-part="${esc(p.key)}" ${a.dets.includes(p.key)?'checked':''} aria-label="${esc(p.n)}"><div>${esc(p.n)}</div><b>${p.p} 分</b></div>`).join('')}</div>`:''}`
}
const sumTag=(a,rs)=>`<span class="hint6" data-sum="${rs.map(r=>r.id).join()}">${num(total(a,rs))} 分</span>`
function hostRows(a){
 const nest=r=>`<div class="joined6">${armyRow(a,r)}</div>`,block=(t,rs)=>rs.length?head(t,sumTag(a,rs))+rs.map(r=>armyRow(a,r)).join(''):''
 return leadRows(a).map((r,i)=>{const rs=attached(a,r),n=rs.filter(x=>!freeRide(x)).length;return head(`第 ${i+1} 团${r.w?' · 将军':''}`,sumTag(a,[r,...rs]))+armyRow(a,r)+rs.map(nest).join('')+(n<roomOf(r)?`<div class="tools6">${act('fill:'+r.id,`为第 ${i+1} 团添加单位（${n}/${roomOf(r)}）`,'plus')}</div>`:'')}).join('')
 +block('待编入',strays(a))+block('辅助单位',auxRows(a))+block('派系地形',a.rows.filter(r=>terrain(units.get(r.u))))
}
const rowPlace=(a,r)=>{const u=units.get(r.u);return terrain(u)?'':auxRows(a).includes(r)?'辅助单位'+(auxCost(a,r)?`（加收 ${auxCost(a,r)} 分）`:''):r.w?'将军':''}
const hostInfo=(a,r)=>[models(r)+' 个模型'+(sizeOf(r)[0]==='2'?'（增编）':''),rowPlace(a,r),...powersOf(a,r).map(x=>x.t?x.t.t+'：'+x.n:'强化：'+x.n),describe(r),r.note]
function hostFields(a,r){
 const u=units.get(r.u),lead=mayLead(a,u),mine=powerKeys(r),types=[...new Set(hostOf(a).e.filter(t=>within(t.u,r.u)||powersOf(a,r).some(x=>x.t===t)).map(t=>t.t))],lost=powersOf(a,r).filter(x=>x.lost)
 const where=leadRows(a).filter(x=>x!==r).map((x,i,xs)=>[x.id,`第 ${leadRows(a).indexOf(x)+1} 团 · ${units.get(x.u).n}${accepts(a,x,u)?'':'（不符合）'}`])
 return (terrain(u)?'':field('所属军团',`<select data-set="to">${r.to>0&&!where.some(x=>x[0]===r.to)?opt(r.to,'原军团已移除',r.to):''}${lead?opt(0,'自领一团',r.to):''}${where.map(([id,n])=>opt(id,n,r.to)).join('')}${opt(lead?-1:0,'辅助单位',r.to)}</select>`))
 +types.map(t=>{const ts=hostOf(a).e.filter(x=>x.t===t),now=powers(a).find(x=>x.t.t===t&&mine.includes(x.key))?.key||'';return field(t,`<select data-set="power" data-type="${esc(t)}">${opt('','不使用',now)}${ts.map(x=>`<optgroup label="${esc(x.h)}">${powers(a).filter(p=>p.t===x).map(p=>opt(p.key,p.n+(p.p?` · ${p.p} 分`:''),now)).join('')}</optgroup>`).join('')}</select>`)}).join('')
 +(lost.length?act('unpower:'+r.id,'移除不可用的强化','close'):'')
 +(lead&&!r.to||r.w?`<label class="lord6"><input type="checkbox" data-set="w" ${r.w?'checked':''}> 将军</label>`:'')
}
const hostNotes=(a,r)=>powersOf(a,r).filter(x=>x.at).map(x=>`<div class="ruletext note6"><b>${esc(x.n)}</b>${text(clause(a,x.at))}</div>`).join('')
 +(!r.to&&mayLead(a,units.get(r.u))?`<p class="hint6">可带成员：${esc(optionsOf(a,r.u).map(o=>o[2]).join('；')||'无')}</p>`:'')
const hostWhere=a=>`<span id="where6">${field('加入到',`<select data-find="to">${opt('','自动安排',find.to)}${placeList(a).map(([id,n])=>opt(id,n,find.to)).join('')}${opt('aux','辅助单位',find.to)}</select>`)}</span>`
const hostFit=(a,u)=>{const r=leadRows(a).find(x=>x.id===+find.to);return !r||accepts(a,r,u)}
const hostText=a=>{
 const h=hostOf(a),line=(r,t='')=>`${t}${units.get(r.u).n}（${units.get(r.u).en}） ${costOf(a,r)} 分\r\n${t}    ${rowInfo(a,r)}`,x=renown(a),block=(t,rs)=>rs.length?['',t,...rs.map(r=>line(r))]:[]
 return ['类型：'+h.n,...choices(a.fac,h).flatMap(c=>c.i.filter(i=>a.dets.includes(i.key)).map(i=>`${c.t}：${i.n}（${i.en}）${i.p?' '+i.p+' 分':''}`)),...(x?['兵团组成：'+renownUnits(a).map(u=>`${u[2]} ×${u[1]}`).join('、')]:[]),
  ...leadRows(a).flatMap((r,i)=>['',`第 ${i+1} 团${r.w?'（将军）':''}`,line(r),...attached(a,r).map(m=>line(m,'  '))]),...block('待编入',strays(a)),...block('辅助单位',auxRows(a)),...block('派系地形',a.rows.filter(r=>terrain(units.get(r.u))))]
}
function hostSet(a,d,el,r){
 if(d.army==='slot'){a.dets=a.dets.filter(x=>x[0]!==d.slot);if(el.value)a.dets.push(el.value);prune(a)}
 if(d.army==='part')a.dets=el.checked?[...a.dets,d.part]:a.dets.filter(x=>x!==d.part)
 if(d.set==='power')r.e=[...powerKeys(r).filter(k=>powers(a).find(x=>x.key===k)?.t.t!==d.type),el.value].filter(Boolean).join('|')
 // A leader that joins another regiment leaves its own units to the auxiliaries.
 if(d.set==='to'&&+el.value){r.w=false;for(const x of attached(a,r))x.to=mayLead(a,units.get(x.u))?-1:0}
}
const hosts={det:(id,key)=>picksOf(id).get(key),joins:hostJoins,cost:hostCost,extra:a=>a.dets.reduce((n,d)=>n+picksOf(a.fac).get(d).p,0),warn:hostWarnings,meter:hostMeter,hint:hostHint,picker:hostPicker,
 rows:hostRows,info:hostInfo,fields:hostFields,notes:hostNotes,where:hostWhere,fit:hostFit,place,text:hostText,set:hostSet,tidy:prune,why:u=>u.by?.only?`${u.n} 只能编入${G.detWord}「${detOf(u.f,'A:'+u.by.only).n}」，请先在军队页选择该类型`:'',needs:a=>renownUnits(a).map(u=>[u[0],u[1]]),open:f=>!!f.host}
