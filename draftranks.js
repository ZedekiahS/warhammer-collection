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
function draftSide(a,ally){
 const y=ally&&allyOf(a),h=y?y.h:hostOf(a),dy=!y&&dynOf(a),m=y?allyMarch(a)||A.modes[0]:modeOf(a)
 const e=y?'A':'',f=facs.get(y?y.f:a.fac),fund=y&&allyBudget(a)
 const budget=fund?fund.chosen||fund.budget||fund.room:limitOf(a)
 const rules=[...h.r,...(dy?.r||[])].filter(l=>!l.r||l.r.includes(m.k))
 const pool=Object.keys(h.u).map(k=>units.get(k)).filter(u=>u?.buy&&!has(u,'D')&&(!h.ud?.[u.k]||h.ud[u.k].includes(dy?.k)))
 const cat=r=>y?alliedCategory(a,h,r):catOf(a,r),match=(q,i,r)=>r.e===e&&within(i,r.u)&&(q==='*'?cat(r)<4:cat(r)===q)
 return {e,f,h,dy,m,rules,pool,budget,match}
}
// Explicit mount and army-list requirements apply to the new row only.
function rankRecruit(a,s,u,mounts){
 const r=addRow(a,rankFresh(u,a));r.e=s.e
 const c=sceneIn(a,r),kit=kitOf(u),rules=s.rules.filter(l=>s.match(l.q,l.u,r))
 if(mounts||rules.some(l=>l.mnt)){
  const ride=[...kit.values()].filter(x=>mounted([x])&&suits(r,x,c)&&(!mounts||mounts.includes(x.i.k))).sort((x,y)=>(x.i.p||0)-(y.i.p||0))[0]
  if(!ride||!draftPost(a,r,ride))return
 }
 for(const l of rules)if(!l.gen&&l.opt?.[0]===r.u&&!draftPost(a,r,kit.get(l.opt[1])))return
 fill(r,c,true)
 if(!rankChildren(a,r))return
 return r
}
function rankChildren(a,r){
 const d=detachable(a,r)
 if(!d?.least)return true
 const kids=attached(a,r),free=units.get(r.u).buy.free
 const choices=d.ks.map(k=>units.get(k)).sort((x,y)=>x.buy.p-y.buy.p)
 for(let n=kids.length;n<d.least;n++){
  const u=choices.find(x=>!free||!kids.some(k=>k.u===x.k))
  if(!u)return false
  const kid=addRow(a,rankFresh(u,a));kid.e=r.e;kid.to=r.id
  const [min,max]=detSize(r,kid)
  if(min>max)return false
  kid.s=String(min);fill(kid,sceneIn(a,kid),true);kids.push(kid)
 }
 return true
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
  const us=pool.filter(u=>within(i,u.k)&&(q==='*'||h.u[u.k]===q)).sort((x,y)=>Number(h.u[y.k]===1)-Number(h.u[x.k]===1)||startCost(a,x,s.e)-startCost(a,y,s.e))
  if(!us.length)return false
  for(let j=0;j<need;j++)if(!rankRecruit(a,s,us[0])||total(a)>limitOf(a))return false
 }
 return true
}
function* commandRanks(a,ally=false){
 const s=draftSide(a,ally),{h,f,e,pool,dy,rules,match}=s
 const own=b=>b.rows.filter(r=>r.e===e&&!r.to)
 const officers=pool.filter(u=>h.u[u.k]===0).sort((x,y)=>startCost(a,x,e)-startCost(a,y,e))
 const general=x=>x.key==='c:General',priest=x=>x.i.pr
 const serves=(b,r,role)=>taken(r,sceneIn(b,r)).some(x=>role(x)&&!x.lost)
 function* posts(base,role){
  const rows=own(base),appointed=rows.find(r=>serves(base,r,role))
  if(appointed){yield [base,appointed];return}
  const choices=[...rows.map(r=>[units.get(r.u),r.id]),...officers.map(u=>[u])]
  for(const [u,id] of choices){
   const x=[...kitOf(u).values()].find(role)
   if(!x)continue
   const b=structuredClone(base),r=id?b.rows.find(z=>z.id===id):rankRecruit(b,s,u,role===general&&dy?.mt?.[1]?dy.mt[0]:null)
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
   const rider=officers.find(o=>[...kitOf(o).values()].some(x=>x.q==='m'&&ms.includes(x.i.k)&&openTo(x.i,c)))
   while(need>0&&rider&&rankRecruit(b,s,rider,ms))need--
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
function addRegiment(a,needs,small){
 const need=needs.find(x=>x.ally)||needs[0],ally=need?.ally,s=draftSide(a,ally),{h,e,m}=s
 const fund=ally&&allyBudget(a),left=Math.min(limitOf(a)-total(a),fund?((fund.chosen||fund.bm?fund.budget:fund.room)-fund.spent):Infinity)
 const troops=needs.find(x=>!!x.ally===!!ally&&x.troops)?.troops||0
 const target=Math.min(left,Math.floor(left/(troops||1)),Math.max(80,Math.round(s.budget/8)))
 const choices=[]
 for(const u of s.pool){
  const cat=h.u[u.k],{a:min,z,p,feature}=u.buy
  if(!cat||cat>3||feature||has(u,'C')||need?.cat!=null&&cat!==need.cat)continue
  if(troops&&(has(u,'S')&&(!ally||m.few)||has(u,'W')&&!m.few&&!ally))continue
  const cost=startCost(a,u,e)
  if(cost>left)continue
  const count=a.rows.filter(r=>r.u===u.k&&r.e===e).length
  const max=z||999
  const cap=m.one?Math.min(target,pct(s.budget,m.one[cat])):target
  const size=p?Math.max(min,Math.min(max,min+Math.floor((cap-cost)/p))):min
  for(const n of new Set([size,min])){
   const price=cost+(n-min)*p,score=small?price:Math.abs(price-target)+target*(count*.6+(cat===1&&!need?.points ? 0.18:0))
   choices.push({u,n,score})
  }
 }
 choices.sort((x,y)=>x.score-y.score)
 const start=a.rows.length,next=a.next,points=total(a)
 for(const {u,n} of choices){
  const r=rankRecruit(a,s,u)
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
function draftRanks(original){
 const a=structuredClone(original),lim=limitOf(a),m=modeOf(a),hasAlly=a.rows.some(r=>r.e==='A')
 if(total(a)>lim)return {issue:'现有军表已经超出分数上限。'}
 if(m.pts&&(lim<m.pts[0]||lim>m.pts[1]))return {issue:m.n+'适用分数为 '+m.pts.join(' 至 ')+' 分。'}
 if(hasAlly&&!allyOf(a))return {issue:'请先选择现有盟军的军表。'}
 for(const r of [...a.rows])if(!r.to&&!rankChildren(a,r))return {issue:'请先检查'+units.get(r.u).n+'的分遣队人数。'}
 for(const ally of hasAlly?[true,false]:[false])if(!requiredRanks(a,draftSide(a,ally)))return {issue:'无法在现有预算内补足军表必选单位。'}
 let issue
 for(const base of hasAlly?commandRanks(a,true):[a])for(const seed of commandRanks(base)){
  const needs=[],hard=rankWarnings(seed,needs)
  if(hard.length){issue||=hard[0];continue}
  for(const small of [false,true]){
   const b=structuredClone(seed)
   let pending=needs
   while(pending?.length)pending=addRegiment(b,pending,small)
   if(!pending){issue||=warnings(b)[0];continue}
   while(total(b)<lim){
    if(!addRegiment(b,[],false))break
   }
   expandRanks(b,original.rows.length)
   const bad=warnings(b)
   if(!bad.length)return {next:b}
   issue||=bad[0]
  }
 }
 return {issue:issue||'未找到符合军表和预算的主将或祭司组合。'}
}
function startRanks(a){
 const {next,issue}=draftRanks(a)
 if(issue)return notice('未补齐，原表已保留。'+issue)
 if(JSON.stringify(next)===JSON.stringify(a))return notice('未找到可追加的合法单位，原表已保留。')
 const copy=a.rows.length>0,added=next.rows.length-a.rows.length,left=limitOf(next)-total(next)
 if(copy){
  next.name=a.name.slice(0,40)+' · 补齐 '+(armies.lists.length+1)
  armies.active=armies.lists.push(next)-1
 }else Object.assign(a,next)
 openRow=0;freshOffer()
 notice((copy?'已另建军表，原表保留。':'')+(added?'新增 '+added+' 支单位':'已补齐编制')+'，合计 '+num(total(next))+' 分'+(left?'，剩余 '+num(left)+' 分':'')+'。')
}
