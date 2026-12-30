// Exact finite distributions for one weapon profile against a homogeneous target.
// Damage is allocated one attack at a time. Only AoS pools damage across models.
const combatMath=(()=>{
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
 const mean=xs=>xs.reduce((s,[x,p])=>s+x*p,0)
 const add=(xs,k,p)=>{if(p)xs.set(k,(xs.get(k)||0)+p)}
 function dice(raw,copies=1,limit=300){
  const s=String(raw).toUpperCase().replace(/\s/g,'').replace(/^(\d+)\+(\d*D[36])$/,'$2+$1')
  const match=s.match(/^(?:(\d*)D([36])(?:\+(\d+))?|(\d+))$/)
  if(!match)throw Error('攻击和伤害请填数字或骰式，例如 2、D3、2D6+1。')
  const count=match[2]?(+match[1]||1)*copies:0,sides=+match[2]||0,base=+(match[3]||match[4]||0)*copies
  if(match[1]==='0'||count*sides+base>limit||count+base<=0)throw Error('超出试算范围，'+(limit===300?'总攻击次数须在 1 到 300 之间。':'单次伤害须在 1 到 '+limit+' 之间。'))
  let d=new Map([[base,1]])
  for(let i=0;i<count;i++){
   const next=new Map()
   for(const [x,p] of d)for(let j=1;j<=sides;j++)add(next,x+j,p/sides)
   d=next
  }
  return [...d]
 }
 function skill(game,ws,target){
  if(ws===target)return 4
  if(game==='hh')return ws>=2*target?2:ws>target?3:target>=2*ws?6:5
  return ws>2*target?2:ws>target?3:target>2*ws?5:4
 }
 function wound(game,s,t){
  if(game==='40k')return s>=t*2?2:s>t?3:s===t?4:s*2<=t?6:5
  if(t-s>(game==='hh'?3:5))return 0
  return clamp(4+t-s,2,6)
 }
 // Split natural critical results from ordinary successes, then re-roll at most once.
 function roll(threshold,reroll,crit=7){
  const total=clamp(7-threshold,0,5)/6
  const factor=1+(reroll==='fail'?1-total:reroll==='one'?1/6:0)
  const critical=Math.min(total,Math.max(0,7-crit)/6)*factor
  return {total:total*factor,normal:total*factor-critical,critical}
 }
 function end(loss,x,info){
  let damage=0,kills=0,kill=0,survive=0
  const distribution=new Map()
  for(const [n,p] of loss){
   const dead=Math.floor(n/x.hp)
   damage+=n*p;kills+=dead*p
   if(dead>=x.goal)kill+=p
   if(dead<x.targets)survive+=p
   add(distribution,dead,p)
  }
  return {...info,damage,kills,kill,survive,distribution:[...distribution].sort((a,b)=>a[0]-b[0]),
   efficiency:x.points>0?100*damage/x.points:null,resilience:x.cost>0?100*(x.hp*x.targets-damage)/x.cost:null}
 }
 function damagePool(rolls,ignore,bonus=0){
  if(!ignore)return rolls.map(([d,p])=>[d+bonus,p])
  const dist=new Map()
  for(const [d,p] of rolls){
   let a=[1]
   for(let i=0;i<d+bonus;i++){
    const b=new Array(a.length+1).fill(0)
    a.forEach((v,j)=>{b[j]+=v*ignore;b[j+1]+=v*(1-ignore)})
    a=b
   }
   a.forEach((v,i)=>add(dist,i,v*p))
  }
  return [...dist]
 }
 function resolve(x){
  if(x.game==='kt')return skirmish(x)
  const hh=x.game==='hh',aos=x.game==='aos',tow=x.game==='tow',forty=x.game==='40k'
  const vehicle=hh&&x.vehicle,ap=x.ap||0
  const attacks=dice(x.attacks,x.count),damage=dice(x.damage,1,60)
  const hp=x.hp*x.targets
  const aim=x.hit-(x.hitMod||0)
  const high=hh&&x.critical>0
  const critical=high?x.critical:forty||aos?x.critical||6:7
  const hits=x.auto?{total:1,normal:high?0:1,critical:high?1:0}:roll(forty?Math.min(6,aim):aim,x.reroll,critical)
  // AoS 17.0 FAQ: Crit (Mortal) resolves immediately even if the modified
  // attack missed. Count only the retained die, never a discarded re-roll.
  let immediateMiss=0
  if(aos&&x.mortal&&!x.auto&&critical<aim){
   const missedCrits=(Math.min(7,aim)-critical)/6
   const retained=x.reroll==='fail'?1-roll(aim).total:x.reroll==='one'?7/6:1
   immediateMiss=missedCrits*retained
  }
  const table=vehicle?x.tough-x.strength+1:aos?x.wound:wound(x.game,x.strength,x.tough)
  const threshold=vehicle?table:table?Math.max(2,table-(x.woundMod||0)):0
  const injuries=vehicle?{total:clamp(7-threshold,0,6)/6,critical:0}:roll(threshold?forty?Math.min(6,threshold):threshold:7,x.rewound,x.breach||6)
  const protection=extra=>{
   const armour=vehicle||!x.save||hh&&ap&&ap<=x.save?0:roll(hh?x.save:x.save+ap+extra-(x.saveMod||0)).total
   const inv=x.inv?roll(x.inv).total:0
   return tow?(1-armour)*(1-inv):1-Math.max(armour,inv)
  }
  const normal=protection(0),pass=x.devastate?1:x.breach?protection(0):protection(x.bane||0)
  const mitigation=x.ward?roll(x.ward).total:0
  const ignore=hh||tow?0:mitigation,retained=hh||tow?1-mitigation:1
  const saveCrit=x.breach?1-(x.inv?roll(x.inv).total:0):pass
  const pool=damagePool(damage,ignore)
  const ordinary=(injuries.total-injuries.critical)*normal
  const piercing=injuries.critical*saveCrit
  const unsaved=(ordinary+piercing)*retained
  const hitEffect=unsaved*mean(pool)
  const hitDie=high&&!vehicle?damagePool(damage,ignore,1):pool
  const criticalEffect=high&&!vehicle?(x.breach?saveCrit:normal)*retained:x.mortal?1:x.lethal?normal*retained:unsaved
  const extra=x.sustained||0
  const raw=mean(attacks)*(hits.normal*hitEffect+(hits.critical+immediateMiss)*criticalEffect*mean(hitDie)+hits.critical*extra*hitEffect)
  // A distribution over actual wounds lost encodes the wounded model at the head of the group.
  function apply(src,chance,amounts){
   if(!chance)return src
   const next=new Map()
   for(const [lost,p] of src){
    if(lost===hp){add(next,hp,p);continue}
    add(next,lost,p*(1-chance))
    const remain=aos?hp-lost:x.hp-lost%x.hp
    for(const [n,q] of amounts)add(next,lost+Math.min(remain,n),p*chance*q)
   }
   return next
  }
  const freq=new Map(attacks),result=new Map()
  let state=new Map([[0,1]])
  for(let i=1;i<=attacks.at(-1)[0];i++){
   if(hits.critical&&extra){
    let branch=apply(state,criticalEffect,hitDie)
    for(let j=0;j<extra;j++)branch=apply(branch,unsaved,pool)
    const base=apply(state,unsaved,pool),next=new Map()
    for(const [n,p] of state)add(next,n,p*(1-hits.total))
    for(const [n,p] of base)add(next,n,p*hits.normal)
    for(const [n,p] of branch)add(next,n,p*hits.critical)
    state=next
   }else if(high&&!vehicle){
    const next=new Map()
    for(const [n,p] of apply(state,unsaved,pool))add(next,n,p*hits.normal)
    for(const [n,p] of apply(state,criticalEffect,hitDie))add(next,n,p*hits.critical)
    for(const [n,p] of state)add(next,n,p*(1-hits.total))
    state=next
   }else state=apply(state,hits.normal*unsaved+(hits.critical+immediateMiss)*criticalEffect,pool)
   if(freq.has(i))for(const [n,p] of state)add(result,n,p*freq.get(i))
  }
  return end(result,x,{hit:hits.total,wound:injuries.total,pass:normal,raw,attacks:mean(attacks),threshold,
   glance:vehicle&&table>=2&&table<=7?1/6:0})
 }

 // Kill Team resolves a pool, never a sequence of independent saves.
 function poolOutcomes(n,r,cover=false,rend=false){
  let d=new Map([[cover?1:0,1]])
  for(let i=cover?1:0;i<n;i++){
   const next=new Map()
   for(const [k,p] of d){
    add(next,k,p*(1-r.total));add(next,k+1,p*r.normal);add(next,k+32,p*r.critical)
   }
   d=next
  }
  return [...d].map(([k,p])=>{
   const a=k%32,c=k>>5
   return rend&&c&&a?[a-1,c+1,p]:[a,c,p]
  })
 }
 function blocked(a,c,d,s,normal,critical){
  let least=a*normal+c*critical
  for(let i=0;i<=Math.min(c,s);i++)for(let j=0;j<=Math.min(c-i,Math.floor(d/2));j++){
   const harm=Math.max(0,a-(s-i)-(d-2*j))*normal+(c-i-j)*critical
   least=Math.min(least,harm)
  }
  return least
 }
 function duel(a,c,d,s,x){
  let loss=0,back=0
  while(a+c>0||d+s>0){
   if(c||a){
    if(c){loss+=x.critDamage;c--}else{loss+=+x.damage;a--}
    if(loss>=x.hp)break
   }
   if(!d&&!s)continue
   if(x.parry&&s&&c){s--;c--}
   else if(x.parry&&a){a--;if(d)d--;else s--}
   else if(s){s--;back+=x.counterCrit}
   else{d--;back+=x.counterDamage}
   if(back>=x.ownHp)break
  }
  return [loss,back]
 }
 function skirmish(x){
  const r=roll(Math.min(6,x.hit-(x.hitMod||0)),x.reroll,x.critical||6)
  const pool=poolOutcomes(+x.attacks,r,false,x.rend)
  const save=roll(x.save||7,'',6)
  const guard=x.melee?poolOutcomes(x.counter,roll(x.counterHit,'',x.counterLethal||6),false,x.counterRend):null
  const cache=new Map(),loss=new Map()
  let raw=0,back=0,pass=0,down=0
  for(const [a,c,p] of pool){
   const n=Math.max(0,x.defence-(x.pierceCrit&&!c?0:x.ap))
   if(!guard&&!cache.has(n))cache.set(n,poolOutcomes(n,save,!!n&&x.cover))
   for(const [d,s,q] of guard||cache.get(n)){
    const [harm,reply]=x.melee?duel(a,c,d,s,x):[blocked(a,c,d,s,+x.damage,x.critDamage),0]
    if(harm)pass+=p*q
    if(reply>=x.ownHp)down+=p*q
    back+=Math.min(reply,x.ownHp)*p*q
    raw+=harm*p*q
    add(loss,Math.min(harm,x.hp),p*q)
   }
  }
  return end(loss,x,{hit:r.total,wound:null,pass,raw,back,down,attacks:+x.attacks})
 }
 return {resolve,dice,roll,wound,skill,blocked}
})()
