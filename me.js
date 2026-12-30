// Portal and personal page: shows what the game pages keep in this browser. GAMES comes from build_codex.py.
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),num=n=>Number(n).toLocaleString('zh-CN')
const read=k=>JSON.parse(localStorage.getItem(k)||'null')
const rowsOf=l=>l.rows||(l.dets||[]).flatMap(d=>d.rows||[])

// Points and faction names come from the summary that a game page writes with every save.
// Records from before there were summaries are only counted, until their page has been opened once.
function records(g){
 try{
  const army=read(g.army),own=read(g.own),m=read(g.mine)
  const all=[...army?.lists||[],...g.army10&&read(g.army10)?.lists||[]].filter(l=>l.fac||rowsOf(l).length).length,held=(own||[]).length
  if(!all&&!held)return {...g,none:true,lists:0,models:0}
  if(!m)return {...g,old:true,lists:all,held,models:0}
  const older=g.army10?(m.lists10||[]).map(l=>({...l,editionNo:10,i:'10-'+l.i,ordinal:l.i})):[]
  const lists=[...m.lists.map(l=>g.army10?{...l,editionNo:11}:l),...older].filter(l=>!l.none)
  return {...g,word:m.list,rows:lists,lists:lists.length,own:m.own,models:m.own.n}
 }catch{return {...g,broken:true,lists:0,models:0}}
}
const act=(h,t,main='')=>`<a class="act6 ${main}" href="${esc(h)}">${esc(t)}</a>`
function listRow(g,l){
 const [sum,max]=l.p||[]
 return `<div class="list-and-play"><a class="myrow ${sum>max?'over':''}" href="${esc(g.href)}${l.editionNo===10?'?edition=10':''}#army/${Number(l.ordinal??l.i)}"><div>${esc(l.n)}<small>${[l.editionNo&&`第 ${l.editionNo} 版`,l.f,l.u].filter(Boolean).map(esc).join('　·　')}</small></div><b>${l.p?num(sum)+' / '+num(max)+' 分':''}</b>${l.p?`<div class="track6"><i style="width:${Math.min(100,100*sum/max)||0}%"></i></div>`:''}</a>${l.text?'<div class="mytools">'+act(g.href+(l.editionNo===10?'?edition=10':'')+'#tactics/list-'+Number(l.ordinal??l.i),'试算')+act('#planning/'+g.k+'/'+l.i,'备战')+act('#planning/'+g.k+'/inspect-'+l.i,'验模')+act('#battles/'+g.k+'/'+l.i,'对战')+act('#forces/'+g.k+'/list-'+l.i,'建档')+act('#events/'+g.k+'/list-'+l.i,'约战')+act('#community/'+g.k+'/list-'+l.i,'分享')+'</div>':''}</div>`
}
function gameBlock(g){
 const top=`<section class="mygame" style="--accent:${g.accent}"><header class="strip g-${g.k}"><i class="mark"></i><h2>${esc(g.n)}</h2><div>${g.army10?act(g.href+'?edition=10#lists','十版军表')+act(g.href+'#lists','十一版军表'):act(g.href+'#lists','写'+(g.word||'军表'))}${act(g.href+'#owned','收藏')}${act(g.href,'查资料')}${act(g.href+'#impact','版本变化')}</div></header>`
 if(g.broken)return top+'<p class="warn6">这个游戏的记录无法读取。请打开它的页面查看，或导入之前的备份。</p></section>'
 if(g.old)return top+`<p>已有 ${g.lists} 份军表、${g.held} 条收藏。<a class="more" href="${esc(g.href)}#lists">打开一次</a>后，这里会显示名称和分数。</p></section>`
 const ownHref=esc(g.href)+(g.own.editionNo===10?'?edition=10':'')+'#owned'
 return top+`<div class="mycols"><div><h3>${esc(g.word)}</h3>${g.rows.map(l=>listRow(g,l)).join('')||`<a class="myrow" href="${esc(g.href)}#lists"><div>还没有${esc(g.word)}<small>去建一份</small></div></a>`}</div>
 <div><h3>收藏${g.army10?(g.own.editionNo===10?' · 十版估值':g.own.editionNo===11?' · 十一版估值':' · 入库时估值'):''}</h3>${g.own.f.length?g.own.f.map(([n,t])=>`<a class="myrow" href="${ownHref}"><div>${esc(n)}<small>${esc(t)}</small></div></a>`).join('')+(g.own.f.length>1?`<p class="hint6">合计　${esc(g.own.t)}</p>`:''):`<a class="myrow" href="${esc(g.href)}#owned"><div>还没有登记收藏<small>去添加已有的模型</small></div></a>`}</div></div></section>`
}
// A quick return from the library is read-only. Avoid showing opponents, venues
// or private list names on a screen the player may have open at the table.
function quickReturn(journal,portal){
 const games=new Map(GAMES.map(g=>[g.k,g.n]))
 const battles=Array.isArray(journal?.battles)?journal.battles:[]
 const meets=Array.isArray(journal?.chronicle?.meets)?journal.chronicle.meets:[]
 const live=battles.findLast(b=>b?.done===false&&games.has(b.game))
 const next=meets.filter(m=>m?.status==='yes'&&games.has(m.game)&&Date.parse(m.start)+m.minutes*60000>Date.now()&&
   !battles.some(b=>b?.meetId===m.id)).sort((a,b)=>Date.parse(a.start)-Date.parse(b.start))[0]
 const link=(item,page,key,label,line)=>{
  if(!item)return ''
  const ref=typeof key==='string'&&/^[a-z0-9-]{1,95}$/.test(key)?'/'+item.game+'/'+key:''
  const url=(portal?'me.html':'')+'#'+page+ref
  return `<a href="${esc(url)}" class="g-${item.game}"><i class="mark" aria-hidden="true"></i><span><b>${label}</b> ${esc(games.get(item.game))}</span><small>${esc(line)}</small></a>`
 }
 const when=next?new Date(next.start).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}):''
 const edition=live?.game==='40k'&&(live.editionNo||live.ops40?.edition)
 const date=live?(edition?edition+' 版 · ':'')+(live.date||''):''
 return live||next?`<nav class="quick-return" aria-label="继续对战与约战">
  ${link(live,'battles',live?.battleId?'view-'+live.battleId:'continue','继续计分',date)}
  ${link(next,'events',next?.id,'已确认约战',when)}</nav>`:''
}
let leaveWorkshop,leaveBattle
function draw(){
 if(leaveWorkshop){leaveWorkshop();leaveWorkshop=null}
 if(leaveBattle){leaveBattle();leaveBattle=null}
 const all=GAMES.map(records),have=all.filter(g=>!g.none),none=all.filter(g=>g.none),lists=all.reduce((n,g)=>n+g.lists,0),models=all.reduce((n,g)=>n+g.models,0)
 const me=document.getElementById('me'),count=document.getElementById('mycount')
 // Unreadable records and collections without a summary have no number here, so a zero is left out.
 const sums=[[lists,'份军表'],[models,'个模型']].filter(([n])=>n)
 let logs,warning=''
 if(count||!location.hash)try{
  logs=read(archiveKey)
  if(count&&!sums.length){
   if(logs?.purchases?.length)sums.push([logs.purchases.length,'笔购买'])
   if(logs?.battles?.length)sums.push([logs.battles.length,'场对战'])
   if(!sums.length&&logs?.chronicle?.forces?.length)sums.push([logs.chronicle.forces.length,'支军团'])
   if(!sums.length&&logs?.chronicle?.meets?.length)sums.push([logs.chronicle.meets.length,'场约战'])
  }
 }catch{
  if(count){count.textContent='记录无法读取';return}
  warning='<p class="warn6" role="alert">无法读取对战与约战，暂时不能显示快捷入口。</p>'
 }
 if(count)count.innerHTML=sums.map(([n,t])=>`<div><b>${num(n)}</b><small>${t}</small></div>`).join('')||`<small>${have.length?'已有记录':'还没有记录'}</small>`
 if(!me){
  document.querySelector('.quick-return')?.remove()
  document.querySelector('.archive-nav').insertAdjacentHTML('afterend',quickReturn(logs,true))
  return
 }
 const [page,game,ref]=location.hash.slice(1).split('/')
 const craft=['care','assembly','parts','paints','recipes'].includes(page)
 const saga=Object.hasOwn(historyTabs,page),social=Object.hasOwn(clubTabs,page)
 const journals=saga||social||craft||['purchases','planning','battles','reviews','backup'].includes(page)
 const tabs=[['','军表与收藏'],['workshop','模型工坊'],['planning','备战与愿望单'],['purchases','购买记录'],['battles','对战记录'],['forces','军团史册'],['events','约战与好友'],['backup','档案备份']]
 const current=page==='reviews'?'battles':saga?'forces':social?'events':craft?'workshop':journals||page==='workshop'?page:''
 const brief={'':'军表收藏',planning:'备战清单',events:'约战好友'}
 me.innerHTML='<a href="index.html">‹ 兵种与规则</a><nav class="archive-nav" id="my-nav" aria-label="我的档案">'+tabs.map(([k,t])=>
  `<a href="#${k}" ${current===k?'aria-current="page"':''} aria-label="${t}">${brief[k]?`<span>${t}</span><span class="nav-brief">${brief[k]}</span>`:t}</a>`).join('')+'</nav>'
 if(page==='battles'){
  const toggle=document.createElement('button')
  toggle.className='act6 bl-menu'
  toggle.setAttribute('aria-controls','my-nav')
  toggle.setAttribute('aria-expanded','false')
  toggle.textContent='档案目录'
  toggle.onclick=()=>toggle.setAttribute('aria-expanded',toggle.getAttribute('aria-expanded')!=='true')
  me.querySelector('#my-nav').before(toggle)
 }
 if(craft||page==='workshop')me.insertAdjacentHTML('beforeend',studioNav(page))
 if(page==='workshop'){leaveWorkshop=workshopPage(me,all,game,ref);return}
 if(page==='backup')fullArchive(me)
 if(journals)return journalPage(me,all,page,game,ref)
 me.insertAdjacentHTML('beforeend',`<h1>军表与收藏</h1><p>${have.length?sums.map(([n,t])=>(t==='个模型'?'收藏 ':'')+num(n)+' '+t).join('　·　')||'已有记录':'还没有军表或收藏。选一个游戏开始。'}</p>${warning||quickReturn(logs,false)}${have.map(gameBlock).join('')}
 ${none.length?`<section class="mygame"><h2 class="gamesh">${have.length?'其他游戏':'开始记录'}</h2><div class="nones">${none.map(g=>`<div class="mynone strip g-${g.k}"><i class="mark"></i><h3>${esc(g.n)}</h3><div class="mytools">${act(g.href+'#lists','写军表')}${act(g.href+'#owned','收藏')}${act(g.href+'#tactics','战术试算')}</div></div>`).join('')}</div></section>`:''}
 <p class="hint6">记录和照片保存在当前浏览器。换设备前请到<a class="more" href="#backup">档案备份</a>导出完整档案或连接同步文件。</p>`)
}
// Also when the browser returns to this page with its back button.
window.addEventListener('pageshow',draw)

window.addEventListener('hashchange',()=>{draw();window.scrollTo(0,0)})
document.addEventListener('click',event=>{
 const link=event.target.closest('#me .archive-nav a[aria-current]')
 if(link&&link.hash===location.hash){event.preventDefault();draw();window.scrollTo(0,0)}
})

// One purchase can span multiple games. Keep the two journals together, separate from game saves.
const archiveKey='warhammer.collection.journals.v1'
function validArchive(data){
 return data?.version===1&&Array.isArray(data.purchases)&&data.purchases.every(validPurchase)
  &&(data.chronicle===undefined||chronicleData.valid(data.chronicle))
  &&(data.studio===undefined||studioData.valid(data.studio))
  &&(data.planning===undefined||supplyPlan.valid(data.planning))
  &&new Set(data.purchases.map(p=>p.id)).size===data.purchases.length
  &&Array.isArray(data.battles)&&data.battles.every(validBattle)
  &&new Set(data.battles.map(b=>b.battleId).filter(Boolean)).size===data.battles.filter(b=>b.battleId).length
}
function journalForm(label,body,ok,submit){
 const d=bench.modal(label)
 d.classList.add('journal-dialog')
 d.innerHTML=`<form><header><h2>${esc(label)}</h2><button type="button" class="act6">取消</button></header>
  <section>${body}</section><footer><span role="alert"></span><button type="submit" class="act6 solid6">${ok}</button></footer></form>`
 d.querySelector('header button').onclick=()=>d.close()
 const form=d.querySelector('form')
 form.onsubmit=async e=>{
  e.preventDefault()
  const button=form.querySelector('button[type=submit]')
  if(button.disabled)return
  let message=submit(form.elements)
  if(message instanceof Promise){
   button.disabled=true
   try{message=await message}
   catch(error){message=error.message||'未能保存附件，请检查本机可用空间。'}
   finally{button.disabled=false}
   if(!d.open)return
  }
  if(message===true)d.close()
  else d.querySelector('[role=alert]').textContent=message||'未能保存，请查看页面提示。'
 }
 d.showModal()
 return d
}
function journalPage(me,all,page,game,ref){
 const status=document.createElement('p'),root=document.createElement('div')
 status.className='warn6';status.setAttribute('role','alert')
 me.append(status,root)
 let saved,data,kitSnapshot
 try{
  saved=localStorage.getItem(archiveKey)
  data=saved===null?{version:1,purchases:[],battles:[]}:JSON.parse(saved)
  if(!validArchive(data))throw Error('invalid journal')
 }catch{
  status.textContent='无法读取个人记录，未覆盖原数据。请检查浏览器的存储权限或备份。'
  return
 }
 // Assembly in another tab before the editor opens is part of our starting inventory.
 // A later change still has to fail the comparison in changeKit40.
 function beginKit(key){
  try{
   kitSnapshot=localStorage.getItem(kitGame(key).own)
   return true
  }catch{
   status.textContent='无法读取 '+kitLabel(key)+' 收藏。请检查浏览器的存储权限。'
   status.scrollIntoView({block:'nearest'})
   return false
  }
 }
 function save(next=data,receipt,batches){
  status.textContent=''
  try{
   if(localStorage.getItem(archiveKey)!==saved)status.textContent='另一个页面已更新记录，本次修改未保存。请刷新后重试。'
   else if(!validArchive(next))status.textContent='记录格式有误，修改未保存。请核对输入。'
   else{
    const text=JSON.stringify(next)
    let writes=[]
    if(batches?.length){
     try{writes=modelChecks.writes(batches)}
     catch(e){status.textContent=e.message;status.scrollIntoView({block:'nearest'});return false}
    }
    if(receipt){
     try{writes=changeKit40(kitSnapshot,receipt.old,receipt.next,receipt.stage)}
     catch(error){status.textContent=error.message;status.scrollIntoView({block:'nearest'});return false}
    }
    // Browser storage can run out of space between writes. Restore the previous stock and summary
    // if any part of this purchase failed. The journal is always committed last.
    const done=[]
    try{
     for(const [key,value] of writes){
      const before=localStorage.getItem(key)
      localStorage.setItem(key,value)
      done.unshift([key,before])
     }
     localStorage.setItem(archiveKey,text)
    }catch(error){
     for(const [key,value] of done)if(value==null)localStorage.removeItem(key);else localStorage.setItem(key,value)
     throw error
    }
    saved=text
    return true
   }
  }catch{status.textContent='保存失败，请检查浏览器的存储权限和可用空间。'}
  status.scrollIntoView({block:'nearest'})
  return false
 }
 if(page==='backup')return journalBackup(root,data,save)
 const teams=[],stock=new Map(),old=[],isBattle=page==='battles'
 for(const g of all){
  if(g.none)continue
  if(g.broken||g.old||(isBattle?g.rows.some(l=>l.text==null):!g.own.items)){
   old.push(act(g.href+(isBattle?'#lists':'#owned'),g.n))
   continue
  }
  for(const l of g.rows)if(l.text)teams.push({game:g.k,i:l.i,editionNo:l.editionNo,name:l.n,fac:l.f,text:l.text,operation:l.operation,
   field:fieldGuide.valid(l.field)?l.field:null,trialId:l.trialId,points:l.p?l.p.join(' / ')+' 分':l.u})
  // Count interchangeable models by card, so reorganising squads never creates another purchase.
  for(const item of g.own.items||[]){
   if(item.models===0)continue
   const key=g.k+'/'+item.card,existing=stock.get(key)
   if(!existing)stock.set(key,{...item,game:g.k,key})
   else{existing.models+=item.models;existing.detail+='；'+item.detail}
  }
 }
 if(old.length)status.innerHTML='部分旧记录暂时无法关联。请打开对应游戏更新摘要，再回到这里。 '+old.join(' ')
 const planning=planningDesk(data,teams,(next,batches)=>{
  if(!save({...data,planning:next},null,batches))return false
  data.planning=next
  return true
 })
 if(page==='planning')return planning.page(root,game,ref)
 if(page==='reviews')return debriefPage(root,data,teams,game,ref,save)
 if(page==='care')return carePage(root,game,ref,data,teams,planning.commit)
 if(['assembly','parts','paints','recipes'].includes(page)){
  leaveWorkshop=studioPage(root,page,game,ref,data,teams,planning,next=>{
   if(!save({...data,studio:next}))return status.textContent
   data.studio=next
   return true
  })
  return
 }
 if(Object.hasOwn(historyTabs,page)||Object.hasOwn(clubTabs,page)){
  leaveWorkshop=chroniclePage(root,page,game,ref,data,teams,[...stock.values()],(next,link)=>{
   const battles=link?data.battles.map(b=>b===link.b?{...b,battleId:link.newId}:b):data.battles
   if(!save({...data,chronicle:next,battles}))return status.textContent
   data.chronicle=next;data.battles=battles
   return true
  })
  return
 }
 let link={}
 if(isBattle&&ref==='continue'){
  const i=data.battles.findLastIndex(b=>b.game===game&&!b.done)
  if(i>=0)link={open:i}
 }
 else if(isBattle&&/^(?:view|event|campaign)-/.test(ref||'')){
  const v=data.chronicle||chronicleData.empty()
  const event=ref.startsWith('event-')&&v.meets.find(m=>m.game===game&&m.id===ref.slice(6))
  const campaign=v.campaigns.find(c=>c.game===game&&(event?event.campaign===c.id:ref==='campaign-'+c.id))
  const item=event||campaign
  const existing=data.battles.findIndex(b=>b.game===game&&(event?b.meetId===event.id:ref==='view-'+b.battleId))
  if(existing>=0)link={open:existing}
  else if(!item||event&&['no','cancel'].includes(event.status)||!event&&campaign.status==='closed')
   status.textContent='这份战报、约战或战役已不可用。请检查当前记录。'
  else{
   const force=campaign&&v.forces.find(f=>f.id===campaign.force)
   const t=chronicleData.teamOf(event?.team?event:force||item,teams)
   link={game,i:t?.i,event,campaign,edition:item.edition,force}
  }
 }
 else if(!isBattle&&ref?.startsWith('wish-')){
  const wish=data.planning?.wishes.find(w=>w.game===game&&w.id===ref.slice(5))
  if(wish&&(!wish.kit40||kitOf40(wish)))link=planning.order(wish)
  else status.textContent='愿望单条目或对应盒装已变化，请先核对愿望单。'
 }
 else if(!isBattle&&ref==='new-box'&&kitCatalogs.get(game)?.boxes.length)link={kit:true,game}
 else if(game&&ref!=null){
  const picked=isBattle?teams.find(t=>t.game===game&&String(t.i)===ref):[...stock.values()].find(s=>s.game===game&&encodeURIComponent(s.card)===ref)
  if(picked)link=isBattle?{game,i:picked.i}:{game,key:picked.key}
  else status.textContent='这条记录暂时无法关联。请回到对应游戏确认军表或收藏已保存。'
 }
 if(game)history.replaceState(null,'','#'+page)
 if(isBattle)leaveBattle=showBattles(root,data.battles,()=>save(),teams,link,data.chronicle)
 else showPurchases(root,data.purchases,receipt=>save(data,receipt),[...stock.values()],link,beginKit,planning)
}

function journalBackup(root,data,save){
 const counts=d=>`${d.purchases.length} 笔购买、${d.battles.length} 场对战`
 root.innerHTML=`<h2>仅备份购买和对战</h2><p>${counts(data)}</p>
 <p class="hint6">沿用原有 JSON 格式，包含关联模型与军表快照。单独导入只替换购买和对战，不改收藏、军表或照片。</p>
 <div class="tools6"><button class="act6 solid6" id="log-out">导出记录</button><button class="act6" id="log-in">导入记录</button><input hidden id="log-file" type="file" accept=".json,application/json"></div>
 <div id="log-preview" role="status"></div>`
 const file=root.querySelector('#log-file'),preview=root.querySelector('#log-preview')
 root.querySelector('#log-out').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify({app:archiveKey,version:1,purchases:data.purchases,battles:data.battles},null,1)],{type:'application/json'}))
  a.download='战锤档案馆-购买和对战-'+new Date().toISOString().slice(0,10)+'.json'
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6000)
 }
 root.querySelector('#log-in').onclick=()=>file.click()
 file.onchange=async()=>{
  const input=file.files[0];if(!input)return
  preview.textContent='';file.value=''
  try{
   const item=JSON.parse(await input.text())
   if(item?.app!==archiveKey||!validArchive(item))throw Error('invalid backup')
   const next={...data,purchases:item.purchases,battles:item.battles}
   preview.innerHTML=`<p>备份「${esc(input.name)}」包含 ${counts(next)}。导入会替换本机的 ${counts(data)}，建议先导出当前记录。</p>
    <div class="tools6"><button class="act6">确认替换记录</button><button class="act6">取消</button></div>`
   const [ok,cancel]=preview.querySelectorAll('button')
   cancel.onclick=()=>{preview.textContent=''}
   ok.onclick=()=>{if(save(next)){draw();document.getElementById('log-preview').textContent='已导入 '+counts(next)}}
  }catch{preview.textContent='未能读取购买和对战记录备份。原记录未更改。'}
 }
}
