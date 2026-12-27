// Mission data belongs to the local release. Store the version and card titles with each game;
// a later season must never change the deck in an in-progress game.
const missionPack40=JOURNALS.missions40
const livePack40=b=>{
 const p=b.ops40?.edition===10?missionPack10:missionPack40
 return b.ops40&&b.ops40.id===p?.id?p:null
}
function validOps40(b){
 const o=b.ops40
 if(o===undefined)return true
 const pair=(a,fn)=>Array.isArray(a)&&a.length===2&&a.every(fn)
 const round=n=>Number.isInteger(n)&&n>0&&n<=b.rounds.length
 if(b.game!=='40k'||!o||typeof o.id!=='string'||!o.id||b.rounds.length>5)return false
 const p=livePack40(b)
 if(o.edition===10)return o.id!==missionPack40?.id&&validOps10(b,p,pair,round)
 if(b.editionNo===10||o.id===missionPack10?.id||o.edition!=null&&o.edition!==11)return false
 for(const [value,rows] of [[o.deployment,p?.deployments],[o.twist,p?.twists],[o.shared,p?.primary]]){
  if(value!=null&&value!==-1&&(!Number.isInteger(value)||value<0||p&&!rows?.[value]))return false
 }
 if(p?.twists?.[o.twist]?.effect==='mirror'&&!p.primary[o.shared])return false
 if(!pair(o.stances,x=>x===-1||Number.isInteger(x)&&x>=0&&(!p||x<p.dispositions.length))
  ||!pair(o.history,h=>Array.isArray(h)&&h.every(t=>typeof t==='string'))
  ||!pair(o.dealt,h=>Array.isArray(h)&&h.every(round)&&h.length===new Set(h).size)
  ||!pair(o.paid,(n,i)=>n===0||round(n)&&o.dealt[i].includes(n)))return false
 return pair(o.modes,(mode,i)=>{
  const deck=b.decks[i],fixed=mode==='fixed'
  if(!fixed&&mode!=='tactical')return false
  if(p&&deck.some(x=>!p.cards.some(c=>c.en===x.title&&(!fixed||c.fixed))))return false
  if(fixed)return deck.length===2&&deck.every(c=>c.draw===1&&!c.result)&&!o.dealt[i].length&&!o.paid[i]
  return (!p||deck.length===p.cards.length)&&deck.every(c=>!c.draw||o.dealt[i].includes(c.draw))
 })
}
const side40=i=>i?'对手':'我方'
// Coordinates in inches from the upper left. Both deployments have 180° rotational symmetry.
function deployment40(d,split){
 if(!d.zone)return ''
 const opposite=([x,y])=>[44-x,60-y]
 const [x,y]=d.line,scale=6/Math.hypot(x-22,y-30)
 const first=[22+(x-22)*scale,30+(y-30)*scale]
 const targets=[['进攻方本阵',d.home],['侧翼',d.side],['侧翼',opposite(d.side)],['防守方本阵',opposite(d.home)],
  ...split?[['中心',first],['中心',opposite(first)]]:[['中心',[22,30]]]]
 const grid=(n,end,vertical)=>Array.from({length:n},(_,i)=>`<path d="M${vertical?[4*i,0]:[0,4*i]}${vertical?'v':'h'}${end}"/>`).join('')
 const number=n=>Number(n.toFixed(2))
 const labels=targets.map(([name,[left,top]],i)=>`<tr><th>${i+1}　${name}</th><td>${number(left)}″</td><td>${number(top)}″</td></tr>`).join('')
 const dots=targets.map(([,pos],i)=>`<g transform="translate(${pos})"><circle r="1.65" fill="#edcf88" stroke="#191b1e" stroke-width=".35"/>
  <text text-anchor="middle" y=".76" font-size="2.25" fill="#161a1d" font-weight="700">${i+1}</text></g>`).join('')
 const points=d.zone.map(p=>p.join(',')).join(' ')
 const defence=d.edge==='上'?'下':'右'
 return `<div class="ops40-plan"><svg viewBox="-1 -1 46 62" role="img" aria-label="${esc(d.n)}。进攻方在${d.edge}，防守方在${defence}，虚线为疆域分界">
  <rect width="44" height="60" fill="#151c20"/>
  <polygon points="${points}" fill="#713334" stroke="#df8777" stroke-width=".25"/>
  <polygon points="${points}" transform="rotate(180 22 30)" fill="#184653" stroke="#78bcca" stroke-width=".25"/>
  ${d.radius?`<circle cx="22" cy="30" r="${d.radius}" fill="#151c20" stroke="#bea873" stroke-dasharray=".3 .5" stroke-width=".2"/>`:''}
  <g stroke="#d5cec3" stroke-opacity=".19" stroke-width=".085">${grid(11,60,true)+grid(15,44,false)}</g>
  <path d="M${d.line}L${opposite(d.line)}" stroke="#f6e8c9" stroke-dasharray=".8 .7" stroke-width=".18"/>
  <rect width="44" height="60" fill="none" stroke="#baa781" stroke-width=".25"/>
  <g font-size="2.05" fill="#fff1da"><text x="1.9" y="3.8">进攻</text><text x="42.1" y="57.8" text-anchor="end">防守</text></g>
  ${dots}</svg>
  <div><b>44″ × 60″　进攻方在${d.edge}，防守方在${defence}</b>
  <p>${esc(d.note)} 部署区互相旋转 180° 对应。</p>
  <table><thead><tr><th>目标点</th><th>距左边</th><th>距上边</th></tr></thead><tbody>${labels}</tbody></table>
  <small>网格每格 4″，虚线为疆域分界。${split?'双中心沿虚线从正中各量 6″，表中小数为近似值。':'正中央放置一个目标点。'}</small></div></div>`
}
function primary40(p,stances,setup={}){
 if(!p)return ''
 const deployment=p.deployments?.[setup.deployment],twist=p.twists?.[setup.twist]
 const head=(deployment?`<details class="ops40-primary" ${setup.preview?'open':''}><summary>部署 · ${esc(deployment.n)} / ${esc(deployment.en)}</summary>
  ${deployment40(deployment,setup.split)}
  <p>自行布置时掷 D6，1–5 保留中心点，6 改为沿分界线距中心各 6″ 的两点。双方确定桌边后掷骰，胜方决定攻守。</p>
  <a class="more" href="${esc(deployment.url)}" target="_blank" rel="noopener noreferrer">核对原图 ↗</a></details>`:'')+
  (twist?`<div class="ops40-primary"><b>变局 · ${esc(twist.n)} / ${esc(twist.en)}</b><p>${esc(twist.hint)}</p></div>`:'')
 const [a,b]=stances
 let pair
 if(twist?.effect==='mirror'){
  const shared=p.primary[setup.shared]?.[setup.shared]
  if(!shared)return head
  pair=[shared,shared]
 }else{
  if(stances.includes(-1))return head
  pair=[p.primary[a][b],p.primary[b][a]]
  if(twist?.effect==='exchange')pair.reverse()
 }
 return head+`<div class="bl-pair">${pair.map((c,i)=>`<details class="ops40-primary"><summary>${side40(i)} · ${esc(c.n)}</summary>
  <small>${esc(c.en)}${stances[i]>=0?' · '+esc(p.dispositions[stances[i]].n):''}</small><p>${esc(c.hint)}</p>
  <small>常规结算指第 2–4 轮己方指挥阶段末，第 5 轮己方回合末。非本阵目标排除己方本阵。行动资格和地图条件请对照任务说明。</small></details>`).join('')}</div>`
}
function rules40(p){
 return `<details class="ops40-guide"><summary>任务速查 · ${esc(p.title)}</summary>
 <p>战术模式在每次己方指挥阶段开始抽两张，未得分的手牌可以留到后面。己方指挥阶段末整场可花费 1 CP 弃换一次。己方回合末主动弃置一张或多张合计获得 1 CP，仍受适用赛制限制。固定模式选择两张，全局有效。</p>
 <p>主、次任务各自每战斗轮最多 15 VP，整场各最多 45 VP。每张固定任务累计最多 20 VP。战备另计最多 10 VP。这里记录手牌与完成状态，双方手动填写总得分和 CP 余额。</p>
 <p>核对日期 ${esc(p.revision)}　${p.sources.map(([n,url])=>`<a class="more" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(n)} ↗</a>`).join('　')}</p></details>`
}
function setupMission40(form,current,chosenTeam){
 const p=missionPack40,e=form.elements,manual=form.querySelector('.bl-deckedit'),host=document.createElement('div')
 host.className='ops40-setup'
 const edition=document.createElement('label')
 edition.className='ops40-edition'
 edition.innerHTML='<span>规则版本</span><select name="edition40"><option value="11">十一版</option><option value="10">十版</option></select>'
 manual.before(edition,host)
 if(!p)e.edition40.value='10'
 edition.onchange=sync
 let apply10
 const mode=i=>e['mode40'+i].value
 const stances=()=>[+e.stance400.value,+e.stance401.value]
 const setup=()=>({deployment:+(e.deployment40?.value??-1),twist:+(e.twist40?.value??-1),split:e.deployment40?.value>=0&&e.centre40.value==='2',
  shared:p.twists?.[e.twist40?.value]?.effect==='mirror'?+e.shared40.value:-1})
 function sync(){
  const team=chosenTeam()
  edition.hidden=!!current||!!team||e.game.value!=='40k'||!missionPack10||!p
  host.hidden=e.game.value!=='40k'||(!current&&!p&&!missionPack10)||!!(current&&!current.ops40)
  manual.hidden=!!current?.ops40
  host.onchange=null
  host.innerHTML=''
  apply10=null
  if(host.hidden)return
  if(current){host.innerHTML='<small>本场已锁定开局任务包与牌堆，编辑资料会保留原抽牌记录。</small>';return}
  if((team?team.editionNo===10:e.edition40.value==='10')){
   if(missionPack10)apply10=setupMission10(host,e,manual,!!team)
   else host.innerHTML='<small>十版军表可手动记分、自填任务牌。本机未安装十版任务包。</small>'
   return
  }
  if(!p){host.innerHTML='<small>本机未安装十一版任务包，可使用自定义任务。</small>';return}
  const fixed=p.cards.filter(c=>c.fixed)
  const choices=xs=>xs.map((c,i)=>`<option value="${i}">${esc(c.n)} · ${esc(c.en)}</option>`).join('')
  const draw=(field,title,none,items,button)=>items?.length?`<label>${title}<span class="ops40-select">
   <select name="${field}"><option value="-1">${none}</option>${choices(items)}</select>
   ${button?`<button type="button" class="act6" data-roll40="${field}">${button}</button>`:''}</span></label>`:''
  host.innerHTML=`<label>任务包<select name="pack40"><option value="ca">${esc(p.title)}</option><option value="custom">自定义任务牌 / 不使用</option></select></label>
   <section data-ca-options><div class="bl-pair">${[0,1].map(i=>`<div>
   <label>${side40(i)}军队部署态势<select name="stance40${i}"><option value="-1">不预选主任务</option>${choices(p.dispositions)}</select></label>
   <label>${side40(i)}次要任务<select name="mode40${i}"><option value="tactical">战术 · ${p.cards.length} 张</option><option value="fixed">固定 · 选 2 张</option></select></label>
   <div data-fixed="${i}">${[0,1].map(j=>`<label>固定任务 ${j+1}<select name="pick40${i}${j}"><option value="">请选择</option>${choices(fixed)}</select></label>`).join('')}</div>
   </div>`).join('')}</div>
   <div class="bl-pair">
    ${draw('deployment40','部署牌','自行安排',p.deployments,'抽一张')}
    ${draw('twist40','变局牌 · 双方同意后选用','不使用',p.twists)}
   </div>
   <label data-centre>自行布置 · 中心点<select name="centre40"><option value="1">掷出 1–5 · 单中心</option><option value="2">掷出 6 · 双中心</option></select></label>
   <div data-shared>${draw('shared40','共同主任务','请选择或随机决定',p.primary.map((row,i)=>row[i]),'随机决定')}</div>
   <div data-ca-primary></div>${rules40(p)}</section>`
  function update(){
   manual.hidden=e.pack40.value==='ca'
   host.querySelector('[data-ca-options]').hidden=!manual.hidden
   for(const i of [0,1])host.querySelector(`[data-fixed="${i}"]`).hidden=mode(i)!=='fixed'
   const chosen=setup()
   host.querySelector('[data-centre]').hidden=chosen.deployment<0
   host.querySelector('[data-shared]').hidden=p.twists?.[chosen.twist]?.effect!=='mirror'
   host.querySelector('[data-ca-primary]').innerHTML=primary40(p,stances(),{...chosen,preview:true})
  }
  for(const btn of host.querySelectorAll('[data-roll40]'))btn.onclick=()=>{
   const field=e[btn.dataset.roll40]
   field.selectedIndex=1+Math.floor(Math.random()*(field.options.length-1))
   update()
  }
  host.onchange=update
  update()
 }
 function apply(b){
  if(current?.ops40){
   const tenth=current.ops40.edition===10
   if(chosenTeam()&&tenth!==(b.editionNo===10))return '本场已锁定'+(tenth?'十':'十一')+'版任务包，请选择相同版本的军表。'
   b.editionNo=tenth?10:b.editionNo||current.editionNo
   b.decks=current.decks
   return
  }
  if(current||host.hidden)return
  if(apply10)return apply10(b)
  if(e.pack40?.value!=='ca')return
  const modes=[mode(0),mode(1)],selected=stances()
  if(selected.includes(-1)&&selected.some(n=>n>=0))return '请同时选择双方态势，或双方都不预选。'
  const chosen=setup()
  if(p.twists?.[chosen.twist]?.effect==='mirror'&&chosen.shared===-1)return '镜像世界需要选定双方共同的主任务。'
  const fixed=p.cards.filter(c=>c.fixed)
  for(const i of [0,1]){
   if(modes[i]==='tactical')b.decks.push(p.cards.map(c=>({title:c.en})))
   else{
    const picks=[0,1].map(j=>fixed[e['pick40'+i+j].value])
    if(!picks.every(Boolean)||picks[0]===picks[1])return side40(i)+'须选择两张不同的固定任务。'
    b.decks.push(picks.map(c=>({title:c.en,draw:1})))
   }
  }
  b.ops40={id:p.id,...chosen,stances:selected,modes,paid:[0,0],dealt:[[],[]],history:[[],[]]}
 }
 sync()
 return {sync,apply}
}
function cardRule40(b,c){return livePack40(b)?.cards.find(x=>x.en===c.title)}
function replaceRule40(b,i,c){
 const spec=cardRule40(b,c),n=b.rounds.length
 if(!spec||c.draw!==n||c.result)return ''
 if(spec.swap==='redeal'&&b.ops40.edition===10)return spec.required?'无目标时必须弃换':'符合条件时弃换'
 if(spec.swap==='r1'&&n===1)return '首轮可洗回'
 if(spec.swap==='redeal')return '无合格目标时弃换'
 if(spec.swap==='pair'&&b.decks[i].some(x=>x.title===spec.pair&&x.draw&&!x.result&&b.decks[i].indexOf(x)<b.decks[i].indexOf(c)))return '互斥可洗回'
 return ''
}
// A turn in the tracker is one battle round. Neither player's command phase advances the other deck.
function playMission40(b,i,action,j){
 const p=livePack40(b),n=b.rounds.length,o=b.ops40
 if(!p||b.done||o.modes[i]!=='tactical'||n>5)return false
 const ten=o.edition===10
 if(ten&&o.pending[i])return false
 const deck=b.decks[i],history=o.history[i],log=s=>history.push(`第 ${n} 轮 · ${s}`)
 function draw(){
  const pool=deck.filter(c=>!c.draw)
  while(pool.length){
   const c=pool.splice(Math.floor(Math.random()*pool.length),1)[0],rule=cardRule40(b,c)
   if(n===1&&rule.swap==='mandatory'){log(rule.n+'首轮洗回并补抽');continue}
   c.draw=n
   deck.push(...deck.splice(deck.indexOf(c),1))
   return c
  }
 }
 if(action==='deal40'){
  if(o.dealt[i].includes(n))return false
  o.dealt[i].push(n)
  const count=ten?2-active10(deck):2
  for(let k=0;k<count;k++)draw()
  return true
 }
 const c=deck[j]
 if(!c?.draw||c.result||!o.dealt[i].includes(n))return false
 const rule=cardRule40(b,c),pay=action==='pay40'
 if(pay?(ten?o.paid[i]===n:o.paid[i]):action!=='swap40'||!replaceRule40(b,i,c))return false
 // Draw first, so a card returned to the deck cannot immediately replace itself.
 const next=draw()
 if(!next)return false
 if(pay)o.paid[i]=n
 const discard=pay||rule.swap==='redeal'
 log((pay?'花费 1 CP · ':'')+rule.n+(discard?'弃置':'洗回')+'，补抽'+cardRule40(b,next).n)
 if(discard)Object.assign(c,{at:n,result:'drop',exchanged:true})
 else{delete c.draw;delete c.offered}
 return true
}
function missionHand40(b,i,turn,btn){
 const p=livePack40(b),o=b.ops40,deck=b.decks[i],fixed=o.modes[i]==='fixed'
 const latest=turn===b.rounds.length-1,n=turn+1,ten=o.edition===10
 const canPlay=p&&latest&&!b.done&&n<=5,pending=ten&&canPlay&&o.pending[i]
 const active=canPlay&&!fixed&&!pending
 const dealt=o.dealt[i].includes(n),left=deck.filter(c=>!c.draw).length,paid=ten?o.paid[i]===n:o.paid[i]
 const trade=ten&&o.traded[i],need=ten?Math.min(2-active10(deck),left):2
 function card(c,j){
  if(trade&&trade.slot===j&&n<trade.turn)c={title:trade.old,draw:1}
  if(!c.draw||c.draw>n)return ''
  const rule=cardRule40(b,c),resolved=c.result&&c.at<=n
  const swap=active&&left&&replaceRule40(b,i,c)
  const controls=!active?'':resolved?((ten?!canUndo10(b,i,c):c.exchanged)?'':btn('undo/'+i+'/'+j,'恢复手牌')):
   btn('done/'+i+'/'+j,'完成')+btn('drop/'+i+'/'+j,'弃置')+(swap?btn('swap40/'+i+'/'+j,swap):'')+
   (dealt&&!paid&&left?btn('pay40/'+i+'/'+j,'弃换 · 1 CP'):'')
  const value=rule&&(fixed?rule.fixed:rule.tactical)
  return `<div class="bl-card"><b>${esc(rule?.n||c.title)}</b>
   <small>${rule?esc(c.title)+' · ':''}${fixed?'全场有效':'第 '+c.draw+' 轮抽取'}${resolved?' · 第 '+c.at+' 轮'+(c.result==='done'?'完成':'弃置'):''}</small>
   ${rule?ten?cardText10(rule,fixed):`<p class="ops40-vp">${esc(value)} VP　${esc(rule.when)}</p><p>${esc(rule.hint)}</p>`:''}
   <div class="bl-actions">${controls}${ten&&canPlay?adaptButtons10(b,i,j,btn):''}</div></div>`
 }
 const history=deck.map((c,j)=>c.result&&c.at<=n?card(c,j):'').join('')
 const face=deck.map((c,j)=>!c.result||c.at>n?card(c,j):'').join('')
 return `<section class="bl-hand"><div class="bl-bar"><b>${side40(i)} · ${fixed?'固定任务':'战术任务'}</b>
  ${active&&!dealt&&left?btn('deal40/'+i,ten?(need?'本轮补抽 '+need+' 张':'确认本轮保留两张'):'本轮抽两张','solid6'):''}</div>
  ${!fixed&&latest?`<small>余 ${left} 张　${dealt?'本轮已抽':'本轮未抽'}${paid?' · 1 CP 弃换已用':''}</small>`:''}
  ${pending?pending10(b,i,btn):''}
  ${face||'<p class="bl-tip">暂无手牌</p>'}
  ${history?`<details><summary>已处理任务</summary>${history}</details>`:''}
  ${o.history[i].length?`<details><summary>换牌记录</summary>${o.history[i].map(t=>`<small>${esc(t)}</small>`).join('')}</details>`:''}</section>`
}
function missionBoard40(b,turn,btn){
 const p=livePack40(b)
 return `<div class="ops40"><h3>${esc(p?.title||'已保存的任务牌')}</h3>
  ${p?b.ops40.edition===10?mission10Info(p,b.ops40)+guide10(p,b.ops40.kind)+challenge10(b,turn,btn):primary40(p,b.ops40.stances,b.ops40)+rules40(p):'<p class="warn6">没有对应版本的任务包。保留当时的抽牌记录，可继续手动记分。</p>'}
  <p class="bl-tip">按轮记录双方指挥阶段。完成、弃牌和换牌只记录状态，得分和 CP 由玩家填写。</p>
  <div class="bl-pair">${[0,1].map(i=>missionHand40(b,i,turn,btn)).join('')}</div></div>`
}
