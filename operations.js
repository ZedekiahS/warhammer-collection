// Optional local mission packs. A battle owns its choices and observations.
// Persist the awards as well, so replacing a season never changes old results.
const operations=(()=>{
 const packs=JOURNALS.operations||{},sides=['我方','对手'],both=fn=>[fn(0),fn(1)]
 const live=b=>b?.ops&&packs[b.game]?.id===b.ops.id?packs[b.game]:null
 const plan=b=>live(b)?.plans[b.ops.plan]
 const sum=xs=>xs.reduce((n,v)=>n+v,0)
 const int=(x,max,min=0)=>Number.isInteger(x)&&x>=min&&x<=max
 const distinct=xs=>new Set(xs).size===xs.length
 const range=n=>Array.from({length:n},(_,i)=>i)
 const pair=(x,test)=>Array.isArray(x)&&x.length===2&&x.every(test)
 const at=(b,t,i)=>b.rounds[t]?.op?.[i]||{}
 const amount=(b,i,key,end=b.rounds.length)=>sum(b.rounds.slice(0,end).map((_,t)=>at(b,t,i)[key]||0))
 const turnWord=b=>b.ops?(b.game==='kt'?'转折点':'战斗轮'):'回合'
 const cap=b=>({hh:6,aos:5,kt:4,tow:b.ops?.end===1?9:b.ops?.end===2?Infinity:6})[b.game]
 const costList=s=>s?s.split(/[，,\s、]+/).map(Number):[]
 const tac=(b,i)=>live(b).cards[b.ops.players[i].tac]
 const active=(check,t)=>check.when==='all'||(check.when==='first')===(t===0)
 const first=(b,t)=>at(b,t,0).first||0
 const seizes=(b,t,i,rounds)=>{
  if(!t||first(b,t)!==i+1||first(b,t-1)!==2-i||at(b,t,0).winner!==i+1)return false
  const prior=j=>sum(b.rounds.slice(0,t).map((r,k)=>r.score[j]+rounds[k][j]))
  return prior(1-i)-prior(i)<11
 }
 function hhValue(b,i,j,t){
  return plan(b).values[j]+(at(b,t,0).fault===j+1?1:0)+(b.ops.final[i]['worth'+j]||0)
 }
 function hhPrimary(b,t,i){
  const o=b.ops,m=plan(b),s=at(b,t,i)
  if(!m.values.length){
   const lost=costList(s.cost)
   return sum(lost.map(n=>Math.max(1,Math.round(n/100))))+(s.aftermath||0)+2*(s.challenge||0)
    +(s.elites||0)+(s.prime||0)+(s.line||0)
  }
  if(!o.hammer&&!t)return 0
  const claims=o.hammer?o.final[i]:s
  return sum(m.values.map((_,j)=>{
   const held=claims['held'+j]
   return held===2?1:held?hhValue(b,i,j,t):0
  }))
 }
 function longestCode(b,i){
  let longest=0,n=0
  for(let j=1;j<=6;j++){n=amount(b,i,'code'+j)?n+1:0;longest=Math.max(longest,n)}
  return longest
 }
 function ktScores(b){
  const p=live(b),o=b.ops,m=plan(b),last=b.rounds.length-1
  const stats=both(()=>({crit:0,kill:0,tac:0,kills:0,bonus:0})),turns=[]
  for(let t=0;t<=last;t++)turns.push(both(i=>{
   const s=at(b,t,i),a=stats[i],old=a.crit+a.tac+a.kill
   a.kills+=s.kills||0
   a.kill=p.grades[o.players[1-i].size].filter(n=>n<=a.kills).length
   a.tac=Math.min(6,a.tac+(s.tac||0))
   let crit=(s.crit||0)+(s.action||0)
   if(['secure','transmit','key','unlock'].includes(m.kind)){
    const n=s.mark||0
    crit+=Number(n>(at(b,t,1-i).mark||0))+Number(!!n&&['secure','transmit'].includes(m.kind))
   }
   a.crit=Math.min(6,a.crit+crit)
   return a.crit+a.tac+a.kill-old
  }))
  const end=both(i=>{
   const a=stats[i],f=o.final[i],kill=a.kill+Number(a.kill>stats[1-i].kill)
   const crit=Math.min(6,a.crit+(m.kind==='sequence'?longestCode(b,i):f.crit||0))
   const task=Math.min(6,a.tac+(f.blood||0)+(f.anointed||0))
   a.finished=[crit,kill,task]
   a.bonus=Math.ceil(a.finished[o.players[i].major]/2)
   return crit-a.crit+kill-a.kill+task-a.tac+a.bonus
  })
  return {turns,end,stats}
 }
 function broken(b,i){
  const o=b.ops
  return o.end===2&&o.final[i].left<Math.floor(o.players[i].strength/4)
 }
 function oldWorldEnd(b,i){
  const o=b.ops,s=o.final[i],c=live(b).cards[o.players[i].secret]
  const secret=c?.kind==='standards'?Math.max(0,Math.min(3,(s.flags||0)-1))*50:(c?.vp||0)*(s.secret||0)
  return (s.loss||0)+100*(s.general||0)+50*((s.flags||0)+(s.standard||0))+500*Number(broken(b,1-i))
   +100*(s.convoy||0)+250*(s.destroyed||0)+200*(s.feature||0)+sum(range(4).map(j=>s['zone'+j]||0))+secret
 }
 function calculate(b){
  const p=live(b),o=b.ops,m=plan(b),turns=[]
  if(b.game==='kt')return ktScores(b)
  for(let t=0;t<b.rounds.length;t++)turns.push(both(i=>{
   const s=at(b,t,i)
   if(b.game==='hh')return (o.hammer?0:hhPrimary(b,t,i))+(t?0:(s.firstStrike||0)*m.vp[3])
   if(b.game==='tow')return 100*(s.hill||0)+30*(s.mark||0)
   const checks=sum(m.checks.map((c,j)=>active(c,t)&&s['goal'+j]?c.vp:0))
   const steps=sum(o.players[i].cards.map((id,j)=>s['step'+j]?p.cards[id].steps[amount(b,i,'step'+j,t)]?.vp||0:0))
   return checks+steps
  }))
  const end=both(i=>{
   if(b.game==='tow')return oldWorldEnd(b,i)
   if(b.game==='aos')return 0
   const s=o.final[i]
   return (o.hammer?hhPrimary(b,turns.length-1,i):0)+(s.leader?m.vp[0]+s.leader-1:0)
    +(s.giant||0)*m.vp[1]+(s.through?m.vp[2]+(s.vanguard||0):0)
  })
  return {turns,end}
 }
 function record(b){
  if(!live(b))return
  const {turns,end}=calculate(b)
  const awards={turns,end}
  if(b.game==='tow'){
   awards.bands=live(b).bands.find(a=>a[0]>=b.ops.limit).slice(1)
   awards.bothBroken=broken(b,0)&&broken(b,1)
  }
  b.ops={...b.ops,awards}
 }
 function points(b,t,finish=b.done){
  const a=b.ops?.awards
  return both(i=>b.rounds[t].score[i]+(a?.turns[t][i]||0)+(finish&&t===b.rounds.length-1&&a?a.end[i]:0))
 }
 const totals=(b,finish=b.done)=>both(i=>sum(b.rounds.map((_,t)=>points(b,t,finish)[i])))
 function band(b){
  const [x,y]=totals(b,true),a=b.ops.awards,d=Math.abs(x-y)
  const grade=Math.min(a.bothBroken?1:3,a.bands.filter(n=>d>n).length)
  const n=x>y?grade:-grade
  return {grade,label:['平局','小胜','大胜','压倒性胜利'][grade],tp:[3+n,3-n]}
 }
 const decision=b=>b.ops&&b.game==='tow'&&!band(b).grade?'draw':''
 const judge=b=>b.ops&&b.game==='tow'?'按赛制分差判定':'按总分判定'
 function endLabel(b){
  if(!b.ops||b.game!=='tow')return ''
  const v=band(b)
  return ' · '+v.label+' · 赛事分 '+v.tp.join(' − ')
 }
 function progress(b){
  const o=b.ops,t=b.rounds.length-1,d=at(b,t,0).die
  if(!o)return {next:!b.ops40||t<4}
  if(!live(b))return {next:false}
  if(t+1>=cap(b))return {next:false,tip:'已到本场最后一轮，核对后可结束对战。'}
  if(b.game==='hh'&&t===4)return {next:d>=4,tip:d?d>=4?'加赛一轮。':'战斗结束。':'由先手方掷 D6，4+ 加赛。'}
  if(b.game==='tow'){
   if(o.end===1&&t>=4)return {next:!!d&&d+t+1<10,tip:d?d+t+1<10?'继续下一轮。':'战斗结束。':'掷 D6 加上轮数，达到 10 即结束。'}
   if(broken(b,0)||broken(b,1))return {next:false,tip:'已有军队崩溃，核对终局强度后结束。'}
  }
  return {next:true}
 }

 function ktTypes(team,brief){
  if(!team)return []
  const extra=team.aspects.map(x=>x[1]).filter(t=>!brief||brief.allowed.includes(t))
  return [...team.types,...extra]
 }
 const ownedCard=(b,i,c)=>c?at(b,c-1,0).winner===2-i:b.ops.deployer===2-i
 function setupValid(b,p,m){
  const o=b.ops,players=o.players,card=x=>int(x,p.cards.length-1)
  const deck=xs=>Array.isArray(xs)&&xs.every(card)&&distinct(xs)
  if(b.game==='hh')return int(o.deploy,p.maps.length-1)&&typeof o.hammer==='boolean'&&(!o.hammer||m.values.length>0)
  if(b.game==='aos')return players.every(s=>deck(s.cards)&&s.cards.length<=2)
  if(b.game==='kt')return int(o.zone,p.zones.length-1)&&int(o.map,6,1)&&int(o.deployer,2)&&players.every(s=>
   int(s.size,14,5)&&int(s.team,p.teams.length-1,-1)&&int(s.major,2)&&card(s.tac)
   &&(s.team<0||ktTypes(p.teams[s.team]).includes(p.cards[s.tac].type)))
  if(b.game==='tow')return int(o.limit,999999,1)&&typeof o.event==='string'&&int(o.end,2)
   &&Array.isArray(o.extras)&&distinct(o.extras)&&o.extras.every(k=>p.extras.some(c=>c.kind===k)&&(!m.allowed||m.allowed.includes(k)))
   &&(!m.feature||o.extras.includes('feature'))&&(!m.markers||o.markers===m.markers)
   &&(o.extras.includes('strategic')?int(o.markers,4,2):o.markers===0)
   &&players.every(s=>(o.end!==2||int(s.strength,999999,1))&&deck(s.deck)
    &&(s.deck.length===6?s.deck.includes(s.secret):!s.deck.length&&s.secret===-1))
 }
 function conflict(b){
  const o=b.ops,m=plan(b),rounds=b.game==='aos'&&calculate(b).turns
  const last=b.rounds.length-1
  for(let t=0;t<=last;t++){
   const [one,two]=both(i=>at(b,t,i)),total=key=>(one[key]||0)+(two[key]||0)
   if(b.game==='hh'){
    if(one.fault&&one.fault===at(b,t-1,0).fault)return '连续两轮不能是同一震区，请重掷。'
    if(t===4&&t<last&&!(one.die>=4))return '进入第六轮需要第五轮的骰点达到 4。'
    if(o.hammer&&m.values.some((_,j)=>o.final.every(s=>s['held'+j])))return '终局同一目标不能同时由双方控制。'
   }
   if(b.game==='kt'){
    if(['loot','align','sacred'].includes(m.kind)&&total('crit')>3||m.kind==='sacred'&&total('action')>3)return '本转折点只有 3 枚目标标记，请核对双方记录。'
    if(total('mark')>3)return '双方控制的目标合计超过了 3 个。'
    if(range(6).some(j=>total('code'+(j+1))>1)||sum(range(6).map(j=>total('code'+(j+1))))>3)return '本转折点只能有 3 个互不重复的代码。'
   }
   if(b.game==='tow'){
    if(total('hill')>2||total('mark')>o.markers*2)return '每轮有两个玩家回合，请检查双方的控制次数。'
    if(o.end===1&&t>=4&&t<last&&(!one.die||one.die+t+1>=10))return '随机局长的骰点与已有轮数不符。'
   }
   for(let i=0;i<2;i++){
    const s=at(b,t,i),f=o.final[i],player=o.players[i]
    if(b.game==='hh'){
     const units=costList(s.cost).length
     if((s.prime||0)>units||(s.elites||0)>units||!units&&s.line)return '请先按军表逐支填入被歼灭单位的分值，额外加分不能超过单位数量。'
     if(m.kind==='unknown'&&m.values.some((_,j)=>(o.hammer?f:s)['held'+j]&&!f['worth'+j]))return '请先记录这枚标记对该方的分值。'
    }
    if(b.game==='aos'){
     if(m.checks.some((c,j)=>s['goal'+j]&&((c.requires||[]).some(k=>!s['goal'+k])||(c.excludes||[]).some(k=>s['goal'+k]))))
      return '目标条件相互矛盾，请核对本回合的控制情况。'
     if(sum(m.checks.map((c,j)=>s['goal'+j]?c.vp:0))>10)return '本回合的主目标组合不成立，请检查战场上剩余的目标点。'
     if(player.cards.some((_,j)=>s['step'+j])&&seizes(b,t,i,rounds))return '第 '+(t+1)+' 轮'+sides[i]+'夺取了主动权，须先取消该轮战术。'
     if(player.cards.some((_,j)=>amount(b,i,'step'+j)>3))return '该战术卡已经全部完成。'
    }
    if(b.game==='kt'){
     if(amount(b,i,'kills')>o.players[1-i].size)return '只计入击杀行动认可的失能人数，不能超过对方有效人数。'
     if(f.anointed>(f.blood||0))return '受膏数量不能超过染血数量。'
     if(['key','unlock'].includes(m.kind)&&sum(b.rounds.map((_,j)=>Number(!!at(b,j,i).action)))>1)return '该任务行动整场只计第一次。'
     if(m.kind==='unlock'&&f.crit&&f.crit!==amount(b,i,'action')+1)return '请按先前输入代码的位置设置终局目标。'
     for(let j=0;j<=t;j++)if(s['spent'+j]&&(!ownedCard(b,i,j)||amount(b,i,'spent'+j)>1))return '这张先手权卡未获得或已使用。'
    }
    if(b.game==='tow'&&o.end===2&&f.left>player.strength)return '剩余强度不能超过开局强度。'
   }
  }
  if(b.game==='tow'){
   const [a,c]=o.final
   if(a.feature&&c.feature||range(4).some(i=>a['zone'+i]&&c['zone'+i]))return '同一地标或象限只能由一方控制。'
   if(sum(o.final.map(s=>(s.convoy||0)+(s.destroyed||0)))>2)return '控制与摧毁的辎重车总共不能超过两辆。'
  }
  return ''
 }
 const formState=s=>s&&typeof s==='object'&&!Array.isArray(s)
 const listValue=x=>typeof x==='string'&&x.length<=4096&&(!x||/^\d{1,6}(?:[，,\s、]+\d{1,6})*$/.test(x))
 const fields=s=>formState(s)&&Object.entries(s).every(([k,x])=>k==='cost'?listValue(x):int(x,999999))
 const scores=xs=>pair(xs,n=>int(n,999999999))
 // Imported journals may contain numbers the selected card never offered.
 // Restrict entries to active controls before accepting a recomputed score.
 function observations(b,p,m){
  const o=b.ops,limit=999999
  const fits=(s,keys)=>Object.entries(s).every(([k,x])=>Object.hasOwn(keys,k)&&
   (k==='cost'?listValue(x):Array.isArray(keys[k])?keys[k].includes(x):int(x,keys[k])))
  return o.players.every((player,i)=>{
   const end={},base={},f=o.final[i]
   if(b.game==='hh'){
    Object.assign(end,{leader:2,giant:1,through:1})
    if(f.through)end.vanguard=limit
    if(m.kind==='unknown')m.values.forEach((_,j)=>end['worth'+j]=3)
    if(!m.values.length){
     base.cost=true
     if(m.kind==='attrition')Object.assign(base,{elites:limit,prime:limit,line:limit})
     else base[m.kind]=limit
    }
   }
   if(b.game==='kt'){
    base.kills=o.players[1-i].size
    if(m.kind==='key')end.crit=2
    if(m.kind==='unlock')end.crit=[0,2,3]
    if(tac(b,i).kind==='blood')Object.assign(end,{blood:3,anointed:3})
   }
   if(b.game==='tow'){
    Object.assign(end,{loss:limit,flags:limit,standard:1,general:1})
    if(o.end===2)end.left=player.strength
    if(m.kind==='hill')base.hill=2
    if(o.markers)base.mark=o.markers*2
    if(o.extras.includes('baggage'))Object.assign(end,{convoy:2,destroyed:1})
    if(o.extras.includes('feature'))end.feature=1
    if(o.extras.includes('quarters'))for(let j=0;j<4;j++)end['zone'+j]=[0,100,150,200]
    const c=p.cards[player.secret]
    if(c&&c.kind!=='standards')end.secret=c.kind==='repeat'?limit:1
   }
   const ok=b.rounds.every((_,t)=>{
    const turn={...base}
    if(b.game==='hh'){
     if(!t)turn.firstStrike=1
     if(!i&&m.kind==='fault')turn.fault=4
     if(!i&&t===4)turn.die=6
     if(o.hammer||t)m.values.forEach((_,j)=>(o.hammer?end:turn)['held'+j]=m.group===p.plans[0].group?2:1)
    }
    if(b.game==='aos'){
     if(!i){turn.first=2;if(t)turn.winner=2}
     m.checks.forEach((c,j)=>{if(active(c,t))turn['goal'+j]=1})
     player.cards.forEach((_,j)=>turn['step'+j]=1)
    }
    if(b.game==='kt'){
     if(!i)Object.assign(turn,{first:2,winner:2})
     for(let j=0;j<=t;j++)turn['spent'+j]=1
     if(t){
      if(tac(b,i).kind!=='blood')turn.tac=2
      if(['secure','transmit','key','unlock'].includes(m.kind))turn.mark=3
      if(['loot','align'].includes(m.kind))turn.crit=2
      if(m.kind==='sacred')Object.assign(turn,{crit:3,action:3})
      if(m.kind==='signal')Object.assign(turn,{crit:1,action:2})
      if(m.kind==='key')turn.action=1
      if(m.kind==='unlock')turn.action=2
      if(m.kind==='sequence')for(let j=1;j<=6;j++)turn['code'+j]=1
     }
    }
    if(b.game==='tow'&&!i&&o.end===1&&t>=4&&t<8)turn.die=6
    return fits(at(b,t,i),turn)
   })
   return ok&&fits(f,end)
  })
 }
 function valid(b){
  if(b.ops===undefined)return true
  const o=b.ops,a=o?.awards,p=live(b)
  if(!formState(o)||b.ops40||!['hh','aos','kt','tow'].includes(b.game)||b.decks.some(x=>x.length)
   ||typeof o.id!=='string'||!o.id||typeof o.title!=='string'||!int(o.plan,9999)||!pair(o.players,formState)||!pair(o.final,fields)
   ||!b.rounds.every(r=>r.op===undefined||pair(r.op,fields))
   ||!Array.isArray(a?.turns)||a.turns.length!==b.rounds.length||!a.turns.every(scores)||!scores(a.end)
   ||b.game==='tow'&&(!Array.isArray(a.bands)||a.bands.length!==3||!a.bands.every(n=>int(n,999999))||typeof a.bothBroken!=='boolean'))return false
  if(!p)return true
  const m=plan(b)
  if(!m||b.rounds.length>cap(b)||!setupValid(b,p,m)||!observations(b,p,m)||conflict(b))return false
  const clone={...b}
  record(clone)
  const expected=clone.ops.awards
  return a.turns.every((row,t)=>row.every((n,i)=>n===expected.turns[t][i]))&&a.end.every((n,i)=>n===expected.end[i])
   &&(b.game!=='tow'||a.bands.every((n,i)=>n===expected.bands[i])&&a.bothBroken===expected.bothBroken)
 }

 const html=t=>`<p class="op-text">${esc(t)}</p>`
 const hint=t=>`<p class="bl-tip">${esc(t)}</p>`
 const detail=(title,body,open=false)=>`<details class="op-detail"${open?' open':''}><summary>${esc(title)}</summary>${body}</details>`
 const opt=(k,t,on=false,off=false)=>`<option value="${esc(k)}"${on?' selected':''}${off?' disabled':''}>${esc(t)}</option>`
 const opts=(rows,n)=>rows.map((r,i)=>opt(i,typeof r==='string'?r:r.n,n===i)).join('')
 const label=(n,t)=>`<label><span>${esc(n)}</span>${t}</label>`
 const pairs=fn=>`<div class="bl-pair">${both(fn).join('')}</div>`
 const side=(i,t)=>`<section class="op-side" data-op-side="${i}"><h4>${sides[i]}</h4>${t}</section>`
 const section=(t,v)=>`<div class="op-head"><b>${esc(t)}</b><span>${esc(v)}</span></div>`
 const cardDetail=c=>detail(c.n+(c.en?' · '+c.en:''),html(c.t)+(c.steps||[]).map(s=>section(s.n,'+'+s.vp+' VP')+html(s.t)).join(''))
 const endings=['固定 6 轮','随机局长','崩溃点']
 const major=['关键行动','击杀行动','战术行动']
 const random=xs=>xs[Math.floor(Math.random()*xs.length)]
 function showMap(map){
  const d={corners:'M0 0H36V15A9 9 0 0 0 27 24H0Z',short:'M0 0H24V48H0Z',long:'M0 0H72V12H0Z',
   flank:'M0 0H72V24Z',push:'M12 0H60V15H12Z',spear:'M0 0H12L27 24 12 48H0Z'}[map.kind]
  return `<div class="ops40-plan"><svg role="img" aria-label="${esc(map.n)}部署区" viewBox="-1 -1 74 50">
   <path fill="#14171a" stroke="#947952" stroke-width=".36" d="M0 0H72V48H0Z"/>
   <path fill="#7b3028" stroke="#e29171" stroke-width=".35" d="${d}"/>
   <path fill="#2d5269" stroke="#83bfd8" stroke-width=".35" transform="rotate(180 36 24)" d="${d}"/>
   <path stroke="#f3d698" stroke-width=".22" stroke-dasharray="1 1" d="M0 24H72M36 0V48"/>
   <circle cx="36" cy="24" r=".65" fill="#f3d698"/></svg>
   <div><b>${esc(map.n)} · 72″ × 48″</b>${html(map.t)}<small>双方部署区以红、蓝区分，虚线为中线。</small></div></div>`
 }
 // Schematics use normalized coordinates. Only draw geometry from validated data.
 function layout(p,m,o){
  const kt=p.layouts?.[o.zone]?.[o.map-1],map=kt||m.layout
  if(!map)return ''
  const aos=!!map.goals,tomb=kt&&['right','bottom'].includes(kt.edge)
  const h=tomb?517:aos||kt?440:400,mid=h/2
  const title=kt?p.zones[o.zone]+' · 地图 '+o.map:m.n+(aos?' · 北 ↑':' · 72″ × 48″ 示例')
  const pos=(x,y)=>`translate(${6*x} ${h*y/100})`
  const label=(x,y,t,size=26)=>`<text x="${x}" y="${y}" dy=".35em" font-size="${size}" fill="#fff6e1" text-anchor="middle">${esc(t)}</text>`
  const pin=(x,y,t,c='#282219')=>`<g transform="${pos(x,y)}"><circle r="23" fill="${c}" stroke="#f9d497" stroke-width="3"/>${label(0,0,t)}</g>`
  let diagram='',note
  if(kt){
   const across=['left','right'].includes(kt.edge),width=across?600:h,depth=tomb?93:across?80:60
   const band=(x,w,c,alpha)=>`<rect x="${across?x:0}" y="${across?0:x}" width="${across?w:600}" height="${across?h:w}" fill="${c}" fill-opacity="${alpha}"/>`
   for(const i of [0,1]){
    const c=(!!i===!!tomb)?'#5095b8':'#ca6044'
    diagram+=band(i*width/2,width/2,c,.27)+band(i?width-depth:0,depth,c,.86)
   }
   diagram+=`<path d="${across?'M300 0V'+h:'M0 '+mid+'H600'}" class="op-axis"/>`
   diagram+=map.points.map(([x,y],i)=>pin(x,y,i+1)).join('')
   note='深色带为部署区，虚线分隔双方半场。三个圆点示意目标位置，编号只为方便指认。墙体、门与地形以战区原图为准。'
  }else{
   map.zones.forEach((areas,i)=>{
    for(const area of areas)diagram+=`<polygon points="${area.map(([x,y])=>[x*6,h*y/100].join(',')).join(' ')}" fill="${i?'#254b62':'#672b25'}" stroke="${i?'#689eb7':'#c27560'}" stroke-width="2"/>`
   })
   for(const f of (aos?[.25,.5,.75]:[.5]))diagram+=`<path d="M0 ${f*h}H600M${f*600} 0V${h}" class="op-axis"/>`
   if(aos){
    const key={L:['狮','#9d342a'],S:['日','#885909'],C:['彗','#245588'],H:['海','#161614']}
    diagram+=map.terrain.map(([k,x,y])=>{
     const large=k.toUpperCase(),r=k===large?30:18
     return `<g transform="${pos(x,y)}"><rect x="-${r}" y="-${r}" width="${2*r}" height="${2*r}" rx="6" fill="#181e20" stroke="#d1b68b" stroke-width="2"/>${label(0,0,{A:'障',O:'遮',P:'力'}[large],r===30?26:22)}</g>`
    }).join('')
    diagram+=map.goals.map(([k,x,y])=>pin(x,y,...key[k])).join('')
    note='红蓝为双方领地，进攻方先选。圆点代表金狮、逐日者、彗星后裔、海尔登海因。方块标示推荐地形，大小区分中型和小型。障为区域地形或障碍，遮为遮蔽地形，力为力量之地。'
   }else{
    if(m.kind==='meeting'){
     diagram+='<circle cx="300" cy="200" r="75" fill="#191c21" stroke="#cfb68b" stroke-width="2"/>'
     diagram+=label(150,100,'B1')+label(450,100,'A2')+label(150,300,'A1')+label(450,300,'B2')
    }else diagram+=label(450,45,'A')+label(150,355,'B')
    if(m.kind==='hill')diagram+='<ellipse cx="300" cy="200" rx="75" ry="50" fill="#52502d" stroke="#c7be88" stroke-width="2"/>'+label(300,o.extras?.includes('feature')?171:200,'山丘',23)
    const feature=o.extras?.includes('feature')
    if(feature&&o.markers!==3)diagram+=pin(50,50,'标')
    const points={2:[[50,25],[50,75]],3:[[25,50],[50,50],[75,50]],4:[[25,50],[50,25],[75,50],[50,75]]}
    diagram+=(points[o.markers]||[]).map(([x,y],i)=>pin(x,y,feature&&x===50&&y===50?'标':i+1)).join('')
    note=map.note+(o.markers?' 数字标出战略要地。':'')+(feature?(o.markers===3?' 中央“标”兼为地标和第 2 个要地。':' “标”代表特殊地标。'):'')
   }
  }
  return `<div class="ops40-plan op-layout"><svg viewBox="0 0 600 ${h}" role="img" aria-label="${esc(title)}部署示意">${diagram}</svg>
   <div><b>${esc(title)}</b>${html(note)}<small>简图用于定位，不能直接量距。 <a href="${esc(map.url)}" target="_blank" rel="noopener noreferrer">核对原图 ↗</a></small></div></div>`
 }
 function setup(form,current,chosen,logs){
  const e=form.elements,manual=form.querySelector('.bl-deckedit'),host=document.createElement('div')
  host.className='op-pack ops40-setup'
  manual.before(host)
  const find=q=>host.querySelector(q),all=q=>[...host.querySelectorAll(q)]
  const game=()=>e.game.value,pack=()=>packs[game()],mission=()=>pack().plans[+e.opPlan.value]
  const sel=(name,title,values,roll='')=>label(title,`<span class="ops40-select"><select name="${name}">${values}</select>${roll?`<button type="button" class="act6" data-roll="${name}">${roll}</button>`:''}</span>`)
  const box=(name,title,value,min=1,max=999999)=>label(title,`<input type="number" name="${name}" value="${value}" min="${min}" max="${max}" required>`)
  const chk=(name,title,on,lock=false)=>`<label class="op-check"><input type="checkbox" name="${name}"${on?' checked':''}${lock?' disabled':''}>${esc(title)}</label>`
  const list=()=>logs.filter(b=>b.game==='tow'&&b.ops?.id===pack().id&&e.opEvent?.value.trim()&&b.ops.event===e.opEvent.value.trim())
  const prior=i=>list().flatMap(b=>both(j=>b[j?'opponent':'name']===e[i?'opponent':'name'].value.trim()?b.ops.players[j]:null).filter(s=>s?.deck.length))
  function playerSetup(i){
   const p=pack(),k=game(),brief=!i&&chosen()?.operation
   if(k==='aos'){
    const ids=brief?.cards||[]
    const pick=j=>sel('opTac'+i+j,'战术卡 '+(j+1),opt(-1,'未选择')+opts(p.cards,p.cards.findIndex(c=>c.en===ids[j])))
    return section(sides[i],ids.length?'来自军表':'最多两张')+pick(0)+pick(1)+`<div data-preview="${i}"></div>`
   }
   if(k==='kt'){
    const id=p.teams.findIndex(t=>t.id===brief?.id),size=brief?.size
    return section(sides[i],id>=0?'来自军表':'手动选择')
     +sel('opTeam'+i,'杀戮小队',opt(-1,'手动核对原型')+opts(p.teams,id))
     +box('opSize'+i,'参与击杀结算的起始人数',int(size,14,5)?size:'',5,14)
     +`<div data-class="${i}"></div>`
   }
   if(k==='tow')return section(sides[i],'')+`<div data-strength="${i}"></div><div data-secret="${i}"></div>`
   return ''
  }
  function refreshTeam(i){
   const p=pack(),brief=!i&&chosen()?.operation,team=p.teams[+e['opTeam'+i].value]
   const fromArmy=team&&team.id===brief?.id&&Array.isArray(brief.allowed)
   const types=ktTypes(team,fromArmy?brief:null)
   const cards=p.cards.map((c,j)=>!team||types.includes(c.type)?opt(j,c.type+' · '+c.n):'').join('')
   const note=team?hint('可用原型 · '+types.join('、')+(team.aspects.length?'。支派按人数最多者选择，并列时任选其一。':'')):''
   find('[data-class="'+i+'"]').innerHTML=note+detail('秘密选择 · '+sides[i],
    sel('opTac'+i,'战术行动',opt(-1,'选择一张')+cards)+`<div data-preview="${i}"></div>`
    +sel('opMajor'+i,'主要行动 · 首次战略起手',opt(-1,'秘密指定')+opts(major)))
  }
  function preview(i){
   const names=game()==='aos'?['opTac'+i+'0','opTac'+i+'1']:['opTac'+i]
   const cards=names.map(k=>pack().cards[+e[k].value]).filter(Boolean)
   find('[data-preview="'+i+'"]').innerHTML=cards.map(cardDetail).join('')
  }
  function secrets(i,reset=false){
   const zone=find('[data-secret="'+i+'"]'),p=pack()
   if(!e.opSecret.checked){zone.innerHTML='';return}
   const used=prior(i),deck=used[0]?.deck
   if(reset||!zone.children.length){
    const choices=p.cards.map((c,j)=>chk('opCard'+i+'_'+j,c.n,deck?.includes(j),!!deck)).join('')
    zone.innerHTML=detail('秘密目标 · '+sides[i],hint(deck?'沿用本赛事的 6 张目标。':'赛前选 6 张，本场从中秘密选择一张。')+choices+`<div data-pick="${i}"></div>`)
   }
   const old=+e['opPick'+i]?.value
   const pool=p.cards.flatMap((c,j)=>e['opCard'+i+'_'+j]?.checked?[j]:[])
   const spent=j=>used.some(s=>s.secret===j)
   find('[data-pick="'+i+'"]').innerHTML=sel('opPick'+i,'已选 '+pool.length+' / 6 · 本场使用',opt(-1,'请选择')+
    pool.map(j=>opt(j,p.cards[j].n+(spent(j)?' · 已使用':''),old===j&&!spent(j),spent(j))).join(''))
    +pool.map(j=>cardDetail(p.cards[j])).join('')
  }
  function strengths(){
   both(i=>{find('[data-strength="'+i+'"]').innerHTML=+e.opEnd.value===2?box('opStrength'+i,'全军初始强度',''):''})
  }
  function updates(){
   const m=mission(),p=pack(),k=game()
   let narrative=detail(m.n+(m.en?' · '+m.en:''),html(m.t))
   if(k==='hh'){
    find('[data-variant]').innerHTML=m.values.length?sel('opHammer','主目标计分',opts(['逐轮升级 · 第 2 轮起','雷霆一击 · 仅终局'])):''
    narrative+=html(p.controls[Math.floor(+e.opPlan.value/3)])+detail('次要目标',p.cards.map((c,j)=>section(c.n,m.vp[j]+' VP')+html(c.t)).join(''))
   }
   if(k==='aos')narrative+=detail('主目标计分',m.checks.map(c=>section((c.when==='first'?'首轮 · ':c.when==='later'?'第 2 轮起 · ':'')+c.n,c.vp+' VP')).join(''))
   if(k==='tow'){
    const extra=p.extras.filter(x=>!m.allowed||m.allowed.includes(x.kind)).map(x=>{
     const forced=x.kind==='strategic'&&m.markers||x.kind==='feature'&&m.feature
     return chk('opExtra_'+x.kind,x.n+(forced?' · 必选':''),forced,forced)
    })
    find('[data-variant]').innerHTML=sel('opEnd','结束条件',endings.map((v,j)=>opt(j,v+(m.end.includes(j)?' · 推荐':''),j===m.end[0])).join(''))
     +section('次要目标','依赛事规则选择')+extra.join('')
     +`<div data-marks></div>`
    marks();strengths()
   }
   find('[data-scenario]').innerHTML=narrative
   if(k!=='hh')previewMap()
  }
  function goals(){
   return {extras:pack().extras.map(c=>c.kind).filter(key=>e['opExtra_'+key]?.checked),
    markers:mission().markers||Number(e.opMarks?.value||0)}
  }
  function previewMap(){
   const choice=game()==='tow'?goals():game()==='kt'?{zone:+e.opZone.value,map:+e.opMap.value}:{}
   find('[data-layout]').innerHTML=layout(pack(),mission(),choice)
  }
  function marks(){
   const n=mission().markers
   find('[data-marks]').innerHTML=!e.opExtra_strategic?.checked?'':n?hint('战略要地 · '+n+' 个'):sel('opMarks','战略要地数',[2,3,4].map(j=>opt(j,j)).join(''))
  }
  function party(i){
   find('[data-player="'+i+'"]').innerHTML=playerSetup(i)
   if(game()==='kt')refreshTeam(i)
   if(game()==='aos')preview(i)
  }

  function sync(){
   const p=pack(),k=game()
   host.innerHTML=''
   host.hidden=!p||!!current
   if(current?.ops){
    manual.hidden=true;host.hidden=false
    host.innerHTML=hint('开局任务已锁定 · '+current.ops.title+'。修改资料会保留原场景和任务选择。')
   }
   if(host.hidden)return
   const named=p.plans.map((r,j)=>opt(j,(r.group?r.group+' · ':'')+r.n)).join('')
   let options=sel('opPlan',({hh:'核心任务',kt:'关键行动',tow:'匹配场景',aos:'作战计划'})[k],named,'随机抽取')
   if(k==='hh')options+=sel('opDeploy','部署图',opts(p.maps),'掷 D6')+'<div data-map></div>'
   if(k==='kt')options+=`<div class="bl-pair">${sel('opZone','战区',opts(p.zones))}${sel('opMap','布局编号',range(6).map(j=>opt(j+1,'地图 '+(j+1))).join(''),'掷 D6')}</div>`
    +sel('opDeployer','开局选区方 · 另一方获得重掷卡',opts(['暂不记录',...sides]))
    +hint('布局编号对应所选战区的实体地图。按小队规则剔除击杀行动忽略的特工。秘密选择只在屏幕上收起，本地记录与备份会保留原值。')
   if(k==='tow')options=label('赛事名称（选填）','<input name="opEvent" placeholder="同名赛事沿用已选牌和使用记录">')
    +box('opLimit','双方约定的军表上限',2000)+options
    +chk('opSecret','启用秘密目标 · 每位玩家预选六张')+hint('按赛事名称与玩家名匹配。每张目标在同一次赛事只能使用一场。秘密选择只在屏幕上收起。')
   host.innerHTML=section(p.title,p.plans.length+' 个场景 · '+p.cards.length+' 张任务牌')
    +sel('opEnable','计分方式',opts(['手动计分 / 自定义牌堆','启用任务包与自动计分']))
    +`<fieldset hidden disabled data-options>${detail('开局与计分规则',html(p.intro))}${options}
     <div data-variant></div><div data-layout></div><div data-scenario></div>
     ${k==='hh'?'':pairs(i=>`<div data-player="${i}"></div>`)}
     ${k==='tow'||k==='aos'?detail('查看所有'+(k==='tow'?'秘密目标':'战术卡'),p.cards.map(cardDetail).join('')):''}
     <small>启用后本场锁定任务与开局选项。上方任务名可留空。</small></fieldset>`
   if(k!=='hh')both(party)
   updates()
   if(k==='hh')find('[data-map]').innerHTML=showMap(p.maps[0])
  }
  host.onclick=ev=>{
   const btn=ev.target.closest('[data-roll]')
   if(!btn)return
   const name=btn.dataset.roll,control=e[name],choices=range(control.options.length)
   if(game()==='tow'&&name==='opPlan'){
    const pool=new Set()
    for(const b of list()){pool.add(b.ops.plan);if(pool.size===choices.length)pool.clear()}
    control.selectedIndex=random(choices.filter(x=>!pool.has(x)))
   }else control.selectedIndex=random(choices)
   control.dispatchEvent(new Event('change',{bubbles:true}))
  }
  form.addEventListener('change',ev=>{
   if(current||host.hidden||ev.target.name==='game')return
   const name=ev.target.name||'',k=game()
   if(name==='opEnable'){
    manual.hidden=e.opEnable.value==='1'
    const inputs=find('[data-options]')
    inputs.hidden=inputs.disabled=!manual.hidden
   }
   if(name==='team'&&['aos','kt'].includes(k))party(0)
   if(name==='opPlan')updates()
   if(name==='opZone'||name==='opMap')previewMap()
   if(name==='opDeploy')find('[data-map]').innerHTML=showMap(pack().maps[e.opDeploy.value])
   if(name.startsWith('opTeam'))refreshTeam(+name.at(-1))
   if(name.startsWith('opTac'))preview(+name[5])
   if(k==='tow'){
    if(name==='opEnd')strengths()
    if(name==='opExtra_strategic')marks()
    if(name==='opMarks'||name.startsWith('opExtra_'))previewMap()
    if(name==='opSecret'||name==='opEvent'||name==='team')both(i=>secrets(i,true))
    if(name==='name'||name==='opponent')secrets(Number(name==='opponent'),true)
    if(name.startsWith('opCard'))secrets(+name[6])
   }
  })
  function apply(b){
   if(current?.ops){b.decks=current.decks;return}
   if(current||host.hidden||e.opEnable.value!=='1')return
   const p=pack(),m=mission(),k=game(),n=name=>Number(e[name].value)
   const o={id:p.id,title:p.title+' · '+m.n,plan:n('opPlan'),players:[{},{}],final:[{},{}]}
   if(k==='hh'){
    o.deploy=n('opDeploy')
    o.hammer=!!m.values.length&&n('opHammer')===1
   }
   if(k==='aos'){
    o.players=both(i=>({cards:[n('opTac'+i+'0'),n('opTac'+i+'1')].filter(j=>j>=0)}))
    if(o.players.some(x=>!distinct(x.cards)))return '同一方不能选两张相同的战术卡。'
   }
   if(k==='kt'){
    o.zone=n('opZone');o.map=n('opMap');o.deployer=n('opDeployer')
    o.players=both(i=>({size:n('opSize'+i),team:n('opTeam'+i),tac:n('opTac'+i),major:n('opMajor'+i)}))
    if(o.players.some(x=>x.tac<0||x.major<0))return '请分别展开双方的秘密选择，确定战术行动和主要行动。'
   }
   if(k==='tow'){
    o.limit=n('opLimit');o.end=n('opEnd');o.event=e.opEvent.value.trim()
    Object.assign(o,goals())
    for(let i=0;i<2;i++){
     const deck=e.opSecret.checked?range(p.cards.length).filter(j=>e['opCard'+i+'_'+j].checked):[]
     const secret=e.opSecret.checked?n('opPick'+i):-1
     if(e.opSecret.checked&&(deck.length!==6||!deck.includes(secret)))return sides[i]+'需要预选六张秘密目标，并指定本场使用的一张。'
     if(secret>=0&&prior(i).some(s=>s.secret===secret))return sides[i]+'在本次赛事已使用这张秘密目标。'
     o.players[i]={secret,deck,strength:o.end===2?n('opStrength'+i):0}
    }
   }
   b.ops=o
   if(!setupValid(b,p,m))return '请检查所选任务与开局选项。'
   b.decks=[[],[]]
   if(k==='kt')b.rounds[0].cp=[2,2]
   if(!b.mission)b.mission=m.n
   record(b)
  }
  sync()
  return {sync,apply}
 }

 // Each control addresses one side of a round, or one shared end-of-battle entry.
 function controls(b,t,i,end=false){
  const s=end?b.ops.final[i]:at(b,t,i)
  const attrs=(key,lock=false)=>`data-op="${key}" data-side="${i}" data-scope="${end?'end':'turn'}"${b.done||lock?' disabled':''}`
  const tick=(key,name,lock=false)=>`<label class="op-check"><input type="checkbox" ${attrs(key,lock)}${s[key]?' checked':''}><span>${esc(name)}</span></label>`
  const number=(key,title,max=999999,placeholder='0')=>label(title,`<input type="number" inputmode="numeric" min="0" max="${max}" step="1" ${attrs(key)} value="${s[key]??''}" placeholder="${esc(placeholder)}">`)
  const select=(key,title,choices,lock=false)=>label(title,`<select ${attrs(key,lock)}>${Array.isArray(choices)?opts(choices,s[key]||0):choices(s[key]||0)}</select>`)
  return {s,tick,number,select,attrs}
 }
 const terminal=(t,html)=>detail('终局结算 · '+t,html)
 function hhSide(b,t,i){
  const o=b.ops,m=plan(b),p=live(b),{s,tick,number,select,attrs}=controls(b,t,i),f=controls(b,t,i,true)
  let body='',end=''
  if(!m.values.length){
   body+=label('歼灭单位的军表分值 · 每支用空格隔开',`<input ${attrs('cost')} type="text" maxlength="4096" placeholder="如 95 250 175" value="${esc(s.cost||'')}">`)
   if(m.kind==='aftermath')body+=number('aftermath','战后处置次数 · 每次 1 VP')
   if(m.kind==='challenge')body+=number('challenge','挑战击杀次数 · 每次 2 VP')
   if(m.kind==='attrition')body+=number('elites','精英、扈从或重突击单位数')+number('prime','符合属性加成的精锐单位数')+number('line','战线（X）的 X 合计')
  }else if(o.hammer||t){
   const last=o.hammer?b.rounds.length-1:t
   const primary=m.values.map((_,j)=>{
    const title=(m.values.length&&m.group===p.plans[0].group?'标记 ':'区域 ')+(j+1)
    const rating=m.kind==='unknown'?f.select('worth'+j,title+' · 记录修正后的 D3',['未掷','1 VP','2 VP','3 VP']):''
    const v=hhValue(b,i,j,last)
    const chooser=o.hammer?f.select:select
    if(m.group===p.plans[0].group)return rating+chooser('held'+j,title,['未控制','控制 · '+v+' VP','先锋占多数 · 1 VP'],!v)
    return (o.hammer?f.tick:tick)('held'+j,title+' · '+v+' VP')
   }).join('')
   if(o.hammer)end+=primary
   else body+=primary
  }else body+=hint('主目标从第 2 轮开始计分。')
  if(!t)body+=tick('firstStrike',p.cards[3].n+' · '+m.vp[3]+' VP')
  end+=f.select('leader',p.cards[0].n,['无','击杀指挥 · '+m.vp[0]+' VP','击杀最高指挥 · '+(m.vp[0]+1)+' VP'])
   +f.tick('giant',p.cards[1].n+' · '+m.vp[1]+' VP')+f.tick('through',p.cards[2].n+' · '+m.vp[2]+' VP')
  if(f.s.through)end+=f.number('vanguard','突破单位的先锋加值')
  return body+terminal('主次目标',end)
 }
 function aosSide(b,t,i){
  const o=b.ops,p=live(b),m=plan(b),{s,tick}=controls(b,t,i),locked=seizes(b,t,i,o.awards.turns)
  const tasks=o.players[i].cards.map((id,j)=>{
   const c=p.cards[id],key='step'+j,step=amount(b,i,key,t),next=c.steps[step]
   const later=amount(b,i,key)>step+(s[key]||0)
   return section(c.n,step+(s[key]||0)+' / 3')
    +(next?tick(key,next.n+' · '+next.vp+' VP',locked||later)+html(next.t):hint('三项战术已全部完成。'))
    +(later?hint('修改顺序请从最后完成的步骤开始撤销。'):'')+detail('整张战术卡 · '+c.n,html(c.t)+c.steps.map(x=>section(x.n,'+'+x.vp)+html(x.t)).join(''))
  }).join('')
  return section('主目标','回合结束')
   +m.checks.map((c,j)=>active(c,t)?tick('goal'+j,c.n+' · '+c.vp+' VP'):'').join('')
   +(m.checks.some(c=>c.requires?.length)?hint('勾选时会补齐必然达成的条件，取消基础条件也会撤销依赖它的得分。'):'')
   +(locked?hint('本轮夺取了主动权，不能完成战术。'):'')+(tasks||hint('未预选战术卡。'))
 }
 function ktSide(b,t,i,stats){
  const o=b.ops,p=live(b),m=plan(b),{s,tick,number,select}=controls(b,t,i),f=controls(b,t,i,true)
  const a=stats[i],player=o.players[i],c=tac(b,i),enemy=o.players[1-i].size
  const cards=range(t+1).filter(j=>ownedCard(b,i,j)).map(j=>{
   const key='spent'+j,spent=amount(b,i,key)
   return tick(key,(j?'±'+j:'重掷')+' · '+(spent&&!s[key]?'已在其他轮使用':'本轮使用'),spent&&!s[key])
  }).join('')
  let crit='',end=''
  if(t){
   if(['secure','transmit','key','unlock'].includes(m.kind)){
    crit=number('mark',({secure:'固守',transmit:'控制且传输中'})[m.kind]||'控制的目标数',3)
   }
   if(m.kind==='loot')crit=number('crit','搜刮次数 · 至多 2 分',2)
   if(m.kind==='align')crit=number('crit','已校准标记 · 至多 2 分',2)
   if(m.kind==='sacred')crit=number('crit','控制且已祝圣的目标数',3)+number('action','执行亵渎的次数',3)
   if(m.kind==='key')crit+=tick('action','本轮提取密钥 · 整场一次')
   if(m.kind==='signal')crit+=select('action','引导信号时的控制情况',['未得分','控制 2 枚 · 1 VP','控制 3 枚 · 2 VP'])+tick('crit','结束时控制已启动标记')
   if(m.kind==='unlock')crit+=select('action','本轮首次输入代码',['无','中央 · 1 VP','对手 · 2 VP'])
   if(m.kind==='sequence')crit+=section('本轮获得的代码','最长连续 '+longestCode(b,i))+'<div class="op-codes">'+range(6).map(j=>tick('code'+(j+1),String(j+1))).join('')+'</div>'
  }
  if(m.kind==='key')end=f.select('crit','密钥标记',['未争夺','争夺 · 1 VP','控制 · 2 VP'])
  if(m.kind==='unlock')end=f.select('crit','控制带有解锁指示物的标记',n=>opt(0,'无')+opt(2,'中央 · 2 VP',n===2)+opt(3,'对手 · 3 VP',n===3))
  const counts={flares:'发射的照明点',targets:'本转折点击杀的猎杀目标',trophies:'夺取的战利品',search:'由不同搜寻者争夺的不同目标',
   sabotage:'有效破坏标记',devices:'有效装置标记',intercept:'移除时控制的计划标记'}
  const choices={
   recon:['未达成','满足 1 分条件','共得 2 分或更多 · 2 VP'],
   scan:['不足 6 点','6 至 7 点 · 1 VP','8 点以上 · 2 VP'],
   perimeter:['均未达成','达成 1 项 · 1 VP','两项都达成 · 2 VP'],
   rite:['未控制','控制但被争夺 · 1 VP','控制且无敌方争夺 · 2 VP']
  }
  const tacControls=c.kind==='blood'?f.number('blood','终局染血标记数',3)+f.number('anointed','其中受膏标记数',3)
   :!t?hint('首个转折点不能从此战术得分。')
   :choices[c.kind]?select('tac',c.kind==='scan'?'移除的扫描仪总点数':'达成情况',choices[c.kind])
   :number('tac',counts[c.kind]+' · 每个 1 VP',2)
  const reveal=detail((b.done?'已公开':'秘密选择')+' · '+sides[i],
   section(c.n,c.type)+html(c.t)+tacControls+section('主要行动',major[player.major])+(b.done?hint('主要行动额外获得 '+a.bonus+' VP。'):''),b.done)
  const [v,k,u]=b.done?a.finished:[a.crit,a.kill,a.tac]
  return section(p.teams[player.team]?.n||'自定小队',player.size+' 名')
   +hint('关键 '+v+' · 击杀 '+k+' · 战术 '+u+(b.done?' · 主要奖励 '+a.bonus:''))
   +(cards?detail('先手权卡',cards):'')+section('击杀等级 '+a.kill,'累计 '+a.kills+' / '+enemy)
   +number('kills','本转折点新失能的敌方特工',enemy)+hint('对方起始 '+enemy+' 名 · 各等级门槛 '+p.grades[enemy].join(' / '))
   +section('关键行动',m.n)+(crit||hint('第 2 个转折点起计分。'))+(end?terminal('关键行动',end):'')+reveal
 }
 function towSide(b,t,i){
  const o=b.ops,m=plan(b),p=live(b),{number}=controls(b,t,i),f=controls(b,t,i,true),player=o.players[i],c=p.cards[player.secret]
  let body='',end=f.number('loss','歼灭与减员 VP 合计')+f.tick('general','敌主将阵亡、逃离或仍在逃跑 · 100 VP')
   +f.number('flags','缴获军旗数 · 每面 50 VP')+f.tick('standard','敌军旗手阵亡、逃离或仍在逃跑 · 50 VP')
  if(m.kind==='hill')body+=number('hill','本轮控制山丘的次数 · 每次 100 VP',2)
  if(o.markers)body+=number('mark','两个玩家回合控制要地的累计次数 · 每次 30 VP',o.markers*2)
  if(o.end===2){
   const n=player.strength
   body+=f.number('left','最新剩余强度 · 低于 '+Math.floor(n/4)+' 崩溃',n,'初始 '+n)
   if(broken(b,i))body+=hint('己方已崩溃，对手获得 500 VP。')
  }
  if(o.extras.includes('baggage'))end+=f.number('convoy','终局控制辎重车数量',2)+f.tick('destroyed','摧毁敌方辎重车 · 250 VP')
  if(o.extras.includes('feature'))end+=f.tick('feature','控制特殊地标 · 200 VP')
  if(o.extras.includes('quarters'))end+=['左上','右上','左下','右下'].map((name,j)=>f.select('zone'+j,name+'象限',n=>
   opt(0,'未控制')+opt(100,'强度较高 · 100 VP',n===100)+opt(150,'超过敌方两倍 · 150 VP',n===150)+opt(200,'无敌军 · 200 VP',n===200))).join('')
  if(c){
   const scored=c.kind==='repeat'?f.number('secret','完成次数 · 每次 '+c.vp+' VP'):c.kind==='standards'?hint('按终局缴获军旗数自动结算。'):f.tick('secret','完成 · '+c.vp+' VP')
   body+=detail((b.done?'已公开':'秘密目标')+' · '+sides[i],section(c.n,c.en)+html(c.t)+scored,b.done)
  }
  return (body||hint('本场按终局结果计分。'))+terminal('损失与奖励',end)
 }

 function board(b,t){
  const o=b.ops,p=live(b),a=o.awards,last=t===b.rounds.length-1
  if(!p)return section(o.title,'历史版本')+hint('本机没有对应版本的任务包。保留已保存的每轮任务分及终局奖励，可用额外分修正。')
  const m=plan(b),{select}=controls(b,t,0),v=progress(b)
  let tools='',description=layout(p,m,o)+html(p.intro),render
  if(b.game==='hh'){
   description+=showMap(p.maps[o.deploy])+html(p.controls[Math.floor(o.plan/3)])
    +p.cards.map((c,j)=>section(c.n,m.vp[j]+' VP')+html(c.t)).join('')
   if(m.values.length)tools+=hint(o.hammer?'雷霆一击 · 只结算终局控制权。':'逐轮升级 · 第 2 轮起在己方胜利子阶段结算。')
   if(m.kind==='fault')tools+=select('fault','本轮地震 · D6',['无事发生 / 未掷','1 · 上','2 · 左','3 · 右','4 · 下'])
   render=hhSide
  }else if(b.game==='aos'){
   tools+=pairs(i=>i?select('first','本轮先手',['未记录',...sides]):t?select('winner','优先权对掷胜者',['未记录',...sides]):hint('记录先后手与对掷胜者后，自动判断夺取主动权。'))
   render=aosSide
  }else if(b.game==='kt'){
   description+=html(p.initiative)
   tools+=section(p.zones[o.zone]+' · 地图 '+o.map,'起始 2 CP')+pairs(i=>i?select('first','本转折点先手',['未记录',...sides]):select('winner','先手权对掷胜者',['未记录',...sides]))
   if(at(b,t,0).winner&&t<3)tools+=hint(sides[2-at(b,t,0).winner]+'获得 ±'+(t+1)+' 先手权卡，从下个转折点起可用。')
   const {stats}=ktScores(b)
   render=(b,t,i)=>ktSide(b,t,i,stats)
  }else{
   description+=html('主将奖励不含盟军。缴获的敌军军旗逐面结算，敌方战旗手奖励另计。')
    +p.extras.filter(x=>o.extras.includes(x.kind)).map(cardDetail).join('')
   if(o.end===2)description+=html('任一玩家回合开始时，剩余强度低于初始强度的四分之一（向下取整）即崩溃。双方同时崩溃最多小胜。')
   tools+=section([o.event,endings[o.end],o.markers?o.markers+' 个要地':''].filter(Boolean).join(' · '),o.limit+' 分')
    +hint('分差不超过 '+a.bands[0]+' VP 为平局，之后按 '+a.bands[1]+' / '+a.bands[2]+' VP 划分小胜、大胜与压倒性胜利。')
   render=towSide
  }
  if(b.game==='hh'&&t===4||b.game==='tow'&&o.end===1&&t>=4&&t<8){
   tools+=select('die','本轮结束掷 D6',['待掷','1','2','3','4','5','6'])
  }
  if(last&&!b.done&&v.tip)tools+=hint(v.tip)
  return `<section class="op-pack" data-operation>
   ${section(p.title,m.group||'第 '+(t+1)+' '+turnWord(b))}
   <h3>${esc(m.n)} <small>${esc(m.en||'')}</small></h3>
   ${detail('场景特殊规则',html(m.t),t===0&&!b.done)}
   ${detail('部署与计分说明',description+`<a href="${esc(m.url||p.url)}" target="_blank" rel="noopener noreferrer">资料来源 ↗</a>`)}
   ${tools}
   <p class="bl-error" data-op-error role="alert"></p>
   ${pairs(i=>side(i,section('本轮任务分',a.turns[t][i]+' VP')+render(b,t,i)))}
   ${b.game==='aos'?'':hint(b.done?'终局奖励已计入最后一轮 · '+a.end.join(' − ')+' VP':'终局选项全场共用，只在结束对战时计入最后一轮。')}
   </section>`
 }
 function endInfo(b){
  if(!b.ops)return ''
  const p=live(b),o=b.ops
  let out=hint('含终局奖励 '+o.awards.end.join(' − ')+' VP'+endLabel(b))
  if(p&&b.game==='kt'){
   const {stats}=ktScores(b)
   out+=both(i=>hint(sides[i]+' · '+tac(b,i).n+' · 主要行动为'+major[o.players[i].major]+'，额外 '+stats[i].bonus+' VP。')).join('')
  }
  if(p&&b.game==='tow')out+=both(i=>{
   const secret=p.cards[o.players[i].secret]
   return secret?hint(sides[i]+'秘密目标 · '+secret.n):''
  }).join('')
  return out
 }
 function change(b,t,el){
  const {op:key,side,scope}=el.dataset,i=+side,r=b.rounds[t],isText=el.type==='text'
  if(!live(b)||b.done)return '本场当前不可编辑。'
  if(!el.validity.valid)return '请填写 0 到 '+el.max+' 之间的整数。'
  const value=el.type==='checkbox'?+el.checked:isText?el.value.trim():Number(el.value)
  if(isText&&!listValue(value))return '请用空格或逗号分隔各支单位的整数分值。'
  const s=scope==='end'?b.ops.final[i]:(r.op??=[{},{}])[i]
  if(value===''||!isText&&el.value==='')delete s[key]
  else s[key]=value
  if(key==='through'&&!value)delete s.vanguard
  if(b.game==='aos'&&key.startsWith('goal')){
   const checks=plan(b).checks
   // Prerequisites precede their dependants in the local pack.
   if(value){
    for(let j=checks.length-1;j>=0;j--)if(s['goal'+j])for(const k of checks[j].requires||[])s['goal'+k]=1
   }else checks.forEach((c,j)=>{if(c.requires?.some(k=>!s['goal'+k]))delete s['goal'+j]})
  }
  const issue=conflict(b)
  if(!issue)record(b)
  return issue
 }
 function amend(root,b,t,el,save){
  const copy=structuredClone(b),issue=change(copy,t,el)
  const target=root.querySelector('[data-operation]')
  const key=d=>[d.closest('[data-op-side]')?.dataset.opSide,d.querySelector('summary').textContent].join('/')
  const old=new Map([...target.querySelectorAll('details')].map(d=>[key(d),d.open]))
  const focus=document.activeElement===el
  const saved=!issue&&save(copy)
  if(saved)b=copy
  root.querySelector('[data-total]').textContent=totals(b).map(num).join(' − ')
  root.querySelectorAll('[data-round]').forEach((x,j)=>x.textContent=points(b,j).join(' − '))
  const next=root.querySelector('[data-battle="next"]')
  if(next)next.hidden=!progress(b).next
  target.outerHTML=board(b,t)
  root.querySelectorAll('[data-operation] details').forEach(d=>{if(old.has(key(d)))d.open=old.get(key(d))})
  const status=root.querySelector('[role=status]')
  if(status)status.textContent=saved?' 已保存':''
  const error=root.querySelector('[data-op-error]')
  if(issue){error.textContent=issue;error.scrollIntoView({block:'nearest'})}
  if(focus){
   const d=el.dataset
   root.querySelector(`[data-op="${d.op}"][data-side="${d.side}"][data-scope="${d.scope}"]`)?.focus({preventScroll:true})
  }
 }
 return {valid,setup,points,totals,record,decision,judge,endLabel,turnWord,board,amend,endInfo,progress,cap,live}
})()
