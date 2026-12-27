// Automatic muster for rank-and-file armies. Work on copies, including when
// assigning command duties. Rosters must pass the normal checks before use.
function draftPost(a,r,x){
 const u=units.get(r.u),c=sceneIn(a,r),kit=kitOf(u)
 if(!x||!suits(r,x,c))return false
 if(taken(r,c).some(y=>y.key===x.key&&!y.lost))return true
 if(x.up&&!draftPost(a,r,kit.get(x.up)))return false
 if(x.i.fx||rivals(u,x).some(y=>r.g[y.key]))return false
 r.g[x.key]=1;fill(r,c,true,x.key)
 // A royal general's wizard upgrade and the Hierophant post require each other.
 return (x.i.requires?.all||[]).every(key=>draftPost(a,r,kit.get(key)))
}
// Match the choices the collection editor actually offers. A character's
// command, lores and magic items belong to the list, unlike unit standards.
function rankOwnedGear(r,c){
 const u=units.get(r.u),kit=kitOf(u),g={}
 for(const [key,n] of Object.entries(r.g)){
  const x=kit.get(key.split('~')[0])
  if(!shown(u,x,{own:true}))continue
  const parent=x.up&&kit.get(x.up)
  // List-specific versions of the same fixed menu (e.g. Marks of Chaos)
  // can have different keys and restrictions. Match the exact sub-option.
  if(x.q==='o'&&parent?.i.fx&&parent.i.c){
   if(x.i.on&&x.i.k==='None')continue
   const menu=parent.i.k.split('#')[0]
   const y=[...kit.values()].find(y=>{
    const p=y.up&&kit.get(y.up)
    return p?.i.fx&&p.i.c&&y.q===x.q&&p.i.k.split('#')[0]===menu&&y.i.k===x.i.k&&(!c||openTo(p.i,c))
   })
   if(!y)return null
   g[y.key]=n
  }else g[key]=n
 }
 return g
}
const rankStockKey=r=>sameRow({...r,g:rankOwnedGear(r),note:''})
// A regiment shares its card and uniform kit. Count each command model
// with all its own upgrades, or each soldier's complete set of weapon slots.
// There is no command-to-model index in the data. Keep a row indivisible if
// both kinds of individual assignment occur, or it has a separate handler pool.
function rankPieces(r){
 const u=units.get(r.u),b=u.buy,kit=kitOf(u),gear=rankOwnedGear(r),n=bodies(r)
 if(b.a===b.z||has(u,'C')||b.feature||b.mixed||b.grouped||b.ratio?.min||b.pack?.key||!gear)return
 const base={},posts=new Map(),slots=[]
 for(const [key,v] of Object.entries(gear)){
  const root=key.split(/[~/]/)[0],x=kit.get(root)
  if(x.q==='c'){
   if(!gear[root])return
   if(!posts.has(root))posts.set(root,{})
   posts.get(root)[key]=v
  }else if(x.i.slot&&!x.i.holders&&key===root)slots.push({...x,n:v})
  else if(key.includes('~')||x.i.st||x.i.extra||x.i.p&&!x.i.m)return
  else base[key]=v
 }
 if(posts.size>n||posts.size&&slots.length||Object.keys(r.pins||{}).some(k=>!slots.some(x=>x.key===k)))return
 const shape=JSON.stringify([u.k,Object.entries(base).sort()]),parts=new Map()
 function add(g,count,role){
  if(!count)return
  const key=JSON.stringify([shape,Object.entries(g).sort()])
  if(!parts.has(key))parts.set(key,{key,g,role,n:0})
  parts.get(key).n+=count
 }
 const issued=new Map(),assignment=rankAssign(r,slots)
 if(assignment.errors.length)return
 for(const {x,ids} of assignment.parts)for(const id of ids){
  if(!issued.has(id))issued.set(id,{})
  issued.get(id)[x.key]=1
 }
 for(const [role,g] of posts)add(g,1,role)
 for(const g of issued.values())add(g,1)
 add({},n-posts.size-issued.size)
 return {shape,base,parts:[...parts.values()]}
}
// Only a legal number of models may be fielded. The editor can also store
// incomplete collections, so two undersized batches may form one regiment.
function regroupRanks(a,u,group,left,parent,target){
 const [lo,hi]=parent?detSize(parent,{u:u.k}):[u.buy.a,u.buy.z||999]
 const parts=[...group.parts.values()].map(p=>({...p,n:left(p.key)})).filter(p=>p.n>0)
 const plain=parts.find(p=>!Object.keys(p.g).length),posts=parts.filter(p=>p.role),weapons=parts.filter(p=>!p.role&&p!==plain)
 const max=Math.min(999,hi,parts.reduce((n,p)=>n+p.n,0))
 if(max<lo)return []
 const make=n=>({u:u.k,s:String(n),g:{...group.base},note:''})
 const sizes=new Set([lo,max])
 // Sample around the available budget for large collections rather than
 // building a full kit for all 999 possible sizes at every step.
 if(max-lo<=32)for(let n=lo;n<=max;n++)sizes.add(n)
 else{
  const price=costOf(a,{...make(1),e:parent?.e||'',to:0})
  if(price)for(const sum of [target,limitOf(a)-total(a)])if(sum)sizes.add(Math.floor(sum/price))
  for(const n of [max-lo,Math.floor(max/2),Math.floor(max/3),plain?.n])if(n)sizes.add(n)
 }
 const result=[]
 for(const n of sizes){
  if(n<lo||n>max)continue
  if(n<=plain?.n)result.push(make(n))
  // A detachment cannot include a command group.
  if(!parent&&posts.length){
   const row=make(n),used=new Set()
   for(const p of posts)if(!used.has(p.role)&&used.size<n){
    used.add(p.role);Object.assign(row.g,p.g)
   }
   if(n-used.size<=(plain?.n||0))result.push(row)
  }
  if(weapons.length){
   const row=make(n)
   let count=0
   for(const p of weapons){
    const end=Math.min(n,count+p.n)
    for(let i=count+1;i<=end;i++)for(const k of Object.keys(p.g)){
     row.g[k]=(row.g[k]||0)+1
     ;((row.pins??={})[k]??=[]).push(i)
    }
    count=end
    if(count===n)break
   }
   if(n-count<=(plain?.n||0))result.push(row)
  }
 }
 return result
}
function rankInventory(inventory,regroup=false){
 const byUnit=new Map(),amount=new Map(),groups=new Map()
 const demand=(r,model=regroup&&rankPieces(r))=>model?.parts||[{key:rankStockKey(r),n:1}]
 for(const o of inventory){
  const model=regroup&&rankPieces(o),parts=demand(o,model)
  if(!byUnit.has(o.u))byUnit.set(o.u,[])
  byUnit.get(o.u).push({r:{...o,g:rankOwnedGear(o)},parts})
  for(const {key,n} of parts)amount.set(key,(amount.get(key)||0)+o.n*n)
  if(model){
   if(!groups.has(o.u))groups.set(o.u,new Map())
   const byKit=groups.get(o.u)
   if(!byKit.has(model.shape))byKit.set(model.shape,{base:model.base,parts:new Map()})
   for(const p of parts)byKit.get(model.shape).parts.set(p.key,p)
  }
 }
 // Each trial spends only what is on its rows, including allies and
 // detachments. Discarding a trial releases its reservations automatically.
 function available(a,u,parent,target){
  const entries=byUnit.get(u.k)
  if(!entries)return []
  const spent=new Map()
  for(const r of a.rows)if(r.u===u.k)for(const {key,n} of demand(r))spent.set(key,(spent.get(key)||0)+n)
  const left=k=>amount.get(k)-(spent.get(k)||0)
  const result=[]
  for(const {r,parts} of entries){
   if(!regroup){
    const key=parts[0].key,used=spent.get(key)||0
    if(used<r.n)result.push(r)
    spent.set(key,Math.max(0,used-r.n))
   }else if((parent||bodies(r)>=u.buy.a&&(!u.buy.z||bodies(r)<=u.buy.z))&&parts.every(p=>left(p.key)>=p.n))result.push(r)
  }
  for(const group of groups.get(u.k)?.values()||[])result.push(...regroupRanks(a,u,group,left,parent,target))
  return result
 }
 function missing(a){
  const count=new Map()
  return a.rows.find(r=>demand(r).some(({key,n})=>{
   count.set(key,(count.get(key)||0)+n)
   return count.get(key)>(amount.get(key)||0)
  }))
 }
 return {available,missing,regroup}
}
function draftSide(a,ally,stock){
 const y=ally&&allyOf(a),h=y?y.h:hostOf(a),dy=!y&&dynOf(a),m=y?allyMarch(a)||A.modes[0]:modeOf(a)
 const e=y?'A':'',f=facs.get(y?y.f:a.fac),fund=y&&allyBudget(a)
 const budget=fund?fund.chosen||fund.budget||fund.room:limitOf(a)
 const rules=[...h.r,...(dy?.r||[])].filter(l=>!l.r||l.r.includes(m.k))
 const pool=Object.keys(h.u).map(k=>units.get(k)).filter(u=>u?.buy&&!has(u,'D')&&(!h.ud?.[u.k]||h.ud[u.k].includes(dy?.k)))
 const cat=r=>y?alliedCategory(a,h,r):catOf(a,r),match=(q,i,r)=>r.e===e&&within(i,r.u)&&(q==='*'?cat(r)<4:cat(r)===q)
 return {e,f,h,dy,m,rules,pool,budget,match,stock}
}
function rankOffers(a,s,us,parent,target){
 if(!s.stock)return us.map(u=>({u,price:startCost(a,u,s.e)}))
 const offers=[]
 for(const u of us)for(const r of s.stock.available(a,u,parent,target)){
  const row={...r,e:s.e}
  row.g=rankOwnedGear(row,sceneIn(a,row))
  if(row.g)offers.push({u,row,price:costOf(a,row)})
 }
 return offers
}
// Explicit mount and army-list requirements apply to the new row only.
function rankRecruit(a,s,u,mounts,row){
 const r=addRow(a,row||rankFresh(u,a));r.e=s.e
 const c=sceneIn(a,r),kit=kitOf(u),rules=s.rules.filter(l=>s.match(l.q,l.u,r))
 if(row){
  fill(r,c)
  const xs=taken(r,c)
  if(xs.some(x=>x.lost)||rules.some(l=>l.mnt)&&!mounted(xs)||mounts&&!xs.some(x=>x.q==='m'&&mounts.includes(x.i.k)))return
 }else if(mounts||rules.some(l=>l.mnt)){
  const ride=[...kit.values()].filter(x=>mounted([x])&&suits(r,x,c)&&(!mounts||mounts.includes(x.i.k))).sort((x,y)=>(x.i.p||0)-(y.i.p||0))[0]
  if(!ride||!draftPost(a,r,ride))return
 }
 for(const l of rules)if(!l.gen&&l.opt?.[0]===r.u&&!draftPost(a,r,kit.get(l.opt[1])))return
 if(!row)fill(r,c,true)
 if(row&&rankStockKey(r)!==rankStockKey(row)||!rankChildren(a,r,s.stock))return
 return r
}
function rankChildren(a,r,stock){
 const d=detachable(a,r)
 if(!d?.least)return true
 const kids=attached(a,r),free=units.get(r.u).buy.free
 const choices=d.ks.map(k=>units.get(k)).sort((x,y)=>x.buy.p-y.buy.p)
 for(let n=kids.length;n<d.least;n++){
  const offers=rankOffers(a,{stock,e:r.e},choices.filter(x=>!free||!kids.some(k=>k.u===x.k)),r)
  const found=offers.find(({u,row})=>{
   const [min,max]=detSize(r,{u:u.k})
   return row?bodies(row)>=min&&bodies(row)<=max&&!Object.keys(row.g).some(k=>k.startsWith('c:')):min<=max
  })
  if(!found)return false
  const kid=addRow(a,found.row||rankFresh(found.u,a));kid.e=r.e;kid.to=r.id
  if(!found.row)kid.s=String(detSize(r,kid)[0])
  fill(kid,sceneIn(a,kid),!found.row);kids.push(kid)
 }
 return true
}
function supplyRank(a,s,us,mounts){
 const start=a.rows.length,next=a.next,core=u=>Number(s.h.u[u.k]===1)
 for(const {u,row} of rankOffers(a,s,us).sort((x,y)=>core(y.u)-core(x.u)||x.price-y.price)){
  if(rankRecruit(a,s,u,mounts,row)&&total(a)<=limitOf(a))return true
  a.rows.length=start;a.next=next
 }
 return false
}
function requiredRanks(a,s){
 const {rules,budget,match,h,pool}=s
 const count=(q,i)=>a.rows.filter(r=>match(q,i,r)).length
 for(const l of rules)if(l.opt&&!l.gen){
  const [k,key]=l.opt
  for(const r of a.rows)if(r.u===k&&match(l.q,l.u,r))draftPost(a,r,kitOf(units.get(k)).get(key))
 }
 // Satisfy printed minima first. Then supply supporting units for any
 // user-selected choices whose allowance is tied to other regiments.
 for(const support of [false,true])for(const l of rules){
  const n=count(l.q,l.u),lo=quota(a,l.lo||0,l.per,budget)
  let q=l.q,i=l.u,need=lo-n
  if(support){
   if(!n||l.w==null||l.gen)continue
   q=l.wq;i=l.w
   const max=quota(a,l.hi||0,l.per,budget)
   need=(!l.each?1:l.hi?Math.ceil(n/max):n-lo)-count(q,i)
  }
  if(!(need>0))continue
  if(!Number.isFinite(need)||need>budget)return false
  const us=pool.filter(u=>within(i,u.k)&&(q==='*'||h.u[u.k]===q))
  if(!us.length)return false
  for(let j=0;j<need;j++)if(!supplyRank(a,s,us))return false
 }
 return true
}
function* commandRanks(a,ally,stock){
 const s=draftSide(a,ally,stock),{h,f,e,pool,dy,rules,match}=s
 const own=b=>b.rows.filter(r=>r.e===e&&!r.to)
 const officers=pool.filter(u=>h.u[u.k]===0)
 const general=x=>x.key==='c:General',priest=x=>x.i.pr
 const serves=(b,r,role)=>taken(r,sceneIn(b,r)).some(x=>role(x)&&!x.lost)
 function* posts(base,role){
  const rows=own(base),appointed=rows.find(r=>serves(base,r,role))
  if(appointed){yield [base,appointed];return}
  const choices=[...rows.map(r=>({u:units.get(r.u),id:r.id})),...rankOffers(base,s,officers).sort((x,y)=>x.price-y.price)]
  for(const {u,id,row} of choices){
   const x=[...kitOf(u).values()].find(role)
   if(!x)continue
   const b=structuredClone(base),r=id?b.rows.find(z=>z.id===id):rankRecruit(b,s,u,role===general&&dy?.mt?.[1]?dy.mt[0]:null,row)
   if(r&&draftPost(b,r,x)&&total(b)<=limitOf(b))yield [b,r]
  }
 }
 for(const [b,g] of posts(a,general)){
  const u=units.get(g.u),kit=kitOf(u),c=sceneIn(b,g),xs=taken(g,c)
  if(f.mage&&!rankLevel({u,xs,items:carried(g,c,xs)})){
   const spell=[...kit.values()].find(x=>x.i.wiz>0&&suits(g,x,c))
   if(!draftPost(b,g,spell))continue
  }
  for(const l of rules)if((l.item||l.gen&&l.opt)&&b.rows.some(r=>match(l.q,l.u,r))){
   if(l.gen&&l.opt?.[0]===g.u)draftPost(b,g,kit.get(l.opt[1]))
   if(l.item){
    const i=[...poolOf(u).values()].find(y=>y[1].replace(/ /g,'-').toLowerCase()===l.item)
    const hold=i&&taken(g,c).find(x=>x.i.mg&&allowedIn(u,x,i,c))
    if(hold&&!holding(g,i[1].toLowerCase()))g.g[hold.key+'~'+i[1]]=1
   }
  }
  if(dy?.mt){
   const [ms,,per]=dy.mt,rides=r=>taken(r,sceneIn(b,r)).some(x=>x.q==='m'&&ms.includes(x.i.k))
   let need=quota(b,per,1000)-own(b).filter(r=>r!==g&&has(units.get(r.u),'C')&&rides(r)).length
   const riders=officers.filter(o=>[...kitOf(o).values()].some(x=>x.q==='m'&&ms.includes(x.i.k)&&openTo(x.i,c)))
   while(need>0&&supplyRank(b,s,riders,ms))need--
   if(need>0)continue
  }
  // A newly appointed general may itself require a matching regiment.
  if(!requiredRanks(b,s))continue
  if(!f.priest||serves(b,g,x=>x.i.ar))yield b
  else for(const [v,p] of posts(b,priest))if(!h.priest||p.id===g.id)yield v
 }
}
// Rank plausible sizes by cost before trying the full validator. A failed
// candidate never changes the row numbers or equipment of the working list.
function addRegiment(a,needs,small,stock){
 const need=needs.find(x=>x.ally)||needs[0],ally=need?.ally,s=draftSide(a,ally,stock),{h,e,m}=s
 const fund=ally&&allyBudget(a),left=Math.min(limitOf(a)-total(a),fund?((fund.chosen||fund.bm?fund.budget:fund.room)-fund.spent):Infinity)
 const troops=needs.find(x=>!!x.ally===!!ally&&x.troops)?.troops||0
 const target=Math.min(left,Math.floor(left/(troops||1)),Math.max(80,Math.round(s.budget/8)))
 const choices=[]
 for(const {u,row,price:cost} of rankOffers(a,s,s.pool,null,target)){
  const cat=h.u[u.k],{a:min,z,p,feature}=u.buy
  if(!cat||cat>3||feature||has(u,'C')||need?.cat!=null&&cat!==need.cat)continue
  if(troops&&(has(u,'S')&&(!ally||m.few)||has(u,'W')&&!m.few&&!ally))continue
  if(cost>left)continue
  const count=a.rows.filter(r=>r.u===u.k&&r.e===e).length
  const max=z||999
  const cap=m.one?Math.min(target,pct(s.budget,m.one[cat])):target
  const size=p?Math.max(min,Math.min(max,min+Math.floor((cap-cost)/p))):min
  for(const n of row?[bodies(row)]:new Set([size,min])){
   const price=row?cost:cost+(n-min)*p,score=small?price:Math.abs(price-target)+target*(count*.6+(cat===1&&!need?.points ? 0.18:0))
   choices.push({u,row,n,score})
  }
 }
 choices.sort((x,y)=>x.score-y.score)
 const start=a.rows.length,next=a.next,points=total(a)
 for(const {u,row,n} of choices){
  const r=rankRecruit(a,s,u,null,row)
  if(r){
   r.s=String(n)
   const more=[]
   if(total(a)>points&&!rankWarnings(a,more).length){
    const key=need?.points?'points':need?.troops?'troops':'models'
    if(!need||!more.some(x=>!!x.ally===!!ally&&x[key]>=need[key]))return more
   }
  }
  a.rows.length=start;a.next=next
 }
}
function expandRanks(a,first){
 // Only increase newly recruited ranks. Prefer an exact combination of
 // model costs, checking the combined adjustment against all caps at the end.
 const room=limitOf(a)-total(a)
 if(!room||room>limitOf(a)/2)return
 const rows=a.rows.slice(first).filter(r=>!r.to&&!r.e&&units.get(r.u).buy.p>0&&catOf(a,r)>0)
 // A small reduction can free enough points for a more expensive model
 // in another new regiment. Never shrink a regiment below its minimum.
 const spare=Math.max(0,...rows.filter(r=>bodies(r)>units.get(r.u).buy.a).map(r=>units.get(r.u).buy.p))*2
 const sums=new Map([[0,[]]])
 for(const r of rows){
  const {p,z,a:min}=units.get(r.u).buy,n=bodies(r),before=costOf(a,r),prior=[...sums]
  for(let i=Math.max(-2,min-n);i<=Math.min((z||999)-n,Math.floor((room+spare)/p));i++){
   if(!i)continue
   r.s=String(n+i)
   const plus=costOf(a,r)-before
   for(const [t,plan] of prior)if(t+plus>=-spare&&t+plus<=room+spare&&!sums.has(t+plus))sums.set(t+plus,[...plan,[r,r.s]])
  }
  r.s=String(n)
 }
 const sorted=[...sums.keys()].filter(t=>t>0&&t<=room).sort((x,y)=>y-x)
 for(const t of sorted){
  const plan=sums.get(t),old=plan.map(([r])=>r.s)
  for(const [r,s] of plan)r.s=s
  if(!warnings(a).length)return
  plan.forEach(([r],i)=>r.s=old[i])
 }
}
// Leftover ordinary soldiers can join newly drafted units even when
// there are too few left for a new unit. Never resize the user's rows.
function growRegiments(a,stock,first,needs){
 const need=needs.find(x=>x.ally)||needs[0],ally=need?.ally,y=ally&&allyOf(a)
 if(need&&!need.points)return
 let changed
 for(const r of a.rows.slice(first)){
  const u=units.get(r.u)
  if(r.to||r.e!==(ally?'A':'')||!rankPieces(r)||has(u,'D'))continue
  if(need&&(y?alliedCategory(a,y.h,r):catOf(a,r))!==need.cat)continue
  for(let n=bodies(r)+1;n<=(u.buy.z||999);n++){
   const next=[]
   r.s=String(n)
   if(stock.missing(a)||rankWarnings(a,next).length||!need&&next.length){
    r.s=String(n-1);break
   }
   changed=next
   if(need&&!next.some(x=>!!x.ally===!!ally&&x.cat===need.cat))return next
  }
 }
 return changed
}
function draftRanks(original,inventory,regroup=false){
 if(inventory)inventory=inventory.filter(r=>!r.loose&&!keepOnShelf(r))
 const result=rankPlan(original,inventory,regroup)
 // Keeping complete regiments can be more efficient than splitting early.
 if(!regroup||!inventory?.length||result.next&&total(result.next)===limitOf(original))return result
 const whole=rankPlan(original,inventory,false)
 return whole.next&&(!result.next||total(whole.next)>total(result.next))?whole:result
}
function rankPlan(original,inventory,regroup){
 const a=structuredClone(original),lim=limitOf(a),m=modeOf(a),hasAlly=a.rows.some(r=>r.e==='A')
 const stock=inventory&&rankInventory(inventory,regroup),missing=stock?.missing(a)
 if(inventory&&!inventory.length)return {issue:'请先把已有的角色和部队加入收藏。'}
 if(missing)return {issue:units.get(missing.u).n+' 的收藏不足或配置不符，请核对人数、装备与逐模型分配。'}
 if(total(a)>lim)return {issue:'现有军表已经超出分数上限。'}
 if(m.pts&&(lim<m.pts[0]||lim>m.pts[1]))return {issue:m.n+'适用分数为 '+m.pts.join(' 至 ')+' 分。'}
 if(hasAlly&&!allyOf(a))return {issue:'请先选择现有盟军的军表。'}
 for(const r of [...a.rows])if(!r.to&&!rankChildren(a,r,stock))return {issue:'请先检查'+units.get(r.u).n+'的分遣队人数'+(stock?'和收藏数量':'')+'。'}
 for(const ally of hasAlly?[true,false]:[false])if(!requiredRanks(a,draftSide(a,ally,stock)))return {issue:'无法在现有预算内补足军表必选单位。'}
 let issue
 for(const base of hasAlly?commandRanks(a,true,stock):[a])for(const seed of commandRanks(base,false,stock)){
  const short=stock?.missing(seed)
  if(short){issue||=units.get(short.u).n+' 的必选配置与收藏不符。';continue}
  const needs=[],hard=rankWarnings(seed,needs)
  if(hard.length){issue||=hard[0];continue}
  for(const small of [false,true]){
   const b=structuredClone(seed)
   let pending=needs
   while(pending?.length)pending=addRegiment(b,pending,small,stock)||stock?.regroup&&growRegiments(b,stock,original.rows.length,pending)
   if(!pending){issue||=warnings(b)[0];continue}
   while(total(b)<lim){
    if(!addRegiment(b,[],false,stock))break
   }
   if(!stock)expandRanks(b,original.rows.length)
   else if(stock.regroup)growRegiments(b,stock,original.rows.length,[])
   const shortage=stock?.missing(b)
   if(shortage){issue||=units.get(shortage.u).n+' 的收藏数量或配置不符。';continue}
   const bad=warnings(b)
   if(!bad.length)return {next:b}
   issue||=bad[0]
  }
 }
 return {issue:issue||'未找到符合军表和预算的主将或祭司组合。'}
}
function startRanks(a,inventory,regroup=false){
 const {next,issue}=draftRanks(a,inventory,regroup)
 if(issue)return notice((inventory?'仅用收藏未能补齐，原表已保留。':'未补齐，原表已保留。')+issue)
 if(JSON.stringify(next)===JSON.stringify(a))return notice('未找到可追加的合法单位，原表已保留。')
 const copy=a.rows.length>0,added=next.rows.length-a.rows.length,left=limitOf(next)-total(next)
 if(copy){
  next.name=a.name.slice(0,40)+(inventory?' · 收藏补齐 ':' · 补齐 ')+(armies.lists.length+1)
  armies.active=armies.lists.push(next)-1
 }else Object.assign(a,next)
 openRow=0;freshOffer()
 notice((copy?'已另建军表，原表保留。':'')+(added?'新增 '+added+' 支单位':'已补齐编制')+'，合计 '+num(total(next))+' 分'+(left?'，剩余 '+num(left)+' 分':'')+'。')
}
