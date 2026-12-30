// Purchases stay in the purchase ledger. Offers, intentions and trip checks
// do not create lots, alter prices already paid or reserve models.
const supplyPlan=(()=>{
 const empty=()=>({currency:'CNY',wishes:[],offers:[],budgets:[],trips:[]})
 const str=(v,n=300)=>typeof v==='string'&&v.length<=n
 const money=n=>Number.isSafeInteger(n)&&n>=0&&n<=999999999999
 const cur=v=>typeof v==='string'&&/^[A-Z]{3}$/.test(v)
 const game=k=>GAMES.some(g=>g.k===k)
 const id=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)
 const check=x=>x&&(x.care===undefined||str(x.care,90)&&/^[a-z0-9-]+$/.test(x.care))&&typeof x.out==='boolean'&&typeof x.back==='boolean'&&(!x.back||x.out)&&['','丢失','损坏','补漆'].includes(x.issue)&&str(x.note,180)
 const checkRow=()=>({out:false,back:false,issue:'',note:''})
 function valid(plan){
  if(!plan||!cur(plan.currency)||!['wishes','offers','budgets','trips'].every(k=>Array.isArray(plan[k])))return false
  if(plan.care!==undefined&&!kitCare.valid(plan.care))return false
  if(plan.inspections!==undefined&&!modelChecks.valid(plan.inspections))return false
  return plan.wishes.every(w=>w&&str(w.id,90)&&/^[a-z0-9-]+$/.test(w.id)&&game(w.game)&&str(w.name,140)&&w.name.trim()&&
   str(w.note,500)&&[0,1,2].includes(w.priority)&&Number.isSafeInteger(w.qty)&&w.qty>=1&&w.qty<=9999&&
   (w.kit40===undefined||w.kit40?.id!=='custom'&&validKit40({...w,unit:'盒'})))&&
   new Set(plan.wishes.map(w=>w.id)).size===plan.wishes.length&&
   plan.offers.every(x=>x&&str(x.key,300)&&cur(x.currency)&&money(x.cents))&&
   plan.budgets.every(x=>x&&cur(x.currency)&&money(x.cents))&&
   plan.trips.every(t=>t&&str(t.id,140)&&str(t.signature,500000)&&Array.isArray(t.items)&&
    t.items.every(check)&&Array.isArray(t.extra)&&t.extra.every(x=>check(x)&&str(x.n,120)&&x.n.trim()))
 }
 const wishKey=w=>w.kit40?w.game+'/'+w.kit40.id:'manual/'+w.id
 const done=(w,logs)=>!w.id?0:logs.filter(p=>p.wish===w.id&&p.game===w.game&&p.kit40?.id===w.kit40?.id).reduce((s,p)=>s+p.qty,0)
 function prices(plan,logs){
  const map=new Map()
  for(const p of logs){
   if(!p.kit40||p.kit40.id==='custom'||p.currency!==plan.currency||p.cents==null)continue
   const key=p.game+'/'+p.kit40.id,previous=map.get(key)
   if(!previous||previous.date<p.date)map.set(key,{cents:Math.round(p.cents/p.qty),date:p.date,source:'历史实付'})
  }
  for(const x of plan.offers)if(x.currency===plan.currency)map.set(x.key,{cents:x.cents,source:'手动报价'})
  return map
 }
 // Only the original collection holds physical quantities. A confirmed cross-game
 // allocation is available here once, without copying the batch to the destination.
 function inventory(team){
  const game=team.game,edition=game==='40k'?team.editionNo||11:0
  const catalog=kitCatalogs.get(game),cards=catalog?.cards||{},old=catalog?.cards10
  const aliases=catalog?.aliases||{}
  const inverse=new Map(Object.entries(aliases).map(([a,b])=>[b,a]))
  const key=k=>{
   if(game==='40k')return aliases[k]||k
   const c=cards[k]
   if(game==='tow'&&c?.en&&!c.kind)return JSON.stringify([c.f,c.en])
   return k
  }
  const groups=new Map(),owned=new Map()
  // Old World has army-specific cards for the same physical regiment.
  // A pooled key is not itself a card ID. Prefer the list's actual variant.
  const variants=game==='tow'?new Map(Object.keys(cards).map(k=>[key(k),k])):null
  const current=k=>edition===10&&old?old[inverse.get(k)||k]:
   cards[variants?(groups.get(k)?.unit.k||variants.get(k)||k):k]
  const byID=new Map(Object.entries(cards).map(([k,c])=>[c.id??k,k]))
  for(const u of team.field.units){
   const k=key(u.k)
   if(u.id!=null)byID.set(u.id,u.k)
   if(!groups.has(k))groups.set(k,{key:k,name:u.n,unit:u,need:0,all:0,ready:0,painted:0,built:0,places:[],configs:[],lots:[],weapons:[]})
   const x=groups.get(k)
   x.need+=u.q;x.configs.push(u)
   if(u.weapon!==undefined)for(let i=0;i<u.q;i++)x.weapons.push(u.weapon)
  }
  function count(k,n,ready,painted,untracked,place,status,weapon,source){
   const code=key(k),x=groups.get(code)
   owned.set(code,(owned.get(code)||0)+n)
   if(!x)return
   x.all+=n;x.ready+=ready;x.painted+=painted
   x.built+=untracked?0:ready
   if(place&&!x.places.includes(place))x.places.push(place)
   x.lots.push({n,place,status,ready,source})
   if(game==='kt'){
    for(let j=0;j<ready&&x.weapons.length;j++){
     const i=x.weapons.indexOf(weapon)
     if(i<0)break
     x.weapons.splice(i,1)
    }
   }
  }
  const shared=new Map()
  for(const g of GAMES){
   const rows=read(g.own)||[]
   if(!Array.isArray(rows))throw Error('无法识别'+g.n+'的实物收藏。')
   if(g.k!==game){
    for(const [i,r] of rows.entries())for(const l of bench.allocations(r,game,edition)){
     if(!l.ok)continue
     const profile=JSON.stringify([l.unit,l.size])
     if(!shared.has(profile))shared.set(profile,[])
     shared.get(profile).push({...l,source:{game:g.k,i,r,n:r.craft.total},place:[g.n,r.craft.place].filter(Boolean).join(' · '),tracked:r.craft.stages.some(Boolean)})
    }
    continue
   }
   const items=read(g.mine)?.own?.items
   if(rows.length&&(!items||items.length!==rows.length))throw Error('请打开一次'+g.n+'的收藏，更新实物摘要。')
   rows.forEach((r,i)=>{
    const n=items[i].models
    if(!n)return
    const {craft:c}=bench.fields(r)
    if(!Number.isSafeInteger(n)||n<1||c&&c.total!==n)throw Error('请回到收藏页核对模型数量。')
    const display=edition===10&&catalog?.displayCards?.[r.u]
    const k=game==='hh'?byID.get(r.id):display?display[0]:r.u
    const card=current(key(k)),size=display&&card?.sizes.find(x=>x[0]===display[1])?.[1]
    const each=size||n/r.n
    const pending=display&&r.stockMode!=='checked'
    const mismatched=game==='40k'&&card&&!r.loose&&!card.sizes?.some(x=>x[1]===each)
    const reason=r.stockMode==='shelf'||r.stockMode==='old'||card?.stockOnly||pending?'仅收藏或待核对':
     mismatched?'本版人数规格待核对':
     bench.blocked(r)?bench.state[c.state]:r.loose&&!display?'散模待编队':''
    const ready=reason?0:Math.floor(bench.usable(r,n)/each)*each
    const untracked=!c?.stages.some(Boolean)
    const status=reason||[untracked?'进度未登记':bench.summary(c),bench.holdText(c)].filter(Boolean).join(' · ')
    count(k,n,ready,reason?0:Math.max(0,(c?.stages[4]||0)-bench.away(c)),untracked,c?.place||'',status,r.s,{game:g.k,i,r,n})
   })
  }
  for(const group of shared.values()){
   const l=group[0],c=current(key(l.unit))
   if(!c||c.kind||c.stockOnly)continue
   const spec=game==='kt'?c.sizes[0]:l.size?c.sizes.find(x=>x[0]===l.size):c.sizes[0]
   if(!spec||game==='kt'&&l.size&&!c.loadouts?.some(x=>x[0]===l.size))continue
   let available=group.reduce((s,x)=>s+(x.reason?0:x.available),0)
   available-=available%spec[1]
   for(const x of group){
    const n=x.reason?0:Math.min(x.available,available)
    const note=x.reason||'已核对'+(n<x.n?' · 待拼齐':'')
    count(x.unit,x.n,n,Math.min(n,x.painted),!x.tracked,x.place,'跨游戏 · '+note,x.size,x.source)
    available-=n
   }
  }
  for(const x of groups.values()){
   x.short=Math.max(0,x.need-x.all)
   x.unready=Math.max(0,x.need-x.ready)
   x.unpainted=Math.max(0,x.need-x.painted)
   x.change=Math.max(0,x.weapons.length-x.unready)
  }
  return {groups:[...groups.values()],owned,key,game,current,catalog}
 }
 const gap=inv=>new Map(inv.groups.filter(x=>x.short).map(x=>[x.key,x.short]))
 function otherGames(game,id){
  return [...kitIndex].flatMap(([k,db])=>{
   const box=db.get(id)
   if(k===game||!box)return []
   const label=kitLabel(k)
   if(box.status==='old'||box.status==='preview'||box.partial)return [label+'（需核对）']
   const {cards}=kitCatalogs.get(k)
   // A shared SKU is only a lead. Count physical slots at most once and
   // keep alternative builds separate, without assigning any stock.
   const counts=[box,...box.variants||[]].map(b=>b.slots.reduce((n,s)=>
    n+(!s.physical&&s.units.some(code=>!cards[code].kind&&!cards[code].stockOnly)?s.models||0:0),0))
   const low=Math.min(...counts),high=Math.max(...counts)
   return [label+(high?'（每盒'+(low===high?'':low+'–')+high+' 个候选）':'（需核对）')]
  })
 }
 // Evaluate a physical build slot exactly once. Only one choice is legal for
 // each slot, even if several of its unit cards appear on the target list.
 function contents(inv,box,choices){
  const counts=new Map()
  let total=0,held=0
  box.slots.forEach((s,i)=>{
   const k=choices[i],c=inv.catalog.cards[k],n=s.models||0
   if(c.kind==='box'||c.kind==='part')return
   total+=n
   const code=inv.key(k),unit=inv.current(code)
   if(!unit||unit.kind||unit.stockOnly||s.physical){held+=n;return}
   counts.set(code,(counts.get(code)||0)+n)
  })
  return {counts,total,held}
 }
 function compare(inv,item,remaining=gap(inv),qty=1){
  let cover=0,duplicate=0
  const lines=[]
  for(const [code,count] of item.counts){
   const n=count*qty,used=Math.min(n,remaining.get(code)||0)
   if(used){
    lines.push([inv.groups.find(x=>x.key===code).name,used])
    cover+=used
   }
   if(inv.owned.has(code))duplicate+=n-used
  }
  return {cover,lines,duplicate,extra:qty*item.total-cover}
 }
 function bundle(inv,box,choices){
  const kit40={id:box.id,choices,...(box.build?{build:box.build}:{})}
  if(inv.game==='kt'){
   const wants=new Map(inv.groups.map(x=>[x.key,x.weapons.slice()]))
   const weapons=choices.map(k=>{
    const w=wants.get(k)?.shift()
    return inv.current(k)?.loadouts?.some(x=>x[0]===w)?w:''
   })
   if(weapons.some(Boolean))kit40.weapons=weapons
  }
  return {game:inv.game,box,kit40,...contents(inv,box,choices)}
 }
 function options(inv){
  const demand=gap(inv),all=[]
  if(!demand.size||!inv.catalog)return all
  for(const base of inv.catalog.boxes){
   if(base.status==='old'||base.status==='preview'||base.partial)continue
   const seen=new Set()
   for(let i=0;i<=(base.variants?.length||0);i++){
    const b=boxById40(base.id,i,inv.game)
    if(!b.slots.some(s=>s.units.some(k=>demand.has(inv.key(k)))))continue
    // Limit branching only on very large interchangeable kits. Retain the
    // combinations with the best coverage, including distinct partial builds.
    let choices=[{parts:[],counts:new Map(),score:0}]
    for(const s of b.slots){
     const relevant=s.units.filter(k=>demand.has(inv.key(k))&&!inv.current(inv.key(k))?.stockOnly)
     const ids=relevant.length?relevant:[s.units[0]]
     const out=new Map()
     for(const old of choices)for(const u of ids){
      const k=inv.key(u),counts=new Map(old.counts),n=old.counts.get(k)||0
      const add=s.physical?0:Math.max(0,Math.min(s.models||0,(demand.get(k)||0)-n))
      if(add)counts.set(k,n+add)
      const signature=JSON.stringify([...counts].sort())
      if(!out.has(signature))out.set(signature,{counts,score:old.score+add,parts:[...old.parts,u]})
     }
     choices=[...out.values()].sort((a,b)=>b.score-a.score).slice(0,64)
    }
    for(const x of choices){
     if(!x.score)continue
     const item=bundle(inv,b,x.parts)
     const signature=JSON.stringify([[...item.counts].sort(),item.total])
     if(!seen.has(signature)&&compare(inv,item).cover){seen.add(signature);all.push(item)}
    }
   }
  }
  return all
 }
 // Compare whole purchases, not per-model list prices. A small list admits
 // a bounded exact search. Large lists keep the best complete cover found.
 function recommend(inv,items,prices,mode){
  const candidates=items.map(x=>({...x,price:prices.get(wishKey(x))})).filter(x=>mode!=='price'||x.price)
  const needs=gap(inv),out=[],remaining=new Map(needs)
  const codes=[...needs.keys()].filter(k=>candidates.some(x=>x.counts.has(k)))
  const initial=codes.map(k=>needs.get(k))
  const lines=candidates.map(x=>({...x,vector:codes.map(k=>x.counts.get(k)||0),
   repeats:[...x.counts].reduce((n,[k,v])=>n+(inv.owned.has(k)?v:0),0)}))
  const owned=codes.map(k=>inv.owned.has(k))
  function cost(x,left,n){
   const extra=x.total-n
   if(mode==='price')return [x.price.cents,extra,1,0]
   const duplicate=mode==='spare'?left.reduce((s,v,i)=>s-(owned[i]?Math.min(v,x.vector[i]):0),x.repeats):0
   return [mode==='spare'?duplicate:1,extra,1,x.price?.cents??Infinity]
  }
  function earlier(a,b){
   for(let j=0;j<a.length;j++)if(a[j]!==b[j])return a[j]<b[j]
   return false
  }
  const remove=(left,x)=>left.map((n,i)=>Math.max(0,n-x.vector[i]))
  const saved=(left,x)=>left.reduce((n,v,i)=>n+Math.min(v,x.vector[i]),0)
  let left=initial,picks=[]
  while(left.some(Boolean)){
   let best,score
   for(const x of lines){
    const n=saved(left,x)
    if(!n)continue
    const test=cost(x,left,n).map(v=>v/n)
    if(!score||earlier(test,score)){score=test;best=x}
   }
   if(!best)break
   // Repeat only while all useful slots can still be spent together.
   const n=Math.max(1,Math.min(9999,...left.map((v,i)=>best.vector[i]&&v?Math.floor(v/best.vector[i]):Infinity)))
   picks.push({x:best,n})
   left=left.map((v,i)=>Math.max(0,v-best.vector[i]*n))
  }
  let budget=30000
  const cache=new Map()
  function solve(need){
   const first=need.findIndex(Boolean)
   if(first<0)return {cost:[0,0,0,0],picks:[]}
   const key=need.join(',')
   if(cache.has(key))return cache.get(key)
   let best
   for(const x of lines){
    if(--budget<0)return
    if(!x.vector[first])continue
    const child=solve(remove(need,x))
    if(!child)return
    const sum=cost(x,need,saved(need,x)).map((v,i)=>v+child.cost[i])
    if(!best||earlier(sum,best.cost))best={cost:sum,picks:[{x,n:1},...child.picks]}
   }
   cache.set(key,best)
   return best
  }
  if(initial.reduce((s,v)=>s+v,0)<=80){
   const result=solve(initial)
   if(result)picks=result.picks
  }
  for(const {x,n} of picks){
   const old=out.find(row=>row.item===x&&row.qty+n<=9999)
   if(old)old.qty+=n
   else out.push({item:x,qty:n})
  }
  let boxes=0,cents=0,unknown=0,extra=0
  for(const row of out){
   const {item,qty}=row
   row.match=compare(inv,item,remaining,qty)
   for(const [k,v] of item.counts)if(remaining.has(k))remaining.set(k,Math.max(0,remaining.get(k)-v*qty))
   boxes+=qty;extra+=row.match.extra
   if(item.price)cents+=qty*item.price.cents
   else unknown+=qty
  }
  return {out,boxes,cents,unknown,extra,remaining}
 }
 const teamKey=t=>t.game+'/'+t.i
 function teamURL(t){
  return kitGame(t.game).href+(t.editionNo===10?'?edition=10':'')
 }
 function unitURL(t,u){
  return teamURL(t)+(t.game==='hh'?'#e/'+u.id:'#u/'+encodeURIComponent(u.k))
 }
 const gear=['骰子和重掷标记','卷尺与测距工具','任务牌、目标点和状态标记','军表与规则速查','替换武器、磁吸配件与运输箱']
 function trip(team,plan){
  const id=teamKey(team),signature=JSON.stringify([team.name,team.fac,team.field.units.map(u=>[u.k,u.q,u.gear,u.relation])])
  const found=plan.trips.find(t=>t.id===id&&t.signature===signature&&t.items.length===team.field.units.length+gear.length)
  return found||{id,signature,items:team.field.units.concat(gear).map(checkRow),extra:[]}
 }
 return {empty,valid,id,checkRow,wishKey,done,prices,inventory,gap,otherGames,compare,contents,bundle,options,recommend,teamKey,teamURL,unitURL,gear,trip}
})()
