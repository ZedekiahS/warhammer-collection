// Army lists, collection and backup for the generic reader. Bundled only when the data has an `army` section.
// All limits, detachments and ally rules come from the data; see codex-demo.js for the shape.
// Games that build lists in another way replace the functions named in `mode`; see squad.js, regiment.js and ranks.js.
const A=G.army,armyKey='codex.'+G.id+'.army.v1',ownKey='codex.'+G.id+'.owned.v1',mineKey='codex.'+G.id+'.mine.v1',backupApp='codex-'+G.id+'-backup'
Object.assign(paths,{box:'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10',plus:'M12 5v14M5 12h14',close:'M5 5l14 14M19 5L5 19',save:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',file:'M5 2h9l5 5v15H5zM14 2v6h5M8 12h8m-8 4h6',list:'M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1'})
const opt=(v,n,b)=>`<option value="${esc(v)}" ${String(v)===String(b)?'selected':''}>${esc(n)}</option>`
const field=(s,x)=>`<label class="field6"><span>${esc(s)}</span>${x}</label>`
const act=(id,s,ic='',cls='',off)=>`<button class="act6 ${cls}" data-run="${esc(id)}" ${off?'disabled':''}>${ic?icon(ic,16):''}${esc(s)}</button>`
const jump=(h,s,ic='',cls='')=>`<a class="act6 ${cls}" href="#${h}">${ic?icon(ic,16):''}${esc(s)}</a>`
const desk=(k,body)=>crumbs([names[k]])+`<div class="inside catalog desk6"><h1>${names[k]}</h1>${body}</div>`
const num=n=>n.toLocaleString('zh-CN')
// Games with battle sizes spend points; the others fill the slots of a team.
const scored=!!A.sizes,mode=A.regs?hosts:A.cats?ranks:scored?{}:teams,W=scored?{army:'军队',unit:'单位',list:'军表',n:'支'}:{army:'小队',unit:'特工',list:'名单',n:'名'}
const int=(v,min,max)=>Math.min(max,Math.max(min,Math.trunc(+v||0)))
const has=(u,c)=>(u.fl||'').includes(c)
const usualSize=A.size||A.sizes?.at(-1).k||''
const blankArmy=n=>({name:`第 ${n} 支${W.army}`,size:usualSize,limit:3000,fac:'',dets:[],rows:[],next:1})
let armies={active:0,lists:[blankArmy(1)]},owned=[],unsaved=false,openRow=0,added=0,openOwn=-1,undo=null,incoming=null,beforeImport=null
let find={q:'',role:'',ally:false,star:false,own:false,to:''},ownFind={q:'',fac:''}

// Wargear is stored as "<option index>:<English item>", sizes by model count, so a list survives small data updates.
const gearKey=(i,x)=>i+':'+x[1]
const sizeOf=r=>{if(mode.size)return mode.size(r);const s=units.get(r.u).buy.s;return s.find(x=>x[0]===r.s)||s[0]}
const models=r=>sizeOf(r)[2]
const gears=r=>(units.get(r.u).opt||[]).flatMap((g,i)=>g.i.map(x=>({g,i,x,n:r.g[gearKey(i,x)]||0}))).filter(l=>l.n)
function gearCost(r){
 if(mode.gear)return mode.gear(r)
 const [flat,each]=units.get(r.u).buy.b||[0,0]
 return flat+each*models(r)+gears(r).reduce((s,l)=>s+l.n*(l.x[2]||0),0)
}
const describe=r=>mode.describe?mode.describe(r):gears(r).map(l=>l.x[0]+(l.n>1?' ×'+l.n:'')).join('、')
function readRow(r,changed){
 const u=units.get(String(r?.u));if(!u?.buy)return null
 if(mode.read)return mode.read(u,r,changed)
 const out={u:u.k,s:sizeOf({u:u.k,s:r.s})[0],g:{},note:String(r.note||'').slice(0,420)}
 if(out.s!==r.s)changed?.add(u.n)
 const keys=new Set((u.opt||[]).flatMap((g,i)=>g.i.map(x=>gearKey(i,x))))
 for(const [k,v] of Object.entries(r.g||{}))if(keys.has(k)&&v>0)out.g[k]=int(v,1,999);else changed?.add(u.n)
 return out
}
// Shared by local storage and imported files. `lost` collects units that the current data no longer has.
function readArmies(raw,lost,changed){
 if(!Array.isArray(raw?.lists)||!raw.lists.length)throw Error('no army')
 const lists=raw.lists.map(a=>{
  const fac=facs.has(a.fac)&&(mode.open?.(facs.get(a.fac))??true)?a.fac:'',rows=a.rows.map(r=>{
   const x=readRow(r,changed);if(!x){lost.add(r.u);return null}
   return {...x,id:int(r.id,1,1e9),e:String(r.e||''),w:!!r.w,to:int(r.to,A.regs?-1:0,1e9)}
  }).filter(Boolean)
  if(new Set(rows.map(r=>r.id)).size<rows.length)throw Error('duplicate id')
  const size=scored?(a.size==='x'||A.sizes.some(s=>s.k===a.size)?a.size:usualSize):facs.get(fac)?.team.v.some(v=>v[0]===a.size)?a.size:''
  const out={name:String(a.name||'未命名'+W.army).slice(0,54),size,limit:int(a.limit,1,999999),fac,dets:[...new Set(a.dets)].filter(d=>detOf(fac,d)),rows,next:Math.max(int(a.next,1,1e9),1,...rows.map(r=>r.id+1))}
  if(fac)mode.tidy?.(out)
  return out
 })
 return {active:int(raw.active,0,lists.length-1),lists}
}
const readOwned=(raw,lost,changed)=>raw.map(r=>{const x=readRow(r,changed);if(!x)lost.add(r.u);return x&&{...x,n:int(r.n,1,9999)}}).filter(Boolean)
const detOf=(fac,en)=>!facs.has(fac)?undefined:mode.det?mode.det(fac,en):facs.get(fac).dets?.find(d=>d.m&&d.en===en)
try{
 const lost=new Set(),a=JSON.parse(localStorage.getItem(armyKey)||'null'),o=JSON.parse(localStorage.getItem(ownKey)||'[]')
 if(a)armies=readArmies(a,lost)
 owned=readOwned(o,lost)
 if(lost.size)notice(`有 ${lost.size} 种单位已不在当前资料中，未载入`)
}catch{unsaved=true;notice(`无法读取已存的${W.list}或收藏，本次修改不会保存`)}
function save(){
 if(unsaved)return
 try{localStorage.setItem(armyKey,JSON.stringify(armies));localStorage.setItem(ownKey,JSON.stringify(owned))}
 catch{unsaved=true;notice('浏览器存储不可用，请导出备份')}
 saveBrief()
}

const army=()=>armies.lists[armies.active]
const sizeRule=a=>A.sizes?.find(s=>s.k===a.size)
const limitOf=a=>sizeRule(a)?.pts||a.limit
// Ally allowances are listed per battle size; a custom total uses the nearest row, and the last row above 2,000 points.
const scale=a=>{const i=A.sizes.findIndex(s=>limitOf(a)<=s.pts);return i<0?A.sizes.length:i}
const detsOf=a=>mode.det?[]:a.dets.map(d=>detOf(a.fac,d))
const anyDet=(a,names)=>names.some(n=>a.dets.includes(n))
// How a unit may join an army: {} for its own units, a rule for allies, null when it cannot be taken.
function joins(a,u){
 if(mode.joins)return mode.joins(a,u)
 const inside=u.fk.length&&A.in.find(x=>x.f===u.f&&u.fk.includes(x.k))
 if(u.f===a.fac)return inside||{}
 if(inside||!a.fac)return null
 return A.out.find(x=>x.s===u.f&&(Array.isArray(x.to)?x.to.includes(a.fac):x.to===A.group[a.fac]))||null
}
const native=(a,u)=>{const j=joins(a,u);return !!j&&(!j.n||!!j.own)}
const enhOf=(a,en)=>detsOf(a).flatMap(d=>(d.m.e||[]).map(e=>({e,d}))).find(x=>x.e[1]===en)
const enhFor=(a,u)=>joins(a,u)?.ne?[]:detsOf(a).flatMap(d=>(d.m.e||[]).filter(e=>e[4].includes(u.k)).map(e=>({e,d})))
const leadsOf=(a,r)=>[...units.get(r.u).lead||[],...(enhOf(a,r.e)?.e[5]||[])]
const canLead=(a,r)=>leadsOf(a,r).length>0
function mayRule(a,u){
 const j=joins(a,u),ds=detsOf(a)
 if(!scored||!j||has(u,'N'))return false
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
function optionMax(g,r){
 if(!g.m)return Infinity
 const [k,a,b]=g.m
 return k==='n'?a:k==='m'?a*models(r):Math.floor(models(r)/a)*b
}
// Options without duplicates: one of each item, or one per model when every model chooses for itself.
const itemMax=(g,r)=>!g.u?optionMax(g,r):g.m?.[0]==='m'?models(r):1
// Wargear and other choices noted on a unit, one option at a time
function gearWarnings(a){
 const w=[],once=new Map(),name=r=>units.get(r.u).n
 for(const r of a.rows)(units.get(r.u).opt||[]).forEach((g,i)=>{
  const ls=gears(r).filter(l=>l.i===i),n=ls.reduce((t,l)=>t+l.n,0),max=optionMax(g,r),what=ls.map(l=>l.x[0]).join('、')
  if(n>max)w.push(g.t?`${name(r)} 的${g.t}选了 ${n} 项，上限 ${max} 项。`:`${name(r)} 的换装「${what}」选了 ${n} 件，现有人数最多 ${max} 件。`)
  if(g.u)for(const l of ls)if(l.n>itemMax(g,r))w.push(`${name(r)} 的「${l.x[0]}」不能重复，选了 ${l.n} 件，最多 ${itemMax(g,r)} 件。`)
  if(g.r&&!n)w.push(`${name(r)} 还没有选择${g.t}。`)
  if(g.x)for(const l of ls)once.set(g.t+'「'+l.x[0]+'」',(once.get(g.t+'「'+l.x[0]+'」')||0)+l.n)
 })
 for(const [t,n] of once)if(n>1)w.push(`${t}只能选 1 次，现有 ${n} 次。`)
 return w
}
function warnings(a){
 const w=[],s=sizeRule(a),ds=detsOf(a),name=r=>units.get(r.u).n,rows=a.rows,of=c=>rows.filter(r=>has(units.get(r.u),c))
 if(!a.fac)return ['先选择军队派系。']
 if(mode.warn)return [...new Set([...mode.warn(a),...gearWarnings(a)])]
 const pts=total(a),count=f=>{const m=new Map();for(const x of f)m.set(x,(m.get(x)||0)+1);return m}
 if(pts>limitOf(a))w.push(`全军超出 ${pts-limitOf(a)} 分。`)
 // Detachments
 const dp=ds.reduce((n,d)=>n+d.m.dp,0)
 if(!ds.length&&facs.get(a.fac).dets?.some(d=>d.m))w.push('还没有选择分队。')
 if(s&&dp>s.dp&&!(ds.length===1&&dp<=(s.solo||0)))w.push(`分队点用了 ${dp}，${s.n}上限为 ${s.dp}。`+(s.solo?`只选 1 个分队时可用 ${s.solo} 点的分队。`:''))
 for(const [t,n] of count(ds.map(d=>d.m.tag).filter(Boolean)))if(n>1)w.push(`所选分队中有 ${n} 个带「${t}」标签，同标签只能选 1 个。`)
 for(const d of ds){
  const [n,ks,lord]=d.m.need||[0,[]],got=rows.filter(r=>ks.includes(r.u))
  if(got.length<n)w.push(`分队「${d.n}」至少需要 ${n} 支：${[...new Set(ks.map(k=>units.get(k).n))].join('、')}。`)
  else if(lord&&rows.some(r=>r.w)&&!got.some(r=>r.w))w.push(`分队「${d.n}」要求以${ks.map(k=>units.get(k).n).join('或')}为军阀。`)
  for(const r of rows)if(d.m.ban?.includes(r.u))w.push(`${name(r)}：分队「${d.n}」不能包含该单位。`)
 }
 // Chapters: one per army, unless a detachment lends a few units of another one
 const lent=rows.filter(r=>units.get(r.u).fk.includes(A.lend?.k)&&anyDet(a,[A.lend?.d]))
 const chapters=[...new Set([...ds.map(d=>d.m.ch),...rows.filter(r=>!lent.includes(r)&&native(a,units.get(r.u))).flatMap(r=>units.get(r.u).fk)].filter(c=>A.chapters?.[c]))]
 if(chapters.length>1)w.push('一支军队只能属于一个战团，现有：'+chapters.map(c=>A.chapters[c]).join('、')+'。')
 for(const [c,ks,t] of A.ban||[])if(chapters.includes(c)&&rows.some(r=>ks.includes(r.u)))w.push(t+'现有：'+[...new Set(rows.filter(r=>ks.includes(r.u)).map(name))].join('、')+'。')
 if(lent.length&&!chapters.includes(A.lend.k))for(const c of ['C',''])if(lent.filter(r=>has(units.get(r.u),'C')===!!c).length>1)w.push(`分队「${detOf(a.fac,A.lend.d).n}」只能带 1 支${A.chapters[A.lend.k]}${c?'角色单位':'杀戮小队'}。`)
 for(const r of lent)if(r.w&&!chapters.includes(A.lend.k))w.push(`${name(r)} 不能担任军阀。`)
 // Copies of a datasheet
 for(const [en,n] of count(rows.map(r=>units.get(r.u).en))){
  const u=units.get(rows.find(r=>units.get(r.u).en===en).u),line=has(u,'B')||has(u,'D')||ds.some(d=>d.m.bl?.includes(u.k))
  const max=has(u,'E')?1:has(u,'U')?(ds.some(d=>d.m.three?.includes(u.k))?3:1):s?s.cap*(line?2:1):Infinity
  if(n>max)w.push(`${u.n} 有 ${n} 支，上限 ${max} 支。`)
 }
 // Warlord
 const lords=rows.filter(r=>r.w),must=of('M').filter(r=>mayRule(a,units.get(r.u)))
 if(rows.length&&!lords.length)w.push('还没有指定军阀。')
 if(lords.length>1)w.push('只能有 1 个军阀。')
 for(const r of lords)if(!mayRule(a,units.get(r.u)))w.push(`${name(r)} 不能担任军阀。`)
 if(must.length&&lords.length&&!lords.some(r=>must.includes(r)))w.push(`军阀必须是${must.map(name).join('或')}。`)
 // Enhancements
 const taken=rows.filter(r=>r.e).map(r=>({r,...enhOf(a,r.e)})),plain=taken.filter(x=>x.e&&!x.d.m.all)
 for(const x of taken)if(!x.e)w.push(`${name(x.r)} 的强化「${x.r.e}」不在所选分队中。`);else if(!enhFor(a,units.get(x.r.u)).some(y=>y.e===x.e))w.push(`${name(x.r)} 不能使用强化「${x.e[0]}」。`)
 for(const [e,n] of count(plain.map(x=>x.e)))if(n>(e[3]===1?3:1))w.push(`强化「${e[0]}」用了 ${n} 次，上限 ${e[3]===1?3:1} 次。`)
 const slots=new Set(plain.map(x=>x.e)).size
 if(s&&slots>s.enh)w.push(`强化用了 ${slots} 个，${s.n}上限为 ${s.enh} 个。`)
 for(const d of ds)if(d.m.all)for(const r of rows)if(d.m.e.some(e=>e[4].includes(r.u))&&!r.e)w.push(`${name(r)}：分队「${d.n}」要求为它选择一项强化。`)
 // Attached units
 for(const r of rows){
  const with_=attached(a,r),to=r.to&&rows.find(x=>x.id===r.to)
  if(r.to&&(!to||!leadsOf(a,r).includes(to.u)))w.push(`${name(r)} 不能加入所选的护卫单位。`)
  if(has(units.get(r.u),'S')&&!r.to)w.push(`${name(r)} 是支援单位，必须附属到一支护卫单位。`)
  const sup=with_.filter(x=>has(units.get(x.u),'S')),led=with_.filter(x=>!sup.includes(x))
  if(sup.length>1||led.length>(with_.some(x=>has(units.get(x.u),'+'))?2:1)&&led.length)w.push(`${name(r)} 附属了过多角色：${with_.map(name).join('、')}。每支护卫单位最多 1 个领袖和 1 个支援单位。`)
  if([r,...with_].filter(x=>x.e).length>1)w.push(`${name(r)} 与附属角色合计只能有 1 个强化。`)
 }
 // Allies
 const groups=new Map()
 for(const r of rows){
  const u=units.get(r.u),j=joins(a,u)
  if(!j){w.push(`${u.n} 不能加入${facs.get(a.fac).n}军队。`);continue}
  if(j.d&&!anyDet(a,j.d))w.push(`${u.n}（${j.n}）需要选择分队「${j.d.map(d=>detOf(a.fac,d)?.n||d).join('」或「')}」。`)
  if(j.no&&anyDet(a,j.no))w.push(`${u.n}（${j.n}）不能与分队「${j.no.map(d=>detOf(a.fac,d)?.n||d).join('、')}」同时使用。`)
  if(j.n)groups.set(j.g||j.n,[...(groups.get(j.g||j.n)||[]),{r,u,j}])
 }
 for(const xs of groups.values()){
  const {j}=xs[0],i=scale(a),caps=j.c2&&anyDet(a,[j.c2[0]])?j.c2[1]:j.c,sum=total(a,xs.map(x=>x.r)),n=c=>xs.filter(x=>has(x.u,c)).length
  if(caps&&sum>caps[i])w.push(`${[...new Set(xs.map(x=>x.j.n))].join('、')}合计 ${sum} 分，上限 ${caps[i]} 分。`)
  if(j.one&&xs.length>1)w.push(`${j.n}只能带 1 个模型。`)
  if(j.k===1&&(n('T')>1||n('T')&&xs.length>1||!n('T')&&xs.reduce((t,x)=>t+models(x.r),0)>3))w.push(`${j.n}只能带 1 个泰坦级模型，或最多 3 个较小的骑士。`)
  if(j.r)['扈从','角色','征用'].forEach((t,k)=>{const c=n('RCQ'[k]);if(c>j.r[i][k])w.push(`${j.n}的${t}单位有 ${c} 支，上限 ${j.r[i][k]} 支。`)})
  if(j.bal)['恐虐','奸奇','纳垢','色孽'].forEach((t,k)=>{const g=xs.filter(x=>has(x.u,String(k+1))),b=g.filter(x=>has(x.u,'B')).length;if(g.length-b>b)w.push(`${j.n}中，${t}的非战线单位（${g.length-b}）不能多于战线单位（${b}）。`)})
 }
 return [...new Set([...w,...gearWarnings(a)])]
}

const meter=a=>{
 if(mode.meter)return mode.meter(a)
 const sum=total(a),max=limitOf(a),left=max-sum,s=sizeRule(a),dp=detsOf(a).reduce((n,d)=>n+d.m.dp,0)
 return `<div class="meter6"><div><strong>${num(sum)}</strong> / ${num(max)} 分</div><span class="${left<0?'warn6':''}">${a.rows.length} 个单位　·　分队点 ${dp}${s?'/'+s.dp:''}　·　${left<0?'超出 '+num(-left):'剩余 '+num(left)} 分</span><div class="track6"><i style="width:${Math.min(100,100*sum/max)}%"></i></div></div>`
}
function checks(a){
 const w=warnings(a)
 return `<details class="check6" ${w.length&&a.rows.length?'open':''}><summary class="${w.length?'warn6':''}">${w.length?'待核对 · '+w.length+' 项':'基础检查未发现冲突'}</summary>${w.map(v=>'<p>'+esc(v)+'</p>').join('')}</details>
 ${mode.hint?mode.hint(a):`<p class="hint6">${sizeRule(a)?'自动检查分数、分队点、同名单位、军阀、强化、附属、盟军和各条换装的数量。':'官方只给出 '+A.sizes.map(s=>num(s.pts)+' 分').join('和 ')+' 的限制。自定义分数不检查分队点、强化数量和同名单位上限，盟军上限按最接近的一档计算。'}换装之间的互斥和单位卡上的特殊限制请按条文核对。</p>`}${lack(a)}`
}
// Datasheets that describe the same models, for example a unit listed in two categories, count together.
const cardOf=k=>mode.card?.(units.get(k))??k,ownedAs=k=>{const c=cardOf(k);return owned.filter(r=>cardOf(r.u)===c)}
function lack(a){
 if(!owned.length||!a.rows.length)return ''
 const need=new Map();for(const [k,n] of [...a.rows.map(r=>[r.u,models(r)]),...(mode.needs?.(a)||[])]){const c=cardOf(k),x=need.get(c)||{k,n:0};x.n+=n;need.set(c,x)}
 const miss=[...need.values()].map(({k,n})=>({u:units.get(k),need:n,have:ownSum(ownedAs(k)).models})).filter(x=>x.need>x.have)
 return `<details class="check6" id="lack6"><summary>${miss.length?`收藏缺口 · ${miss.length} 种${W.unit}`:'收藏中的模型数量足够'}</summary>${miss.map(x=>`<p>${esc(x.u.n)} · ${W.list}需要 ${x.need} 个模型，已有 ${x.have} 个，还差 ${x.need-x.have} 个</p>`).join('')}<p>只比较模型数量，不核对武器装备。</p></details>`
}
function gearEditor(r){
 if(mode.editor)return mode.editor(r)
 const u=units.get(r.u),lines=(u.li||[]).find(l=>l.h==='换装选项')?.l||[]
 return (u.opt||[]).map((g,i)=>{
  const h=g.t||lines[g.l].split('\n')[0].replace(/^• /,''),max=optionMax(g,r),each=itemMax(g,r),one=each===1&&(g.u||g.i.length===1)
  const list=g.i.map(x=>{
   const k=gearKey(i,x),n=r.g[k]||0
   return `<div class="opt6">${one?`<input type="checkbox" data-gear="${esc(k)}" ${n?'checked':''} aria-label="${esc(x[0])}">`:`<input type="number" min="0" max="${each===Infinity?999:each}" data-gear="${esc(k)}" value="${n}" aria-label="${esc(x[0])}数量">`}<div>${g.i.length===1?esc(h):esc(x[0])}</div><b>${x[2]?(x[2]>0?'+':'')+x[2]+' 分':''}</b></div>`
  }).join('')
  return g.i.length===1?list:`<details class="bundle6" ${g.i.some(x=>r.g[gearKey(i,x)])?'open':''}><summary>${esc(h)} <small>　·　${max===Infinity?'数量按条文核对':'最多 '+max+(g.t?' 项':' 件')}${g.u&&each>1?'，每种最多 '+each+' 件':''}</small></summary>${list}</details>`
 }).join('')
}
const sizeField=r=>{if(mode.count)return mode.count(r);const s=units.get(r.u).buy.s;return s.length>1?field(scored?'人数':'装备',`<select data-set="s">${s.map(x=>opt(x[0],x[1]+(scored?' · '+x[3][0]+' 分':''),r.s)).join('')}</select>`):''}
const baseGear=u=>u.buy.b?`<p class="hint6">初始装备另计：${esc(u.buy.b[2])}${u.buy.b[1]?'，每个模型 '+u.buy.b[1]+' 分':'，共 '+u.buy.b[0]+' 分'}。换掉时会扣回。</p>`:''
const notes=u=>(u.mn||[]).map(t=>`<div class="ruletext note6">${text(t)}</div>`).join('')
function rowInfo(a,r){
 if(mode.info)return mode.info(a,r).filter(Boolean).join('　·　')
 const u=units.get(r.u),to=a.rows.find(x=>x.id===r.to),e=enhOf(a,r.e)
 return [scored?models(r)+' 个模型':loadout(r),r.w?'军阀':'',e?'强化：'+e.e[0]:'',to?'附属于 '+units.get(to.u).n:'',describe(r),r.note].filter(Boolean).join('　·　')||u.r
}
function rowEditor(a,r){
 const u=units.get(r.u),es=mode.fields?[]:enhFor(a,u),bodies=a.rows.filter(x=>x.id!==r.id&&leadsOf(a,r).includes(x.u)),now=enhOf(a,r.e)
 const which=x=>{const xs=a.rows.filter(y=>y.u===x.u);return units.get(x.u).n+(xs.length>1?`（第 ${xs.indexOf(x)+1} 支）`:'')}
 return `<div class="edit6" data-row="${r.id}">${mini(u)}<div class="tools6">${sizeField(r)}
 ${mode.fields?mode.fields(a,r):`${es.length||r.e?field('强化',`<select data-set="e">${opt('','不使用',r.e)}${r.e&&!es.some(x=>x.e[1]===r.e)?opt(r.e,(now?now.e[0]:r.e)+'（不可用）',r.e):''}${es.map(({e})=>opt(e[1],`${e[0]} · ${e[2]} 分${e[3]?' · 升级':''}`,r.e)).join('')}</select>`):''}
 ${canLead(a,r)?field('附属到',`<select data-set="to">${opt(0,bodies.length?'不附属':'军中没有可加入的单位',r.to)}${bodies.map(x=>opt(x.id,which(x),r.to)).join('')}</select>`):''}
 ${mayRule(a,u)||r.w?`<label class="lord6"><input type="checkbox" data-set="w" ${r.w?'checked':''}> 军阀</label>`:''}`}</div>
 ${mode.notes?mode.notes(a,r):''} ${now?`<div class="ruletext note6">${text(facs.get(a.fac).dets.find(d=>d===now.d).sec.flatMap(s=>s.items).find(x=>x[1]===now.e[1])?.[2]||'')}</div>`:''}${notes(u)}${baseGear(u)}${gearEditor(r)}
 <div class="tools6">${field('备注',`<input data-set="note" value="${esc(r.note)}" maxlength="420" placeholder="涂装、归属等">`)}</div>
 <div class="tools6">${act('edit:'+r.id,'完成','','solid6')}${act('copy:'+r.id,'复制一'+W.n,'plus')}${jump('u/'+u.k,'完整单位卡','book')}${act('remove:'+r.id,'移出'+W.list,'close')}</div></div>`
}
const price=(a,r)=>scored?costOf(a,r)+' 分':''
const armyRow=(a,r)=>{const u=units.get(r.u);return `<section class="line6 ${added===r.id?'new6':''}" id="row-${r.id}"><div class="linehead6 bare6"><div>${r.to||!native(a,u)?`<small>${esc(u.r)}${u.f!==a.fac?'　/　'+esc(facs.get(u.f).n):''}</small>`:''}<h3><a href="#u/${u.k}">${esc(u.n)}</a></h3><small data-info>${esc(rowInfo(a,r))}</small></div><b data-cost>${price(a,r)}</b>${act('edit:'+r.id,openRow===r.id?'收起':'编辑')}</div>${openRow===r.id?rowEditor(a,r):''}</section>`}
const more=n=>`<button class="act6 plus6" data-run="role:${esc(n)}" aria-label="添加${esc(n)}" title="添加${esc(n)}">${icon('plus',15)}</button>`
function armyRows(a){
 if(mode.rows)return mode.rows(a)
 // Leaders and support units are listed right after the unit they join.
 const top=a.rows.filter(r=>!a.rows.some(x=>x.id===r.to)),order=r=>native(a,units.get(r.u))?units.get(r.u).o:100
 const heads=[...new Set(top.map(order))].sort((x,y)=>x-y)
 return heads.map(o=>{const rs=top.filter(r=>order(r)===o),all=rs.flatMap(r=>[r,...attached(a,r)]);return head(o===100?'盟军':units.get(rs[0].u).r,`<span class="hint6" data-sum="${all.map(r=>r.id).join()}">${num(total(a,all))} 分</span>${o===100?'':more(units.get(rs[0].u).r)}`)+rs.map(r=>armyRow(a,r)+attached(a,r).map(x=>`<div class="joined6">${armyRow(a,x)}</div>`).join('')).join('')}).join('')
}
function detPicker(a){
 if(mode.picker)return mode.picker(a)
 const f=facs.get(a.fac),free=(f.dets||[]).filter(d=>d.m&&!a.dets.includes(d.en))
 if(!f.dets?.some(d=>d.m))return '<p class="hint6">该派系不需要选择分队。</p>'
 return a.dets.map(en=>{const d=detOf(a.fac,en),n=f.dets.indexOf(d);return `<div class="ownhit6"><a href="#f/${f.id}/det/${n}">${esc(d.n)}<small>${esc(d.tag)}${d.m.tag?'　·　标签 '+esc(d.m.tag):''}</small>${d.m.n?`<small>${esc(d.m.n)}</small>`:''}</a><span></span>${act('undet:'+en,'移除','close')}</div>`}).join('')
 +`<div class="tools6">${field('加入分队',`<select data-army="det">${opt('','选择分队','')}${free.map(d=>opt(d.en,`${d.n} · ${d.tag}${d.m.ch?' · '+A.chapters[d.m.ch]:''}`,'')).join('')}</select>`)}</div>`
}
const facOptions=(now,list=G.fac)=>{const gs=[...new Set(list.map(f=>f.group))],of=g=>list.filter(f=>f.group===g).map(f=>opt(f.id,f.n,now)).join('');return opt('','选择'+(G.facWord||'派系'),now)+(gs[0]?gs.map(g=>`<optgroup label="${esc(g)}">${of(g)}</optgroup>`).join(''):of(gs[0]))}
// One page to write a list: what can be taken on the left, what is taken on the right, points and problems above both.
// Narrow screens show one side at a time: #build the units, #army the list.
const wide=matchMedia('(min-width:1100px)')
// The number of problems is read from the check box below it, so that both always say the same.
const flag=c=>{const [,cls,t]=/<summary class="(.*?)">(.*?)<\/summary>/.exec(c);return `<button id="flag6" class="${cls}" data-run="tocheck">${t}</button>`}
function showChecks(a){const c=checks(a);$('check6').innerHTML=c;$('flag6').outerHTML=flag(c)}
function benchPage(){
 const a=army(),c=a.fac?checks(a):'',open=G.fac.filter(mode.open||(()=>true)),gs=[...new Set(open.map(f=>f.group||''))]
 const top=`<div class="benchtop"><h1>${names.army}</h1>
 ${unsaved?'<p class="warn6">本地保存不可用，离开前请导出备份。</p>':''}
 <div class="settings6">${field('当前'+W.list,`<select data-army="pick">${armies.lists.map((o,i)=>opt(i,o.name,armies.active)).join('')}</select>`)}
 ${field(W.list+'名称',`<input data-army="name" value="${esc(a.name)}" maxlength="54">`)}
 ${scored?field('对战规模',`<select data-army="size">${A.sizes.map(s=>opt(s.k,`${s.n} · ${num(s.pts)} 分`,a.size)).join('')+opt('x','自定义分数',a.size)}</select>`):teamOf(a)?.v.length>1?field('编制方式',`<select data-army="size">${teamOf(a).v.map(v=>opt(v[0],v[1],planOf(a)[0])).join('')}</select>`):''}
 ${a.size==='x'?field('分数上限',`<input type="number" min="1" max="999999" data-army="limit" value="${a.limit}">`):''}
 ${field(G.facWord||'派系',`<select data-army="fac" ${scored&&a.fac&&a.rows.length?'disabled title="已有单位时不能更换，请新建军表"':''}>${facOptions(a.fac,open)}</select>`)}</div>
 <div class="tools6">${act('new','新建'+W.list,'plus')}${armies.lists.length>1?act('drop','删除此'+W.list,'close'):''}${a.rows.length?act('text','导出文本','save'):''}</div></div>`
 const undoing=undo?.at==='army'?act('undo','撤销 · '+undo.t,'back'):''
 return crumbs([names.army])+`<div class="inside catalog desk6 bench6 ${page==='build'?'adding':''}">${top}
 ${a.fac?`<div class="tally6"><div id="meter6">${meter(a)}</div>${flag(c)}<span id="undo6">${undoing}</span><nav>${jump('army',`已选 ${a.rows.length}`,'list',page==='build'?'':'on')}${jump('build','添加'+W.unit,'plus',page==='build'?'on':'')}</nav></div>
 <div class="bench"><section id="shop6">${shop(a)}</section><section id="roster6"><div id="check6">${c}</div>${mode.picker?'':head(G.detWord)}${detPicker(a)}
 <div id="rows6">${armyRows(a)||`<div class="empty">还没有选单位。从「添加${W.unit}」里挑第一支。</div>`}</div></section></div>`
 :`<span id="undo6">${undoing}</span><p class="hint6">${scored?'这份军表用哪个派系？选好后就能添加单位。':'这份名单用哪支队伍？固定成员会自动加入。'}</p>${gs.map(g=>(g?head(g):'')+`<div class="armies dense">${open.filter(f=>(f.group||'')===g).map(f=>plate(f,'button',f.n,f.en)).join('')}</div>`).join('')}`}${backupBox()}</div>`
}
const roleOf=(a,u)=>mode.role?.(a,u)||[u.o,u.r]
function buildHits(){
 if(!scored)return teamHits(army())
 const a=army(),f=find,ws=f.q.trim().split(/\s+/).map(norm).filter(Boolean)
 const hit=G.units.filter(u=>u.buy&&joins(a,u)&&(f.ally||native(a,u))&&(!f.role||f.role===roleOf(a,u)[1])&&(!f.star||prefs.stars.includes('u/'+u.k))&&(!f.own||ownedAs(u.k).length)&&(mode.fit?.(a,u)??true)&&(t=>ws.every(w=>t.includes(w)))(norm([u.n,u.en,...u.kw].join(' '))))
 hit.sort((x,y)=>(native(a,y)-native(a,x))||x.leg-y.leg||roleOf(a,x)[0]-roleOf(a,y)[0])
 if(hit.length>60&&!f.role&&!ws.length){
  const by=new Map();for(const u of hit){const [o,n]=roleOf(a,u);by.set(n,[...(by.get(n)||[]),u])}
  if(by.size>1)return `<p class="hint6">${hit.length} 个单位。先选类别，或在上方输入名称。</p><div class="cats">${[...by].sort((x,y)=>roleOf(a,x[1][0])[0]-roleOf(a,y[1][0])[0]).map(([n,us])=>`<button data-run="role:${esc(n)}">${picture(n)}<b>${esc(n)}</b><small>${us.length}</small><span>${us.slice(0,3).map(u=>esc(u.n)).join('、')}</span></button>`).join('')}</div>`
 }
 return `<p class="hint6">${hit.length} 个单位${hit.length>120?'，显示前 120 个，可输入名称缩小范围':''}</p>`+hit.slice(0,120).map(u=>{
  const n=a.rows.filter(r=>r.u===u.k).length,j=joins(a,u),own=ownSum(ownedAs(u.k)).squads
  return `<div class="ownhit6"><a href="#u/${u.k}">${esc(u.n)}${u.leg?`<i class="legacy">${esc(G.legWord)}</i>`:''}<small>${esc(u.en)}　·　${esc(roleOf(a,u)[1])}${j.n?'　·　'+esc(j.n):''}${u.fk.some(c=>A.chapters?.[c])?'　·　'+esc(u.fk.map(c=>A.chapters[c]).filter(Boolean).join('、')):''}${own?'　·　已拥有 '+own+' 支':''}</small></a>${cost(u)}${act('add:'+u.k,n?'已选 '+n:'加入','plus')}</div>`}).join('')
}
function shop(a){
 if(!scored)return `<h2>添加特工</h2><div id="hit6">${buildHits()}</div>`
 const roles=[...new Map(G.units.filter(u=>u.buy&&joins(a,u)).map(u=>roleOf(a,u))).entries()].sort((x,y)=>x[0]-y[0])
 const allies=!mode.joins&&(A.in.some(x=>x.f===a.fac)||G.fac.some(f=>f.id!==a.fac&&A.out.some(x=>x.s===f.id&&(Array.isArray(x.to)?x.to.includes(a.fac):x.to===A.group[a.fac]))))
 return `<h2>添加单位</h2><input type="search" data-find="q" placeholder="查找单位名称或关键词" aria-label="查找单位" value="${esc(find.q)}"><div class="tools6">${field('类别',`<select data-find="role">${opt('','全部类别',find.role)+roles.map(([,n])=>opt(n,n,find.role)).join('')}</select>`)}
 ${mode.where?.(a)||''}</div><div class="tools6 ticks6">${allies?`<label><input type="checkbox" data-find="ally" ${find.ally?'checked':''}> 包括盟军</label>`:''}<label><input type="checkbox" data-find="star" ${find.star?'checked':''}> 只看星标</label><label><input type="checkbox" data-find="own" ${find.own?'checked':''}> 只看已拥有</label></div><div id="hit6">${buildHits()}</div>`
}
// Show the units again after the category or the place changed; narrow screens go to them.
function showShop(){
 if(!wide.matches&&page!=='build'){location.hash='build';return}
 $('shop6').innerHTML=shop(army());$('shop6').scrollTop=0;if(!wide.matches)window.scrollTo(0,0)
}

const ownSum=rows=>rows.reduce((s,r)=>({pts:s.pts+(sizeOf(r)[3][0]+gearCost(r))*r.n,squads:s.squads+r.n,models:s.models+models(r)*r.n}),{pts:0,squads:0,models:0})
const ownText=rows=>{const s=ownSum(rows);return !scored?num(s.models)+' 个模型':`${num(s.pts)} 分　·　${num(s.squads)} 支　·　${num(s.models)} 个模型`}
const ownInfo=r=>[...(scored?[models(r)*r.n+' 个模型',r.n>1?sizeOf(r)[1]+' × '+r.n:'']:[loadout(r)]),describe(r),r.note].filter(Boolean).join('　·　')
const ownBtn=u=>{const n=ownSum(ownedAs(u.k)).squads;return act('own:'+u.k,n?`已拥有 ${n} ${scored?'支':'个'}，再加`:'加入收藏','box')}
function ownHits(){
 const ws=ownFind.q.trim().split(/\s+/).map(norm).filter(Boolean)
 if(!ws.length&&!ownFind.fac)return `<p class="hint6">输入${W.unit}名或选择${G.facWord||'派系'}，把已有的模型加进来。</p>`
 const hit=G.units.filter(u=>u.buy&&(!ownFind.fac||u.f===ownFind.fac)&&(t=>ws.every(w=>t.includes(w)))(norm([u.n,u.en,facs.get(u.f).n].join(' '))))
 return `<p class="hint6">${hit.length} 个${W.unit}${hit.length>30?'，显示前 30 个，可输入名称缩小范围':''}</p>`+hit.slice(0,30).map(u=>`<div class="ownhit6"><a href="#u/${u.k}">${esc(u.n)}<small>${esc(u.en)}　·　${esc(facs.get(u.f).n)}　·　${esc(u.r)}</small></a>${cost(u)}${ownBtn(u)}</div>`).join('')
}
const ownPrice=r=>scored&&!units.get(r.u).buy.own?num(ownSum([r]).pts)+' 分':''
function ownRow(r,i){
 const u=units.get(r.u)
 return `<section class="line6" id="own-${i}"><div class="linehead6 bare6"><div><small>${esc(u.r)}</small><h3><a href="#u/${u.k}">${esc(u.n)}</a></h3><small data-info>${esc(ownInfo(r))}</small><div class="qty6"><button class="act6" data-run="ownless:${i}" aria-label="减少一个" ${r.n<2?'disabled':''}>−</button><b>${r.n} ${scored?'支':'个'}</b><button class="act6" data-run="ownmore:${i}" aria-label="增加一个">＋</button></div></div><b data-cost>${ownPrice(r)}</b>${act('ownedit:'+i,openOwn===i?'收起':'编辑')}</div>
 ${openOwn===i?`<div class="edit6" data-own="${i}"><p class="hint6">以下为${scored?'每支单位':'每个模型'}的配置。</p><div class="tools6">${sizeField(r)}${field('备注',`<input data-set="note" value="${esc(r.note)}" maxlength="420" placeholder="涂装进度、存放位置等">`)}</div>${baseGear(u)}${gearEditor(r)}<div class="tools6">${act('deploy:'+i,'加入当前'+W.list,'plus','solid6')}${r.n>1?act('ownsplit:'+i,`分出一${scored?'支':'个'}另行配置`,'list'):''}${act('owndrop:'+i,'移出收藏','close')}</div></div>`:''}</section>`
}
const ownList=()=>`<span id="undo6">${undo?.at==='owned'?act('undo','撤销 · '+undo.t,'back'):''}</span>`+(G.fac.filter(f=>owned.some(r=>units.get(r.u).f===f.id)).map(f=>head(f.n,`<span class="hint6" data-group="${f.id}">${ownText(owned.filter(r=>units.get(r.u).f===f.id))}</span>`)+owned.map((r,i)=>units.get(r.u).f===f.id?ownRow(r,i):'').join('')).join('')||`<div class="empty">还没有登记模型。在上方查找${W.unit}，或在单位卡上点「加入收藏」。</div>`)
function ownedPage(){
 return desk('owned',`<div class="head6"><div class="kicker">登记你手里有的模型，算出数量${scored?'和分数':''}</div><div id="ownsum" class="meter6">${ownText(owned)}</div></div>${unsaved?'<p class="warn6">本地保存不可用，本次修改在关闭页面后会丢失。</p>':''}
 <div class="tools6"><input type="search" data-ownfind="q" placeholder="查找要添加的${W.unit}，中英文均可" aria-label="查找要添加的${W.unit}" value="${esc(ownFind.q)}">${field(G.facWord||'派系',`<select data-ownfind="fac">${facOptions(ownFind.fac)}</select>`)}</div>
 <div id="ownhit">${ownHits()}</div><div id="ownlist">${ownList()}</div>${scored?'<p class="hint6">分数按首支单位的价格和所选换装累计，不含强化。</p>':''}${backupBox()}`)
}
// The personal page (me.js) has no game data, so every save leaves it a summary: names, points and counts.
const brief=()=>({list:W.list,
 lists:armies.lists.map((a,i)=>({i,n:a.name,f:facs.get(a.fac)?.n||'',u:`${a.rows.length} ${W.n}${W.unit}`,p:scored?[total(a),limitOf(a)]:null,none:!a.fac&&!a.rows.length})),
 own:{t:ownText(owned),n:ownSum(owned).models,f:G.fac.map(f=>[f.n,owned.filter(r=>units.get(r.u).f===f.id)]).filter(x=>x[1].length).map(([n,rows])=>[n,ownText(rows)])}})
// When it cannot be made or stored it is removed, so that the personal page never shows an outdated one.
function saveBrief(){if(!unsaved)try{localStorage.setItem(mineKey,JSON.stringify(brief()))}catch{localStorage.removeItem(mineKey)}}
// Shown on the home page of the game: the list in work and the collection.
const mineStrip=()=>{
 const a=army(),s=ownSum(owned)
 return `<div class="minestrip"><a href="#army">${picture('战线')}<b>${names.army}</b><small>${a.fac?esc(a.name)+'　·　'+esc(facs.get(a.fac).n):`选好${G.facWord||'派系'}和单位，写一份能上桌的${W.list}`}</small>${a.fac&&scored?`<strong>${num(total(a))} / ${num(limitOf(a))}</strong>`:''}</a><a href="#owned">${picture('物品')}<b>我的收藏</b><small>${s.models?'手里已有的模型':'登记手里已有的模型'}</small>${s.models?`<strong>${num(s.models)}</strong>`:''}</a></div>`
}
const musterPages={army:()=>{find.to='';return benchPage()},build:benchPage,owned:ownedPage}

// Backup of all lists and the collection. Unit names are included so that a missing unit can be reported.
function download(name,body,type){
 const a=document.createElement('a');a.download=name.replace(/[\\/:*?"<>|]/g,'_')
 a.href=URL.createObjectURL(new Blob([body],{type:type+';charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6000)
}
function exportBackup(){
 const now=new Date(),day=[now.getFullYear(),now.getMonth()+1,now.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
 const names=Object.fromEntries([...owned,...armies.lists.flatMap(a=>a.rows)].map(r=>[r.u,units.get(r.u).n]))
 download(`${G.title}备份-${day}.json`,JSON.stringify({app:backupApp,version:1,at:now.toISOString(),names,owned,armies},null,1),'application/json')
}
async function readBackup(f){
 if(!f)return
 incoming=null
 try{
  const d=JSON.parse(await f.text())
  if(d?.app!==backupApp)notice(`这不是${G.title}的备份文件`)
  else if(d.version!==1)notice('备份来自更新的版本，请先更新网页')
  else{
   const lost=new Set(),changed=new Set(),o=readOwned(d.owned,lost,changed),a=readArmies(d.armies,lost,changed),at=new Date(d.at)
   incoming={owned:o,armies:a,file:f.name,at:isNaN(at)?'时间未知':at.toLocaleString('zh-CN'),lost:[...lost].map(k=>String(d.names?.[k]||k)),changed:[...changed]}
  }
 }catch{notice('备份文件无法读取或内容不完整，没有导入任何内容')}
 if($('backup6'))$('backup6').outerHTML=backupBox()
}
function backupBox(){
 const about=(rows,lists)=>{const s=ownSum(rows);return `收藏 ${scored?num(s.squads)+' 支、':''}${num(s.models)} 个模型，${W.list} ${lists.length} 份`}
 const b=incoming,blank=!owned.length&&!armies.lists.some(a=>a.rows.length)&&!unsaved,warn=(xs,s)=>xs.length?`<p class="warn6">${s}${esc(xs.join('、'))}</p>`:''
 return `<section id="backup6">${head('备份')}`+(b?`<p>${esc(b.file)}　·　${esc(b.at)}</p><p>备份内容：${about(b.owned,b.armies.lists)}<br>现有内容：${about(owned,armies.lists)}</p>
 ${warn(b.lost,'当前资料里没有这些单位，将跳过：')}${warn(b.changed,'这些单位的配置选项与备份时不同，导入后请核对：')}
 <div class="tools6">${blank?act('importall','导入','save','solid6'):act('importall','替换现有内容','save')+act('importadd','合并到现有内容','plus')}${act('importcancel','取消','close')}</div>
 ${blank?'':'<p class="hint6">替换会清空现有的收藏和'+W.list+'。合并会保留现有内容，配置相同的收藏取较多的数量，相同或空白的'+W.list+'不重复添加。</p>'}`
 :`<div class="tools6">${act('backup','导出备份','save')}${act('restore','导入备份','file')}${beforeImport?act('importundo','撤销导入','back'):''}<input hidden type="file" id="backupFile" accept=".json,application/json"></div>
 <p class="hint6">备份包含${esc(G.title)}的全部收藏和${W.list}，不含星标。${beforeImport?'撤销会回到导入前的状态，导入后所做的修改也会一并撤销。':'清除浏览器数据或更换设备前，请先导出一份。'}</p>`)+'</section>'
}
function applyBackup(merge){
 const sameArmy=a=>JSON.stringify([a.name.replace(/（导入）$/,''),a.size,a.limit,a.fac,a.dets,a.rows.map(r=>[r.id,sameRow(r),r.e,r.w,r.to])])
 const next=incoming;beforeImport=structuredClone({owned,armies})
 if(merge){
  for(const r of next.owned){const o=owned.find(x=>sameRow(x)===sameRow(r));if(o)o.n=Math.max(o.n,r.n);else owned.push(r)}
  const have=new Set(armies.lists.map(sameArmy)),add=next.armies.lists.filter(a=>a.rows.length&&!have.has(sameArmy(a)))
  if(add.length&&armies.lists.length===1&&sameArmy(army())===sameArmy(blankArmy(1)))armies={active:0,lists:[]}
  for(const a of add){if(armies.lists.some(o=>o.name===a.name))a.name+='（导入）';armies.lists.push(a)}
 }else{owned=next.owned;armies=next.armies;unsaved=false}
 afterImport(merge?'已合并备份内容':'已导入备份')
}
function afterImport(t){
 incoming=undo=null;openRow=0;openOwn=-1;redraw()
 notice(unsaved?t+'，但无法保存到浏览器，关闭页面后会丢失':t)
}

function exportTeam(a){
 const w=warnings(a),got=extrasOf(a),line=r=>{const s=rowInfo(a,r);return '- '+units.get(r.u).n+(s?'：'+s:'')},list=xs=>xs.map(x=>x.n).join('、')||'未选择'
 const {gs,lost}=seat(a)
 return [`${a.name}　|　${facs.get(a.fac).n}`,`${G.title} ${G.edition}${planOf(a)[1]?'　'+planOf(a)[1]:''}　${a.rows.length} 名特工`,'装备：'+list(got.filter(x=>!x.ploy)),...(teamOf(a).ploy?['免费计策：'+list(got.filter(x=>x.ploy))]:[]),'',...[...gs.flatMap(g=>g.rows),...lost].map(line),...(w.length?['','待核对：',...w.map(x=>'- '+x)]:[]),'','数据更新于 '+G.updated]
}
function exportText(){
 const a=army(),f=facs.get(a.fac),w=warnings(a)
 if(!scored)return download(a.name+'.txt','\uFEFF'+exportTeam(a).join('\r\n'),'text/plain')
 const line=r=>`${units.get(r.u).n}（${units.get(r.u).en}） ${costOf(a,r)} 分\r\n    ${rowInfo(a,r)}`
 download(a.name+'.txt','\uFEFF'+[`${a.name}　|　${total(a)} / ${limitOf(a)} 分`,`${G.title} ${G.edition}　${f.n}　${sizeRule(a)?.n||'自定义分数'}`,...(mode.text?mode.text(a):['分队：'+(detsOf(a).map(d=>`${d.n}（${d.tag}）`).join('；')||'未选择'),'',...a.rows.map(line)]),...(w.length?['','待核对：',...w.map(x=>'- '+x)]:[]),'','分数数据更新于 '+G.updated].join('\r\n'),'text/plain')
}
function redraw(){
 // Keep the keyboard focus on the field that caused the change.
 const el=document.activeElement,box=el?.closest('[data-row],[data-own]'),id=x=>x.tagName+JSON.stringify(x.dataset),was=el?.closest('main')&&Object.keys(el.dataset).length&&id(el),at=!box?'main':box.dataset.own?`[data-own="${box.dataset.own}"]`:`[data-row="${box.dataset.row}"]`,down=$('shop6')?.scrollTop
 save();drawNav();$('main').innerHTML=page==='owned'?ownedPage():benchPage()
 if(down)$('shop6').scrollTop=down
 if(was)[...document.querySelector(at)?.querySelectorAll(el.tagName)||[]].find(x=>id(x)===was)?.focus({preventScroll:true})
}
// Refresh figures in place so that the field being edited keeps its focus.
function refresh(box,r){
 save()
 const line=box.closest('.line6')
 if(box.dataset.own){
  line.querySelector('[data-info]').textContent=ownInfo(r);line.querySelector('[data-cost]').textContent=ownPrice(r)
  document.querySelectorAll('[data-group]').forEach(n=>n.textContent=ownText(owned.filter(x=>units.get(x.u).f===n.dataset.group)));$('ownsum').textContent=ownText(owned);return
 }
 const a=army()
 line.querySelector('[data-info]').textContent=rowInfo(a,r);line.querySelector('[data-cost]').textContent=price(a,r)
 document.querySelectorAll('[data-sum]').forEach(n=>{const ids=n.dataset.sum.split(',').map(Number);n.textContent=num(total(a,a.rows.filter(x=>ids.includes(x.id))))+' 分'})
 $('meter6').innerHTML=meter(a);showChecks(a);mode.refresh?.(box,r)
}
function addRow(a,r){const x={...structuredClone(r),id:a.next++,e:'',w:false,to:0};delete x.n;a.rows.push(x);return x}
const fresh=(u,a,e)=>mode.fresh?mode.fresh(u,a):({u:u.k,s:scored||!a?u.buy.s[0][0]:e?.[1]?.length===1?e[1][0]:firstLoad(a,u),g:{},note:''})
// A new list takes the faction of the first unit. Teams already contain their fixed operatives then.
function enlist(a,u,r){
 const first=!a.fac,set=id=>scored?a.fac=id:pickTeam(a,id)
 if(first){set(u.f);mode.start?.(a,u)}
 if(!joins(a,u)){
  notice(u.f===a.fac?mode.why?.(u)||`${u.n} 不能在组队时选择`:`${u.n} 不能加入当前的${facs.get(a.fac).n}${W.list}，请先新建${W.list}`)
  if(first)set('')
  return
 }
 let at='';if(!first||!a.rows.some(x=>x.u===u.k)){const x=addRow(a,r||fresh(u,a));find.to='';at=mode.place?.(a,x)||''}
 save();notice(`已加入「${a.name}」 · ${u.n}${at?' · '+at:''}`)
}
const sameRow=r=>JSON.stringify([r.u,r.s,r.note,Object.entries(r.g).sort()])
function addOwn(u){const r=fresh(u),o=owned.find(x=>sameRow(x)===sameRow(r));if(o)o.n++;else owned.push({...r,n:1})}
const removed=(t)=>{undo={at:page==='owned'?'owned':'army',t,state:structuredClone({owned,armies})}}
function run(b){
 const [act_,...rest]=b.dataset.run.split(':'),v=rest.join(':'),a=army(),row=a.rows.find(r=>r.id===+v),o=owned[+v],u=units.get(v)
 if(!['edit','ownedit','undo','backup','restore','text','role','fill','tocheck'].includes(act_))undo=null
 added=0
 switch(act_){
 case 'role':find.role=v;find.q='';return showShop()
 case 'tocheck':if(!wide.matches&&page==='build')location.hash='army';else{$('check6').querySelector('details').open=true;$('check6').scrollIntoView({behavior:'smooth',block:'start'})}return
 case 'fac':chooseFac(a,v);break
 case 'add':{const x=addRow(a,fresh(u,a)),at=mode.place?.(a,x);added=x.id;notice(`已加入 · ${u.n}${at?' · '+at:''}`);redraw();if(wide.matches)$('row-'+x.id)?.scrollIntoView({block:'nearest'});return}
 case 'take':return enlist(a,u)
 case 'own':addOwn(u);save();notice('已加入收藏 · '+u.n);if(page==='owned'){$('ownsum').textContent=ownText(owned);$('ownhit').innerHTML=ownHits();$('ownlist').innerHTML=ownList()}else b.outerHTML=ownBtn(u);return drawNav()
 case 'edit':openRow=openRow===+v?0:+v;break
 case 'copy':{const i=a.rows.indexOf(row),x=addRow(a,row);if(A.regs)x.to=row.to;a.rows.splice(i+1,0,a.rows.pop());mode.copy?.(a,x,row);openRow=x.id;break}
 case 'remove':removed('移出 '+units.get(row.u).n);a.rows=a.rows.filter(r=>r!==row&&!(mode.whole&&r.to===row.id));a.rows.forEach(r=>{if(r.to===row.id)r.to=0});openRow=0;break
 case 'fill':find.to=v;return showShop()
 case 'unpower':row.e=powersOf(a,row).filter(x=>!x.lost).map(x=>x.key).join('|');break
 case 'undet':removed('移除 '+detOf(a.fac,v).n);a.dets=a.dets.filter(d=>d!==v);break
 case 'new':armies.lists.push(blankArmy(armies.lists.length+1));armies.active=armies.lists.length-1;openRow=0;break
 case 'drop':removed('删除 '+a.name);armies.lists.splice(armies.active,1);armies.active=Math.max(0,armies.active-1);openRow=0;break
 case 'undo':({owned,armies}=undo.state);undo=null;openRow=0;openOwn=-1;break
 case 'text':return exportText()
 case 'ownmore':o.n++;break
 case 'ownless':if(o.n>1)o.n--;break
 case 'ownedit':openOwn=openOwn===+v?-1:+v;break
 case 'ownsplit':o.n--;owned.splice(+v+1,0,{...structuredClone(o),n:1});openOwn=+v+1;break
 case 'owndrop':removed('移出 '+units.get(o.u).n);owned.splice(+v,1);openOwn=-1;break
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
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-run]');if(b&&!b.disabled)run(b)})
function chooseFac(a,v){
 if(scored){a.fac=v;a.dets=[]}else{if(a.rows.length)removed('更换队伍');pickTeam(a,v);openRow=0}
}
// An edit makes the last removal final, so its button goes away.
function dropUndo(){undo=null;if($('undo6'))$('undo6').innerHTML=''}
function edit(ev){
 const el=ev.target,d=el.dataset,done=ev.type==='change',a=army()
 if(el.id==='backupFile'){if(done)readBackup(el.files[0]);return}
 // A text field also fires `change` when it loses focus; redrawing then would swallow the click that took the focus.
 if(done&&el.type==='search')return
 if(d.find){find[d.find]=el.type==='checkbox'?el.checked:el.value;$('hit6').innerHTML=buildHits();return}
 if(d.ownfind){ownFind[d.ownfind]=el.value;$('ownhit').innerHTML=ownHits();return}
 if(d.army){
  if(!done)return
  dropUndo()
  if(d.army==='pick'){armies.active=+el.value;openRow=0}
  if(d.army==='name'){a.name=el.value.trim().slice(0,54)||'未命名'+W.army;document.querySelector('[data-army="pick"]').selectedOptions[0].textContent=a.name;return save()}
  if(d.army==='size')a.size=el.value
  if(d.army==='limit'){a.limit=int(el.value,1,999999);if(a.fac){$('meter6').innerHTML=meter(a);showChecks(a)}return save()}
  if(d.army==='fac')chooseFac(a,el.value)
  if(d.army==='det'&&el.value)a.dets.push(el.value)
  mode.set?.(a,d,el)
  return redraw()
 }
 const box=el.closest('[data-row],[data-own]');if(!box||!(d.set||d.gear))return
 const r=box.dataset.own?owned[box.dataset.own]:a.rows.find(x=>x.id===+box.dataset.row)
 if(!done)dropUndo()
 if(d.set==='note'){if(!done){r.note=el.value;refresh(box,r)}return}
 if(d.gear==='#'){if(done)el.value=r.s;else{r.s=String(int(el.value,1,999));refresh(box,r)}return}
 if(d.gear){
  if(done){if(el.type==='number')el.value=r.g[d.gear]||0;return}
  const n=el.type==='checkbox'?+el.checked:int(el.value,0,999)
  if(n)r.g[d.gear]=n;else delete r.g[d.gear]
  return refresh(box,r)
 }
 if(!done)return
 mode.set?.(a,d,el,r)
 if(d.set==='s')r.s=el.value
 if(d.set==='e')r.e=el.value
 if(d.set==='to')r.to=+el.value
 if(d.set==='w'){a.rows.forEach(x=>x.w=false);r.w=el.checked}
 redraw()
}
document.addEventListener('input',edit);document.addEventListener('change',edit)

// The personal page links to one list: #army/2. The number is dropped, so that a reload keeps what is chosen later.
const wanted=/^#army\/(\d+)$/.exec(location.hash)
if(wanted){
 // Only the choice is written: units missing from the current data stay in storage until the list is edited.
 if(!unsaved&&armies.lists[wanted[1]]){const raw=JSON.parse(localStorage.getItem(armyKey));if(raw){raw.active=armies.active=+wanted[1];localStorage.setItem(armyKey,JSON.stringify(raw))}}
 history.replaceState(null,'','#army')
}
if(!unsaved&&(localStorage.getItem(armyKey)||localStorage.getItem(ownKey)))saveBrief()
