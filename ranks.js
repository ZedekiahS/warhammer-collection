// Rank-and-file games for muster.js: points are split between categories, and every unit has a model count, options and magic items.
// Used when `army` has `cats`. Lists of unit keys are shared: a number in the data points into `army.sets`.
//  army          cats: category names (0 characters … 4 mercenaries, 5 allies), size: default battle size,
//                modes: match formats {k, n, en, pts: [lowest, highest], one: most % for one unit per category, named: also for named characters,
//                       wiz: [level, points per wizard], half:1 no unit with over half of all models, same: copies per category, step: [from, per extra copy],
//                       few: fewest units other than characters, once:1 a single choice limited per 1,000 points},
//                types: {type: [name, 1 = runes, whose combination is unique]}, pool: {group: [[name, English, type, points, x]]}
//                x: o one per army, s stackable, z most, x:1 beside others of its type / x:0 alone, m points per model, u points per unit, h shield, ms master
//  faction       priest: name of the head priest an army needs, mage:1 the general must be a wizard, pool: groups of magic items, host: army lists, the normal one first
//                {k: '' or id, c: id used by options, n, d: index in faction.dets, bm:1 Battle March only, pc: per category [most %, least %] or 0,
//                 priest:1 the general must be the head priest, marks: options taken by as many characters as units,
//                 u: {unit: category}, no: {unit: notes}, ud: {unit: dynasties}, reg: units that may have detachments, me: mercenaries, al: ['faction|list'],
//                 r: [{q: category or '*', u: units, lo, hi, per: points, w: other units, wq, each:1 per other unit, gen:1 as general, mnt:1 mounted,
//                      item: carried by the general, opt: [unit, option], r: formats}], dy: [{k, n, r, types: [n, per], mt: [mounts, general, n per 1000], up}]}
//  unit.buy      p points per model, a / z fewest and most models, ld, sh may use a magic shield, pool, t notes, like: units counted together,
//                d [units, least, most] detachments, free:1 of any size, dt [least, most, 1 = times the parent, one per n models], dc usable as a detachment
//  unit.fl       C character, N named, W war machine, S swarm or war beast, K monster, D detachment only, R regimental unit
//  unit.kit      [{q: c command, e weapons, a armour, o options, m mounts, l lores, i magic items, t: title, i: options}]
//                option {n, k: English, p, m:1 per model, on:1 default, fx:1 always, x: one of those with the same tag, st: [least, most], cap: [units, per points],
//                        c lists / r formats / d dynasties it is limited to, need: item, free: lists where it is not needed, t: notes, sub: options,
//                        ld:1 leadership +1, pr:1 head priest, ar:1 a general who takes that place, lv:1 counts as the highest wizard,
//                        mg {t: types, max: points, per: items per type, by: {list: [max, per]}, dy: {dynasty: max}, cap}}
// A row keeps the model count in `s` and every choice in `g`: "o:Shield", "m:Griffon/Two Heads", items as "c:Standard bearer~War Banner".
// `e` is '' for the army itself, M for mercenaries, A for allies; `to` is the row that a detachment accompanies.
const slotOf=(a,q)=>a.dets.find(d=>d.startsWith(q+':'))?.slice(2)
const modeOf=a=>{
 const pick=A.modes.find(m=>m.k===slotOf(a,'Q'));if(pick)return pick
 return A.modes.find(m=>m.pts&&(hostOf(a).bm||limitOf(a)<=m.pts[1]))||A.modes[0]
}
const dynOf=a=>hostOf(a).dy?.find(d=>d.k===slotOf(a,'D'))
const allyKey=y=>{const [f,k]=y.split('|'),h=hostsOf(f).find(h=>h.k===k);return h&&{f,h,n:facs.get(f).n+(k?' · '+h.n:'')}}
const allyOf=a=>{const y=slotOf(a,'Y');return y?allyKey(y):undefined}
const from={'':(a,u)=>u.f===a.fac&&Object.hasOwn(hostOf(a).u,u.k),M:(a,u)=>hostOf(a).me!=null&&within(hostOf(a).me,u.k),A:(a,u)=>{const y=allyOf(a);return !!y&&u.f===y.f&&Object.hasOwn(y.h.u,u.k)}}
const sources=(a,u)=>Object.keys(from).filter(s=>from[s](a,u))
const parentOf=(a,r)=>r.to>0?a.rows.find(x=>x.id===r.to):undefined
function catOf(a,r){
 const p=parentOf(a,r);if(p&&has(units.get(r.u),'D'))return catOf(a,p)
 return r.e==='M'?4:r.e==='A'?5:hostOf(a).u[r.u]??-1
}

// What a row's options depend on: the army list, the match format and the dynasty. Collection rows show the choices of the unit's usual list.
function scene(r){
 const a=armies.lists.find(a=>a.rows.includes(r));if(a)return sceneIn(a,r)
 const u=units.get(r.u),h=hostsOf(u.f).find(h=>Object.hasOwn(h.u,u.k))
 return {c:h?.c||u.f,r:A.modes[0].k,own:true}
}
const sceneIn=(a,r)=>({a,c:r.e==='M'?units.get(r.u).f:r.e==='A'?allyOf(a)?.h.c:hostOf(a).c,r:modeOf(a).k,d:r.e?undefined:dynOf(a)?.k,child:r.to>0})
const openTo=(x,c)=>(!x.c||x.c.includes(c.c))&&(!x.r||x.r.includes(c.r))&&(!x.d||x.d.includes(c.d))
const kits=new Map(),shelves=new Map()
function kitOf(u){
 if(!kits.has(u.k)){
  const m=new Map();kits.set(u.k,m)
  ;(u.kit||[]).forEach((g,n)=>g.i.forEach(i=>{const key=g.q+':'+i.k;m.set(key,{key,q:g.q,g,at:n,i});for(const s of i.sub||[])m.set(key+'/'+s.k,{key:key+'/'+s.k,q:g.q,g,at:n,i:s,up:key})}))
 }
 return kits.get(u.k)
}
function poolOf(u){
 const gs=u.buy.pool||facs.get(u.f).pool,id=gs.join()
 if(!shelves.has(id))shelves.set(id,new Map(gs.flatMap(g=>A.pool[g]).map(i=>[i[1],i])))
 return shelves.get(id)
}
const holding=(r,en)=>Object.keys(r.g).some(k=>k.includes('~')&&k.slice(k.indexOf('~')+1).toLowerCase()===en)
const suits=(r,x,c)=>openTo(x.i,c)&&(!x.i.need||!!x.i.free?.includes(c.c)||holding(r,x.i.need))
const magical=k=>/wizard/i.test(k)
// The collection leaves out what is decided per army: generals, lores and magic items.
const shown=(u,x,c)=>!(c.child&&x.q==='c')&&!(c.own&&('li'.includes(x.q)||x.q==='c'&&has(u,'C')))
const lored=(u,xs)=>![...kitOf(u).values()].some(x=>x.q!=='l'&&magical(x.i.k))||xs.some(x=>magical(x.i.k))
function taken(r,c=scene(r)){
 const u=units.get(r.u),out=[],on=new Set()
 for(const x of kitOf(u).values()){
  const n=x.i.fx?+openTo(x.i,c):r.g[x.key]||0
  if(!n||x.up&&!on.has(x.up)||!shown(u,x,c))continue
  on.add(x.key);out.push({...x,n,lost:!suits(r,x,c)})
 }
 return lored(u,out)?out:out.filter(x=>x.q!=='l')
}
// Magic items with the option that carries them. An item whose carrier is gone stays visible until it is removed.
function carried(r,c=scene(r),xs=taken(r,c)){
 const u=units.get(r.u),pool=poolOf(u)
 return Object.entries(r.g).filter(([k])=>k.includes('~')).map(([key,n])=>{
  const at=key.indexOf('~'),h=xs.find(x=>x.key===key.slice(0,at)),i=pool.get(key.slice(at+1))
  return {key,n,i,h,lost:!h||h.lost||!allowedIn(u,h,i,c)}
 }).filter(x=>shown(u,kitOf(u).get(x.key.slice(0,x.key.indexOf('~'))),c))
}
const allowedIn=(u,h,i,c)=>h.i.mg.t.includes(i[2])&&(!h.i.mg.c||h.i.mg.c.includes(c.c))&&openTo(i[4],c)&&(!i[4].h||!!u.buy.sh)
const purse=(m,c)=>{const by=m.by?.[c.c]||[];return {max:m.dy?.[c.d]||by[0]||m.max||0,per:by[1]||m.per||0}}
const bodies=r=>int(r.s,1,999)
const optCost=(x,r)=>(x.i.p||0)*(x.i.st?x.n:x.i.m?bodies(r):1)
const itemCost=(x,r)=>{const [,,,p,o]=x.i,troop=!has(units.get(r.u),'C');return x.n*(troop&&o.u!=null?o.u:troop&&o.m!=null?o.m*bodies(r):p)}
// Half points per model are rounded up for the whole unit.
const kitCost=(r,c=scene(r))=>{const xs=taken(r,c);return Math.ceil(xs.reduce((n,x)=>n+optCost(x,r),0)+carried(r,c,xs).reduce((n,x)=>n+itemCost(x,r),0))}
const wizard=xs=>Math.max(0,...xs.map(x=>+(/level\s*(\d+)\s*wizard/i.exec(x.i.k)?.[1]||0)))

// Changing choices
const rivals=(u,x)=>x.i.x?[...kitOf(u).values()].filter(y=>y.at===x.at&&y.up===x.up&&y.i.x===x.i.x):[x]
const stands=(r,k,c)=>{const x=kitOf(units.get(r.u)).get(k);return x.i.fx?openTo(x.i,c):!!r.g[k]}
// Defaults: `all` for a new row, only empty either-or groups otherwise. With `up`, the choices that belong to one option.
function fill(r,c,all,up){
 const u=units.get(r.u)
 for(const x of kitOf(u).values()){
  if(up?x.up!==up:x.up&&!stands(r,x.up,c))continue
  if(x.i.fx||!shown(u,x,c)||!suits(r,x,c))continue
  if(x.i.st){if(all&&x.i.st[0]&&!r.g[x.key])r.g[x.key]=x.i.st[0];continue}
  if(x.i.on&&(x.i.x?!rivals(u,x).some(y=>r.g[y.key]):all))r.g[x.key]=1
 }
}
// Drop choices and items that belonged to an option which is no longer taken.
function settle(r){
 const kit=kitOf(units.get(r.u)),on=k=>{const x=kit.get(k);return !!x.i.fx||!!r.g[k]}
 for(const k of Object.keys(r.g)){const at=k.indexOf('~'),up=at<0?kit.get(k).up:k.slice(0,at);if(up&&!on(up))delete r.g[k]}
}
// Move items to the magic item group that the current army list uses.
function rehome(r,c){
 const u=units.get(r.u),kit=kitOf(u)
 for(const [k,n] of Object.entries(r.g)){
  const at=k.indexOf('~');if(at<0)continue
  const x=kit.get(k.slice(0,at));if(!x.i.fx||openTo(x.i,c))continue
  const i=poolOf(u).get(k.slice(at+1)),to=[...kit.values()].find(y=>y.i.fx&&y.i.mg&&openTo(y.i,c)&&allowedIn(u,y,i,c))
  if(to){delete r.g[k];r.g[to.key+'~'+i[1]]=n}
 }
}
function rankRead(u,r,changed){
 const out={u:u.k,s:String(int(r.s,1,999)),g:{},note:String(r.note||'').slice(0,420)},kit=kitOf(u),pool=poolOf(u)
 if(out.s!==r.s)changed?.add(u.n)
 for(const [k,v] of Object.entries(r.g||{})){const at=k.indexOf('~');if(v>0&&(at<0?kit.has(k):kit.get(k.slice(0,at))?.i.mg&&pool.has(k.slice(at+1))))out.g[k]=int(v,1,999);else changed?.add(u.n)}
 return out
}
function rankFresh(u,a){const r={u:u.k,s:String(u.buy.a),g:{},note:''};if(!a)fill(r,scene(r),true);return r}
const captains=/^c:(General$|.*Battle Standard Bearer)/
function rankPlace(a,x){
 const u=units.get(x.u),src=from[offer.to]?.(a,u)?offer.to:sources(a,u)[0]
 x.e=src;const c=sceneIn(a,x);fill(x,c,!Object.keys(x.g).length)
 const lord=kitOf(u).get('c:General')
 if(lord&&src!=='M'&&openTo(lord.i,c)&&!a.rows.some(r=>r.e===src&&r.g['c:General'])){x.g['c:General']=1;fill(x,c,true,'c:General')}
 return {M:'佣兵',A:'盟军'}[src]||''
}

// Detachments: units made for it, or units with the matching special rule beside a regimental unit.
function detachable(a,r){
 const u=units.get(r.u),c=sceneIn(a,r),h=r.e==='A'?allyOf(a)?.h:r.e?null:hostOf(a);if(!h||r.to>0)return null
 const soft=has(u,'R')||h.reg!=null&&within(h.reg,u.k),own=u.buy.d?A.sets[u.buy.d[0]]:[]
 const ks=[...own,...(soft?Object.keys(h.u).filter(k=>{const x=units.get(k).buy;return x.dc&&(!x.dc.length||x.dc.includes(c.c))}):[])]
 return ks.length?{ks,least:u.buy.d?.[1]||0,most:u.buy.d?.[2]||2}:null
}
function detSize(p,r){
 if(units.get(p.u).buy.free)return [units.get(r.u).buy.dt?.[0]||5,Infinity]
 const n=bodies(p),[lo,hi,times,every]=units.get(r.u).buy.dt||[5,0,0,0],most=hi?hi*(times?n:1):Math.floor(n/2)
 return [lo,every?Math.min(most,Math.floor(n/every)):most]
}

const rankJoins=(a,u)=>a.fac&&u.buy&&sources(a,u).length?{own:1,n:{M:'佣兵',A:'盟军'}[from[offer.to]?.(a,u)?offer.to:sources(a,u)[0]]}:null
const some=i=>{const ns=[...new Set(A.sets[i].map(k=>units.get(k).n))];return ns.slice(0,6).join('、')+(ns.length>6?'等':'')}
const pct=(n,p)=>Math.floor(n*p/100+1e-6)
// A unit or option limited to 0-X per so many points; Battle March counts these choices together instead.
const quota=(a,n,per)=>per?Math.floor(limitOf(a)/per)*n:n
function rankWarnings(a){
 const w=[],h=hostOf(a),m=modeOf(a),dy=dynOf(a),lim=limitOf(a),name=r=>units.get(r.u).n
 const rows=a.rows.map(r=>{const c=sceneIn(a,r),xs=taken(r,c);return {r,u:units.get(r.u),c,xs,items:carried(r,c,xs),cat:catOf(a,r),p:parentOf(a,r),pts:costOf(a,r)}})
 const mine=rows.filter(x=>x.r.e!=='A'),guests=rows.filter(x=>x.r.e==='A'),sum=xs=>xs.reduce((n,x)=>n+x.pts,0),rare=[]
 const at=(x,t)=>w.push(spot('open:'+x.r.id,t)),cat=(i,t)=>w.push(spot('slot:|'+(i==='*'?0:i),t)),conf=(q,t)=>w.push(spot('conf:'+q,t))
 if(total(a)>lim)conf('size',`全军超出 ${num(total(a)-lim)} 分。`)
 if(!rows.length)return w
 // Where units come from
 for(const x of rows)if(x.r.to>0){
  const ok=x.p&&detachable(a,x.p)
  if(!x.p)at(x,`${x.u.n} 所随的单位已不存在，请重新选择。`);else if(!ok?.ks.includes(x.r.u)||x.p.e!==x.r.e)at(x,`${x.u.n} 不能作为${name(x.p)}的分遣队。`)
  else{const [lo,hi]=detSize(x.p,x.r),n=bodies(x.r);if(n<lo||n>hi)at(x,`${name(x.p)}的分遣队${x.u.n} 有 ${n} 个模型，应为 ${lo}${hi===Infinity?' 个以上':hi<lo?' 个以上，但母单位人数不足':' 至 '+hi+' 个'}。`)}
 }else{
  if(!from[x.r.e]?.(a,x.u))at(x,has(x.u,'D')?`${x.u.n} 只能作为分遣队。`:x.r.e?`${x.u.n} 不在当前可用的${x.r.e==='M'?'佣兵':'盟军'}范围内。`:`${x.u.n} 不能编入「${h.n}」。`)
  const n=bodies(x.r),{a:lo,z:hi}=x.u.buy;if(n<lo||hi&&n>hi)at(x,`${x.u.n} 有 ${n} 个模型，应为 ${hi===lo?lo:hi?lo+' 至 '+hi:'至少 '+lo} 个。`)
  const d=h.ud?.[x.r.u];if(!x.r.e&&d&&!d.includes(dy?.k))at(x,`${x.u.n} 只能编入${d.map(k=>h.dy.find(y=>y.k===k)?.n||k).join('、')}。`)
  const can=detachable(a,x.r),kids=rows.filter(y=>y.p===x.r)
  if(can&&kids.length>can.most)at(x,`${x.u.n} 带了 ${kids.length} 支分遣队，上限 ${can.most} 支。`)
  if(can&&kids.length<can.least)at(x,`${x.u.n} 至少要带 ${can.least} 支分遣队，现有 ${kids.length} 支。`)
  if(x.u.buy.free)for(const k of can.ks)if(kids.length&&kids.filter(y=>y.r.u===k).length!==1)at(x,`${x.u.n} 由${can.ks.map(k=>units.get(k).n).join('和')}各 1 支组成。`)
 }
 // Shares of the points
 h.pc.forEach((p,i)=>{
  const xs=rows.filter(x=>x.cat===i),s=sum(xs)
  if(!p){if(xs.length)cat(i,`「${h.n}」不能带${A.cats[i]}。`);return}
  if(p[0]&&s>pct(lim,p[0]))cat(i,`${A.cats[i]} ${num(s)} 分，上限 ${num(pct(lim,p[0]))} 分（${p[0]}%）。`)
  if(p[1]&&s<Math.ceil(lim*p[1]/100))cat(i,`${A.cats[i]} ${num(s)} 分，至少需要 ${num(Math.ceil(lim*p[1]/100))} 分（${p[1]}%）。`)
 })
 // General, battle standard and the number of units
 const lords=xs=>xs.filter(x=>x.xs.some(y=>y.key==='c:General')),led=lords(mine),gen=led[0]
 const ld=x=>(x.u.buy.ld||0)+(x.xs.some(y=>y.i.ld)?1:0),may=x=>{const o=kitOf(x.u).get('c:General');return !x.r.to&&!!o&&openTo(o.i,x.c)}
 if(!led.length){const x=mine.find(x=>x.r.e===''&&may(x));if(x)at(x,'还没有指定主将。');else cat(0,'还没有指定主将。')}
 if(led.length>1)at(led[1],`只能有 1 名主将，现有 ${led.length} 名。`)
 if(led.length===1){const top=Math.max(...mine.filter(x=>x.r.e===''&&may(x)).map(ld));if(ld(gen)&&ld(gen)<top)at(gen,`主将必须是领导力最高的角色：${gen.u.n} 为 ${ld(gen)}，军中最高为 ${top}。`)}
 const flags=mine.filter(x=>x.xs.some(y=>y.q==='c'&&y.i.k.includes('Battle Standard Bearer')))
 if(flags.length>1)at(flags[1],`只能有 1 名军旗手，现有 ${flags.length} 名。`)
 const few=m.few||3,solid=rows.filter(x=>!x.r.to&&!has(x.u,'C')&&!has(x.u,'S')&&(m.few||!has(x.u,'W'))).length
 if(solid<few)cat(1,`至少需要 ${few} 支非角色单位，不计虫群、战兽${m.few?'':'和战争机器'}，现有 ${solid} 支。`)
 for(const en of new Set(rows.filter(x=>has(x.u,'N')).map(x=>x.u.en))){const xs=rows.filter(x=>x.u.en===en);if(xs.length>1)at(xs[1],`${xs[0].u.n} 是具名角色，只能带 1 名。`)}
 if(h.bm&&!m.pts)conf('slot-Q',`「${h.n}」只用于${A.modes.find(x=>x.pts).n}。`)
 if(m.pts&&(lim<m.pts[0]||lim>m.pts[1]))conf('size',`${m.n}使用 ${m.pts.join(' 至 ')} 分的军队。`)
 // Limits printed in the army list
 const those=(q,i)=>mine.filter(x=>within(i,x.r.u)&&(q==='*'?x.cat>=0&&x.cat<4:x.cat===q))
 for(const l of [...h.r,...(dy?.r||[])]){
  if(l.r&&!l.r.includes(m.k))continue
  const xs=those(l.q,l.u),n=xs.length,lo=quota(a,l.lo||0,l.per),hi=l.hi==null?Infinity:quota(a,l.hi,l.per),loose=m.once&&l.per,here=l.q==='*'?'':A.cats[l.q]+'中'
  const less=()=>n<lo&&cat(l.q,`${here}至少需要 ${lo} 支：${some(l.u)}，现有 ${n} 支。`),more=()=>n>hi&&!loose&&at(xs.at(-1),`${here}${some(l.u)} 最多 ${hi} 支${l.per?`（每 ${num(l.per)} 分 ${l.hi} 支）`:''}，现有 ${n} 支。`)
  if(l.per&&l.hi)rare.push(...xs)
  if(l.w==null||l.gen){less();more()}
  if(l.gen&&n&&!led.some(x=>within(l.w,x.r.u)))at(xs[0],`${here}带${some(l.u)}时，主将必须是${some(l.w)}。`)
  else if(l.gen&&n&&l.opt&&gen?.r.u===l.opt[0]&&!gen.xs.some(y=>y.key===l.opt[1]))at(gen,`${here}带${some(l.u)}时，主将${gen.u.n} 需要选择「${kitOf(gen.u).get(l.opt[1]).i.n}」。`)
  if(l.w!=null&&!l.gen){
   const c=those(l.wq,l.w).length
   if(l.each&&l.hi){if(n>c*hi)at(xs.at(-1),`${here}每有 1 支${some(l.w)}，最多带 ${hi} 支${some(l.u)}。现有 ${n} 支，上限 ${c*hi} 支。`)}
   else if(l.each){less();if(n>c+lo)at(xs.at(-1),`${here}${some(l.u)} 除 ${lo} 支外，每有 1 支${some(l.w)}才能多带 1 支。现有 ${n} 支，上限 ${c+lo} 支。`)}
   else{if(n&&!c)at(xs[0],`${here}带${some(l.u)}时，军中必须有${some(l.w)}。`);more()}
  }
  if(l.opt&&!l.gen)for(const x of xs)if(x.r.u===l.opt[0]&&!x.xs.some(y=>y.key===l.opt[1]))at(x,`${x.u.n} 必须选择「${kitOf(x.u).get(l.opt[1]).i.n}」。`)
  if(l.mnt)for(const x of xs)if(!x.xs.some(y=>y.q==='m'&&!/^on foot/i.test(y.i.k)))at(x,`${x.u.n} 必须骑乘坐骑。`)
  if(l.item&&n&&!led.some(x=>x.items.some(y=>y.i[1].replace(/ /g,'-').toLowerCase()===l.item))){const i=Object.values(A.pool).flat().find(y=>y[1].replace(/ /g,'-').toLowerCase()===l.item);at(xs[0],`${here}带${some(l.u)}时，主将必须有「${i?.[0]||l.item}」。`)}
 }
 if(dy){
  const line=mine.filter(x=>x.cat>0&&!x.r.to),floor=m.once?1:0
  if(dy.types){const n=line.filter(x=>has(x.u,'K')).length,max=Math.max(floor,quota(a,...dy.types));if(n>max)at(line.findLast(x=>has(x.u,'K')),`${dy.n}最多带 ${max} 支怪物类单位（怪物步兵、怪物骑兵、怪物生物、巨兽），现有 ${n} 支。`)}
  if(dy.mt){
   const [ms,g,n]=dy.mt,ride=x=>x.xs.some(y=>y.q==='m'&&ms.includes(y.i.k)),what=[...new Set(mine.flatMap(x=>[...kitOf(x.u).values()]).filter(y=>y.q==='m'&&ms.includes(y.i.k)).map(y=>y.i.n))].join('或')||ms.join('、'),need=quota(a,n,1000),got=mine.filter(x=>has(x.u,'C')&&x!==gen&&ride(x)).length
   if(g&&gen&&!ride(gen))at(gen,`${dy.n}的主将必须骑乘${what}。`)
   if(got<need)cat(0,`${dy.n}除主将外至少需要 ${need} 名角色骑乘${what}，现有 ${got} 名。`)
  }
  for(const [k,n,max,per,small] of dy.up||[]){
   const xs=line.filter(x=>x.xs.some(y=>y.key===k)),most=Math.max(per&&floor,quota(a,max,per));if(!xs.length)continue
   if(xs.length>most)at(xs.at(-1),`「${n}」最多 ${most} 支单位选择，现有 ${xs.length} 支。`)
   if(small)for(const x of xs)if(bodies(x.r)>Math.max(0,...line.filter(y=>y.r.u===x.r.u&&!xs.includes(y)).map(y=>bodies(y.r))))at(x,`选择「${n}」的${x.u.n} 不能是同类单位中人数最多的一支。`)
  }
 }
 // Options and magic items
 const caps=new Map(),used=new Map(),sets=new Map(),cap=(k,t,l,x)=>{const c=caps.get(k)||{t,l,xs:[]};c.xs.push(x);caps.set(k,c)}
 for(const x of rows){
  const {r,u,xs,items,c}=x,tags=new Map()
  for(const y of xs){
   if(y.lost)at(x,`${u.n} 的「${y.i.n}」在当前军表或赛制中不可用${y.i.need?'，或缺少所需的「'+([...poolOf(u).values()].find(i=>i[1].toLowerCase()===y.i.need)?.[0]||y.i.need)+'」':''}。`)
   if(y.i.x){const t=[y.at,y.i.x,y.up].join('|');tags.set(t,[...(tags.get(t)||[]),y])}
   if(y.i.st){const [lo,hi]=y.i.st;if(y.n<lo||hi&&y.n>hi)at(x,`${u.n} 的「${y.i.n}」选了 ${y.n} 个，${hi&&y.n>hi?'最多 '+hi:'至少 '+lo} 个。`)}
   if(y.i.cap)cap(r.e+r.u+y.key,`${u.n}的「${y.i.n}」`,y.i.cap,x)
  }
  for(const ys of tags.values())if(ys.length>1)at(x,`${u.n} 的${ys[0].g.t}只能选 1 项：${ys.map(y=>y.i.n).join('、')}。`)
  for(const y of items)if(y.lost)at(x,`${u.n} 不能携带「${y.i[0]}」。`)
  for(const hold of new Set(items.map(y=>y.h).filter(Boolean))){
   const its=items.filter(y=>y.h===hold),{max,per}=purse(hold.i.mg,c),pts=its.reduce((n,y)=>n+itemCost(y,r),0)
   if(max&&pts>max)at(x,`${u.n} 的${hold.q==='i'?hold.i.n:'「'+hold.i.n+'」'}用了 ${pts} 分魔法物品，上限 ${max} 分。`)
   if(hold.i.mg.cap)cap(r.e+r.u+hold.key+'~',`携带魔法旗帜的${u.n}`,hold.i.mg.cap,x)
   for(const t of new Set(its.map(y=>y.i[2]))){
    const ts=its.filter(y=>y.i[2]===t),n=ts.reduce((s,y)=>s+y.n,0),[tn,rune]=A.types[t]
    if(rune){
     if(n>(per||1))at(x,`${u.n} 的${tn}有 ${n} 个，最多 ${per||1} 个。`)
     if(ts.filter(y=>y.i[4].ms).length>1)at(x,`${u.n} 的${tn}只能有 1 个大师符文。`)
     if(ts.length>1&&ts.some(y=>y.i[4].x===0))at(x,`${u.n} 的「${ts.find(y=>y.i[4].x===0).i[0]}」不能与其他${tn}同用。`)
     const id=t+'|'+ts.map(y=>y.i[1]+'×'+y.n).sort().join();sets.set(id,[...(sets.get(id)||[]),{x,tn,ts}])
    }else{
     const strict=ts.filter(y=>y.i[4].x!==1||t==='chaotic-trait'),k=strict.filter(y=>per||!y.i[4].s).reduce((s,y)=>s+y.n,0)
     if(k>(per||1))at(x,`${u.n} 的${tn}有 ${k} 件，最多 ${per||1} 件。`)
    }
   }
  }
  for(const y of items){
   const most=y.i[4].z||(y.i[4].s?Infinity:1);if(y.n>most)at(x,`${u.n} 的「${y.i[0]}」最多 ${most} 件，现有 ${y.n} 件。`)
   if(y.i[4].o)used.set(y.i[1],[...(used.get(y.i[1])||[]),{x,y}])
  }
 }
 for(const ys of used.values())if(ys.length>1)at(ys.at(-1).x,`「${ys[0].y.i[0]}」全军只能有 1 件：${ys.map(z=>z.x.u.n).join('、')}。`)
 for(const zs of sets.values())if(zs.length>1)at(zs.at(-1).x,`全军不能有两组相同的${zs[0].tn}（${zs[0].ts.map(y=>y.i[0]).join('、')}）：${zs.map(z=>z.x.u.n).join('、')}。`)
 for(const {t,l:[n,per],xs} of caps.values()){if(per&&m.once){rare.push(...xs);continue}const max=quota(a,n,per);if(xs.length>max)at(xs.at(-1),`${t}最多 ${max} 支单位可选${per?`（每 ${num(per)} 分 ${n} 支）`:''}，现有 ${xs.length} 支。`)}
 if(m.once&&rare.length>1)at(rare.at(-1),`${m.n}中，「每 1,000 分 0-X」的单位和选项合计只能有 1 项，现有 ${rare.length} 项：${[...new Set(rare.map(x=>x.u.n))].join('、')}。`)
 // Match format
 if(m.one)for(const x of mine)if(!x.r.to&&x.cat>=0&&x.cat<5&&(m.named||!has(x.u,'N'))){
  const s=x.pts+sum(rows.filter(y=>y.p===x.r&&has(y.u,'D'))),max=pct(lim,m.one[x.cat]);if(s>max)at(x,`${x.u.n} 为 ${num(s)} 分，${m.n}中单个${A.cats[x.cat]}单位上限为 ${num(max)} 分（${m.one[x.cat]}%）。`)}
 for(const [lv,per] of m.wiz||[]){const n=mine.filter(x=>!has(x.u,'N')&&wizard(x.xs)===lv).length,max=Math.floor(lim/per);if(n>max)at(mine.findLast(x=>!has(x.u,'N')&&wizard(x.xs)===lv),`${m.n}中 ${lv} 级法师最多 ${max} 名（每 ${num(per)} 分 1 名），现有 ${n} 名。`)}
 if(m.half){const all=rows.reduce((n,x)=>n+bodies(x.r),0);for(const x of rows)if(bodies(x.r)>all/2)at(x,`${x.u.n} 有 ${bodies(x.r)} 个模型，${m.n}中单个单位不能超过全军模型数的一半（全军 ${all} 个）。`)}
 if(m.same){
  const more=Math.max(0,Math.floor((lim-m.step[0])/m.step[1])),alike=(x,y)=>x.cat===y.cat&&(x.r.u===y.r.u||y.u.buy.like!=null&&within(y.u.buy.like,x.r.u))
  for(const x of mine)if(!x.r.to&&x.cat>=0&&x.cat<5&&![...h.r,...(dy?.r||[])].some(l=>l.q===x.cat&&(l.hi||l.lo)&&within(l.u,x.r.u))){
   const n=mine.filter(y=>!y.r.to&&alike(x,y)).length,max=m.same[x.cat]+more;if(n>max)at(mine.findLast(y=>!y.r.to&&alike(x,y)),`${x.u.n} 有 ${n} 支，${m.n}中同一${A.cats[x.cat]}单位最多 ${max} 支。`)}
 }
 special(a,mine,gen,w)
 if(guests.length)contingent(a,guests,lords(guests),w,x=>may(x)?ld(x):0)
 return w
}
// Rules of single factions, switched on by the data: a head priest among the wizards, a general who casts spells, marks shared evenly.
function special(a,mine,gen,w){
 const h=hostOf(a),f=facs.get(a.fac),role=(x,k)=>x.xs.some(y=>y.i[k])
 if(f.priest){
  const arch=!!gen&&role(gen,'ar'),level=x=>x.u.buy.lv||(role(x,'lv')?6:wizard(x.xs)),able=mine.filter(x=>[...kitOf(x.u).values()].some(y=>y.i.pr&&openTo(y.i,x.c))),chosen=mine.filter(x=>role(x,'pr'))
  const to=(x,t)=>w.push(x?spot('open:'+x.r.id,t):spot('slot:|0',t))
  if(arch){if(chosen.length)to(chosen[0],`主将已兼任，不能再指定${f.priest}。`)}
  else if(chosen.length!==1)to(chosen[1]||able[0],chosen.length?`只能有 1 名${f.priest}，现有 ${chosen.length} 名。`:`还没有指定${f.priest}。`)
  else if(level(chosen[0])<Math.max(...able.map(level)))to(chosen[0],`${f.priest}必须由法师等级最高的祭司担任，${chosen[0].u.n} 不符合。`)
  if(h.priest&&gen&&!arch&&!chosen.includes(gen))to(gen,`「${h.n}」的主将必须是${f.priest}。`)
 }
 if(f.mage&&gen&&!wizard(gen.xs))w.push(spot('open:'+gen.r.id,`主将必须是法师，${gen.u.n} 没有法师等级。`))
 for(const k of h.marks||[]){
  const n=f=>mine.filter(x=>f(x.cat)).reduce((s,x)=>s+x.xs.filter(y=>y.i.k===k).length,0),c=n(i=>i===0),t=n(i=>i>0&&i<4)
  if(c!==t)w.push(`带「${mine.flatMap(x=>x.xs).find(y=>y.i.k===k).i.n}」的角色和单位数量必须相同，现有 ${c} 和 ${t}。`)
 }
}
// An allied contingent is a small army of its own: there must be a points total within the allowance that satisfies its percentages.
// `ld` gives the Leadership of a character who may be the general.
function contingent(a,rows,lords,w,ld){
 const y=allyOf(a),say=t=>w.push(spot('slot:|5',t));if(!y)return
 const inner=x=>x.p&&has(x.u,'D')?y.h.u[x.p.u]:y.h.u[x.r.u],sums=y.h.pc.map((p,i)=>rows.filter(x=>inner(x)===i).reduce((n,x)=>n+x.pts,0)),all=rows.reduce((n,x)=>n+x.pts,0),room=hostOf(a).pc[5]?pct(limitOf(a),hostOf(a).pc[5][0]):all
 if(lords.length!==1)say(lords.length?`盟军只能有 1 名主将，现有 ${lords.length} 名。`:'盟军还没有指定主将。')
 else{
  const [gen]=lords,top=Math.max(...rows.map(ld)),at=t=>w.push(spot('open:'+gen.r.id,t))
  if(ld(gen)&&ld(gen)<top)at(`盟军的主将必须是其中领导力最高的角色：${gen.u.n} 为 ${ld(gen)}，最高为 ${top}。`)
  for(const l of y.h.r)if(l.gen&&!l.r&&!within(l.w,gen.r.u)&&rows.some(x=>within(l.u,x.r.u)&&(l.q==='*'||inner(x)===l.q)))at(`盟军的${l.q==='*'?'':A.cats[l.q]+'中'}带${some(l.u)}时，盟军主将必须是${some(l.w)}。`)
 }
 if(!rows.some(x=>!has(x.u,'C')))say('盟军至少需要 1 支非角色单位。')
 let least=all;y.h.pc.forEach((p,i)=>{if(!p||!p[0])return;if(sums[i]>pct(room,p[0]))say(`盟军的${A.cats[i]} ${num(sums[i])} 分，最多为盟军分数的 ${p[0]}%。`);least=Math.max(least,Math.ceil(sums[i]*100/p[0]))})
 y.h.pc.forEach((p,i)=>{if(p&&p[1]&&sums[i]<Math.ceil(least*p[1]/100))say(`盟军的${A.cats[i]} ${num(sums[i])} 分，至少为盟军分数的 ${p[1]}%（按 ${num(least)} 分计需 ${num(Math.ceil(least*p[1]/100))} 分）。`)})
 for(const l of y.h.r)if(l.hi&&!l.per&&l.w==null&&!l.r){const n=rows.filter(x=>within(l.u,x.r.u)&&(l.q==='*'||inner(x)===l.q)).length;if(n>l.hi)say(`盟军的${some(l.u)} 最多 ${l.hi} 支，现有 ${n} 支。`)}
}

// Army page
function rankMeter(a){
 const sum=total(a),max=limitOf(a),left=max-sum
 return `<div class="meter6"><div><strong>${num(sum)}</strong> / ${num(max)} 分</div><span class="${left<0?'warn6':''}">${a.rows.length} 支单位　·　${a.rows.reduce((n,r)=>n+bodies(r),0)} 个模型　·　${left<0?'超出 '+num(-left):'剩余 '+num(left)} 分</span><div class="track6"><i style="width:${Math.min(100,100*sum/max)}%"></i></div></div>`
}
function formatText(a){
 const m=modeOf(a),t=[],lim=limitOf(a),group=(xs,f)=>[...new Set(xs)].map(v=>`${xs.map((x,i)=>x===v?A.cats[i]:'').filter(Boolean).join('、')} ${f(v)}`).join('，')
 if(m.pts)t.push(`使用 ${m.pts.join(' 至 ')} 分的军队`,`至少 ${m.few} 支非角色单位，不计虫群和战兽`)
 if(m.one)t.push(`单个单位的分数上限：${group(m.one,v=>v+'%（'+num(pct(lim,v))+' 分）')}${m.named?'':'，不计具名角色'}`)
 if(m.wiz)t.push(m.wiz.map(([l,p])=>`${l} 级法师每 ${num(p)} 分 1 名`).join('，'))
 if(m.half)t.push('单个单位不超过全军模型数的一半')
 if(m.same){const more=Math.max(0,Math.floor((lim-m.step[0])/m.step[1]));t.push(`同名单位上限：${group(m.same,v=>v+more+' 支')}，军表另有数量限制的除外`)}
 if(m.once)t.push('「每 1,000 分 0-X」的单位和选项合计只能选 1 项')
 return t.length?`${m.n}：${t.join('；')}。`:`${m.n}：按军表的百分比和数量限制组建，至少 3 支非角色单位，不计虫群、战兽和战争机器。`
}
const rankSlots=a=>{
 const h=hostOf(a),hs=hostsOf(a.fac),auto=modeOf({...a,dets:a.dets.filter(d=>d[0]!=='Q')}),now=q=>slotOf(a,q)?q+':'+slotOf(a,q):''
 return [...(hs.length>1?[{q:'A',t:'军表',now:h.k?'A:'+h.k:'',opts:hs.map(o=>[o.k?'A:'+o.k:'',o.n+(o.bm?'（战役行军）':'')])}]:[]),
  {q:'Q',t:'赛制',now:now('Q'),opts:[['',`自动（${auto.n}）`],...A.modes.map(m=>['Q:'+m.k,m.n])]},
  ...(h.dy?[{q:'D',t:'王朝',now:now('D'),opts:[['','不选择'],...h.dy.map(d=>['D:'+d.k,d.n])]}]:[]),
  ...(h.al?.length?[{q:'Y',t:'盟军',now:now('Y'),opts:[['','不带盟军'],...h.al.filter(allyKey).map(y=>['Y:'+y,allyKey(y).n])]}]:[])]
}
const rankPicker=a=>{const h=hostOf(a);return `<p class="hint6">${esc(formatText(a))}</p>${h.k&&h.d>=0?`<p class="hint6"><a href="#f/${a.fac}/det/${h.d}">查看「${esc(h.n)}」的规则</a></p>`:''}`}
function rankHint(a){
 const h=hostOf(a),leg=[...new Set([...(h.leg?[h.n]:[]),...(allyOf(a)?.h.leg?[allyOf(a).n]:[])])]
 return (leg.length?`<p class="hint6">「${esc(leg.join('」「'))}」由玩家社区编写，并非官方军表。</p>`:'')
 +'<p class="hint6">自动检查分数和各类别比例、军表的数量限制、主将、军旗手、分遣队、选项和魔法物品，以及所选赛制的限制。单位编辑栏中以文字列出的备注，以及盟军内「每 1,000 分」的限额，请自行核对。</p>'
}
// How many of a unit are taken and allowed. Limits may be shared by several units; the tightest one counts.
function quotaFor(a,u,cat){
 const h=hostOf(a),m=modeOf(a),mine=a.rows.filter(r=>r.e!=='A'&&!(r.to>0)).map(r=>({r,cat:catOf(a,r)})),same=mine.filter(x=>x.r.u===u.k),out=[]
 const those=(q,i)=>mine.filter(x=>within(i,x.r.u)&&(q==='*'?x.cat>=0&&x.cat<4:x.cat===q)).length
 for(const l of [...h.r,...(dynOf(a)?.r||[])]){
  if(l.r&&!l.r.includes(m.k)||!within(l.u,u.k)||!(l.q==='*'?cat<4:l.q===cat))continue
  const c=l.w!=null&&!l.gen?those(l.wq,l.w):1,hi=l.hi==null?Infinity:m.once&&l.per?1:quota(a,l.hi,l.per)
  out.push([those(l.q,l.u),l.w==null||l.gen?hi:l.each?l.hi?c*hi:c+quota(a,l.lo||0,l.per):c?hi:0])
 }
 if(has(u,'N'))out.push([a.rows.filter(r=>units.get(r.u).en===u.en).length,1])
 if(m.same&&!out.length){const like=x=>x.r.u===u.k||units.get(x.r.u).buy.like!=null&&within(units.get(x.r.u).buy.like,u.k);out.push([mine.filter(x=>x.cat===cat&&like(x)).length,m.same[cat]+Math.max(0,Math.floor((limitOf(a)-m.step[0])/m.step[1]))])}
 const [have,max]=out.sort((x,y)=>x[1]-x[0]-(y[1]-y[0]))[0]||[same.length,Infinity]
 return max===Infinity?{have:same.length}:{have,max}
}
// The smallest unit with what it comes with
function startCost(a,u,e){const r={...rankFresh(u,a),e,to:0},c=sceneIn(a,r);fill(r,c,true);return Math.ceil(u.buy.p*bodies(r))+kitCost(r,c)}
// Categories with their share of the points. Mercenaries and allies are categories of their own.
function rankBoard(a){
 const h=hostOf(a),y=allyOf(a),lim=limitOf(a),dy=dynOf(a),top=a.rows.filter(r=>!parentOf(a,r))
 const rows=i=>top.filter(r=>catOf(a,r)===i).map(r=>armyRow(a,r,attached(a,r).map(x=>armyRow(a,x)).join('')))
 const part=(t,i)=>{
  const p=h.pc[i],all=a.rows.filter(r=>catOf(a,r)===i),s=total(a,all),max=p?.[0]?pct(lim,p[0]):0,min=p?.[1]?Math.ceil(lim*p[1]/100):0,e=['','','','','M','A'][i],open=p&&(i<4||(i===4?h.me!=null:!!h.al?.length))
  if(!open&&!all.length)return []
  const us=!open||i===5&&!y?undefined:G.units.filter(u=>u.buy&&from[e](a,u)&&(e||h.u[u.k]===i)&&!(!e&&dy&&h.ud?.[u.k]&&!h.ud[u.k].includes(dy.k)))
  return [{id:String(i),to:e,t:i===5&&y?'盟军：'+y.n:t,lim:`${num(s)}${max?' / '+num(max):''} 分${min?`　至少 ${num(min)}`:''}`,bad:!open||max&&s>max||s<min,conf:open&&i===5&&!y?'slot-Y':'',rows:rows(i),
   units:us?.sort((x,z)=>i===5?y.h.u[x.k]-y.h.u[z.k]:0).map(u=>offered(a,u,{pts:startCost(a,u,e)+' 分',...(i===5?{sub:u.en+'　·　'+A.cats[y.h.u[u.k]]}:quotaFor(a,u,i))}))}]
 }
 const lost=rows(-1)
 return [{id:'',t:h.n,place:1,parts:[...A.cats.flatMap(part),...(lost.length?[{id:'?',t:'不在当前军表',bad:1,rows:lost}]:[])]}]
}
const optText=x=>x.i.n+(x.n>1?' ×'+x.n:'')
const kitText=(r,c=scene(r))=>{const xs=taken(r,c);return [...xs.filter(x=>x.q!=='i'&&!/^on foot/i.test(x.i.k)).map(optText),...carried(r,c,xs).map(x=>x.i[0]+(x.n>1?' ×'+x.n:''))].join('、')}
const rankInfo=(a,r)=>[r.to>0?'分遣队':'',{M:'佣兵',A:'盟军'}[r.e]||'',has(units.get(r.u),'C')&&bodies(r)===1?'':bodies(r)+' 个模型',kitText(r),r.note]
function rankFields(a,r){
 const u=units.get(r.u),can=detachable(a,r),hosts_=u.buy.dc||has(u,'D')?a.rows.filter(x=>x!==r&&x.e===r.e&&detachable(a,x)?.ks.includes(u.k)):[]
 return (hosts_.length||r.to>0?field('编成',`<select data-set="to">${has(u,'D')?'':opt(0,'独立单位',r.to)}${r.to>0&&!hosts_.some(x=>x.id===r.to)?opt(r.to,'原单位已移除',r.to):''}${hosts_.map(x=>opt(x.id,`${units.get(x.u).n}的分遣队`+(hosts_.filter(y=>y.u===x.u).length>1?`（${bodies(x)} 人）`:''),r.to)).join('')}</select>`):'')
 +(can&&attached(a,r).length<can.most?field('分遣队',`<select data-set="attach">${opt('',`添加（${attached(a,r).length}/${can.most}）`,'')}${can.ks.map(k=>opt(k,units.get(k).n,'')).join('')}</select>`):'')
}
let lawMap
const lawOf=en=>{lawMap??=new Map(G.rules.map(x=>[norm(x.en),x]));return lawMap.get(norm(en.split(/[#{]/)[0].trim()))}
const rankNotes=(a,r)=>[...(units.get(r.u).buy.t||[]),...((r.e==='A'?allyOf(a)?.h:hostOf(a))?.no[r.u]||[])].map(t=>`<p class="hint6">${esc(t)}</p>`).join('')
 +carried(r).map(x=>({x,l:lawOf(x.i[1])})).filter(z=>z.l).map(({x,l})=>`<div class="ruletext note6"><b>${esc(x.i[0])}</b>${text(l.t)}</div>`).join('')
const rankCount=r=>{const {a,z}=units.get(r.u).buy;return a===1&&z===1?'':field('人数',`<input type="number" min="1" max="999" data-gear="#" value="${bodies(r)}">`)}

// Editor: either-or groups are menus, everything else is ticked or counted.
const fee=(x,r)=>x.p?` · ${x.p>0?'+':''}${x.p} 分${x.st?'/个':x.m&&!(units.get(r.u).buy.a===1&&units.get(r.u).buy.z===1)?'/模型':''}`:''
const noted=i=>i.t?`<small>${esc(i.t.join('；'))}</small>`:''
function kitEditor(r){
 const u=units.get(r.u),c=scene(r),xs=taken(r,c),on=new Set(xs.map(x=>x.key)),kit=[...kitOf(u).values()].filter(x=>shown(u,x,c)&&x.q!=='i'),lore=lored(u,xs)
 const vis=x=>!x.i.fx&&(suits(r,x,c)||r.g[x.key])&&(x.q!=='l'||lore)
 const list=up=>{
  const seen=new Set(),menus=[],ticks=[]
  for(const x of kit){
   // Choices of a fixed option stand on their own: indented, they would seem to belong to the line above.
   if(x.i.fx&&x.up===up&&on.has(x.key)&&!x.i.mg){const l=list(x.key);menus.push(...l.menus);ticks.push(...l.ticks)}
   if(x.up!==up||!vis(x)||seen.has(x.key))continue
   const rs=rivals(u,x).filter(vis);rs.forEach(y=>seen.add(y.key))
   if(x.i.x&&(rs.length>1||x.i.on)){
    const now=rs.find(y=>r.g[y.key]),must=rs.some(y=>y.i.on)
    if(rs.length>1||!now)menus.push(field(x.up?kitOf(u).get(x.up).i.n:x.g.t,`<select data-set="one" data-from="${esc(x.key)}">${must&&now?'':opt('','不选择',now?.key||'')}${rs.map(y=>opt(y.key,y.i.n+fee(y.i,r)+(suits(r,y,c)?'':'（不可用）'),now?.key||'')).join('')}</select>`)+rs.filter(y=>r.g[y.key]&&y.i.t).map(y=>`<p class="hint6 full6">${esc(y.i.n)}：${esc(y.i.t.join('；'))}</p>`).join(''))
    else menus.push(field(x.g.t,`<span class="only6">${esc(now.i.n)}</span>`))
    for(const y of rs)if(on.has(y.key))ticks.push(nest(y))
   }else{
    const n=r.g[x.key]||0,most=x.i.st?.[1]||999
    ticks.push(`<div class="opt6">${x.i.st?`<input type="number" min="0" max="${most}" data-gear="${esc(x.key)}" value="${n}" aria-label="${esc(x.i.n)}数量">`:`<input type="checkbox" data-set="flip" data-key="${esc(x.key)}" ${n?'checked':''} aria-label="${esc(x.i.n)}">`}<div>${esc(x.i.n)}${suits(r,x,c)?'':'（不可用）'}${noted(x.i)}</div><b>${fee(x.i,r).slice(3)}</b></div>`+(on.has(x.key)?nest(x):''))
   }
  }
  return {menus,ticks}
 }
 const nest=x=>{const l=list(x.key),m=x.i.mg?shelf(r,x,c):'',b=(l.menus.length?`<div class="tools6">${l.menus.join('')}</div>`:'')+l.ticks.join('')+m;return b?`<div class="sub6">${b}</div>`:''}
 const {menus,ticks}=list(),lost=[...xs.filter(x=>x.lost),...carried(r,c,xs).filter(x=>x.lost)]
 return (menus.length?`<div class="tools6">${menus.join('')}</div>`:'')+ticks.join('')+xs.filter(x=>x.q==='i').map(x=>shelf(r,x,c)).join('')
 +(xs.some(x=>x.i.fx&&x.q!=='i')?`<p class="hint6">固定包含：${esc(xs.filter(x=>x.i.fx&&x.q!=='i').map(x=>x.i.n+fee(x.i,r)).join('、'))}</p>`:'')
 +(lost.length&&!c.own?`<div class="tools6">${act('unkit:'+r.id,`移除不可用的选项（${lost.length}）`,'close')}</div>`:'')
}
const openShelves=new Set()
function shelf(r,h,c){
 const u=units.get(r.u),all=[...poolOf(u).values()].filter(i=>allowedIn(u,h,i,c)),{max,per}=purse(h.i.mg,c);if(!all.length)return ''
 const id=i=>h.key+'~'+i[1],pts=i=>{const [,,,p,o]=i,troop=!has(u,'C');return troop&&o.u!=null?`${o.u} 分`:troop&&o.m!=null?`${o.m} 分/模型`:`${p} 分`}
 const menus=[],lists=[]
 for(const t of h.i.mg.t.filter((t,i,ts)=>ts.indexOf(t)===i)){
  const xs=all.filter(i=>i[2]===t);if(!xs.length)continue
  const free=i=>A.types[t][1]||per||i[4].s||i[4].x===1,one=xs.filter(i=>!free(i)),many=xs.filter(free),now=one.find(i=>r.g[id(i)]),key=r.id+'|'+h.key+'|'+t
  if(one.length)menus.push(field(A.types[t][0],`<select data-set="item" data-hold="${esc(h.key)}" data-type="${t}">${opt('','不选择',now?.[1]||'')}${one.map(i=>opt(i[1],i[0]+' · '+pts(i),now?.[1]||'')).join('')}</select>`))
  if(many.length)lists.push(`<details class="bundle6" data-shelf="${esc(key)}" ${openShelves.has(key)||many.some(i=>r.g[id(i)])?'open':''}><summary>${esc(A.types[t][0])}${one.length?' · 可与其他同用':''} <small>　·　${many.length} 种${per||A.types[t][1]?'，最多 '+(per||1)+' 个':''}</small></summary>${many.map(i=>{const n=r.g[id(i)]||0,most=i[4].z||(i[4].s?999:1)
   return `<div class="opt6">${most>1?`<input type="number" min="0" max="${most}" data-gear="${esc(id(i))}" value="${n}" aria-label="${esc(i[0])}数量">`:`<input type="checkbox" data-set="flip" data-key="${esc(id(i))}" ${n?'checked':''} aria-label="${esc(i[0])}">`}<div>${esc(i[0])}${noted(i[4])}</div><b>${pts(i)}</b></div>`}).join('')}</details>`)
 }
 return `<div class="shelf6"><h4>${esc(h.q==='i'?h.i.n:h.i.n+' · 魔法物品')} <small data-purse="${esc(h.key)}">${purseText(r,h,c)}</small></h4>${h.q==='i'?noted(h.i):''}${menus.length?`<div class="tools6">${menus.join('')}</div>`:''}${lists.join('')}</div>`
}
const purseText=(r,h,c)=>{const n=carried(r,c).filter(x=>x.h?.key===h.key).reduce((s,x)=>s+itemCost(x,r),0),{max}=purse(h.i.mg,c);return max?`${n} / ${max} 分`:`${n} 分`}
function rankRefresh(box,r){const c=scene(r),xs=taken(r,c);box.querySelectorAll('[data-purse]').forEach(n=>{const h=xs.find(x=>x.key===n.dataset.purse);if(h)n.textContent=purseText(r,h,c)})}

function rankTidy(a){
 const h=hostOf(a);a.dets=a.dets.filter(d=>d[0]==='A'?d==='A:'+h.k:d[0]==='D'?h.dy?.some(y=>'D:'+y.k===d):d[0]==='Y'?h.al?.some(y=>'Y:'+y===d):true)
}
function rankSet(a,d,el,r){
 if(d.army==='slot'){
  a.dets=a.dets.filter(x=>x[0]!==d.slot);if(el.value)a.dets.push(el.value);rankTidy(a)
  for(const x of a.rows){const c=sceneIn(a,x);rehome(x,c);fill(x,c)}
 }
 if(!r)return
 const u=units.get(r.u),c=scene(r)
 const claim=k=>{if(!captains.test(k)||c.own)return;for(const x of a.rows)if(x!==r&&(x.e==='A')===(r.e==='A'))for(const y of Object.keys(x.g))if(k==='c:General'?y===k:captains.test(y)&&y!=='c:General'){delete x.g[y];settle(x)}}
 if(d.set==='one'){for(const y of rivals(u,kitOf(u).get(d.from)))delete r.g[y.key];if(el.value){claim(el.value);r.g[el.value]=1;fill(r,c,true,el.value)}settle(r)}
 if(d.set==='flip'){if(el.checked){claim(d.key);r.g[d.key]=1;fill(r,c,true,d.key)}else delete r.g[d.key];settle(r)}
 if(d.set==='item'){for(const x of carried(r,c))if(x.key.startsWith(d.hold+'~')&&x.i[2]===d.type&&!x.i[4].s&&x.i[4].x!==1)delete r.g[x.key];if(el.value)r.g[d.hold+'~'+el.value]=1;fill(r,c)}
 if(d.set==='attach'&&el.value){const k=units.get(el.value),x=addRow(a,rankFresh(k,a));x.to=r.id;x.e=r.e;x.s=String(Math.max(detSize(r,x)[0],1));fill(x,sceneIn(a,x),true)}
}
function rankText(a){
 const line=(r,t='')=>`${t}${units.get(r.u).n}（${units.get(r.u).en}） ${costOf(a,r)} 分\r\n${t}    ${rowInfo(a,r)}`,y=allyOf(a),dy=dynOf(a)
 return ['军表：'+hostOf(a).n,'赛制：'+modeOf(a).n,...(dy?['王朝：'+dy.n]:[]),...(y?['盟军：'+y.n]:[]),
  ...[...A.cats.keys(),-1].flatMap(i=>{const rs=a.rows.filter(r=>!parentOf(a,r)&&catOf(a,r)===i),all=a.rows.filter(r=>catOf(a,r)===i);return rs.length?['',`${i<0?'不在当前军表':A.cats[i]}（${num(total(a,all))} 分）`,...rs.flatMap(r=>[line(r),...attached(a,r).map(x=>line(x,'  '))])]:[]})]
}
function rankWhy(u){
 if(has(u,'D'))return `${u.n} 只能作为分遣队：请在军表中编辑它所随的单位，再添加分遣队`
 const hs=hostsOf(u.f).filter(h=>Object.hasOwn(h.u,u.k));return `${u.n} 不在当前军表中，可用于「${hs.map(h=>h.n).join('」「')}」`
}
function copyRow(a,x,row){
 x.to=row.to;x.e=row.e;for(const k of Object.keys(x.g))if(captains.test(k))delete x.g[k];settle(x)
 for(const r of attached(a,row)){const y=addRow(a,r);y.to=x.id;y.e=r.e}
}
function rankRun(k,v,a,row){if(k==='unkit'){const c=scene(row),xs=taken(row,c);for(const x of [...xs,...carried(row,c,xs)])if(x.lost)delete row.g[x.key];settle(row);fill(row,c)}}
document.addEventListener('toggle',ev=>{const k=ev.target.dataset?.shelf;if(k)openShelves[ev.target.open?'add':'delete'](k)},true)
const slotName=(id,key)=>{const q=key[0],k=key.slice(2);return q==='A'?hostsOf(id).find(h=>h.k&&h.k===k):q==='Q'?A.modes.find(m=>m.k===k):q==='D'?hostsOf(id).flatMap(h=>h.dy||[]).find(y=>y.k===k):q==='Y'&&hostsOf(id).some(h=>h.al?.includes(k))?allyKey(k):undefined}
const ranks={det:slotName,joins:rankJoins,warn:rankWarnings,meter:rankMeter,hint:rankHint,picker:rankPicker,slots:rankSlots,conf:()=>[],board:rankBoard,info:rankInfo,fields:rankFields,notes:rankNotes,
 place:rankPlace,text:rankText,set:rankSet,tidy:rankTidy,why:rankWhy,open:f=>!!f.host,run:rankRun,copy:copyRow,refresh:rankRefresh,whole:true,
 start:(a,u)=>{const h=hostsOf(u.f).find(h=>Object.hasOwn(h.u,u.k));if(h?.k)a.dets=['A:'+h.k]},card:u=>u.f+'/'+u.en,
 size:r=>[r.s,bodies(r)+' 个模型',bodies(r),[bodies(r)*units.get(r.u).buy.p]],gear:kitCost,describe:kitText,read:rankRead,fresh:rankFresh,count:rankCount,editor:kitEditor,cost:(a,r)=>bodies(r)*units.get(r.u).buy.p+kitCost(r,sceneIn(a,r))}
