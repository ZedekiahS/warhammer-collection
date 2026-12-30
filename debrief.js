// The original list is a read-only copy of the editor's version comparison.
// A changed list, or just the same name, cannot become a battle's snapshot.
const afterAction=(()=>{
 const a=chronicleData
 const causes={objective:'任务与控点',position:'部署与走位',timing:'行动顺序',resource:'资源与指令',list:'编成或换装',rule:'规则与判定',other:'其他'}
 const metrics={round:'同轮我方得分',swing:'同轮净胜分',score:'全场我方总分',margin:'全场净胜分',task:'自动结算任务分'}
 function valid(b){
  if(b.replay!==undefined&&(!ruleImpact.valid(b.replay,b.game==='hh')||b.replay.last.lists.length!==1||!a.compatible(b.replay,b)))return false
  if(b.trialId!==undefined&&!a.id(b.trialId))return false
  const xs=b.observations
  if(xs===undefined)return true
  return Array.isArray(xs)&&xs.every(x=>x&&a.id(x.id)&&Number.isInteger(x.turn)&&b.rounds[x.turn]&&
   a.str(x.cause,32)&&Object.hasOwn(causes,x.cause)&&a.name(x.reason,1000)&&a.name(x.idea,1000)&&
   a.str(x.metric,32)&&Object.hasOwn(metrics,x.metric)&&Number.isSafeInteger(x.goal)&&Math.abs(x.goal)<=999999999&&
   a.str(x.unit,500)&&a.str(x.conclusion,1200))&&new Set(xs.map(x=>x.id)).size===xs.length
 }
 function freeze(t){
  const g=kitGame(t.game),ten=t.editionNo===10,key=ten?g.army10:g.army,index=Number(String(t.i).replace(/^10-/,''))
  const brief=read(g.mine)?.[ten?'lists10':'lists']?.find(x=>x.i===index)
  if(!brief||brief.n!==t.name||brief.text!==t.text||JSON.stringify(brief.field??null)!==JSON.stringify(t.field))return null
  const bank=read(key),last=read(ruleImpact.keyFor(key))?.last
  const src=last?.lists.find(x=>x.i===index&&x.name===t.name)
  if(!src)return null
  const replay={version:1,game:t.game,edition:a.edition(t),last:{...last,lists:[src]}}
  if(!ruleImpact.valid(replay,t.game==='hh'))return null
  const raw=structuredClone(src.raw)
  if(t.game==='hh')for(const d of raw.dets)for(const r of d.rows)delete r.gear
  // Some editors restore optional fields in a different insertion order.
  // Compare the values without changing squad or detachment order.
  const sorted=(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x
  if(JSON.stringify(bank?.lists[index],sorted)!==JSON.stringify(raw,sorted))return null
  return replay
 }
 function value(b,x){
  if(['round','swing'].includes(x.metric)&&!b.rounds[x.turn])return null
  if(x.metric==='task'){
   const awards=b.ops?.awards
   return awards?awards.turns.reduce((v,p)=>v+p[0],awards.end[0]):null
  }
  const [l,r]=['round','swing'].includes(x.metric)?operations.points(b,x.turn):operations.totals(b)
  return x.metric==='margin'||x.metric==='swing'?l-r:l
 }
 const unitTitle=(u,i)=>'第 '+(i+1)+' 队 · '+u.n
 function usage(b,card){
  const states=b.rounds.at(-1).table?.units
  if(!b.field?.units.length||!states)return ''
  return b.field.units.flatMap((u,i)=>{
   const s=states[i]
   if(!s||u.enemy||card&&u.k!==card.k)return []
   return [unitTitle(u,i)+'　'+s.n+' / '+u.q+(s.used?' · 限次能力已用':'')+(s.status?' · '+s.status:'')]
  }).join('\n')
 }
 return {causes,metrics,freeze,valid,value,usage,unitTitle}
})()

function debriefPage(root,data,teams,game,ref,save){
 const a=chronicleData,api=afterAction
 const reports=()=>data.battles.filter(b=>b.done&&(!game||game===b.game))
 const title=b=>b.date+' · '+b.name+' 对阵 '+b.opponent
 const label=b=>kitLabel(b.game)+(a.edition(b)?' · 第 '+a.edition(b)+' 版':'')
 const href=b=>'#reviews/'+b.game+'/'+b.battleId
 const journal=b=>'#battles/'+b.game+'/view-'+b.battleId
 const opt=(k,t,v)=>`<option value="${esc(k)}" ${String(k)===String(v)?'selected':''}>${esc(t)}</option>`
 const menu=(k,label,set,v)=>`<label>${label}<select name="${k}">${Object.entries(set).map(([key,t])=>opt(key,t,v)).join('')}</select></label>`
 const text=(k,t,v='',max=1000,extra='required')=>`<label>${t}<textarea rows="2" name="${k}" maxlength="${max}" ${extra}>${esc(v)}</textarea></label>`
 const btn=(k,t,main=false)=>`<button type="button" data-review="${k}" class="act6 ${main?'solid6':''}">${t}</button>`
 const item=b=>a.points(a.record(b))
 const rows=b=>b.observations||[]
 const edit=(old,next)=>{
  const battles=data.battles.map(b=>b===old?next:b)
  if(!save({...data,battles}))return false
  data.battles=battles
  return true
 }
 const notice=t=>{root.querySelector('[data-review-tip]').textContent=t}
 const q=s=>root.querySelector(s)
 let b=reports().find(x=>x.battleId===ref&&ref)
 root.className='saga review'
 function home(){
  root.innerHTML=`<div class="sc-head sc-all"><i class="mark" aria-hidden="true"></i><div><h1>战后复盘</h1><p>选一场战报，记录关键回合和下一场要验证的改动。</p></div></div>
   <div class="sc-actions">${act('#battles','返回对战记录')}</div>
   <div class="sc-search">${menu('scope','游戏',{'':'全部游戏',...Object.fromEntries(GAMES.map(g=>[g.k,g.n]))},game||'')}
   <label>搜索<input name="find" type="search" placeholder="对手、任务、失分原因或改动"></label></div><div data-review-list></div>`
  q('[name=scope]').onchange=e=>{location.hash='#reviews/'+e.target.value}
  const draw=()=>{
   const term=q('[name=find]').value.trim().toLowerCase()
   const list=reports().filter(r=>[title(r),r.mission,...rows(r).flatMap(x=>[x.reason,x.idea])].join(' ').toLowerCase().includes(term)).reverse()
   q('[data-review-list]').innerHTML=list.map((r,i)=>`<article class="sc-sheet">
    <small>${esc(label(r))}　·　${esc(r.mission||'自订任务')}</small><h3>${esc(title(r))}</h3>
    <div class="sc-totals"><b>${item(r)}</b>${rows(r).length} 条复盘 ${btn('open-'+i,'查看复盘')}</div>
   </article>`).join('')||'<p class="sc-empty">还没有匹配的战报。保存一场已结束的对战后，可在这里回顾。</p>'
   list.forEach((r,i)=>q('[data-review="open-'+i+'"]').onclick=()=>{
    const next=r.battleId?r:{...r,battleId:supplyPlan.id()}
    if(r===next||edit(r,next))location.hash=href(next)
   })
  }
  q('[name=find]').oninput=draw
  draw()
 }
 if(!b){home();return}
 function linked(x){return reports().filter(t=>t!==b&&t.game===b.game&&t.trialId===x.id&&a.edition(t)===a.edition(b)).sort((x,y)=>x.date.localeCompare(y.date))}
 const trial=x=>teams.find(t=>a.compatible({game:b.game,edition:a.edition(b)},t)&&t.trialId===x.id)
 const metrics=(t,x)=>{
  const n=api.value(t,x)
  return n==null?'暂无同项数据':num(n)+(n>=x.goal?' · 达标':' · 未达标')
 }
 const usage=t=>api.usage(t)?`<details><summary>单位记录 · 结束时剩余 / 参战</summary><p class="sc-prose">${esc(api.usage(t))}</p></details>`:''
 function study(x){
  const test=trial(x),games=linked(x),i=rows(b).indexOf(x)
  const achieved=games.filter(t=>api.value(t,x)!=null&&api.value(t,x)>=x.goal).length,recorded=games.filter(t=>api.value(t,x)!=null).length
  const url=kitGame(b.game).href+(a.edition(b)===10?'?edition=10':'')
  const copy=act(url+'#impact/trial/'+b.battleId+'/'+x.id,'从当时军表建立副本','solid6')
  const focus=b.field?.units.find((u,i)=>!u.enemy&&u.k&&api.unitTitle(u,i)===x.unit)
  const summary=t=>focus?'<small class="sc-prose">同卡单位 · '+esc(api.usage(t,focus)||(t.field?.units.length?'本场未带此单位':'无场上记录'))+'</small>':''
  const actions=test?act(supplyPlan.teamURL(test)+'#army/'+String(test.i).replace(/^10-/,''),'编辑实验军表')+
   act('#battles/'+supplyPlan.teamKey(test),'用副本开局','solid6'):b.replay?copy:''
  return `<article class="sc-sheet" data-observation="${x.id}"><div class="sc-totals"><small>第 ${x.turn+1} ${operations.turnWord(b)}　·　${api.causes[x.cause]}</small>${btn('edit-'+i,'编辑复盘')}</div>
   <h2>${esc(x.reason)}</h2><p class="sc-prose">${esc(x.idea)}</p>${x.unit?'<p>关注单位 · '+esc(x.unit)+'</p>':''}${summary(b)}
   <div class="sc-pending"><b>${api.metrics[x.metric]} ≥ ${num(x.goal)}</b><small>基准 ${metrics(b,x)}　·　后续 ${achieved} / ${recorded} 场达标</small></div>
   ${test?'<p>实验军表 · '+esc(test.name)+'</p>':''}<div class="sc-actions">${actions}</div>
   ${games.map(t=>`<div class="rv-game">${act(journal(t),title(t))}<b>${metrics(t,x)}</b>${summary(t)}${usage(t)}</div>`).join('')}
   ${test&&!games.length?'<p class="sc-tip">用此副本完成对战后，结果会自动出现在这里。未打到目标轮次的场次单独标明。</p>':''}
   ${x.conclusion?'<h3>验证结论</h3><p class="sc-prose">'+esc(x.conclusion)+'</p>':''}</article>`
 }
 function draw(){
  root.innerHTML=`<div class="sc-head g-${b.game}"><i class="mark" aria-hidden="true"></i><div><p>${esc(label(b))}　·　${esc(title(b))}</p><h1>战后复盘 <span>${item(b)}</span></h1></div></div>
   <div class="sc-actions">${act('#reviews/'+b.game,'全部复盘')}${act(journal(b),'原战报')}${btn('new','记录复盘',true)}</div>
   <p data-review-tip role="status"></p>
   <div class="rv-round"><b>${operations.turnWord(b)}</b><b>我方</b><b>对手</b><b>净胜分</b><span></span></div>
   ${b.rounds.map((r,i)=>{
    const [l,rival]=operations.points(b,i),d=l-rival
    return `<div class="rv-round ${d<0?'mc-diff':''}"><span>第 ${i+1}</span><span>${num(l)}</span><span>${num(rival)}</span><b>${d>0?'+':''}${num(d)}</b>${btn('round-'+i,'复盘')}
     ${r.note?'<small class="sc-prose">'+esc(r.note)+'</small>':''}</div>`
   }).join('')}
   <p class="sc-tip">最后一轮计入终局奖励。每条复盘可以单独建立一份实验军表，原表、战报和判定均保留。</p>
   ${usage(b)}${b.text?'<details><summary>当时的军表</summary><p class="sc-prose">'+esc(b.text)+'</p></details>':''}
   ${b.replay?'<p class="sc-tip">'+esc(b.replay.recovered?'已补存与旧战报文字一致的军表。':'开局军表已保存 · '+b.replay.last.label)+'</p>':
    `<p class="sc-tip">此战报没有可编辑的军表快照。${b.text?'原表文字与版次完全匹配时可以手动补存。':'手动对战仍可记录复盘。'}</p>${b.text?btn('restore','核对原表并补存'):''}`}
   ${rows(b).map(study).join('')||'<p class="sc-empty">点某一轮的「复盘」，记下原因和下一局具体想改什么。</p>'}`
 }
 function editor(turn,old){
  const options=Object.fromEntries(b.rounds.map((_,j)=>[j,'第 '+(j+1)+' '+operations.turnWord(b)+' · '+operations.points(b,j).join(' − ')]))
  const unit=(b.field?.units||[]).filter(u=>!u.enemy).map(api.unitTitle)
  if(old?.unit&&!unit.includes(old.unit))unit.push(old.unit)
  const units={'':'全军',...Object.fromEntries(unit.map(n=>[n,n]))}
  const measures={...api.metrics}
  if(!b.ops?.awards&&old?.metric!=='task')delete measures.task
  const prior=old||{turn,metric:'swing'}
  const d=journalForm(old?'编辑战后复盘':'复盘关键回合',
   '<div class="wk-pair">'+menu('turn','回合',options,turn)+menu('cause','原因分类',api.causes,old?.cause)+'</div>'+
   menu('unit','关注单位',units,old?.unit)+text('reason','哪里失分，或哪个判断值得保留',old?.reason)+
   text('idea','下一局尝试的改动',old?.idea)+
   '<div class="wk-pair">'+menu('metric','验证指标',measures,prior.metric)+
   `<label>目标至少达到<input type="number" step="1" name="goal" min="-999999999" max="999999999" required value="${old?.goal??api.value(b,prior)+1}"></label></div>
   <p data-metric-info class="hint6"></p>`+text('conclusion','验证结论（可后续补写）',old?.conclusion,1200,''),
   '保存复盘',e=>{
    const x={id:old?.id||supplyPlan.id(),turn:+e.turn.value,goal:+e.goal.value}
    for(const k of ['unit','cause','reason','idea','metric','conclusion'])x[k]=e.namedItem(k).value.trim()
    if(!x.reason||!x.idea)return '请填写原因和下一局的改动。'
    const observations=old?rows(b).map(y=>y===old?x:y):[x,...rows(b)]
    const v={...b,observations}
    if(!edit(b,v))return false
    b=v;draw();q('[data-observation="'+x.id+'"]').scrollIntoView({block:'nearest'});return true
   })
  d.classList.add('sc-form')
  const e=d.querySelector('form').elements
  function hint(reset){
   const n=api.value(b,{turn:+e.turn.value,metric:e.metric.value})
   d.querySelector('[data-metric-info]').textContent='本场基准 · '+(n==null?'暂无数据':num(n))+(e.metric.value==='task'?'。任务分不含手动修正。':'')
   if(reset&&n!=null)e.goal.value=n+1
  }
  hint(false)
  e.turn.onchange=e.metric.onchange=()=>hint(true)
 }
 function recover(){
  const match=teams.filter(t=>t.game===b.game&&a.edition(t)===a.edition(b)&&t.text===b.text&&t.fac===b.fac&&t.points===b.points)
  if(match.length!==1)return notice('未找到唯一的同版、同配置军表。只保留原始战报，可继续写复盘。')
  const d=journalForm('补存军表快照',`<p>${esc(match[0].name)} · ${esc(label(b))}</p><p>当前军表文字与当时相同，请核对逐模型配置。该副本将标记为事后补存，原战报不变。</p>
   <p class="sc-prose">${esc(b.text)}</p>`,'确认补存',()=>{
    let snap
    try{snap=api.freeze(match[0])}catch(e){return '读取军表失败。'+e.message}
    if(!snap)return '缺少可核对的配置，请打开原游戏更新军表摘要再试。'
    const v={...b,replay:{...snap,recovered:true}}
    if(!edit(b,v))return false
    b=v;draw();return true
   })
  d.classList.add('sc-form')
 }
 root.onclick=e=>{
  const cmd=e.target.closest('[data-review]')?.dataset.review
  if(!cmd)return
  if(cmd==='restore')return recover()
  if(cmd==='new')return editor(0)
  const [k,n]=cmd.split('-')
  if(k==='round')editor(+n)
  if(k==='edit')editor(rows(b)[n].turn,rows(b)[n])
 }
 draw()
}
