// Tenth edition has separate deployment decks and a common Challenger pile.
// Store stable card titles with the game. No other season may resolve its draws.
const missionPack10=JOURNALS.missions10
const formats10={strike:'打击部队',incursion:'突袭战',asym:'非对称战争',tournament:'锦标赛'}
const fixed10=(p,kind)=>p.cards.filter(c=>c.fixed&&!(kind==='tournament'&&c.noTournament))
const adapt10=(p,o)=>p?.twists[o.twist]?.effect==='adapt'
const active10=deck=>deck.filter(c=>c.draw&&!c.result).length
const canUndo10=(b,i,c)=>c.at===b.rounds.length&&!c.exchanged&&active10(b.decks[i])<2
function validOps10(b,p,pair,round){
 const o=b.ops40,event=o.kind==='tournament'
 if(b.editionNo!==10||!Object.hasOwn(formats10,o.kind)||![0,1].includes(o.attacker))return false
 if(![o.pool,o.twist,o.deployment,o.shared].every(v=>Number.isInteger(v)&&v>=-1))return false
 if(event?(o.pool<0||o.twist!==-1):o.pool!==-1)return false
 if(p){
  const combo=p.pool[o.pool]
  if(event&&(!combo||combo.deployment!==o.deployment||combo.primary!==o.shared))return false
  if(o.shared>=0&&p.primary[o.shared]?.kind!==(o.kind==='asym'?'asym':'normal'))return false
  if(o.deployment>=0&&p.deployments[o.deployment]?.kind!==(event?'strike':o.kind))return false
  if(o.twist>=0&&!p.twists[o.twist])return false
 }
 const distinct=(xs,key)=>new Set(xs.map(x=>x[key])).size===xs.length
 if(!Array.isArray(o.challenges)||event&&o.challenges.length||!o.challenges.every(c=>round(c?.turn)&&[0,1].includes(c.side)
   &&Number.isInteger(c.key)&&c.key>=0&&(!p||p.challenges[c.key])&&['','move','goal','pass'].includes(c.result))
   ||!distinct(o.challenges,'key')||!distinct(o.challenges,'turn'))return false
 if(!pair(o.history,a=>Array.isArray(a)&&a.every(x=>typeof x==='string'))
   ||!pair(o.dealt,a=>Array.isArray(a)&&a.every(round)&&new Set(a).size===a.length)
   ||!pair(o.paid,(n,i)=>n===0||round(n)&&o.dealt[i].includes(n))
   ||!pair(o.adapt,n=>Number.isInteger(n)&&n>=0&&n<=2)
   ||!pair(o.pending,x=>x===null||Number.isInteger(x?.from)&&Number.isInteger(x.to))
   ||!pair(o.traded,x=>x===null||round(x?.turn)&&[0,1].includes(x.slot)&&typeof x.old==='string'))return false
 return pair(o.modes,(mode,i)=>{
  const deck=b.decks[i],swap=o.traded[i],choice=o.pending[i],fixed=mode==='fixed'
  if(p&&o.adapt[i]&&!adapt10(p,o))return false
  if(fixed){
   const allowed=title=>!p||fixed10(p,o.kind).some(c=>c.en===title)
   return !choice&&o.adapt[i]===(swap?1:0)&&(!swap||allowed(swap.old)&&!deck.some(c=>c.title===swap.old))
    &&deck.length===2&&deck.every(c=>c.draw===1&&!c.result&&allowed(c.title))&&!o.dealt[i].length&&!o.paid[i]
  }
  if(mode!=='tactical'||swap||active10(deck)>2||p&&deck.length!==p.cards.length)return false
  if(choice&&(!o.adapt[i]||!deck[choice.from]||deck[choice.from].draw!==b.rounds.length||deck[choice.from].result||!deck[choice.to]||deck[choice.to].draw))return false
  return deck.every(c=>(!p||cardRule40(b,c))&&(!c.draw||o.dealt[i].includes(c.draw)))
 })
}

function cardText10(c,fixed){
 const hint=fixed&&c.fixedHint||c.hint,when=fixed&&c.fixedWhen||c.when
 const swap=c.swap==='mandatory'?'首轮自动洗回补抽。':c.swap==='r1'?'首轮可洗回补抽。':
  c.swap==='redeal'?c.condition+'时'+(c.required?'必须':'可以')+'弃置补抽。':''
 return `<p class="ops40-vp">${esc(fixed?c.fixed:c.tactical)} VP　${esc(when)}</p><p>${esc(hint)}</p>${!fixed&&swap?' <small>'+esc(swap)+'</small>':''}`
}
function mission10Info(p,o){
 const map=p.deployments[o.deployment],primary=p.primary[o.shared],twist=p.twists[o.twist],event=p.pool[o.pool]
 const diagram=(file,alt)=>`<a href="media/${esc(file)}" target="_blank" rel="noopener noreferrer"><img class="ops10-map" src="media/${esc(file)}" alt="${esc(alt)}" loading="lazy"></a>`
 const layout=event?event.layouts.map(j=>`<details><summary>推荐地形 ${j}</summary>${diagram(p.layouts[j-1],'地形布局 '+j)}</details>`).join(''):''
 return `<div class="ops10-mission">
  <small>${formats10[o.kind]}${event?' · '+esc(event.code):''}${o.kind==='asym'?' · '+side40(o.attacker)+'进攻并先手':''}</small>
  ${map?`<details class="ops40-primary"><summary>部署 · ${esc(map.n)} / ${esc(map.en)}</summary>
   ${diagram(map.map,map.n)}<small>44″ × 60″　点击地图查看原图。目标按中心量距。${event?'锦标赛用 40 毫米平面标记，模型可停在其上。':''}</small>${layout}</details>`:''}
  ${primary?`<div class="ops40-primary"><b>主任务 · ${esc(primary.n)}</b> <small>${esc(primary.en)}</small><p>${esc(primary.hint)}</p>
    <small>常规结算从第 2 轮起在己方指挥阶段末进行。第 5 轮后手改在己方回合末结算。</small></div>`:''}
  ${twist?`<div class="ops40-primary"><b>变局 · ${esc(twist.n)}</b> <small>${esc(twist.en)}</small><p>${esc(twist.hint)}</p></div>`:''}</div>`
}
function guide10(p,kind){
 const event=kind==='tournament'
 return `<details class="ops40-guide"><summary>任务速查 · ${esc(p.title)}</summary>
  ${p.guide.map(([n,hint])=>`<details><summary>${esc(n)}</summary><p>${esc(hint)}</p></details>`).join('')}
  <p>${event?'锦标赛禁用变局和挑战牌，且「不留俘虏」不能选为固定任务。':'战斗轮开始时落后至少 6 分的一方为本轮挑战者。在己方指挥阶段开始时从共用牌堆抽一张，计谋与挑战任务只能选其一。计谋费用不能改变，也不能触发获得 CP 的规则。使用、完成或己方回合结束即弃置。'}</p>
  <p>${esc(p.revision)}　${p.sources.map(([n,url])=>`<a class="more" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(n)} ↗</a>`).join('　')}</p></details>
  <details class="ops40-guide"><summary>次要任务牌册 · ${p.cards.length} 张</summary>
  ${p.cards.map(c=>`<details><summary>${esc(c.n)} · ${esc(c.en)}</summary><b>战术</b>${cardText10(c,false)}
  ${c.fixed&&!(event&&c.noTournament)?'<b>固定</b>'+cardText10(c,true):''}</details>`).join('')}</details>`
}

function setupMission10(host,e,manual,locked){
 const p=missionPack10
 const modes=()=>[e.mode100.value,e.mode101.value]
 const label=c=>esc(c.n)+' · '+esc(c.en)
 const opts=(list,filter=()=>true)=>list.map((c,i)=>filter(c)?`<option value="${i}">${label(c)}</option>`:'').join('')
 const roll=(key,title)=>`<label>${title}<span class="ops40-select"><select name="${key}"></select>
  <button class="act6" type="button" data-roll10="${key}">抽一张</button></span></label>`
 host.innerHTML=`${locked?'<small>已按十版军表匹配任务</small>':''}
  <label>任务包<select name="pack10"><option value="ca">${esc(p.title)}</option><option value="custom">自定义任务牌 / 不使用</option></select></label>
  <section data-ten>
   <label>任务类型<select name="kind10">${Object.entries(formats10).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
   <label data-attacker>进攻方 · 先手<select name="attacker10"><option value="0">我方</option><option value="1">对手</option></select></label>
   <div data-pool>${roll('pool10','锦标赛任务组合')}</div>
   <div data-open><div class="bl-pair">${roll('primary10','主任务')}${roll('deployment10','部署牌')}</div>
    ${roll('twist10','变局 · 双方同意后选用')}</div>
   <div data-preview10></div>
   <div class="bl-pair">${[0,1].map(i=>`<div>
   <label>${side40(i)}次要任务<select name="mode10${i}"><option value="tactical">战术 · ${p.cards.length} 张</option><option value="fixed">固定 · 选 2 张</option></select></label>
   <div data-fixed="${i}">${[0,1].map(j=>`<label>固定任务 ${j+1}<select name="pick10${i}${j}"></select></label>`).join('')}</div></div>`).join('')}</div>
   <div data-guide10></div>
  </section>`
 const kind=()=>e.kind10.value,event=()=>kind()==='tournament'
 const node=key=>host.querySelector('[data-'+key+']')
 const chosen=()=>{
  const pool=event()?+e.pool10.value:-1,combo=p.pool[pool]
  return {kind:kind(),attacker:+e.attacker10.value,pool,shared:combo?.primary??+e.primary10.value,
   deployment:combo?.deployment??+e.deployment10.value,twist:event()?-1:+e.twist10.value}
 }
 e.pool10.innerHTML=p.pool.map((c,i)=>`<option value="${i}">${esc(c.code)} · ${esc(p.primary[c.primary].n)} / ${esc(p.deployments[c.deployment].n)}</option>`).join('')
 e.twist10.innerHTML='<option value="-1">不使用</option>'+opts(p.twists)
 function list(){
  node('pool').hidden=!event()
  node('open').hidden=event()
  node('attacker').hidden=kind()!=='asym'
  const manual='<option value="-1">自行安排</option>'
  e.primary10.innerHTML=manual+opts(p.primary,c=>c.kind===(kind()==='asym'?'asym':'normal'))
  e.deployment10.innerHTML=manual+opts(p.deployments,c=>c.kind===kind())
  for(const select of host.querySelectorAll('[data-fixed] select'))select.innerHTML='<option value="">请选择</option>'+opts(fixed10(p,kind()))
  node('guide10').innerHTML=guide10(p,kind())
 }
 function update(ev){
  if(ev?.target===e.kind10)list()
  manual.hidden=e.pack10.value==='ca'
  node('ten').hidden=!manual.hidden
  for(const i of [0,1])host.querySelector(`[data-fixed="${i}"]`).hidden=modes()[i]!=='fixed'
  node('preview10').innerHTML=mission10Info(p,chosen())
 }
 for(const button of host.querySelectorAll('[data-roll10]'))button.onclick=()=>{
  const field=e[button.dataset.roll10],skip=field===e.pool10?0:1
  field.selectedIndex=skip+Math.floor(Math.random()*(field.options.length-skip))
  update()
 }
 host.onchange=update
 list();update()
 return b=>{
  b.editionNo=10
  if(e.pack10.value!=='ca')return
  const setup=chosen(),fixed=fixed10(p,setup.kind)
  for(const i of [0,1]){
   if(modes()[i]==='tactical')b.decks.push(p.cards.map(c=>({title:c.en})))
   else{
    const picks=[0,1].map(j=>fixed[e['pick10'+i+j].value])
    if(!picks.every(Boolean)||picks[0]===picks[1])return side40(i)+'须选择两张不同的固定任务。'
    b.decks.push(picks.map(c=>({title:c.en,draw:1})))
   }
  }
  b.ops40={id:p.id,edition:10,...setup,modes:modes(),paid:[0,0],dealt:[[],[]],history:[[],[]],challenges:[],adapt:[0,0],pending:[null,null],traded:[null,null]}
  if(!b.mission&&p.primary[setup.shared])b.mission=(setup.pool<0?'':p.pool[setup.pool].code+' · ')+p.primary[setup.shared].n
  if(p.primary[setup.shared]?.defenderVP){
   b.rounds=structuredClone(b.rounds)
   b.rounds[0].score[1-setup.attacker]=p.primary[setup.shared].defenderVP
  }
 }
}

// The point gap is measured before the round, not after either player scores.
function challenger10(b,turn){
 const o=b.ops40
 if(o.kind==='tournament')return -1
 if(turn===0)return livePack40(b)?.primary[o.shared]?.defenderVP>=6?o.attacker:-1
 const diff=b.rounds.slice(0,turn).reduce((n,r)=>n+r.score[0]-r.score[1],0)
 return Math.abs(diff)<6?-1:diff<0?0:1
}
function challenge10(b,turn,btn){
 const p=livePack40(b),o=b.ops40
 if(o.kind==='tournament')return ''
 const card=o.challenges.find(x=>x.turn===turn+1)
 const side=card?.side??challenger10(b,turn),latest=turn===b.rounds.length-1&&!b.done
 if(side<0)return '<p class="bl-tip">轮初分差不足 6 VP，本轮无挑战者。</p>'
 const title=side40(side)+' · 本轮挑战者'
 const action=(k,label)=>btn('challenge10/'+side+'/'+k,label)
 if(!card)return `<div class="bl-bar"><b>${title}</b>${latest&&o.challenges.length<p.challenges.length?action('draw','抽挑战牌'):''}</div>`
 const c=p.challenges[card.key],result={move:'已用计谋',goal:'已完成任务',pass:'已弃置'}[card.result]
 return `<section class="ops40-primary"><b>${title} · ${result||(!latest?'已过期':'二选一')}</b>
  <div class="bl-pair"><div><b>${esc(c.n)} · 0 CP</b><small>${esc(c.en)} · ${esc(c.kind)}</small><p>${esc(c.move)}</p></div>
  <div><b>${esc(c.goal)} · ${esc(c.vp)} VP</b><small>${esc(c.goalEn)}</small><p>${esc(c.hint)}</p></div></div>
  ${latest?'<div class="bl-actions">'+(result?action('undo','撤销选择'):action('move','使用计谋')+action('goal','完成挑战任务')+action('pass','回合末弃置'))+'</div>':''}</section>`
}
function playChallenge10(b,i,action){
 const p=livePack40(b),o=b.ops40,n=b.rounds.length
 if(!p||o.edition!==10||b.done||o.kind==='tournament')return false
 const card=o.challenges.find(x=>x.turn===n)
 if(action==='draw'){
  if(card||challenger10(b,n-1)!==i)return false
  const left=p.challenges.map((_,j)=>j).filter(j=>!o.challenges.some(x=>x.key===j))
  if(!left.length)return false
  o.challenges.push({turn:n,side:i,key:left[Math.floor(Math.random()*left.length)],result:''})
 }else{
  if(!card||card.side!==i||(card.result?action!=='undo':!['move','goal','pass'].includes(action)))return false
  card.result=action==='undo'?'':action
 }
 return true
}

function adaptButtons10(b,i,j,btn){
 const p=livePack40(b),o=b.ops40,deck=b.decks[i],c=deck[j]
 if(!adapt10(p,o)||o.pending[i])return ''
 if(o.modes[i]==='fixed'){
  if(o.adapt[i])return ''
  const picks=fixed10(p,o.kind).map((x,k)=>deck.some(c=>c.title===x.en)?'':btn('trade10/'+i+'/'+j+'/'+k,esc(x.n))).join('')
  return `<details><summary>适者生存 · 回合末更换</summary><div class="bl-actions">${picks}</div></details>`
 }
 if(o.adapt[i]===2||c.result||c.draw!==b.rounds.length||c.offered)return ''
 return deck.some(x=>!x.draw&&(b.rounds.length>1||cardRule40(b,x).swap!=='mandatory'))?btn('adapt10/'+i+'/'+j,'适者生存 · 多抽一张'):''
}
function pending10(b,i,btn){
 const o=b.ops40,deck=b.decks[i],choice=o.pending[i]
 if(!choice)return ''
 return `<div class="ops40-primary"><b>适者生存 · 选择要保留的牌</b>${[choice.from,choice.to].map(j=>{
  const x=cardRule40(b,deck[j])
  return `<div>${btn('keep10/'+i+'/'+j,'保留「'+esc(x.n)+'」')}${cardText10(x,false)}</div>`
 }).join('')}</div>`
}
function playAdapt10(b,i,action,j,k){
 const p=livePack40(b),o=b.ops40,deck=b.decks[i],c=deck[j],choice=o.pending[i],n=b.rounds.length
 if(!p||o.edition!==10||b.done||!c||!adapt10(p,o))return false
 const log=s=>o.history[i].push(`第 ${n} 轮 · 适者生存 · ${s}`)
 if(action==='trade10'){
  const next=fixed10(p,o.kind)[k]
  if(o.modes[i]!=='fixed'||o.traded[i]||!next||deck.some(x=>x.title===next.en))return false
  log(cardRule40(b,c).n+'换为'+next.n)
  o.traded[i]={turn:n,slot:j,old:c.title};o.adapt[i]++;c.title=next.en
 }else if(action==='adapt10'){
  if(o.modes[i]!=='tactical'||o.adapt[i]>=2||choice||c.result||c.draw!==n||c.offered)return false
  const left=deck.filter(x=>!x.draw&&(n>1||cardRule40(b,x).swap!=='mandatory'))
  if(!left.length)return false
  o.pending[i]={from:j,to:deck.indexOf(left[Math.floor(Math.random()*left.length)])}
  o.adapt[i]++
 }else{
  if(action!=='keep10'||!choice||![choice.from,choice.to].includes(j))return false
  const other=deck[j===choice.to?choice.from:choice.to]
  log('保留'+cardRule40(b,c).n+'，洗回'+cardRule40(b,other).n)
  delete other.draw;delete other.offered;c.draw=n;c.offered=true;o.pending[i]=null
 }
 return true
}
