// A game keeps its own roster and one state per round. Moving a miniature
// on the table must never change the list, the collection or another battle.
const battleConsole=(()=>{
 const sides=['我方','对手']
 const positions=['在场','预备队','搭乘中','附属','离场']
 const until={phase:'本阶段结束',turn:'本玩家回合结束',round:'本轮结束',manual:'手动移除'}
 const presets={
  '40k':['战斗震慑','已推进','已撤退','处于掩体','接战中'],
  hh:['已反应','压制','被钉住','撤退中','接战中'],
  kt:['交战命令','隐蔽命令','受伤','警戒','已反制'],
  aos:['已奔跑','已撤退','已冲锋','接战中','已使用指令'],
  tow:['逃跑中','已行军','已冲锋','已重整','接战中']
 }
 const labels=game=>fieldGuide.phases(game)
 const side=n=>n===0||n===1
 const integer=(x,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(x)&&x>=0&&x<=max
 const text=(v,n)=>typeof v==='string'&&v.length<=n
 const phase=(game,p)=>typeof p==='string'&&Object.hasOwn(labels(game),p)
 const validEffect=(game,x)=>x&&text(x.note,180)&&x.note.trim()&&typeof x.until==='string'&&
  (Object.hasOwn(until,x.until)||x.until.startsWith('after-')&&phase(game,x.until.slice(6)))
 function valid(b){
  if(b.clock!==undefined){
   const c=b.clock
   if(!c||!Array.isArray(c.spent)||c.spent.length!==2||!c.spent.every(n=>integer(n))||
    !(c.running===-1||!b.done&&side(c.running))||!integer(c.at))return false
  }
  const f=b.field
  if(f!==undefined&&(!fieldGuide.valid(f)||f.units.some(x=>x.enemy!==undefined&&typeof x.enemy!=='boolean')||
   f.rules.some(r=>r.p.some(k=>k!=='any'&&!phase(b.game,k))||r.since!==undefined&&!integer(r.since,b.rounds.length-1))))return false
  const balance=n=>n===null||integer(n,999999)
  return b.rounds.every((r,j)=>{
   if(r.ledger!==undefined&&(!Array.isArray(r.ledger)||!r.ledger.every(x=>x&&side(x.side)&&balance(x.from)&&balance(x.to)&&text(x.label,180))))return false
   const t=r.table
   if(t===undefined)return true
   return !!t&&!!f&&phase(b.game,t.phase)&&side(t.side)&&side(t.starter)&&Array.isArray(t.used)&&
    t.used.every(i=>integer(i,f.rules.length-1))&&Array.isArray(t.units)&&t.units.length<=f.units.length&&
    (j!==b.rounds.length-1||t.units.length===f.units.length)&&t.units.every((s,i)=>s&&integer(s.n,f.units[i].q)&&
     integer(s.cap,999)&&integer(s.hp,s.cap)&&(s.n>0||!s.hp)&&typeof s.acted==='boolean'&&typeof s.used==='boolean'&&
     positions.includes(s.position)&&text(s.status,180)&&text(s.relation,500)&&Array.isArray(s.fx)&&s.fx.every(x=>validEffect(b.game,x)))
  })
 }
 const fresh=u=>({n:u.q,hp:u.hp,cap:u.hp,acted:false,used:false,status:'',relation:(u.relation||'').slice(0,500),position:u.relation?.startsWith('搭乘')?'搭乘中':u.relation?'附属':'在场',fx:[]})
 function start(f,j){
  return {phase:j?'round':'setup',side:0,starter:0,units:f.units.map(fresh),used:[]}
 }
 const empty=()=>({units:[],rules:[]})
 function attach(b,f){
  b.field=structuredClone(f||empty())
  b.rounds=b.rounds.map(r=>({...r}))
  for(const r of b.rounds)delete r.table
  b.rounds.at(-1).table=start(b.field,b.rounds.length-1)
 }
 // KT alternates activations in a shared phase. Other systems have two
 // player turns, with a turn order that can be changed for the next round.
 function nextPhase(game,t){
  const list=Object.keys(labels(game))
  if(t.phase==='close')return null
  const p=list[list.indexOf(t.phase)+1]
  if(p==='close'&&game!=='kt'&&t.side===t.starter)return [list[2],1-t.side]
  return [p,t.side]
 }
 function move(game,t,p,player,newRound=false){
  const swap=t.side!==player&&game!=='kt'
  const changed=t.phase!==p||swap||newRound
  const turn=newRound||swap||changed&&['round','close'].includes(p)
  const open=Object.keys(labels(game)),from=open.indexOf(t.phase),to=open.indexOf(p)
  const passed=k=>{
   const target=open.indexOf(k)
   if(newRound||swap)return target>=from||target<to
   return changed&&(t.phase===k||from<target&&target<to)
  }
  let expired=0
  for(const s of t.units){
   if(turn)s.acted=false
   s.fx=s.fx.filter(x=>{
    const ends=x.until==='phase'?changed:x.until==='turn'?turn:x.until==='round'?newRound:
     x.until.startsWith('after-')&&passed(x.until.slice(6))
    if(ends)expired++
    return !ends
   })
  }
  if(['setup','round'].includes(p))t.starter=player
  t.phase=p;t.side=player
  return expired
 }
 function advance(b){
  const prior=b.rounds.at(-2)?.table
  if(!prior)return
  const t=structuredClone(prior)
  move(b.game,t,'round',prior.starter,true)
  t.used=t.used.filter(i=>b.field.rules[i].once)
  b.rounds.at(-1).table=t
 }
 function applicable(b,t,j){
  return (b.field?.rules||[]).flatMap((rule,i)=>{
   if(rule.since>j)return []
   if(!rule.p.some(p=>p==='any'||p===t.phase)||rule.side&&rule.side!==t.side+1)return []
   const active=rule.members.filter(j=>t.units[j]?.n>0)
   return rule.members.length&&!active.length?[]:[{rule,i,active}]
  })
 }
 function switchClock(b,running,now=Date.now()){
  const c=b.clock||={spent:[0,0],at:now,running:-1}
  if(c.running>=0)c.spent[c.running]+=Math.max(0,now-c.at)
  c.at=now;c.running=running
 }
 function clockText(c,i){
  const value=(c?.spent[i]||0)+(c?.running===i?Math.max(0,Date.now()-c.at):0)
  const s=Math.floor(value/1000)
  return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':')
 }
 // Compare the balances at the common save boundary so CP spent by a
 // mission card is accounted for in the same way as a manual adjustment.
 function ledger(prev,b,label,initial){
  b.rounds.forEach((r,j)=>{
   const old=prev.rounds[j]
   if(!old||!r.cp.some((n,i)=>n!==old.cp[i]))return
   const base=initial?.rounds[j]||old
   const entries=[...base.ledger||[]]
   for(const i of [0,1])if(r.cp[i]!==base.cp[i])entries.push({side:i,from:base.cp[i],to:r.cp[i],label})
   if(entries.length)r.ledger=entries
   else delete r.ledger
  })
 }
 const opt=(v,label,on)=>`<option value="${esc(v)}"${on?' selected':''}>${esc(label)}</option>`
 const btn=(id,label,extra='',kind='')=>`<button type="button" class="act6 ${kind}" data-field="${id}" ${extra}>${label}</button>`
 const stageOptions=(game,sel)=>Object.entries(labels(game)).map(([k,n])=>opt(k,n,k===sel)).join('')
 const expires=(game,k)=>until[k]||labels(game)[k.slice(6)]+'结束'
 const marker=(i,t)=>`<b class="fc-index">${i+1}</b> ${esc(t)}`
 const toggle=on=>`aria-pressed="${on}"`
 const noCP=b=>b.ops&&['hh','tow'].includes(b.game)
 function create(root,hooks){
  let view='score',group='all',query='',timer,message=''
  function stop(){
   clearInterval(timer)
   timer=null
  }
  function reset(){
   stop();view='score';group='all';query='';message=''
  }
  function mount(){
   stop()
   const host=root.querySelector('[data-console]')
   if(!host)return
   const {b,j,undo}=hooks.read(),latest=j===b.rounds.length-1,r=b.rounds[j]
   const live=latest&&!b.done,f=b.field||empty(),t=r.table||start(latest?f:empty(),j)
   const phases=labels(b.game),kt=b.game==='kt'
   const now=applicable(b,t,j),count=now.filter(x=>!t.used.includes(x.i)).length
   const active=t.units.filter(s=>s.n&&!s.acted).length
   const next=nextPhase(b.game,t)
   const advanceText=next?(next[1]!==t.side?sides[next[1]]+'回合':phases[next[0]]):'新'+operations.turnWord(b)
   const canNext=next||operations.progress(b).next
   const sideLabel=kt?'当前激活方':['round','setup'].includes(t.phase)?'先手方':'当前回合'
   const tabs=[['score','计分任务'],['units','单位 '+t.units.length],['rules','提醒 '+count],['time',noCP(b)?'棋钟':'棋钟 / CP']]
   const running=b.clock?.running>=0?b.clock.running:-1
   host.innerHTML=`<div class="fc-step">
    ${live?`<select aria-label="${sideLabel}" data-field-side>${sides.map((n,i)=>opt(i,n+(['setup','round'].includes(t.phase)&&!kt?'先手':''),i===t.side)).join('')}</select>
     <select aria-label="当前阶段" data-field-phase>${stageOptions(b.game,t.phase)}</select>
     ${canNext?btn('next','下一步 · '+advanceText,'','solid6'):'<span>本场末轮</span>'}`:
     `<b>${r.table?sides[t.side]+' · '+phases[t.phase]:'未记录阶段'}</b>`}
    ${!b.done?btn('undo','撤销',undo?'title="撤销上次操作"':'disabled'):''}</div>
    <div class="fc-tabs">${tabs.map(([k,n])=>btn('tab/'+k,n,toggle(k===view))).join('')}</div>
    <div class="fc-note" aria-live="polite">${esc(message)}</div>
    ${view==='score'?`<div class="fc-brief">
     ${t.units.length?btn('tab/units',active+' 支未行动'):''}
     ${count?btn('tab/rules','可核对 · '+esc(now.find(x=>!t.used.includes(x.i)).rule.name)+(count>1?' 等 '+count+' 条':'')):''}
     ${!count&&!t.units.length&&live?'可手填双方单位和阶段提醒。':''}</div>`:''}
    <div data-fc-panel>${view==='units'?unitsPanel(b,f,t,live):view==='rules'?rulesPanel(b,f,t,now,live):view==='time'?timePanel(b,r,live):''}</div>
    ${running>=0&&view!=='time'?`<div class="fc-running">${sides[running]}计时中 <b data-clock="${running}"></b>${btn('tab/time','查看棋钟')}</div>`:''}`
   message=''
   function tick(){
    if(!host.isConnected)return stop()
    for(const el of host.querySelectorAll('[data-clock]'))el.textContent=clockText(b.clock,+el.dataset.clock)
   }
   tick()
   if(running>=0)timer=setInterval(tick,500)
   const search=host.querySelector('[data-fc-search]')
   if(search){
    const rows=[...host.querySelectorAll('[data-field-unit]')]
    search.oninput=()=>{
     query=search.value
     const key=query.trim().toLowerCase()
     for(const row of rows){
      const idx=+row.dataset.fieldUnit,u=f.units[idx],s=t.units[idx]
      row.hidden=![idx+1,u.n,u.gear,s.relation,s.status,s.position,...s.fx.map(x=>x.note)].join(' ').toLowerCase().includes(key)
     }
     host.querySelector('[data-fc-missing]').hidden=!rows.length||rows.some(x=>!x.hidden)
    }
    search.oninput()
   }
   function commit(change,label='场上操作',focus=''){
    const current=hooks.read()
    if(!live||current.b!==b||current.j!==j)return false
    const copy=structuredClone(b)
    if(!copy.field)attach(copy)
    const table=copy.rounds[j].table||=start(copy.field,j)
    change(copy,table)
    if(!hooks.save(copy,label)){message='';mount();return false}
    mount()
    if(focus)host.querySelector(focus)?.focus({preventScroll:true})
    return true
   }
   function shift(p,player,focus){
    commit((copy,table)=>{
     const n=move(b.game,table,p,player)
     message=(n?n+' 项效果到期。':'')+sides[player]+' · '+phases[p]
    },'切换阶段',focus)
   }
   host.onchange=e=>{
    if(e.target.matches('[data-field-phase]'))shift(e.target.value,t.side,'[data-field-phase]')
    if(e.target.matches('[data-field-side]'))shift(t.phase,+e.target.value,'[data-field-side]')
    if(e.target.matches('[data-fc-group]')){group=e.target.value;mount()}
   }
   host.onclick=e=>{
    const target=e.target.closest('[data-field]')
    if(!target)return
    const [cmd,arg,more]=target.dataset.field.split('/'),i=+arg
    if(cmd==='tab'){view=arg;return mount()}
    if(cmd==='undo')return hooks.undo()
    if(!live)return
    if(cmd==='next'){
     if(!next)return root.querySelector('[data-battle="next"]')?.click()
     return shift(...next,'[data-field="next"]')
    }
    if(cmd==='add'||cmd==='edit')return unitForm(b,f,t,cmd==='edit'?i:-1,(change,label)=>{
     if(cmd==='add'){group='all';query=''}
     return commit(change,label)
    })
    if(cmd==='effect')return effectForm(b,f,i,commit)
    if(cmd==='remind')return reminderForm(b,f,t,commit)
    if(cmd==='cp')return cpForm(r,i,commit)
    const focus=`[data-field="${target.dataset.field}"]`
    commit((copy,table)=>{
     const s=table.units[i]
     if(cmd==='clock')switchClock(copy,i)
     if(cmd==='rule'){
      const pos=table.used.indexOf(i)
      if(pos>=0)table.used.splice(pos,1)
      else table.used.push(i)
     }
     if(cmd==='cancel')s.fx.splice(+more,1)
     if(cmd==='acted')s.acted=!s.acted
     if(cmd==='count'){
      s.n=Math.max(0,Math.min(f.units[i].q,s.n+Number(more)))
      if(!s.n)s.hp=0
      else if(!s.hp||+more<0)s.hp=s.cap
     }
     if(cmd==='hp')s.hp=Math.max(0,Math.min(s.cap,s.hp+Number(more)))
    },'场上操作',focus)
   }
  }
  function unitsPanel(b,f,t,live){
   const selected=t.units.map((s,i)=>({s,i,u:f.units[i]})).filter(({s,u})=>group==='all'||(group==='own'?!u.enemy:group==='enemy'?u.enemy:group==='waiting'?s.n&&!s.acted:!s.n))
   const step=(i,key,value,limit,word,off)=>`<div class="fc-count"><small>${word}</small>
    ${live?btn(key+'/'+i+'/-1','−',`aria-label="${esc(f.units[i].n)}减一${word}" ${off||!value?'disabled':''}`):''}
    <b>${value} <small>/ ${limit}</small></b>
    ${live?btn(key+'/'+i+'/1','＋',`aria-label="${esc(f.units[i].n)}加一${word}" ${off||value>=limit?'disabled':''}`):''}</div>`
   return `<div class="fc-tools fc-filter"><select data-fc-group aria-label="筛选场上单位">${[['all','全部单位'],['own','我方'],['enemy','对手'],['waiting','未行动'],['lost','已移除']].map(([k,n])=>opt(k,n,k===group)).join('')}</select>
    ${t.units.length>2||query?`<input type="search" data-fc-search aria-label="查找场上单位" placeholder="编号、单位、装备或状态" value="${esc(query)}">`:''}
    ${live?btn('add','添加单位'):''}</div><p hidden data-fc-missing class="bl-tip">没有匹配的单位，请调整关键词或筛选条件。</p>
    ${selected.map(({s,i,u})=>{
     const link=u.k?supplyPlan.unitURL(b,u):''
     const catalog=kitCatalogs.get(b.game),photo=u.k&&catalog?.cards[catalog.aliases?.[u.k]||u.k]?.photo
     const status=[!s.n?'已移除':s.position,s.status,s.relation,s.used?'限次能力已用':''].filter(Boolean)
     const ready=s.n&&!s.acted
     const state=!s.n?'已移除':s.acted?'已行动':'未行动'
     return `<article class="fc-unit ${!s.n?'fc-lost':''}" data-field-unit="${i}">
      <div class="fc-head">${photo?`<img loading="lazy" src="media/${esc(photo)}" alt="">`:''}<div><small>${u.enemy?'对手':'我方'} · ${esc(status.join(' · '))}</small>
       <h3>${link?`<a href="${esc(link)}" target="_blank" rel="noopener">${marker(i,u.n)} ↗</a>`:marker(i,u.n)}</h3></div>
       ${live?btn('acted/'+i,state,toggle(s.acted)+(!s.n?' disabled':''),ready?'fc-ready':''):'<span>'+state+'</span>'}</div>
      ${u.gear?`<details><summary>装备与配置</summary>${esc(u.gear)}</details>`:''}
      <div class="fc-counters">${step(i,'count',s.n,u.q,'模型',false)}${s.cap?step(i,'hp',s.hp,s.cap,'生命',!s.n):live?btn('edit/'+i,'设定生命值'):''}</div>
      ${s.n&&s.cap&&!s.hp?'<small class="fc-expire">生命已归零，核对后手动扣减模型。</small>':''}
      ${s.fx.map((x,k)=>`<div class="fc-buff"><span>${esc(x.note)}<small>至${esc(expires(b.game,x.until))}</small></span>${live?btn('cancel/'+i+'/'+k,'移除'):''}</div>`).join('')}
      ${live?`<div class="fc-tools">${btn('edit/'+i,'状态与关系')+btn('effect/'+i,'添加效果')}</div>`:''}</article>`
    }).join('')||'<p class="bl-tip">没有符合条件的单位。'+(live?'可以添加我方或对手单位。':'')+'</p>'}
    <p class="bl-tip">生命为当前受伤模型的剩余值。移除一名模型后，下一名按满生命记录，混合单位请按卡面修正。行动标记在换到下一玩家回合时重置，杀戮小队按转折点重置。</p>`
  }
  function rulesPanel(b,f,t,now,live){
   const effects=t.units.flatMap((s,i)=>s.fx.map(x=>`<p class="fc-buff"><span>${marker(i,f.units[i].n)} · ${esc(x.note)}<small>${esc(expires(b.game,x.until))}</small></span></p>`))
   const list=now.sort((a,b)=>Number(t.used.includes(a.i))-Number(t.used.includes(b.i)))
   return `<div class="fc-head"><h3>${labels(b.game)[t.phase]} · ${now.length} 条</h3>${live?btn('remind','添加提醒'):''}</div>
    ${effects.length?`<h4>生效中</h4>${effects.join('')}`:''}
    ${list.map(({rule:x,i,active})=>{
     const used=t.used.includes(i),meta=[x.source,x.once?'每场限用':'',x.side?sides[x.side-1]:''].filter(Boolean)
     return `<article class="fc-rule ${used?'fc-lost':''}" data-field-rule="${i}">
      <div class="fc-head"><div><small>${esc(meta.join(' · '))}</small><h3>${esc(x.name)}</h3></div>
       ${live?btn('rule/'+i,used?(x.once?'本场已用':'本轮已阅'):x.once?'标为已用':'已阅',toggle(used)):used?'<span>已标记</span>':''}</div>
      ${x.body?`<p>${esc(x.body)}${x.body.length===260?'…':''}</p>`:''}
      ${active.map(j=>{
       const u=f.units[j],text=marker(j,u.n)
       return u.k?`<a class="more" target="_blank" rel="noopener" href="${esc(supplyPlan.unitURL(b,u))}">${text} ↗</a>`:text
      }).join('　')}</article>`
    }).join('')||'<p class="bl-tip">本阶段没有匹配的卡面时机或自填提醒。</p>'}
    <p class="bl-tip">仅筛出军表快照中能识别时机的条目，点单位名核对卡面。距离、费用、目标和实际触发条件仍需双方确认。重复条目合并显示，各队限次可在单位状态里单独标记。</p>`
  }
  function timePanel(b,r,live){
   const c=b.clock
   const controls=sides.map((n,i)=>btn('clock/'+i,`${n}${c?.running===i?'计时中':''}<b data-clock="${i}"></b>`,toggle(c?.running===i)+(live?'':' disabled'))).join('')
   const entry=x=>`<li><span>${sides[x.side]} · ${esc(x.label)}</span><b>${x.from??'—'} → ${x.to??'—'}${x.from!=null&&x.to!=null?' ('+(x.to>x.from?'+':'')+(x.to-x.from)+')':''}</b></li>`
   return `<div class="fc-clocks">${controls}</div><div class="fc-tools">
     <small>双方累计用时。${live?'点一方开始或切换，离开页面仍计时。':''}</small>
     ${live?btn('clock/-1','暂停',c?.running>=0?'':'disabled'):''}</div>
     ${noCP(b)?'':`<div class="fc-head"><h3>本轮 CP 明细</h3></div><div class="fc-counters">${sides.map((n,i)=>live?btn('cp/'+i,n+' '+(r.cp[i]??'—')+' CP · 记一笔'):`<b>${n} ${r.cp[i]??'—'} CP</b>`).join('')}</div>
      <ol class="fc-ledger">${r.ledger?.slice().reverse().map(entry).join('')||'<li>尚未记录收支</li>'}</ol>`}`
  }
  return {mount,reset,stop}
 }
 function cpForm(r,i,commit){
  const base=r.cp[i]||0
  return journalForm(sides[i]+' · CP 收支',`<p>当前余额 ${r.cp[i]??'未登记，按 0 计算'}</p>
   <div class="wk-pair"><label>类型<select name="sign">${opt(-1,'支出',base>0)+opt(1,'获得',!base)}</select></label>
   <label>点数<input name="qty" type="number" step="1" required min="1" max="999999" value="1"></label></div>
   <label>用途或来源<input name="why" maxlength="140" placeholder="例如重掷、任务奖励"></label>`,'记录',e=>{
   const to=base+Number(e.sign.value)*Number(e.qty.value)
   if(to<0||to>999999)return '请检查 CP 余额和点数。'
   return commit(copy=>copy.rounds.at(-1).cp[i]=to,e.why.value.trim()||'手动收支')
  })
 }
 function unitForm(b,f,t,i,commit){
  const add=i<0,u=f.units[i],s=t.units[i]
  const qty=(k,v,lo,hi)=>`<input type="number" name="${k}" inputmode="numeric" min="${lo}" max="${hi}" step="1" required value="${v}">`
  const body=add?`<label>单位名称<input name="unit" maxlength="110" required></label>
    <div class="wk-pair"><label>归属<select name="side">${sides.map((n,j)=>opt(j,n,j===(f.units.length?1:0))).join('')}</select></label>
    <label>模型数量${qty('total',1,1,9999)}</label></div>
    <label>每模型生命上限 · 0 表示未知${qty('cap',0,0,999)}</label>`:
   `<label>剩余模型 · 共 ${u.q} 个${qty('left',s.n,0,u.q)}</label>
    <div class="wk-pair"><label>生命上限 · 0 表示未知${qty('cap',s.cap,0,999)}</label>
     <label>当前模型剩余生命${qty('life',s.hp,0,999)}</label></div>
    <label class="fc-flag"><input type="checkbox" name="used" ${s.used?'checked':''}> 本单位的限次能力已使用</label>`
  const d=journalForm(add?'添加场上单位':(i+1)+' · '+u.n,body+`<div class="wk-pair"><label>战场位置<select name="position">${positions.map(x=>opt(x,x,x===s?.position)).join('')}</select></label>
   <label>运输或附属对象<input name="relation" list="fc-links" maxlength="500" value="${esc(s?.relation||'')}" placeholder="选择或自填"></label></div>
   <datalist id="fc-links">${f.units.map((x,j)=>j===i?'':opt((j+1)+' · '+x.n,x.enemy?'对手':'我方',false)).join('')}</datalist>
   <label>状态与备注<input name="state" maxlength="180" value="${esc(s?.status||'')}" list="fc-presets" placeholder="选择或自填，手动清除"></label>
   <datalist id="fc-presets">${presets[b.game].map(x=>opt(x,x,false)).join('')}</datalist>`,add?'添加单位':'保存状态',e=>{
   if(add&&!e.unit.value.trim())return '请填写单位名称。'
   const cap=+e.cap.value
   if(!add&&+e.life.value>cap)return '剩余生命不能超过上限。'
   return commit((copy,table)=>{
    if(add){
     const entry={k:'',n:e.unit.value.trim(),q:+e.total.value,hp:cap,gear:'',enemy:!!Number(e.side.value)}
     copy.field.units.push(entry);table.units.push(fresh(entry))
    }
    const state=table.units[add?table.units.length-1:i]
    if(!add)Object.assign(state,{n:+e.left.value,cap,hp:+e.left.value?+e.life.value:0,used:e.used.checked})
    Object.assign(state,{position:e.position.value,relation:e.relation.value.trim(),status:e.state.value.trim()})
   })
  })
  if(!add){
   const e=d.querySelector('form').elements
   e.cap.onchange=()=>{if(!s.cap||+e.life.value>+e.cap.value)e.life.value=e.cap.value}
  }
 }
 function effectForm(b,f,i,commit){
  const options=Object.entries(until).filter(([p])=>p!=='turn'||b.game!=='kt').map(([p,n])=>opt(p,n,p==='phase')).join('')
  return journalForm('临时效果 · '+f.units[i].n,`<label>效果<input required name="effect" maxlength="180" placeholder="例如命中加一"></label>
   <label>结束时机<select name="until">${options}<optgroup label="下次离开指定阶段">${Object.entries(labels(b.game)).filter(([p])=>p!=='setup').map(([k,n])=>opt('after-'+k,n,false)).join('')}</optgroup></select></label>
   <p class="hint6">按控制台推进的阶段自动移除。跳过整轮时，请核对指定阶段的效果。</p>`,'添加效果',e=>{
   if(!e.effect.value.trim())return '请填写效果。'
   return commit((copy,table)=>table.units[i].fx.push({note:e.effect.value.trim(),until:e.until.value}))
  })
 }
 function reminderForm(b,f,t,commit){
  return journalForm('添加阶段提醒',`<label>提醒内容<input required name="title" maxlength="110" placeholder="能力、计谋或需核对的事项"></label>
   <div class="wk-pair"><label>阶段<select name="phase">${stageOptions(b.game,t.phase)+opt('any','任意阶段',false)}</select></label>
   <label>时机<select name="side">${opt(0,'双方',true)+opt(1,'我方',false)+opt(2,'对手',false)}</select></label></div>
   <label>关联单位<select name="member">${opt(-1,'整场对战',true)+f.units.map((x,i)=>opt(i,(i+1)+' · '+x.n,false)).join('')}</select></label>
   <label class="fc-flag"><input type="checkbox" name="once"> 每场限用一次</label>`,'保存提醒',e=>{
   const name=e.title.value.trim(),i=Number(e.member.value)
   if(!name)return '请填写内容。'
   return commit(copy=>copy.field.rules.push({name,source:'自填提醒',since:copy.rounds.length-1,p:[e.phase.value],members:i<0?[]:[i],side:+e.side.value,once:e.once.checked,body:''}))
  })
 }
 return {valid,attach,advance,switchClock,ledger,create}
})()
