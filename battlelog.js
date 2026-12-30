// A record is independent of the live army. Results use round points, not
// the CP balances or the number of cards played.
function validBattle(b){
 if(!b||['battleId','campaignId','meetId','friendId'].some(k=>b[k]!==undefined&&!chronicleData.id(b[k])))return false
 const pair=(a,test)=>Array.isArray(a)&&a.length===2&&a.every(test)
 const integer=n=>Number.isInteger(n)&&Math.abs(n)<=999999
 const date=typeof b?.date==='string'&&/^\d{4}-\d\d-\d\d$/.test(b.date)&&new Date(b.date+'T00:00:00Z')
 if(!date||!Number.isFinite(+date)||!date.toISOString().startsWith(b.date)||!GAMES.some(g=>g.k===b.game))return false
 if(!['name','opponent','mission','fac','points','text'].every(k=>typeof b[k]==='string')||!b.name.trim()||!b.opponent.trim())return false
 if(typeof b.done!=='boolean'||!['','win','draw','loss'].includes(b.override))return false
 if(!Array.isArray(b.rounds)||!b.rounds.length||!b.rounds.every(r=>typeof r?.note==='string'&&pair(r.score,integer)&&pair(r.cp,n=>n===null||integer(n)&&n>=0)))return false
 const round=n=>Number.isInteger(n)&&n>=1&&n<=b.rounds.length
 return pair(b.decks,cards=>Array.isArray(cards)&&cards.every(c=>typeof c?.title==='string'&&c.title.trim()&&!/[\r\n]/.test(c.title)
  &&(c.draw===undefined||round(c.draw))&&(c.result===undefined?c.at===undefined:['done','drop'].includes(c.result)&&round(c.draw)&&round(c.at)&&c.draw<=c.at))
  &&new Set(cards.map(c=>c.title.trim())).size===cards.length)&&validOps40(b)&&operations.valid(b)&&battleConsole.valid(b)&&afterAction.valid(b)
}

function showBattles(root,logs,save,teams,link={},book=chronicleData.empty()){
 let filter='',index=-1,turn=0
 const history=[]
 let typing
 const controls=battleConsole.create(root,{
  read:()=>({b:logs[index],j:turn,undo:history.length>0}),
  save(b,label){
   if(!store(b,label))return false
   for(const input of root.querySelectorAll('[data-value="cp"]'))input.value=b.rounds[turn].cp[+input.dataset.side]??''
   return true
  },
  undo(){
   const item=history.at(-1)
   if(!item||!store(item.before,'',null,true))return
   history.pop()
   turn=item.turn
   desk()
  }
 })
 root.classList.add('battlelog')
 const sides=['我方','对手'],results={win:'胜',draw:'平',loss:'负'},round=()=>({score:[0,0],cp:[null,null],note:''})
 const game=k=>GAMES.find(g=>g.k===k)
 const score=operations.totals
 const result=chronicleData.outcome
 const btn=(k,t,cl='',more='')=>`<button type="button" class="act6 ${cl}" data-battle="${k}" ${more}>${t}</button>`
 const opt=(k,t,on)=>`<option value="${esc(k)}"${on?' selected':''}>${esc(t)}</option>`
 const options=k=>GAMES.map(g=>opt(g.k,g.n,k===g.k)).join('')
 const field=(label,html)=>`<label><span>${label}</span>${html}</label>`
 const gameLabel=b=>`${esc(game(b.game).n)}${b.game==='40k'&&[10,11].includes(b.editionNo)?' · 第 '+b.editionNo+' 版':''}　·　${esc(b.date)}`
 const totals=b=>score(b).map(num).join(' − ')
 const heading=(title,tools)=>`<div class="bl-bar"><h1>${title}</h1><div class="bl-actions">${tools}</div></div>`
 const today=()=>{const d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
 const snapshot=b=>b.text?`<details class="bl-snapshot"><summary>查看当时的军表　${esc([b.fac,b.points].filter(Boolean).join(' · '))}</summary><pre>${esc(b.text)}</pre></details>`:''
 function home(){
  controls.reset();history.length=0;typing=null
  index=-1
  const list=logs.map((b,i)=>({b,i})).filter(x=>!filter||x.b.game===filter).sort((x,y)=>y.b.date.localeCompare(x.b.date)||y.i-x.i)
  const finished=list.filter(x=>x.b.done),live=list.filter(x=>!x.b.done)
  const n=k=>finished.filter(x=>result(x.b)===k).length
  const rate=finished.length?Math.round(n('win')*1000/finished.length)/10+'%':'—'
  const stat=(v,t)=>`<div><strong>${v}</strong><small>${t}</small></div>`
  const cards=xs=>xs.map(({b,i})=>`<button type="button" class="bl-log g-${b.game}" data-battle="open/${i}">
   <i class="mark" aria-hidden="true"></i><span><small>${gameLabel(b)}</small><b>${esc(b.name)} <em>对阵</em> ${esc(b.opponent)}</b>
   <small>${esc(b.mission||livePack40(b)?.title||'未填写任务')} · 第 ${b.rounds.length} ${operations.turnWord(b)}</small></span><span class="bl-result"><strong>${totals(b)}</strong>
   ${b.done?'<span class="bl-'+result(b)+'">'+(b.override?'手动判定 · ':'')+results[result(b)]+'</span>':'继续计分 ›'}</span></button>`).join('')
  root.innerHTML=heading('对战记录',`<select data-bl-filter aria-label="按游戏筛选">${opt('','全部游戏',!filter)}${options(filter)}</select>`+act('#reviews','战后复盘')+btn('new','新建对战','solid6'))
   +`<div class="bl-stats">${stat(finished.length,'已结束')}${stat(n('win'),'胜')}${stat(n('draw'),'平')}${stat(n('loss'),'负')}${stat(rate,'胜率')}</div>
    <p class="bl-tip">胜率按我方胜场占已结束场次的比例计算。</p>`
   +(live.length?'<h3>进行中 · '+live.length+'</h3>'+cards(live):'')
   +(finished.length?'<h3>战报 · '+finished.length+'</h3>'+cards(finished):'')
   +(!list.length?'<div class="bl-empty"><h3>还没有对战记录</h3><p>选择已保存的军表，或手动填写双方名称，开始记录第一回合。</p></div>':'')
 }
 // Switch a single record transactionally. The caller owns persistence and
 // displays storage errors. A failed save must leave the shared array intact.
 function store(b,label='手动调整',input=null,undo=false){
  const at=index<0?logs.length:index,prev=logs[at]
  const merge=!!input&&input===typing&&history.length>0
  if(prev&&b&&!undo)battleConsole.ledger(prev,b,label,merge?history.at(-1).before:null)
  if(b)logs[at]=b
  else logs.splice(at,1)
  if(save()){
   if(!b||!prev||b.done!==prev.done)history.length=0
   else if(!undo&&!merge){
    history.push({before:prev,turn})
    if(history.length>20)history.shift()
   }
   typing=input
   index=at;return true
  }
  if(!prev)logs.pop()
  else if(b)logs[at]=prev
  else logs.splice(at,0,prev)
  return false
 }
 function editor(preset={}){
  controls.stop()
  const current=logs[index],k=current?.game||game(preset.game)?.k||filter||GAMES[0].k
  const m=preset.event,c=preset.campaign
  const contract=m&&book.checks?.find(x=>x.id===m.id&&x.invite===m.rev&&chronicleData.same(m,x))?.own?.slip
  const locked=preset.edition||current?.campaignId&&book.campaigns.find(x=>x.id===current.campaignId)?.edition||
   current?.meetId&&book.meets.find(x=>x.id===current.meetId)?.edition
  const day=m?new Date(m.start):null
  const old=current||{date:day?new Date(+day-day.getTimezoneOffset()*60000).toISOString().slice(0,10):today(),name:preset.force?.name||'',
   opponent:m?.rival||'',mission:contract?.mission||m?.name||'',battleId:supplyPlan.id(),...c&&{campaignId:c.id},...m&&{meetId:m.id},...m?.friend&&{friendId:m.friend},decks:[[],[]],rounds:[round()],override:'',done:false}
  const text=(key,title,value,extra='')=>field(title,`<input name="${key}" value="${esc(value)}" ${extra}>`)
  const submit=current?'保存修改':'开始对战'
  root.innerHTML=heading(current?'编辑对战':'新建对战',btn('cancel','返回'))+`<form data-bl-edit>
   <div class="bl-pair">${field('游戏',`<select name="game" ${current||m||c?'disabled':''}>${options(k)}</select>`)}
   ${text('date','对战日期',old.date,'type="date" required')}</div>
   ${m||c?`<p class="bl-tip">${esc([c?.name,m?.place,m?.format,m?.rules].filter(Boolean).join('　'))}</p>`:''}
   ${contract?'<p class="bl-tip">'+esc([contract.mission,matchCheck.bySide[contract.first],contract.terrain,contract.rules].filter(Boolean).join(' · '))+'</p>':''}
   <div data-bl-team></div>
   ${book.friends.length?field('关联好友',`<select name="friend">${opt('','不关联',!old.friendId)}${book.friends.map(f=>opt(f.id,f.name,f.id===old.friendId)).join('')}</select>`):''}
   <p class="bl-tip" data-bl-roster></p>
   <label hidden class="fc-flag" data-bl-replace><input type="checkbox" name="replaceField"> 更换军表会重新载入场上单位和提醒，清空各轮单位状态，保留比分和任务。确认更换</label>
   <div class="bl-pair">${text('name','我方名称',old.name,'required placeholder="军表或玩家名称"')}${text('opponent','对手名称',old.opponent,'required placeholder="对手或军队名称"')}</div>
   ${text('mission','任务（选填）',old.mission,'placeholder="任务名称或场地"')}
   <details class="bl-snapshot" data-bl-preview><summary>军表快照</summary><pre></pre></details>
   <details class="bl-deckedit"><summary>自定义任务牌堆（选填）</summary>
   <p class="bl-tip">每行一张，双方各自抽取，同一侧的牌名不能重复。已抽的牌会保留在记录中。这里只记录自填的牌名和状态，不自动加分。</p>
   ${current?'':'<div class="bl-actions" data-deck-tools><button class="act6" type="button" data-prev-deck>沿用上次牌堆</button><button class="act6" type="button" data-copy-deck>复制我方牌堆给对手</button></div>'}
   <div class="bl-pair">${sides.map((side,i)=>field(side+'牌堆',`<textarea name="deck${i}" rows="5" placeholder="输入牌名，每行一张">${esc(old.decks[i].map(c=>c.title).join('\n'))}</textarea>`)).join('')}</div></details>
   <p role="alert" class="bl-error"></p>
   <div class="bl-actions"><button class="act6 solid6" type="submit">${submit}</button>${btn('cancel','取消')}</div></form>`
  const form=root.querySelector('form'),e=form.elements,preview=form.querySelector('[data-bl-preview]')
  const error=t=>{form.querySelector('[role=alert]').textContent=t}
  if(e.friend)e.friend.onchange=()=>{
   const f=book.friends.find(x=>x.id===e.friend.value)
   if(f)e.opponent.value=f.name
  }
  const chosen=()=>e.team.value==='keep'?current:e.team.value===''?null:teams[+e.team.value]
  function previewTeam(){
   const team=chosen()
   if(team&&team!==current)e.name.value=team.name
   preview.hidden=!team?.text
   preview.querySelector('pre').textContent=team?.text||''
   form.querySelector('[data-bl-roster]').textContent=team?.field?'将载入 '+team.field.units.length+' 支单位、'+team.field.rules.length+' 条阶段提醒。':
    team?.text?'旧军表只有文字。可打开对应游戏更新军表，也可以手动添加单位。':'开局后可以手动添加双方单位。'
   form.querySelector('[data-bl-replace]').hidden=!(current?.field&&team!==current)
   e.replaceField.checked=false
  }
  function listTeams(id){
   const picks=teams.flatMap((t,i)=>t.game===e.game.value&&(!locked||chronicleData.edition(t)===locked)?[opt(i,[t.editionNo&&`第 ${t.editionNo} 版`,t.name,t.fac,t.points].filter(Boolean).join(' · '),t.i===id)]:[])
   form.querySelector('[data-bl-team]').innerHTML=field('我方军表',`<select name="team">${current?opt('keep','保留本场原始记录',true):''}${opt('','手动填写，不关联军表')}${picks.join('')}</select>`)
   if(id!=null&&!chosen())error('原军表已不可用，请重新选择或手动填写。')
   let selectedEdition=chosen()?.editionNo??(chosen()?11:0)
   e.team.onchange=()=>{
    previewTeam()
    const next=chosen()?.editionNo??(chosen()?11:0)
    if(selectedEdition!==next){selectedEdition=next;missions.sync()}
   }
   previewTeam()
  }
  // Reuse titles only. Draws, discards and awards are local to a single battle.
  function deckTools(){
   if(current)return
   const last=logs.findLast(b=>b.game===e.game.value&&!b.ops40&&b.decks.some(cards=>cards.length))
   const previous=form.querySelector('[data-prev-deck]'),copy=form.querySelector('[data-copy-deck]')
   previous.hidden=!last
   previous.disabled=!!(e.deck0.value||e.deck1.value)
   copy.disabled=!e.deck0.value.trim()||!!e.deck1.value
   previous.onclick=()=>{
    e.deck0.value=last.decks[0].map(c=>c.title).join('\n')
    e.deck1.value=last.decks[1].map(c=>c.title).join('\n')
    deckTools()
   }
   copy.onclick=()=>{e.deck1.value=e.deck0.value;deckTools()}
  }
  listTeams(preset.i)
  const missions=setupMission40(form,current,chosen),ops=operations.setup(form,current,chosen,logs)
  if(locked&&e.edition40){e.edition40.value=String(locked);e.edition40.disabled=true;missions.sync()}
  deckTools()
  e.deck0.oninput=e.deck1.oninput=deckTools
  e.game.onchange=()=>{e.name.value='';error('');listTeams();missions.sync();ops.sync();deckTools()}
  form.onsubmit=ev=>{
   ev.preventDefault()
   const team=chosen()
   const b={...structuredClone(old),game:e.game.value,date:e.date.value,name:e.name.value.trim(),opponent:e.opponent.value.trim(),mission:e.mission.value.trim(),
    editionNo:team?.editionNo||locked||(e.game.value==='40k'?current?.editionNo:undefined),fac:team?.fac||'',points:team?.points||'',text:team?.text||'',decks:[]}
   if(e.friend){if(e.friend.value)b.friendId=e.friend.value;else delete b.friendId}
   if(!b.name||!b.opponent)return error('请填写双方名称。')
   const issue=missions.apply(b)||ops.apply(b)
   if(issue)return error(issue)
   if(locked&&chronicleData.edition(b)!==locked)return error('请选择约定的规则版本。')
   if(current?.field&&team!==current&&!e.replaceField.checked)return error('请先确认是否重置场上状态。')
   if(team!==current&&(current?.field||team?.field))battleConsole.attach(b,team?.field)
   if(!current||team!==current){
    delete b.replay;delete b.trialId
    if(team){
     if(team.trialId)b.trialId=team.trialId
     try{
      const snap=afterAction.freeze(team)
      if(snap)b.replay=snap
     }catch(err){return error('无法保存开局配置，请先打开对应军表核对。'+err.message)}
    }
   }
   if(!current&&contract?.first){
    if(!b.field)battleConsole.attach(b)
    const table=b.rounds[0].table
    table.starter=table.side=contract.first-1
   }
   if(!b.ops40&&!b.ops)for(let i=0;i<2;i++){
    const titles=e['deck'+i].value.split('\n').map(s=>s.trim()).filter(Boolean)
    if(new Set(titles).size!==titles.length)return error(sides[i]+'牌堆有重复牌名，请保留一张。')
    const prior=new Map(old.decks[i].map(c=>[c.title,c]))
    if(old.decks[i].some(c=>c.draw&&!titles.includes(c.title)))return error('请保留'+sides[i]+'已抽取的牌名，以便查看抽牌记录。')
    b.decks.push(titles.map(title=>prior.get(title)||{title}))
   }
   if(!validBattle(b))return error('请检查日期和对战信息。')
   if(store(b)){turn=b.rounds.length-1;desk();window.scrollTo(0,0)}
  }
 }
 function counter(r,i,k){
  const title=k==='score'?(logs[index].ops?'额外分 / 修正':'本回合得分'):'回合末 CP 余额',label=sides[i]+title,v=r[k][i]
  const step=(n,t)=>btn('step/'+k+'/'+i+'/'+n,t,'',`aria-label="${label}${n===1?'增加':'减少'}一"`)
  return `<div class="bl-count"><span>${title}</span><div>${step(-1,'−')}<input type="number" step="1" min="${k==='score'?-999999:0}" max="999999" aria-label="${label}" data-value="${k}" data-side="${i}" value="${v??''}" placeholder="—">${step(1,'＋')}</div></div>`
 }
 function hand(b,i){
  const cards=b.decks[i],left=cards.filter(c=>!c.draw).length,history=cards.filter(c=>c.result)
  const active=!b.done&&turn===b.rounds.length-1
  const actions=(c,j)=>!active?'':c.result?btn('undo/'+i+'/'+j,'收回手牌'):btn('done/'+i+'/'+j,'完成')+btn('drop/'+i+'/'+j,'弃置')
  const item=(c,j)=>`<div class="bl-card"><b>${esc(c.title)}</b><small>第 ${c.draw} 回合抽取${c.result?' · 第 '+c.at+' 回合'+(c.result==='done'?'完成':'弃置'):''}</small><div class="bl-actions">${actions(c,j)}</div></div>`
  return `<section class="bl-hand"><div class="bl-bar"><b>${sides[i]} · 剩余 ${left} 张</b>${active&&left?btn('draw/'+i,'抽一张'):''}</div>
   ${cards.map((c,j)=>c.draw&&!c.result?item(c,j):'').join('')||'<p class="bl-tip">'+(cards.length?'暂无手牌':'未设置牌堆')+'</p>'}
   ${history.length?`<details><summary>已处理 · ${history.length} 张</summary>${cards.map((c,j)=>c.result?item(c,j):'').join('')}</details>`:''}</section>`
 }
 function desk(){
  const b=logs[index],r=b.rounds[turn],latest=turn===b.rounds.length-1,hasCards=b.decks.some(d=>d.length)
  const ending=b.done?btn('resume','恢复编辑','solid6'):btn('end','结束对战','solid6')
  const bar=btn('back','全部记录')+(!b.done?btn('edit','编辑设置'):'')+ending
  const word=operations.turnWord(b),noCP=b.ops&&['hh','tow'].includes(b.game),progress=operations.progress(b)
  const panel=i=>`<section class="bl-side"><h3>${sides[i]}</h3>${(noCP?['score']:['score','cp']).map(k=>b.done?`<div class="bl-final"><span>${k==='score'?(b.ops?'额外分 / 修正':'本回合得分'):'回合末 CP'}</span><b>${r[k][i]??'—'}</b></div>`:counter(r,i,k)).join('')}</section>`
  const summary=b.done?`<span class="bl-${result(b)}">我方${{win:'获胜',draw:'平局',loss:'落败'}[result(b)]}</span> · ${b.override?'手动判定':operations.judge(b)+operations.endLabel(b)}`:'进行中 · 第 '+b.rounds.length+' '+word
  const extra=[
   b.campaignId&&book.campaigns.some(c=>c.id===b.campaignId)&&act('#campaigns/'+b.game+'/'+b.campaignId,'返回战役'),
   b.meetId&&book.meets.some(m=>m.id===b.meetId)&&act('#events/'+b.game+'/'+b.meetId,'查看约战'),
   btn('check','双方核对'),snapshot(b)
  ].filter(Boolean)
  const related=extra.length?'<div class="bl-related">'+extra.join('')+'</div>':''
  root.innerHTML=heading(b.done?'对战战报':'战场计分',bar)
   +`<div class="bl-banner strip g-${b.game}"><div class="bl-caption"><i class="mark" aria-hidden="true"></i><div>${gameLabel(b)}<h3>${esc(b.mission||livePack40(b)?.title||'未填写任务')}</h3></div></div>
    <div class="bl-score"><b>${esc(b.name)}</b><strong data-total>${totals(b)}</strong><b>${esc(b.opponent)}</b></div>
    <div class="bl-verdict">${summary}</div></div>
    ${b.done?`<div class="bl-actions">${btn('review','战后复盘')}${btn('chronicle','记入战役')}${btn('post','分享战报')}</div>`:''}
    ${b.done?related:''}
    <div class="bl-rounds" aria-label="计分回合">${b.rounds.map((x,j)=>btn('round/'+j,`第 ${j+1} ${word} <span data-round="${j}">${operations.points(b,j).join(' − ')}</span>`,j===turn?'bl-active':'',`aria-pressed="${j===turn}"`)).join('')}
    ${b.done||b.ops&&(!operations.live(b)||b.rounds.length>=operations.cap(b))||!b.ops&&!progress.next?'':btn('next',b.ops40?'＋ 新战斗轮':b.ops?'＋ 新'+word:'＋ 新回合','',progress.next?'':'hidden')}</div>
    <section class="fc-desk" data-console aria-label="对战控制台"></section>
    <div class="bl-pair">${panel(0)}${panel(1)}</div>
    ${b.done?'':related}
    ${b.done?'':`<p class="bl-tip">${b.ops?'下方任务分自动累加。此处只填修正分或额外奖励。'+(noCP?'':b.game==='kt'?'CP 初始为 2，之后沿用上轮余额，增减手动记录。':'每轮单独记录 CP。'):'得分按回合累加。CP 只记录余额，可留空。新回合沿用上回合余额，不自动增减。'}<span role="status"></span></p>`}
    ${b.done?(r.note?'<p class="bl-notes">'+esc(r.note)+'</p>':''):field('第 '+(turn+1)+' '+word+'笔记',`<textarea rows="2" placeholder="目标、判定或关键行动" data-value="note">${esc(r.note)}</textarea>`)}
    ${b.ops?operations.board(b,turn):b.ops40?missionBoard40(b,turn,btn):hasCards?'<h3>自定义任务牌</h3><p class="bl-tip">'+(!b.done&&!latest?'牌堆显示整场当前状态。切到最新回合可抽牌和处理手牌。':'完成和弃置只作记录，分数由双方填写。')+'</p><div class="bl-pair">'+hand(b,0)+hand(b,1)+'</div>':''}
    <div class="bl-bottom"><span class="bl-tip">${b.done?'恢复编辑后可修正分数及判定。':'记录保存在当前浏览器。'}</span>${btn('delete','删除记录','bl-danger')}</div>
    <dialog data-bl-dialog></dialog>`
  controls.mount()
 }
 function confirmAction(remove){
  const b=logs[index],d=root.querySelector('dialog')
  d.innerHTML=remove?`<h3>删除这场对战？</h3><p>${esc(b.name)} 对阵 ${esc(b.opponent)} 的军表快照、计分及抽牌记录将一并删除。此操作无法撤销。</p>`:
   `<h3>结束对战</h3><p>我方总分 ${num(score(b,true)[0])} · 对手总分 ${num(score(b,true)[1])}</p>${operations.endInfo(b)}
   ${field('胜负判定',`<select name="override">${opt('',operations.judge(b),!b.override)}${Object.entries(results).map(([k,v])=>opt(k,'手动判定 · 我方'+v,k===b.override)).join('')}</select>`)}
   <p class="bl-tip">认输或任务另有胜负条件时，可手动判定。</p>`
  d.innerHTML+=`<div class="bl-actions">${btn('close','取消')}${remove?btn('remove','确认删除','bl-danger'):btn('finish','保存战报','solid6')}</div>`
  d.showModal()
 }
 function editRound(el,typingInput=false){
  const b=logs[index],k=el.dataset.value
  if(!k||!b||b.done)return
  if(!el.validity.valid)return
  const r=structuredClone(b.rounds[turn])
  if(k==='note')r.note=el.value
  else r[k][+el.dataset.side]=el.value===''&&k==='cp'?null:Number(el.value)
  const rounds=b.rounds.slice();rounds[turn]=r
  const changed={...b,rounds}
  if(!store(changed,'手动调整',typingInput?el:null)){desk();return}
  controls.mount()
  root.querySelector('[data-total]').textContent=totals(changed)
  root.querySelector('[data-round="'+turn+'"]').textContent=operations.points(changed,turn).join(' − ')
  if(changed.ops&&changed.game==='aos'&&k==='score'&&turn<changed.rounds.length-1)desk()
  root.querySelector('[role=status]').textContent=' 已保存'
 }
 root.oninput=ev=>editRound(ev.target,true)
 root.addEventListener('focusout',()=>{typing=null})
 root.onchange=({target:el})=>{
  if(el.matches('[data-op]')){
   operations.amend(root,logs[index],turn,el,store)
   return controls.mount()
  }
  if(el.matches('[data-bl-filter]')){filter=el.value;home();return}
  if(el.matches('input[data-value]')){
   if(!el.validity.valid)el.reportValidity()
   el.value=logs[index].rounds[turn][el.dataset.value][+el.dataset.side]??''
  }
 }
 root.onclick=ev=>{
  const target=ev.target.closest('[data-battle]')
  if(!target)return
  const [action,key,arg,n]=target.dataset.battle.split('/'),i=+key,j=+arg
  if(action==='new')return editor()
  if(action==='back')return home()
  if(action==='open'){index=i;turn=logs[i].rounds.length-1;desk();return window.scrollTo(0,0)}
  if(action==='cancel')return index<0?home():desk()
  if(action==='edit')return editor()
  if(action==='round'){turn=i;return desk()}
  if((action==='next'||action==='end')&&logs[index].ops40?.edition===10&&livePack40(logs[index])&&logs[index].ops40.pending.some(Boolean)){
   turn=logs[index].rounds.length-1;desk()
   root.querySelector('[data-battle^="keep10/"]')?.focus()
   root.querySelector('[role=status]').textContent=' 请先选择「适者生存」保留的任务。'
   return
  }
  if(action==='delete'||action==='end')return confirmAction(action==='delete')
  const dialog=root.querySelector('dialog')
  if(action==='close')return dialog.close()
  if(action==='remove'){dialog.close();if(store(null))home();return}
  if(action==='step'){
   const el=root.querySelector(`[data-value="${key}"][data-side="${j}"]`)
   el.value=Math.min(+el.max,Math.max(+el.min,Number(el.value)+Number(n)))
   return editRound(el)
  }
  const b=structuredClone(logs[index])
  if(action==='check'||action==='review'&&b.done){
   if(!b.battleId){b.battleId=supplyPlan.id();if(!store(b,'关联战报'))return}
   location.hash=action==='review'?'#reviews/'+b.game+'/'+b.battleId:'#checks/'+b.game+'/'+(b.meetId||b.battleId)
   return
  }
  if((action==='chronicle'||action==='post')&&b.done){
   if(!b.battleId){
    b.battleId=supplyPlan.id()
    if(!store(b,'关联战报'))return
   }
   const linked=book.entries.find(x=>x.report?.id===b.battleId)
   const c=book.campaigns.find(v=>v.id===(linked?.campaign||b.campaignId)&&chronicleData.compatible(v,b))
   const dest=c?c.id+(linked?'':'/report-'+b.battleId):'report-'+b.battleId
   location.hash=action==='post'?'#community/'+b.game+'/report-'+b.battleId:'#campaigns/'+b.game+'/'+dest
   return
  }
  if(action==='finish'){
   b.override=dialog.querySelector('select').value;b.done=true;dialog.close()
   if(b.clock?.running>=0)battleConsole.switchClock(b,-1)
  }
  else if(action==='resume')b.done=false
  else if(action==='next'){
   if(!operations.progress(b).next)return
   const r=round();if(!b.ops||b.game!=='aos')r.cp=b.rounds.at(-1).cp.slice();b.rounds.push(r)
   battleConsole.advance(b)
   operations.record(b)
  }else if(action==='deal40'||action==='pay40'||action==='swap40'){
   if(turn!==b.rounds.length-1||!playMission40(b,i,action,j))return
  }else if(action==='challenge10'){
   if(turn!==b.rounds.length-1||!playChallenge10(b,i,arg))return
  }else if(['adapt10','trade10','keep10'].includes(action)){
   if(turn!==b.rounds.length-1||!playAdapt10(b,i,action,j,+n))return
  }else if(action==='draw'){
   const deck=b.decks[i],pool=deck.filter(c=>!c.draw)
   if(!pool.length)return
   const pick=pool[Math.floor(Math.random()*pool.length)]
   pick.draw=turn+1
   deck.push(...deck.splice(deck.indexOf(pick),1))
  }else if(action==='done'||action==='drop')Object.assign(b.decks[i][j],{result:action,at:turn+1})
  else if(action==='undo'){
   const c=b.decks[i][j]
   if(b.ops40?.edition===10&&!canUndo10(b,i,c))return
   delete c.result;delete c.at
  }
  else return
  if(store(b,({pay40:'任务牌支出',swap40:'任务牌更换',challenge10:'挑战者',trade10:'任务交换',adapt10:'适者生存'})[action]||'任务结算')){
   if(action==='next')turn=b.rounds.length-1
   desk()
  }
 }
 if(link.open!=null){index=link.open;turn=logs[index].rounds.length-1;desk()}
 else if(link.game)editor(link)
 else home()
 return controls.stop
}
