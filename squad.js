// Skirmish teams for muster.js: a list fills a fixed number of slots from the faction's own selection list instead of spending points.
// Used when `army` has no battle sizes. Rows have the same shape as in points games; `s` is the chosen loadout.
//  faction.team.v     variants [key, name, slots, limits]; a slot is [count, heading, entries, equipment that opens it]
//                     and an entry [unit, loadout keys or 0, most copies or 0, slots it takes]
//  limits             {t: text, s: [[unit, loadout key or 0, weight]…]} with n: most, min: least or set: allowed counts, p: ploys count too;
//                     or {t, if: units, need: units}
//  faction.team.ploy  [slot, most]: ploys chosen in place of an operative; .kit: most equipment options; .n: reminders
const teamOf=a=>facs.get(a.fac)?.team
const planOf=a=>{const v=teamOf(a).v;return v.find(x=>x[0]===a.size)||v[0]}
const slotsOf=a=>planOf(a)[2].filter(s=>!s[3]||a.dets.includes(s[3]))
const fits=(e,r)=>e[0]===r.u&&(!e[1]||e[1].includes(r.s))
// Equipment and ploys of a faction. The chosen ones are kept by English name in `dets`, like detachments in points games.
function extras(id){
 const f=facs.get(id),k=A.kit,own=h=>(f.sec||[]).filter(s=>s.h===h).flatMap(s=>s.items).map(([n,en,t])=>({n,en,t}))
 return [...G.rules.filter(r=>r.c===k.uni).map(r=>({n:r.n,en:r.en,t:r.t,g:k.uni})),...own(k.own).map(x=>({...x,g:k.own})),...(f.team.ploy?k.ploys.flatMap(h=>own(h).map(x=>({...x,g:h,ploy:true}))):[])]
}
const extrasOf=a=>a.dets.map(d=>detOf(a.fac,d))
const kitMax=a=>teamOf(a).kit||A.kit.max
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
const tally=(a,c)=>a.rows.reduce((n,r)=>n+(c.s.find(x=>x[0]===r.u&&(!x[1]||x[1]===r.s))?.[2]||0),c.p?extrasOf(a).filter(x=>x.ploy).length:0)
function overLimits(a){
 const w=[]
 for(const e of slotsOf(a).flatMap(s=>s[2])){const n=e[2]&&a.rows.filter(r=>fits(e,r)).length;if(n>e[2])w.push(`${entryName(e)} 有 ${n} 名，上限 ${e[2]} 名。`)}
 for(const c of planOf(a)[3])if(c.n){const n=tally(a,c);if(n>c.n)w.push(`${c.t}，现有 ${n}。`)}
 return w
}
function teamWarnings(a){
 const w=[],{gs,lost}=seat(a),label=r=>units.get(r.u).n+(loadText(r.u,r.s)&&units.get(r.u).buy.s.length>1?`（${loadText(r.u,r.s)}）`:''),got=extrasOf(a),kit=got.filter(x=>!x.ploy).length,ploys=got.length-kit
 for(const g of gs){const left=g.n-Math.ceil(g.used);if(left)w.push(`${g.h}：${left>0?'还差':'超出'} ${Math.abs(left)} 个名额。`)}
 for(const r of lost)w.push(`${label(r)} 不在当前的编制清单中。`)
 w.push(...overLimits(a))
 for(const c of planOf(a)[3]){
  if(c.need){if(a.rows.some(r=>c.if.includes(r.u))&&!a.rows.some(r=>c.need.includes(r.u)))w.push(c.t+'。')}
  else if(c.min?tally(a,c)<c.min:c.set&&!c.set.includes(tally(a,c)))w.push(c.t+'。')
 }
 if(kit>kitMax(a))w.push(`装备选了 ${kit} 项，上限 ${kitMax(a)} 项。`)
 if(ploys>(teamOf(a).ploy?.[1]||0))w.push(`免费计策选了 ${ploys} 个，上限 ${teamOf(a).ploy[1]} 个。`)
 return w
}
// The first listed loadout that breaks the fewest limits.
function firstLoad(a,u){
 const over=s=>overLimits({...a,rows:[...a.rows,{u:u.k,s,g:{}}]}).length
 return slotsOf(a).flatMap(s=>s[2]).filter(e=>e[0]===u.k).flatMap(e=>e[1]||u.buy.s.map(x=>x[0])).map(s=>[over(s),s]).sort((x,y)=>x[0]-y[0])[0]?.[1]??u.buy.s[0][0]
}
function pickTeam(a,id){
 Object.assign(a,{fac:id,size:'',dets:[],rows:[]})
 if(id)for(const [n,,es] of slotsOf(a))if(es.length===1)for(let i=0;i<n;i++)addRow(a,fresh(units.get(es[0][0]),a,es[0]))
}
function teamMeter(a){
 const {gs}=seat(a),used=gs.reduce((n,g)=>n+Math.ceil(g.used),0),n=gs.reduce((n,g)=>n+g.n,0),kit=extrasOf(a).filter(x=>!x.ploy).length
 return `<div class="meter6"><div><strong>${a.rows.length}</strong> 名特工</div><span>名额 <b class="${used>n?'warn6':''}">${used}/${n}</b>　·　装备 <b class="${kit>kitMax(a)?'warn6':''}">${kit}/${kitMax(a)}</b></span><div class="track6"><i style="width:${Math.min(100,100*used/n)}%"></i></div></div>`
}
function extraPicker(a){
 const all=extras(a.fac),got=extrasOf(a),ploy=teamOf(a).ploy
 const box=(title,word,mine,max,groups)=>head(title,`<span class="hint6">${mine.length} / ${max}</span>`)+mine.map(x=>`<div class="ownhit6"><details><summary>${esc(x.n)}<small>${esc(x.g)}</small></summary><div class="ruletext note6">${text(x.t)}</div></details><span></span>${act('undet:'+x.en,'移除','close')}</div>`).join('')
 +`<div class="tools6">${field(word,`<select data-army="det">${opt('','选择'+title,'')}${groups.map(g=>`<optgroup label="${esc(g)}">${all.filter(x=>x.g===g&&!a.dets.includes(x.en)).map(x=>opt(x.en,x.n,'')).join('')}</optgroup>`).join('')}</select>`)}</div>`
 return box('装备','加入装备',got.filter(x=>!x.ploy),kitMax(a),[A.kit.own,A.kit.uni])+(ploy?box('免费计策','用一个名额换取',got.filter(x=>x.ploy),ploy[1],A.kit.ploys):'')
}
// Operatives that every list includes share one heading.
const heading=g=>g.es.length===1?'固定成员':g.h
function teamRows(a){
 const {gs,lost}=seat(a),parts=new Map()
 for(const g of gs){const p=parts.get(heading(g))||{n:0,used:0,rows:[]};p.n+=g.n;p.used+=g.used;p.rows.push(...g.rows);parts.set(heading(g),p)}
 return [...parts].map(([h,p])=>head(h,`<span class="hint6">${Math.ceil(p.used)} / ${p.n}</span>`)+p.rows.map(r=>armyRow(a,r)).join('')).join('')+(lost.length?head('不在编制中')+lost.map(r=>armyRow(a,r)).join(''):'')
}
function teamHits(a){
 const seen=new Set(),parts=new Map()
 for(const g of seat(a).gs){const p=parts.get(heading(g))||{n:0,used:0,es:[]};p.n+=g.n;p.used+=g.used;p.es.push(...g.es);parts.set(heading(g),p)}
 return [...parts].map(([h,g])=>{
  const us=[...new Set(g.es.map(e=>e[0]))].filter(k=>!seen.has(k));us.forEach(k=>seen.add(k))
  return us.length?head(h,`<span class="hint6">${Math.ceil(g.used)} / ${g.n}</span>`)+us.map(k=>{
   const u=units.get(k),es=g.es.filter(e=>e[0]===k),n=a.rows.filter(r=>r.u===k).length,max=es.every(e=>e[2])?es.reduce((s,e)=>s+e[2],0):0,own=ownSum(owned.filter(r=>r.u===k)).squads
   return `<div class="ownhit6"><a href="#u/${k}">${esc(u.n)}<small>${[esc(u.en),max?'最多 '+max+' 名':'',es[0][3]!==1?'占 '+(es[0][3]===.5?'半':es[0][3])+' 个名额':'',own?'已拥有 '+own+' 个':''].filter(Boolean).join('　·　')}</small></a><span></span>${act('add:'+k,n?`已选 ${n}，再加`:'加入小队','plus')}</div>`}).join(''):''
 }).join('')
}
const teams={det:(id,en)=>extras(id).find(x=>x.en===en),joins:(a,u)=>a.fac&&planOf(a)[2].some(s=>s[2].some(e=>e[0]===u.k))?{}:null,warn:teamWarnings,meter:teamMeter,picker:extraPicker,rows:teamRows,
 hint:a=>(teamOf(a).n||[]).map(t=>`<p class="hint6">${esc(t)}</p>`).join('')+'<p class="hint6">自动检查名额、每种特工和武器的上限，以及装备数量。装备选项按编制清单列出。</p>'}
