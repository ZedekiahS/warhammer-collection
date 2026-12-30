const historyTabs={forces:'军团履历',campaigns:'持续战役',gallery:'作品展示',lore:'世界观'}
const clubTabs={events:'约战日程',checks:'双方核对',friends:'我的好友',community:'分享墙'}
function chroniclePage(root,page,game,ref,data,teams,stock,save){
 const api=chronicleData,club=Object.hasOwn(clubTabs,page),tabs=club?clubTabs:historyTabs
 const db=()=>data.chronicle||api.empty()
 const chosen=kitGame(game)?.k||''
 const gname=g=>kitGame(g)?.n||''
 const edition=(g,n)=>g==='40k'?gname(g)+' · 第 '+n+' 版':gname(g)
 const id=supplyPlan.id
 const local=(d=new Date())=>new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
 const today=()=>local().slice(0,10)
 const path=(tab,g='',key='')=>'#'+tab+(g?'/'+g+(key?'/'+key:''):'')
 const option=(k,t,pick)=>`<option value="${esc(k)}"${String(pick)===String(k)?' selected':''}>${esc(t)}</option>`
 const menu=(k,t,opts,attrs='')=>`<label>${esc(t)}<select name="${k}" ${attrs}>${opts}</select></label>`
 const input=(k,t,v='',max=160,attr='')=>`<label>${esc(t)}<input name="${k}" value="${esc(v)}" maxlength="${max}" ${attr}></label>`
 const area=(k,t,v='',max=3000,rows=3)=>`<label>${esc(t)}<textarea name="${k}" rows="${rows}" maxlength="${max}">${esc(v)}</textarea></label>`
 const check=(k,t,on=false)=>`<label class="sc-tick"><input type="checkbox" name="${k}" ${on?'checked':''}>${esc(t)}</label>`
 const field=(e,k)=>e.namedItem(k).value.trim()
 const pair=(a,b)=>`<div class="wk-pair">${a}${b}</div>`
 const when=(k,t,v=today())=>input(k,t,v,10,'type="date" required')
 const count=(k,t,v=0,lo=0,hi=99999)=>input(k,t,v,9,`type="number" min="${lo}" max="${hi}" step="1" required`)
 const button=(k,t,solid=false)=>`<button class="act6${solid?' solid6':''}" type="button" data-sc="${esc(k)}">${esc(t)}</button>`
 const row=(...items)=>`<div class="sc-actions">${items.join('')}</div>`
 const tip=s=>`<p class="sc-tip">${esc(s)}</p>`
 const prose=s=>s?`<p class="sc-prose">${esc(s)}</p>`:''
 const find=(key,uid)=>db()[key].find(x=>x.id===uid)
 const filter=v=>!chosen||v.game===chosen
 const gameOptions=(g,all='')=>(all?option('',all,g):'')+GAMES.map(x=>option(x.k,x.n,g)).join('')
 const gameField=(g=chosen,lock=false)=>menu('game','游戏',gameOptions(g),lock?'disabled':'')
 const edField=(n,lock=false)=>menu('edition','40K 规则版本',option(11,'第 11 版',n)+option(10,'第 10 版',n),lock?'disabled':'')
 const readGame=e=>({game:e.game.value,edition:e.game.value==='40k'?+e.edition.value:0})
 const chooseTeam=(v,ts=teams)=>option('','不关联军表','')+ts.filter(t=>api.compatible(v,t)).map(t=>option(supplyPlan.teamKey(t),[t.name,t.fac,t.points].filter(Boolean).join(' · '),t===api.teamOf(v,ts)?supplyPlan.teamKey(t):'')).join('')
 const readTeam=e=>teams.find(t=>supplyPlan.teamKey(t)===e.team.value)
 const forceList=(g,sel)=>option('','不关联军团',sel)+db().forces.filter(f=>f.game===g).map(f=>option(f.id,f.name+(f.edition?' · '+f.edition+' 版':''),sel)).join('')
 const form=(title,body,ok,submit)=>{
  const d=journalForm(title,body,ok,submit)
  d.classList.add('sc-form')
  return d
 }
 const el=s=>root.querySelector(s)
 const on=(k,fn)=>{const a=el('[data-sc="'+k+'"]');if(a)a.onclick=fn}
 const bind=(attr,fn)=>root.querySelectorAll('[data-'+attr+']').forEach(node=>node.onclick=()=>fn(node.getAttribute('data-'+attr),node))
 // The form links are single-use. Cancelling and reloading should show the list.
 let localRef=ref||''
 const urls=new Set()
 function release(){for(const url of urls)URL.revokeObjectURL(url);urls.clear()}
 function preview(img,blob){
  if(!img.isConnected)return
  const url=URL.createObjectURL(blob)
  urls.add(url);img.src=url
 }
 const photo=(f,alt,cls='')=>f?`<img class="${cls}" data-sc-photo="${f.hash}" alt="${esc(alt)}">`:''
 async function loadPhotos(){
  for(const img of root.querySelectorAll('[data-sc-photo]')){
   if(!img.isConnected)break
   try{
    const f=await archiveFiles.attachment(img.dataset.scPhoto)
    if(!f)throw Error('照片缺失，请从完整档案恢复。')
    preview(img,f)
   }catch(e){if(img.isConnected)img.replaceWith(e.message)}
  }
 }
 const title=(v)=>`<small>${esc(edition(v.game,v.edition))}</small>`
 const deck=(cards,msg)=>cards.length?`<div class="sc-deck">${cards.join('')}</div>`:`<p class="sc-empty">${esc(msg)}</p>`
 const blank=(t,b)=>`<section class="sc-empty"><h2>${esc(t)}</h2>${b}</section>`
 let message='',body
 const say=s=>{message=s;const box=el('[data-notice]');if(box){box.textContent=s;box.scrollIntoView({block:'nearest'})}}
 function update(change,msg='已保存',to){
  const next=structuredClone(db())
  change(next)
  const ok=save(next)
  if(ok!==true){say(ok);return ok}
  if(to&&location.hash!==to){location.hash=to;return true}
  message=msg;draw()
  return true
 }
 function put(key,v,msg,to){
  return update(d=>{
   if(key==='checks')d.checks??=[]
   const ix=d[key].findIndex(x=>x.id===v.id)
   if(ix===-1)d[key].unshift(v)
   else d[key][ix]=v
  },msg,to)
 }
 function remove(key,v,to,why='',extra=''){
  if(why){say(why);return}
  form('确认移除',prose('移除「'+v.name+'」？'+extra+'原始收藏、军表和对战记录会保留。'),'确认移除',()=>update(d=>{
   d[key]=d[key].filter(x=>x.id!==v.id)
  },'已移除',to))
 }
 function head(name,subtitle,actions,g=chosen){
  const scope=g?'g-'+g:'sc-all'
  el('[data-head]').innerHTML=`<div class="sc-head ${scope}"><i class="mark" aria-hidden="true"></i><div><h1>${esc(name)}</h1>${subtitle?`<p>${esc(subtitle)}</p>`:''}</div></div>${actions?row(actions):''}`
 }
 function search(placeholder,render,filterLabel='游戏'){
  body.innerHTML=`<div class="sc-search">${menu('scope',filterLabel,gameOptions(chosen,'全部游戏'))}${input('query','搜索','',120,`type="search" placeholder="${esc(placeholder)}"`)}</div><div data-results></div>`
  el('[name=scope]').onchange=e=>{location.hash=path(page,e.target.value)}
  const refresh=()=>{
   release()
   const keys=el('[name=query]').value.trim().toLowerCase().split(/\s+/)
   render(el('[data-results]'),(...values)=>keys.every(k=>values.join(' ').toLowerCase().includes(k)))
   loadPhotos()
  }
  el('[name=query]').oninput=refresh
  refresh()
 }
 function draw(){
  release()
  root.className='saga'
  root.innerHTML=`<nav class="st-nav" aria-label="${club?'约战与好友':'军团史册'}">${Object.entries(tabs).map(([k,t])=>`<a href="${path(k,chosen)}" ${page===k?'aria-current="page"':''}>${t}</a>`).join('')}</nav>
   <div data-head></div><p role="status" data-notice>${esc(message)}</p><div data-saga></div>`
  message='';body=el('[data-saga]')
  if(club)hall.show(body)
  else ({forces,campaigns,gallery,lore})[page]()
  if(!el('.sc-search'))loadPhotos()
  if(page!=='campaigns'&&document.querySelector('.sc-form[open]')&&/^(?:unit|list|campaign|report)-/.test(localRef)){
   window.history.replaceState(null,'',path(page,chosen));localRef=''
  }
 }
 const hall=clubHouse({root,db,api,data,teams,chosen,ref:()=>localRef,page,gameOptions,gameField,edField,readGame,chooseTeam,readTeam,
  local,today,option,menu,input,area,check,field,pair,when,count,button,row,tip,prose,form,head,search,path,id,el,on,bind,find,filter,
  update,put,remove,say,draw,gname,edition,deck,blank,photo,preview,loadPhotos})
 const card=(v,href,line,more='',badge)=>`<a href="${href}" class="sc-standard g-${v.game}">
  ${badge?photo(badge,v.name,'sc-seal'):'<i class="mark" aria-hidden="true"></i>'}
  <div>${title(v)}<h2>${esc(v.name)}</h2><p>${esc(line)}</p>${more}</div></a>`
 const versionChange=(d,fn)=>{
  const e=d.querySelector('form').elements
  const sync=()=>{e.edition.closest('label').hidden=e.game.value!=='40k';fn(e)}
  e.game.onchange=e.edition.onchange=sync
  sync()
 }
 const entryFor=b=>db().entries.find(x=>x.report?.id&&x.report.id===b.battleId)
 const reportPath=b=>path('battles',b.game,'view-'+b.battleId)
 const person=(s,role='',k='',hh=null,gear='',since=today())=>({id:id(),name:s.slice(0,160),role:role.slice(0,320),
   card:String(k).slice(0,500),hh,gear:gear.slice(0,1000),since,story:'',retired:false})
 function forceForm(old,seed,report){
  const source=report||seed
  const f=old||{game:source?.game||chosen||GAMES[0].k,edition:report?api.edition(report):seed?.editionNo||11,team:seed?.name||''}
  const locked=!!(old||report)
  const html=pair(gameField(f.game,locked),edField(f.edition,locked))+
   menu('team','关联军表','')+(old?tip('改绑军表不会移除原有成员。'):check('imported',report?.field?'按本场军表快照建立小队履历':'按军表为每支小队建立独立履历',true))+
   pair(input('label','军团或小队名称',f.name||source?.name?.slice(0,160)||'',160,'required'),input('fac','派系',f.fac||source?.fac?.slice(0,320)||'',320))+
   pair(input('leader','指挥官',f.leader),when('since','建军日期',f.since))+input('colours','纹章和配色',f.colours,300)+
   '<label>上传军团徽章或旗帜<input type="file" name="badge" accept="image/png,image/jpeg,image/webp"></label>'+
   (f.badge?check('clear','移除当前徽章'):'')+area('story','军团沿革',f.story,6000,4)
  const d=form(old?'编辑军团':'建立军团履历',html,'保存军团',async e=>{
   const name=field(e,'label'),v=readGame(e),t=readTeam(e)
   if(!name)return '请填军团名称。'
   const since=e.since.value
   const army=report?.field||t?.field
   const rows=!old&&e.imported.checked&&army?army.units.filter(u=>!u.enemy).map(u=>person(u.n,u.q+' 个模型',u.k,u.id,u.gear,since)):[]
   const file=e.badge.files[0],badge=file?await archiveFiles.storeFile(file,true):e.clear?.checked?null:f.badge||null
   const x={...v,id:f.id||id(),team:t?.name||'',name,fac:field(e,'fac'),since,leader:field(e,'leader'),colours:field(e,'colours'),
    story:field(e,'story'),badge,units:f.units||rows}
   const to=report?path('campaigns',x.game,'report-'+report.battleId)+'/force-'+x.id:path('forces',x.game,x.id)
   return put('forces',x,'军团已保存',to)
  })
  versionChange(d,e=>{
   e.team.innerHTML=chooseTeam({...readGame(e),team:f.team})
   if(seed&&api.compatible(readGame(e),seed))e.team.value=supplyPlan.teamKey(seed)
   e.team.onchange=()=>{
    const t=readTeam(e)
    if(t){if(!field(e,'label'))e.label.value=t.name;if(!field(e,'fac'))e.fac.value=t.fac}
   }
  })
 }
 function memberForm(f,u){
  const t=api.teamOf(f,teams)
  const choices=[...(t?.field?.units||[]).map(v=>person(v.n,v.q+' 个模型',v.k,v.id,v.gear)),
   ...stock.filter(x=>x.game===f.game).map(x=>{
    const c=kitCatalogs.get(f.game)?.cards[x.card]
    const earliest=data.purchases.filter(p=>p.date&&p.links.some(l=>l.key===x.key)).map(p=>p.date).sort()[0]
    return person(x.name,x.fac||'',x.card,c?.id,x.detail,earliest)
   })]
  const html=(!u&&choices.length?menu('origin','从军表或收藏带入',option('','手动填写','')+choices.map((x,i)=>option(i,(i<(t?.field?.units.length||0)?'军表':'收藏')+' · '+x.name+' · '+x.role)).join('')):'')+
   pair(input('label','角色、单个模型或小队名',u?.name,160,'required'),when('since','入伍或购入日',u?.since))+
   input('role','职务或所属编制',u?.role,320)+area('gear','装备与特征',u?.gear,1000,2)+area('story','背景与备注',u?.story)+check('retired','已退役，保留履历',u?.retired)
  const d=form(u?'编辑成员':'加入成员',html,'保存成员',e=>{
   const name=field(e,'label')
   if(!name)return '请填成员名称。'
   const base=u||choices[e.origin?.value]||person(name)
   const member={...base,name,since:e.since.value,role:field(e,'role'),gear:field(e,'gear'),story:field(e,'story'),retired:e.retired.checked}
   return put('forces',{...f,units:u?f.units.map(x=>x===u?member:x):[...f.units,member]})
  })
  const e=d.querySelector('form').elements
  if(e.origin)e.origin.onchange=()=>{
   const s=choices[e.origin.value]||person('')
   e.label.value=s.name;e.role.value=s.role;e.gear.value=s.gear;e.since.value=s.since
  }
 }
 const history=c=>api.history(db(),data.battles,c)
 const campaignsOf=f=>db().campaigns.filter(c=>c.force===f.id)
 const recordLine=h=>h.played+' 战　'+h.win+' 胜　'+h.draw+' 平　'+h.loss+' 负'
 const campaignCard=c=>{
  const h=history(c),f=find('forces',c.force)
  return card(c,path('campaigns',c.game,c.id),[api.status[c.status],f.name,c.place].filter(Boolean).join(' · '),`<b>${recordLine(h)}</b>`)
 }
 const featLine=x=>[x.xp?'经验 +'+x.xp:'',x.kills?'击毁 '+x.kills:'',x.honour?'荣誉 · '+x.honour:'',x.upgrade?'晋升 · '+x.upgrade:'',
  x.scar?(x.healed?'已痊愈 · ':'伤痕 · ')+x.scar:''].filter(Boolean).join('　')||'参战记录'
 function forces(){
  const f=find('forces',localRef)
  if(!f){
   head('军团履历','为整支军队建档，也可以只记一名特工的故事。',button('new-force','建立军团',true)+act(path('campaigns',chosen),'查看战役'))
   on('new-force',()=>forceForm())
   search('军团、派系、指挥官或成员',(box,has)=>{
    const list=db().forces.filter(v=>filter(v)&&has(v.name,v.leader,v.fac,v.story,v.colours,...v.units.map(u=>u.name)))
    box.innerHTML=deck(list.map(v=>card(v,path('forces',v.game,v.id),[v.fac,v.leader].filter(Boolean).join(' · '),
     `<b>${v.units.length} 份履历　${campaignsOf(v).length} 场战役</b>`,v.badge)),'还没有匹配的军团。可以从已有军表带入成员，也可以直接建档。')
   })
   if(localRef.startsWith('list-')){
    const seed=teams.find(t=>t.game===chosen&&String(t.i)===localRef.slice(5))
    if(seed)forceForm(null,seed)
    else say('这份军表暂不可用，请到军表页核对。')
   }
   return
  }
  const cs=campaignsOf(f),all=cs.map(c=>[c,history(c)]),t=api.teamOf(f,teams)
  head(f.name,[edition(f.game,f.edition),f.fac].filter(Boolean).join(' · '),
   act(path('forces',f.game),'全部军团')+button('new-campaign','发起战役',true)+button('add-member','加入成员')+button('edit-force','编辑军团'),f.game)
  const roster=f.units.map(u=>{
   const parts=all.flatMap(([c,s])=>s.members.has(u.id)?[{c,v:s.members.get(u.id)}]:[])
   const sum=k=>parts.reduce((n,x)=>n+x.v[k],0)
   const url=u.card&&(f.game!=='hh'||u.hh!=null)?supplyPlan.unitURL({game:f.game,editionNo:f.edition},{k:u.card,id:u.hh}):''
   return `<details class="sc-soldier"><summary><span>${esc(u.name)}${u.retired?' · 已退役':''}<small>${esc(u.role)}</small></span><b>${sum('played')} 战　${sum('xp')} 经验　${sum('kills')} 击毁</b></summary>
    ${tip('入伍或购入于 '+u.since)}${prose(u.gear)}${prose(u.story)}
    ${parts.map(({c,v})=>`<h4>${esc(c.name)} · ${v.xp} 经验</h4>${v.log.map(l=>`<p>${esc(l.date+'　'+l.caption)}<br>${esc(featLine(l.feat))}</p>`).join('')}`).join('')}
    ${row(button('unit-'+u.id,'编辑履历'),url?act(url,'查单位卡'):'',button('remove-'+u.id,'移除'))}</details>`
  }).join('')
  const links=db().works.filter(w=>w.force===f.id).map(w=>act(path('gallery',w.game,w.id),w.name))
  const notes=db().notes.filter(n=>n.force===f.id).map(n=>act(path('lore',n.game,n.id),n.name))
  body.innerHTML=`<section class="sc-sheet sc-emblem">${photo(f.badge,f.name,'sc-crest')}<div><h2>${esc(f.leader||'军团沿革')}</h2>
   ${tip([f.since+' 建军',f.colours].filter(Boolean).join('　'))}${prose(f.story)}
   ${t?act(supplyPlan.teamURL(t)+'#army/'+String(t.i).replace(/^10-/,''),'军表 · '+t.name):f.team?tip('原军表「'+f.team+'」已改名、移除或存在重名。可在编辑军团中重新关联。'):''}</div></section>
   <h2>战役历程</h2>${deck(cs.map(campaignCard),'尚未发起战役。')}
   <h2>成员履历　${f.units.length}</h2>${roster||tip('加入角色或小队后，可以在战役中记录他们的战功。')}
   <h2>军团作品与故事</h2>${row(...links,...notes,button('new-work','添加作品'),button('new-note','写下故事'))}
   <div class="sc-foot">${button('remove-force','移除军团')}</div>`
  for(const u of f.units){
   on('unit-'+u.id,()=>memberForm(f,u))
   on('remove-'+u.id,()=>{
    if(db().entries.some(e=>e.feats.some(v=>v.id===u.id)))return say('这个成员已有战历。请在编辑履历中选择退役。')
    form('移除成员',prose('从军团移除「'+u.name+'」？实物收藏保持原样。'),'移除',()=>put('forces',{...f,units:f.units.filter(x=>x!==u)}))
   })
  }
  on('add-member',()=>memberForm(f))
  on('edit-force',()=>forceForm(f))
  on('new-campaign',()=>campaignForm(null,f))
  on('new-work',()=>workForm(null,f))
  on('new-note',()=>noteForm(null,f))
  on('remove-force',()=>remove('forces',f,path('forces',f.game),cs.length||links.length||notes.length?'还有关联战役、作品或故事，请先解除关联。':'','该军团的 '+f.units.length+' 份成员履历会一同移除。'))
 }
 function campaignForm(old,seed,idea,report){
  const options=db().forces.filter(f=>report?api.compatible(f,report):seed||idea?f.game===(seed||idea).game:filter(f))
  if(!options.length){say('请先为该游戏和规则版本建一个军团。');return}
  const c=old||{},selected=c.force||seed?.id||options[0].id
  const html=menu('force','参战军团',options.map(f=>option(f.id,f.name+' · '+edition(f.game,f.edition),selected)).join(''),old?'disabled':'')+
   input('label','战役名称',c.name||idea?.name,160,'required')+pair(input('place','战区',c.place),when('since','开战日期',c.since||report?.date))+
   menu('state','进度',Object.entries(api.status).map(([k,t])=>option(k,t,c.status||'live')).join(''))+
   area('goal','战役目标',c.goal||idea?.prompt,1000,2)+area('rules','升级条件、补员与伤痕约定',c.rules)+
   pair(input('resource','自定资源名称',c.resource||'补给',40,'required'),count('initial','初始值',c.initial,-99999))+
   tip('按团内约定手动结算资源和战功。不会改写单位卡、分值或对战规则。')
  form(old?'编辑战役':'发起持续战役',html,'保存战役',e=>{
   const f=find('forces',e.force.value),name=field(e,'label'),resource=field(e,'resource')
   if(!name||!resource)return '请填战役名称和资源名称。'
   const v={id:c.id||id(),name,force:f.id,game:f.game,edition:f.edition,status:e.state.value,place:field(e,'place'),goal:field(e,'goal'),
    rules:field(e,'rules'),since:e.since.value,resource,initial:+e.initial.value}
   return put('campaigns',v,'战役已保存',path('campaigns',f.game,v.id)+(report?'/report-'+report.battleId:''))
  })
 }
 function entryForm(c,old,battle){
  const f=find('forces',c.force),r=old?.report
  const candidates=data.battles.filter(b=>b.done&&api.compatible(c,b)&&(!b.campaignId||b.campaignId===c.id)&&
   (!entryFor(b)||entryFor(b)===old))
  if(battle&&!candidates.includes(battle)){say('这场战报已关联其他战役或已无法结算。');return}
  const fixed=battle||r&&candidates.find(b=>b.battleId===r.id)
  const group=f.units.filter(u=>!u.retired||old?.feats.some(x=>x.id===u.id))
  const formRow=(u,i)=>{
   const x=old?.feats.find(v=>v.id===u.id)
   return `<section class="sc-award">${check('in'+i,u.name,!!x)}<div ${x?'':'hidden'}>
    ${pair(count('xp'+i,'获得经验',x?.xp),count('kills'+i,'确认击毁',x?.kills))}
    ${pair(input('honour'+i,'荣誉与战功',x?.honour,320),input('upgrade'+i,'晋升与升级',x?.upgrade,320))}
    ${input('scar'+i,'伤痕或损伤',x?.scar,320)}${check('healed'+i,'已康复或修复',x?.healed)}</div></section>`
  }
  const html=menu('source','战报或战役事件',option('','战役事件 · 不计胜负',!r&&!battle?'':'-')+
   (r&&!fixed?option('prior','保留原战报 · 暂不结算','prior'):'')+candidates.map((b,i)=>option(i,
    b.date+' · '+b.name+' 对阵 '+b.opponent+' · '+api.points(api.record(b)),fixed===b?i:'-')).join(''))+
   '<div data-rundown></div>'+pair(input('label','章节名',old?.name||'',160,'required'),when('date','日期',old?.date))+
   area('story','关键行动与后续故事',old?.story,6000)+count('change',c.resource+' 增减',old?.change,-99999)+
   '<h3>参战成员与战功</h3>'+tip(group.length?'只勾选本次参战或获得成长的成员。小队与个人分开记录。':'可在军团履历加入成员，稍后再补登战功。')+
   group.map(formRow).join('')
  const d=form(old?'编辑战役章节':'记入战役',html,'保存章节',e=>{
   const source=e.source.value,b=candidates[source],name=field(e,'label')
   if(!name)return '请填写章节名。'
   const feats=group.flatMap((u,i)=>e['in'+i].checked?[{id:u.id,xp:+e['xp'+i].value,kills:+e['kills'+i].value,
    honour:field(e,'honour'+i),upgrade:field(e,'upgrade'+i),scar:field(e,'scar'+i),healed:e['healed'+i].checked}]:[])
   const value=source==='prior'?r:b?api.record(b):null
   const newId=b&&!b.battleId?id():''
   if(newId)value.id=newId
   const item={id:old?.id||id(),name,date:value?.date||e.date.value,story:field(e,'story'),change:+e.change.value,
    campaign:c.id,report:value,feats}
   const next=structuredClone(db())
   if(old)next.entries[next.entries.findIndex(v=>v.id===old.id)]=item
   else next.entries.unshift(item)
   const ok=save(next,newId?{b,newId}:null)
   if(ok!==true)return ok
   const dest=path('campaigns',c.game,c.id)
   if(location.hash!==dest)location.hash=dest
   else{message='已记录本章与参战成员。';draw()}
   return true
  })
  const e=d.querySelector('form').elements
  let suggestion=''
  const sync=()=>{
   const b=candidates[e.source.value]
   const next=b?(b.mission||b.name+' 对阵 '+b.opponent).slice(0,160):''
   if(!field(e,'label')||e.label.value===suggestion)e.label.value=next
   suggestion=next
   e.date.readOnly=!!b||e.source.value==='prior'
   if(b)e.date.value=b.date
   const states=b?.rounds.at(-1)?.table?.units
   const participants=(b?.field?.units||[]).flatMap((v,i)=>v.enemy?[]:[v.n+(states?.[i]?'（场上 '+states[i].n+' / '+v.q+'）':'')])
   d.querySelector('[data-rundown]').innerHTML=b?tip([b.fac,b.points,'我方 '+api.points(api.record(b)),participants.join('、')].filter(Boolean).join('　')):''
  }
  e.source.onchange=sync;sync()
  group.forEach((_,i)=>{
   const toggle=e['in'+i],panel=toggle.closest('label').nextElementSibling
   toggle.onchange=()=>{panel.hidden=!toggle.checked;for(const el of panel.querySelectorAll('input'))el.disabled=panel.hidden}
   toggle.onchange()
  })
 }
 function campaigns(){
  const c=find('campaigns',localRef)
  if(!c){
   const report=localRef.startsWith('report-')&&data.battles.find(b=>b.battleId===localRef.slice(7)&&b.game===chosen&&b.done)
   const choices=db().campaigns.filter(x=>filter(x)&&(!report||api.compatible(x,report)))
   const ready=db().forces.some(f=>filter(f)&&(!report||api.compatible(f,report)))
   head('持续战役',report?'选择这场战报所属的战役。':'从第一场遭遇到最后一役，记录每次得失。',ready?button('create','发起战役',true):button('first','先建立军团',true))
   on('create',()=>campaignForm(null,null,null,report))
   on('first',()=>forceForm(null,null,report))
   if(report){
    const prior=entryFor(report)
    const extra=location.hash.split('/')[3]
    if(!prior&&extra?.startsWith('force-')){
     const f=find('forces',extra.slice(6))
     window.history.replaceState(null,'',path(page,chosen,localRef))
     if(f&&api.compatible(f,report))campaignForm(null,f,null,report)
    }
    body.innerHTML=`<section class="sc-sheet"><h2>${esc(report.name+' 对阵 '+report.opponent)}</h2>
     ${tip(report.date+'　'+api.points(api.record(report)))}
     ${prior?act(path('campaigns',chosen,prior.campaign),'已记入 · '+find('campaigns',prior.campaign).name):
      row(...choices.map(x=>button('record-'+x.id,'记入 '+x.name)))||''}</section>`
    for(const x of choices)on('record-'+x.id,()=>entryForm(x,null,report))
   }else search('场景、战役或军团',(box,has)=>{
    box.innerHTML=deck(choices.filter(x=>has(x.name,x.place,x.goal,find('forces',x.force).name)).map(campaignCard),
     ready?'还没有匹配的战役。选择一支军团，定下战场和目标。':'先在军团履历新建档案，可以从已有军表带入小队。')
   })
   return
  }
  const f=find('forces',c.force),h=history(c),ongoing=c.status!=='closed'
  const link=path('battles',c.game,'campaign-'+c.id)
  const pending=data.battles.filter(b=>b.campaignId===c.id&&!entryFor(b))
  head(c.name,[f.name,api.status[c.status],c.place,c.since].filter(Boolean).join('　'),
   act(path('campaigns',c.game),'全部战役')+button('add-entry','记入战报或事件',true)+
   (ongoing?act(link,'开始对战')+act(path('events',c.game,'campaign-'+c.id),'安排约战'):'')+button('edit-campaign','编辑战役'),c.game)
  const rows=h.rows.map(({e,r,issue,changed})=>`<article class="sc-chapter">
   <small>${esc(r?.date||e.date)}　${r?'战报':'事件'}</small>
   <h3>${esc(e.name)}</h3>
   ${r?`<b>对阵 ${esc(r.opponent)}　${esc(api.points(r))}</b>`:''}
   ${issue?`<p class="warn6">${issue}。暂不结算本章的胜负、战功和资源。</p>`:changed?tip('战报已修订，当前显示新结果。请复核本章战功。'):''}
   ${prose(e.story)}${e.change?tip(c.resource+' '+(e.change>0?'+':'')+e.change):''}
   ${e.feats.map(x=>`<p><b>${esc(f.units.find(u=>u.id===x.id).name)}</b>　${esc(featLine(x))}</p>`).join('')}
   ${row(r&&data.battles.some(b=>r.id===b.battleId)?act(path('battles',c.game,'view-'+r.id),'查看战报'):'',
    button('edit-'+e.id,'编辑本章'),button('post-'+e.id,'分享故事'),button('drop-'+e.id,'移除'))}</article>`).join('')
  body.innerHTML=`<section class="sc-sheet"><div class="sc-totals"><b>${recordLine(h)}</b><span>${esc(c.resource)}　${num(h.pool)}</span></div>
   ${prose(c.goal)}${c.rules?`<details><summary>战役约定</summary>${prose(c.rules)}</details>`:''}
   ${row(act(path('forces',c.game,f.id),'查看成员履历'),button('member','加入新成员'))}</section>
   ${pending.map(b=>`<div class="sc-pending">${esc(b.date+' · '+b.opponent)} ${b.done?button('file-'+b.battleId,'结算战功'):act(reportPath(b),'继续计分')}</div>`).join('')}
   <h2>战役编年史</h2><div class="sc-timeline">${rows||tip('可从已结束的战报结算战功，也可以只记录补员、晋升和休整。')}</div>
   <div class="sc-foot">${button('drop-campaign','移除战役')}</div>`
  on('member',()=>memberForm(f))
  on('edit-campaign',()=>campaignForm(c))
  on('add-entry',()=>entryForm(c))
  on('drop-campaign',()=>remove('campaigns',c,path('campaigns',c.game),h.rows.length||pending.length||db().meets.some(m=>m.campaign===c.id)?'已有章节、约战或对战与本战役关联。可编辑战役并选择已完结。':''))
  for(const b of pending)on('file-'+b.battleId,()=>entryForm(c,null,b))
  for(const {e} of h.rows){
   on('edit-'+e.id,()=>entryForm(c,e))
   on('post-'+e.id,()=>hall.share({kind:'tale',game:c.game,name:e.name,body:e.story}))
   on('drop-'+e.id,()=>remove('entries',e,null,'','本章资源和战功会一同撤回。'))
  }
  const extra=location.hash.split('/')[3]
  if(extra?.startsWith('report-')){
   const b=data.battles.find(b=>b.battleId===extra.slice(7)&&b.done&&api.compatible(c,b))
   window.history.replaceState(null,'',path(page,c.game,c.id))
   if(b&&!entryFor(b))entryForm(c,null,b)
  }
 }
 function workForm(old,f,seed=''){
  const w=old||{game:f?.game||chosen||GAMES[0].k,photos:[],unit:seed,force:f?.id||''}
  let album=[],request=0
  const people=gameField(w.game,!!old||!!f)
  const html=pair(people,when('date','完成日期',w.date))+pair(input('label','作品名',w.name||w.unit,160,'required'),input('unit','模型或项目',w.unit,320))+
   pair(menu('force','所属军团',''),menu('recipe','涂装配方',''))+
   (old?'<h3>保留的照片</h3><div class="sc-album">'+w.photos.map((p,i)=>`<label>${photo(p,p.name)}${checkPhoto(i,true)}</label>`).join('')+'</div>':'')+
   '<label>添加作品照片<input type="file" name="upload" accept="image/png,image/jpeg,image/webp" multiple></label>'+
   '<details data-albums><summary>从本游戏的制作相册选择</summary><div data-album-list></div></details>'+
   tip('每件作品可留 1 至 8 张照片，单张不超过 32 MB。首张用作封面。只保存在本机，分享时再选图。')+area('story','配色、改造或拍摄笔记',w.story)
  function checkPhoto(i,checked){return `<span class="sc-tick"><input type="checkbox" name="${checked?'keep':'album'}${i}" ${checked?'checked':''}>第 ${i+1} 张</span>`}
  const d=form(old?'编辑作品':'收录作品',html,'保存作品',async e=>{
   const name=field(e,'label'),photos=w.photos.filter((_,i)=>e['keep'+i]?.checked)
   const picks=album.filter((_,i)=>e['album'+i]?.checked)
   const files=[...e.upload.files,...picks.map(({blob},i)=>new File([blob],'制作相册-'+(i+1)+'.'+blob.type.split('/')[1],{type:blob.type}))]
   if(!name)return '请给作品取一个名字。'
   if(photos.length+files.length<1||photos.length+files.length>8)return '请保留 1 至 8 张照片。'
   const x={name,photos,id:w.id||id(),game:e.game.value,date:e.date.value,unit:field(e,'unit'),force:e.force.value,recipe:e.recipe.value,story:field(e,'story')}
   for(const file of files){
    const v=await archiveFiles.storeFile(file,true)
    if(!d.open)return '已取消'
    if(!photos.some(p=>p.hash===v.hash))photos.push(v)
   }
   return put('works',x,'已收入作品展示',path('gallery',x.game,x.id))
  })
  const e=d.querySelector('form').elements,slot=d.querySelector('[data-album-list]'),toggle=d.querySelector('[data-albums]')
  const localURLs=new Set()
  function show(img,blob){
   if(!img.isConnected)return
   const url=URL.createObjectURL(blob);img.src=url;localURLs.add(url)
  }
  function clear(){for(const u of localURLs)URL.revokeObjectURL(u);localURLs.clear()}
  d.addEventListener('close',clear)
  for(const img of d.querySelectorAll('[data-sc-photo]'))archiveFiles.attachment(img.dataset.scPhoto).then(blob=>{
   if(blob)show(img,blob);else img.replaceWith('照片已丢失')
  }).catch(err=>img.replaceWith(err.message))
  e.game.onchange=()=>{
   const g=e.game.value
   e.force.innerHTML=forceList(g,w.force)
   e.recipe.innerHTML=option('','不关联配方',w.recipe)+(data.studio?.recipes||[]).filter(r=>r.game===g).map(r=>option(r.id,r.name,w.recipe)).join('')
   request++;album=[];toggle.open=false;slot.replaceChildren()
  }
  e.game.onchange()
  toggle.ontoggle=async()=>{
   if(!toggle.open||slot.childNodes.length)return
   const g=e.game.value,index=++request
   slot.textContent='正在读取本机相册…'
   try{
    const photos=await archiveFiles.pictures(kitGame(g))
    if(index!==request||!d.open)return
    const catalog=kitCatalogs.get(g)?.cards||{}
    const byId=new Map(Object.entries(catalog).map(([k,x])=>[g==='hh'?x.id:k,x.n]))
    album=photos.sort((a,b)=>(b.key[2]||0)-(a.key[2]||0))
    slot.innerHTML=album.length?'<div class="sc-album">'+album.map(({key},i)=>{
     const progress=Array.isArray(key),code=progress?key[1]:key,unit=byId.get(code)||String(code)
     return `<label><img loading="lazy" alt="${esc(unit)}">${checkPhoto(i,false)}<small>${esc(unit+' · '+(progress?bench.labels?.[key[3]]||'制作相册':'单位图'))}</small></label>`
    }).join('')+'</div>':tip('还没有个人照片。可在收藏中打开「登记进度与照片」。')
    slot.querySelectorAll('img').forEach((img,i)=>show(img,album[i].blob))
   }catch(error){slot.textContent='相册读取失败。'+error.message}
  }
 }
 function gallery(){
  const w=find('works',localRef)
  if(w){
   const f=find('forces',w.force),recipe=data.studio?.recipes.find(x=>x.id===w.recipe)
   head(w.name,[w.unit,gname(w.game),w.date].filter(Boolean).join('　'),
    act(path('gallery',w.game),'作品列表')+button('share','分享当前照片',true)+button('edit','编辑作品'),w.game)
   body.innerHTML=`<div class="sc-exhibit"><section><button class="sc-hero" aria-label="放大照片" data-zoom>${photo(w.photos[0],w.name)}</button>
    <div class="sc-film">${w.photos.map((file,i)=>`<button data-frame="${i}" aria-label="第 ${i+1} 张" aria-pressed="${i===0}">${photo(file,w.name)}</button>`).join('')}</div></section>
    <aside class="sc-sheet"><h2>制作笔记</h2>${prose(w.story)||tip('尚未填写笔记。')}
    ${row(f?act(path('forces',f.game,f.id),f.name):'',recipe?act(path('recipes',w.game,encodeURIComponent(recipe.name)),recipe.name):'')}
    ${w.recipe&&!recipe?tip('关联的配方已移除。'):''}${button('drop','移除作品')}</aside></div>`
   let frame=0
   bind('frame',(n,b)=>{
    const img=b.querySelector('img')
    if(!img?.src)return
    frame=+n
    root.querySelectorAll('[data-frame]').forEach(x=>x.setAttribute('aria-pressed',x===b))
    el('[data-zoom]').replaceChildren(img.cloneNode())
   })
   el('[data-zoom]').onclick=()=>{
    const img=el('[data-zoom] img')
    if(!img?.src)return
    const d=bench.modal(w.name)
    d.classList.add('sc-zoom')
    d.innerHTML=`<header><strong>${esc(w.name)}　${frame+1} / ${w.photos.length}</strong><button type="button" class="act6">关闭</button></header>`
    d.append(img.cloneNode());d.querySelector('button').onclick=()=>d.close();d.showModal()
   }
   on('edit',()=>workForm(w))
   on('share',()=>hall.share({kind:'work',game:w.game,name:w.name,body:w.story,image:w.photos[frame]}))
   on('drop',()=>remove('works',w,path('gallery',w.game),'','未另存的作品照片也会从完整备份中移除。'))
   return
  }
  head('作品展示','把完工照与制作记录放在一起。',button('new','收录作品',true)+act(path('recipes',chosen),'查看配方'))
  on('new',()=>workForm())
  search('作品名、模型、军团或配色',(box,has)=>{
   const list=db().works.filter(w=>filter(w)&&has(w.name,w.unit,w.story,find('forces',w.force)?.name)).sort((a,b)=>b.date.localeCompare(a.date))
   box.innerHTML=deck(list.map(w=>`<a class="sc-work" href="${path('gallery',w.game,w.id)}">${photo(w.photos[0],w.name)}
    <div><small>${esc(gname(w.game))}　${w.date}　${w.photos.length} 张</small><h2>${esc(w.name)}</h2>${esc(w.unit)}</div></a>`),
    '没有匹配的作品。选择已拍摄的制作照片或上传新的完工照。')
  })
  if(localRef.startsWith('unit-')){
   const item=stock.find(x=>x.game===chosen&&encodeURIComponent(x.card)===localRef.slice(5))
   if(item)workForm(null,null,item.name)
  }
 }
 function noteForm(old,f,seed){
  const n=old||{game:f?.game||seed?.game||chosen||GAMES[0].k,force:f?.id||'',kind:'原创故事'}
  const html=pair(gameField(n.game,!!old||!!f),when('date','记录日期',n.date))+
   input('label','标题',n.name||seed?.name,160,'required')+pair(input('kind','分类',n.kind,40),menu('force','所属军团',forceList(n.game,n.force)))+
   (seed?tip(seed.prompt):'')+area('story','正文',n.story,6000,7)+input('source','参考链接（选填）',n.url||seed?.url,2048,'type="url"')
  const d=form(old?'编辑故事':'写下故事',html,'保存故事',e=>{
   const name=field(e,'label'),story=field(e,'story'),url=field(e,'source')
   if(!name||!story)return '请填写标题和正文。'
   if(!studioData.url(url))return '请使用 HTTPS 链接。'
   const v={game:e.game.value,name,id:n.id||id(),date:e.date.value,kind:field(e,'kind'),force:e.force.value,story,url}
   return put('notes',v,'已保存故事',path('lore',v.game,v.id))
  })
  const e=d.querySelector('form').elements
  e.game.onchange=()=>{e.force.innerHTML=forceList(e.game.value,'')}
 }
 function lore(){
  const official=chronicleWorlds.filter(n=>kitGame(n.game))
  const self=find('notes',localRef),n=self||official.find(x=>x.id===localRef)
  if(n){
   const f=find('forces',n.force),ready=db().forces.some(v=>v.game===n.game)
   head(n.name,[gname(n.game),self?'个人创作':'背景导读',n.kind].filter(Boolean).join('　'),act(path('lore',n.game),'全部条目')+
    (self?button('edit','编辑')+button('post','分享故事'):button('story','以此为题写故事',true)+
     (ready?button('create','作为战役背景'):act(path('forces',n.game),'建立军团'))),n.game)
   body.innerHTML=`<article class="sc-story sc-sheet"><small>${esc(n.en||n.date)}</small>${prose(n.story)}
    ${n.url?`<a class="more" href="${esc(n.url)}" rel="noopener noreferrer" target="_blank">${self?'我的参考资料':'原文 · '+(n.url.includes('warhammer-community.com')?'Warhammer Community':'Warhammer 40,000')} ↗</a>`:''}
    ${self?'':`<h3>创作提示</h3>${prose(n.prompt)}${tip('提示为原创构思，可用作战役的开场。')}`}
    ${row(act(kitGame(n.game).href,'查阅派系和规则'),f?act(path('forces',n.game,f.id),f.name):'',self?button('drop','移除故事'):'')}</article>`
   on('edit',()=>noteForm(n));on('story',()=>noteForm(null,null,n))
   on('create',()=>campaignForm(null,null,n))
   on('post',()=>hall.share({kind:'tale',name:n.name,game:n.game,body:n.story}))
   on('drop',()=>remove('notes',n,path('lore',n.game)))
   return
  }
  head('世界观','阅读有出处的背景导读，或为自己的军团续写故事。',button('new','写下故事',true))
  on('new',()=>noteForm())
  search('中文名、英文名、地点或人物',(box,has)=>{
   const match=x=>filter(x)&&has(x.name,x.en,x.kind,x.story,gname(x.game))
   const mine=db().notes.filter(match),list=official.filter(match)
   const tile=x=>`<a class="sc-reading g-${x.game}" href="${path('lore',x.game,x.id)}">
    <i class="mark" aria-hidden="true"></i><div><small>${esc([gname(x.game),x.kind].filter(Boolean).join(' · '))}</small>
    <h3>${esc(x.name)}</h3><p>${esc(x.story.slice(0,75))}</p></div></a>`
   box.innerHTML=(mine.length?'<h2>我的故事</h2>'+deck(mine.map(tile),''):'')+
    '<h2>背景导读</h2>'+deck(list.map(tile),'没有匹配的导读，试试英文名称或切换游戏。')
  })
 }
 draw()
 return ()=>{release();hall.close()}
}
