function clubHouse(ctx){
 const {root,db,api,data,teams,chosen,ref:route,page,gameOptions,gameField,edField,readGame,chooseTeam,readTeam,local,today,
  option,menu,input,area,check,field,pair,when,count,button,row,tip,prose,form,head,search,path,id,el,on,bind,find,filter,
  update,put,remove,say,draw,gname,edition,deck,blank,photo,preview,loadPhotos}=ctx
 const cards=clubCards,files=archiveFiles,match=m=>data.battles.find(b=>b.meetId===m.id)
 const profile=()=>db().profile
 const friendOf=m=>find('friends',m.friend)
 const locationName=v=>[edition(v.game,v.edition),v.format].filter(Boolean).join('　')
 let body,folder=null
 const io=()=>button('open','导入卡片')+button('inbox','共享文件夹')
 function prompt(title,html){
  const d=bench.modal(title)
  d.classList.add('sc-dialog')
  d.innerHTML=`<header><h2>${esc(title)}</h2><button type="button" class="act6">关闭</button></header>
   <section>${html}<p class="warn6" role="alert"></p></section>`
  d.querySelector('button').onclick=()=>d.close()
  d.showModal()
  return d
 }
 const guard=(d,selector,fn)=>{
  const btn=d.querySelector(selector)
  if(!btn)return
  btn.onclick=async()=>{
   const status=d.querySelector('[role=alert]')
   status.textContent='';btn.disabled=true
   try{const msg=await fn();if(msg)status.textContent=msg}
   catch(err){status.textContent=err.name==='AbortError'?'操作已取消。':err.message||'操作未完成。'}
   finally{btn.disabled=false}
  }
 }
 function personForm(old,me=false,after){
  const p=old||{games:chosen?[chosen]:[]}
  const html=input('label',me?'分享昵称':'好友昵称',p.name,80,'required')+
   input('contact',me?'名片上公开的联系方式（可空）':'联系方式（可空）',p.contact,200)+
   '<fieldset><legend>常玩游戏</legend>'+GAMES.map(g=>check('likes-'+g.k,g.n,p.games.includes(g.k))).join('')+'</fieldset>'+
   (me?tip('昵称用于你发出的卡片。联系方式只写入好友名片。'):input('area','常约地点',p.area)+area('note','仅自己可见的备注',p.note,1000))
  form(me?'我的名片':old?'编辑好友':'添加好友',html,'保存',e=>{
   const name=field(e,'label')
   if(!name)return '请填写昵称。'
   const v={name,id:p.id||id(),contact:field(e,'contact'),games:GAMES.filter(g=>e['likes-'+g.k].checked).map(g=>g.k)}
   if(!me)return put('friends',{...v,area:field(e,'area'),note:field(e,'note'),by:p.by||''},'好友已保存')
   const ok=update(d=>d.profile=v,'名片已保存')
   if(ok===true&&after)after()
   return ok
  })
 }
 const identify=fn=>profile()?fn():personForm(null,true,fn)
 const filename=c=>'战锤-'+cards.kinds[c.kind]+'-'+c.id+'.whpost'
 async function chooseFolder(write){
  if(!window.showDirectoryPicker)throw Error('当前浏览器没有文件夹权限。可以下载单张卡片，再用「导入卡片」接收。')
  folder=await showDirectoryPicker({id:'warhammer-club',mode:write?'readwrite':'read'})
  return folder
 }
 async function sendFolder(card){
  const dir=await chooseFolder(true)
  const name=filename(card)
  const handle=await dir.getFileHandle(name,{create:true})
  if((await handle.getFile()).size)throw Error('文件已存在，未覆盖。')
  const stream=await handle.createWritable({mode:'exclusive'})
  const file=cards.blob(card)
  try{
   await stream.write(file)
   if((await handle.getFile()).size)throw Error('文件刚被更新，未覆盖。')
   await stream.close()
  }catch(e){try{await stream.abort()}catch{/* Already closed after a failed commit. */}throw e}
  if(await (await handle.getFile()).text()!==await file.text())throw Error('无法核对已写入的分享文件。')
  return '已写入 '+dir.name+'。对方可从该文件夹导入。'
 }
 function cardBody(c){
  return (c.item.image?`<img class="sc-post-photo" src="${c.item.image}" alt="分享照片">`:'')+prose(cards.content(c))
 }
 function outgoing(kind,value,key,sent){
  identify(()=>{
   const item=value||profile()
   const from=kind==='post'?{id:item.by,name:item.author}:profile()
   const card=cards.pack(kind,from,item,key,sent),file=new File([cards.blob(card)],filename(card),{type:'application/json'})
   const withFile=navigator.canShare?.({files:[file]})
   const d=prompt('核对分享内容',cardBody(card)+
    tip('仅分享上方内容及卡片、玩家与关联编号。含地点或联系方式时请私下发送。下载文件后，好友可以在自己的档案馆导入。')+
    row(button('save-card','下载分享文件',true),button('copy','复制文字'),button('poster','保存为图片'),
    navigator.share?button('send',withFile?'系统分享文件':'系统分享文字'):'',button('publish','写入共享文件夹')))
   guard(d,'[data-sc=save-card]',()=>files.download(file,file.name))
   guard(d,'[data-sc=poster]',async()=>{files.download(await clubPoster(card),filename(card).replace('.whpost','.png'))})
   guard(d,'[data-sc=copy]',async()=>{
    if(!navigator.clipboard)throw Error('请选中上方文字手动复制。')
    await navigator.clipboard.writeText(cards.content(card));return '已复制。'
   })
   guard(d,'[data-sc=send]',()=>navigator.share(withFile?{files:[file]}:{text:cards.content(card)}))
   guard(d,'[data-sc=publish]',()=>sendFolder(card))
  })
 }
 async function incoming(file){
  const {value:c,image}=await cards.unpack(file)
  if(c.kind==='check'){
   const targets=matchCheck.targets(data,c),slip=matchCheck.opposite(c.item.slip)
   const d=prompt('接收对战确认单',cardBody(c)+menu('target','对应本机记录',
     (targets.length>1?option('','请选择对应的本机对战',''):'')+targets.map((t,i)=>option(i,t.name,targets.length===1?0:-1)).join(''))+
    '<div data-difference></div>'+tip('对照结果统一为本机视角。只收录对方的确认单，不会改写你的分数。昵称由发送方填写。')+row(button('accept','核对并收录',true)))
   const pick=d.querySelector('select'),preview=d.querySelector('[data-difference]')
   const compare=()=>{
    if(!pick.value){preview.innerHTML=tip('有多场相同版次的对战，请选择后再对照。');return}
    const t=targets[+pick.value],diffs=matchCheck.compare(t.s,slip).filter(l=>l.diff)
    preview.innerHTML=tip(diffs.length?'有差异 · '+diffs.map(l=>l.label).join('、'):'两边内容相同，收录后请核对签认状态。')
   }
   pick.onchange=compare;compare()
   guard(d,'[data-sc=accept]',()=>{
    if(!pick.value)return '请先选择对应的本机对战。'
    const t=targets[+pick.value]
    if(!matchCheck.targets(data,c).some(x=>x.id===t.id))throw Error('本机记录已变化。')
    const peer={key:c.item.id,by:c.from.id,name:c.from.name,rev:c.item.rev,slip}
    const ok=put('checks',{...t.v,peer,witness:''},'已收到对方的确认单。',path('checks',t.game,t.id))
    if(ok===true)d.close();else return ok
   })
   return
  }
  const {friend,meet}=cards.inspect(db(),c)
  const old=meet&&c.kind==='rsvp'?'回执对应「'+meet.name+'」 · '+cards.period(meet):
   c.kind==='invite'&&meet?'这将更新已有约战「'+meet.name+'」，请重新核对时间。':
   c.kind==='friend'&&friend?'将更新昵称、联系方式和常玩游戏，保留你的私有备注。':''
  if(meet&&match(meet))throw Error('这场约战已开始计分，不能由新邀请或回执覆盖。')
  const extra=c.kind==='invite'&&db().meets.some(m=>api.overlap(m,{...c.item,status:'pending'}))?'与已有约战时间重叠。':''
  const d=prompt('接收'+cards.kinds[c.kind],cardBody(c)+tip([old,extra,'卡片的昵称由发送人填写。请核实来源后再收录。'].filter(Boolean).join(' '))+
   row(button('accept','确认收录',true)))
  guard(d,'[data-sc=accept]',async()=>{
   const photo=image?await files.storeFile(new File([image],'分享照片.jpg',{type:'image/jpeg'}),true):null
   if(!d.open)return
   const to=c.kind==='post'?path('community',c.item.game,c.item.parent||c.id):c.kind==='friend'?path('friends'):path('events',c.item.game||meet.game,c.item.id)
   const ok=update(x=>cards.receive(x,c,photo),'卡片已收录。',to)
   if(ok===true)d.close();else return ok
  })
 }
 function openFile(){
  const d=prompt('导入卡片',tip('选择好友发来的 .whpost 文件。你可以先预览，再决定是否收录。')+
   '<label>分享文件<input type="file" accept=".whpost,application/json" data-card-file></label>'+row(button('read','预览')))
  guard(d,'[data-sc=read]',async()=>{
   const file=d.querySelector('input').files[0]
   if(!file)return '请先选择文件。'
   await incoming(file);d.close()
  })
 }
 function inbox(){
  const d=prompt('共享文件夹',tip('双方需能打开同一个文件夹，例如同步盘中的战锤小组目录。这里只列出分享文件，逐条预览后才会收录。')+
   row(button('scan','选择文件夹',true),button('refresh','刷新列表'))+'<div data-files></div>')
  async function scan(dir){
   const slot=d.querySelector('[data-files]')
   slot.replaceChildren()
   const list=[]
   for await(const h of dir.values())if(h.kind==='file'&&/\.whpost$/i.test(h.name))list.push(h)
   list.sort((a,b)=>a.name.localeCompare(b.name,'zh-CN'))
   slot.innerHTML=tip(dir.name+' · '+list.length+' 张卡片')+list.map((h,i)=>row(button('read-'+i,h.name))).join('')
   list.forEach((h,i)=>guard(d,'[data-sc=read-'+i+']',async()=>{await incoming(await h.getFile());d.close()}))
  }
  guard(d,'[data-sc=scan]',async()=>scan(await chooseFolder(false)))
  guard(d,'[data-sc=refresh]',async()=>scan(folder||await chooseFolder(false)))
 }
 function eventForm(old,pal,campaign,seed){
  const g=old?.game||campaign?.game||seed?.game||chosen||pal?.games[0]||GAMES[0].k
  const date=new Date()
  date.setDate(date.getDate()+1);date.setHours(14,0,0,0)
  const m=old||{game:g,edition:campaign?.edition||seed?.editionNo||11,team:seed?.name||find('forces',campaign?.force)?.team||'',
   status:'pending',friend:pal?.id||'',campaign:campaign?.id||'',name:campaign?.name||'',place:pal?.area||'',minutes:g==='kt'?90:180}
  const incoming=!!m.host
  const pick=option('','手填对手或等待回执',m.friend)+db().friends.map(f=>option(f.id,f.name,m.friend)).join('')
  const html=(incoming?tip('时间、地点与赛制由发起人确定。这里可以关联自己的军表和战役。'):
   pair(gameField(g,!!old||!!campaign),edField(m.edition,!!old||!!campaign))+
   input('label','约战主题',m.name,160,'required placeholder="例如 周六的巢都突袭"')+
   pair(input('start','开始时间（本地）',local(m.start?new Date(m.start):date),24,'type="datetime-local" required'),count('minutes','预计分钟数',m.minutes,15,1440))+
   '<p data-clash class="warn6" role="status"></p>'+input('place','地点或房间',m.place,240,'required')+
   pair(input('format','规模与赛制',m.format,160,'placeholder="分值、人数或任务包"'),menu('state','约战状态',Object.entries(api.response).map(([k,s])=>option(k,s,m.status)).join('')))+
   area('rules','任务、地形和双方约定',m.rules,1000,2))+
   pair(menu('friend','关联好友',pick),input('rival','对手昵称',m.rival||pal?.name))+
   pair(menu('team','我的军表',''),menu('campaign','所属战役',''))+area('note','私有备忘（不会分享）',m.note,1000,2)
  const d=form(old?'编辑约战':'安排约战',html,'保存约战',e=>{
   let v={...m}
   if(!incoming){
    const start=new Date(e.start.value),name=field(e,'label'),place=field(e,'place')
    if(!name||!place||!Number.isFinite(+start)||local(start)!==e.start.value)return '请核对主题、地点和有效的本地时间。'
    Object.assign(v,readGame(e),{name,place,start:start.toISOString(),minutes:+e.minutes.value,format:field(e,'format'),rules:field(e,'rules'),status:e.state.value})
   }
   const changed=old&&!incoming&&(['start','minutes','place','rules','name','format'].some(k=>m[k]!==v[k])||
    (v.status==='cancel')!==(m.status==='cancel')||m.friend!==e.friend.value||m.rival!==field(e,'rival'))
   const player=find('friends',e.friend.value)
   Object.assign(v,{id:m.id||id(),friend:e.friend.value,rival:field(e,'rival')||player?.name||'',note:field(e,'note'),
    team:readTeam(e)?.name||'',campaign:e.campaign.value,host:m.host||'',rev:(m.rev||1)+Number(!!changed),reply:changed?'':m.reply||''})
   if(changed){delete v.replyAt;delete v.replyBy;if(v.status!=='cancel')v.status='pending'}
   return put('meets',v,changed?'约定已变更，请重新分享邀请。':'已保存约战。',path('events',v.game,v.id))
  })
  const e=d.querySelector('form').elements
  function sync(){
   const version=incoming?m:readGame(e)
   e.team.innerHTML=chooseTeam({...version,team:m.team})
   e.campaign.innerHTML=option('','独立对战',m.campaign)+db().campaigns.filter(c=>api.same(c,version)&&
     (c.status!=='closed'||c.id===m.campaign)).map(c=>option(c.id,c.name,m.campaign)).join('')
   if(!incoming){
    e.edition.closest('label').hidden=version.game!=='40k'
    if(!old&&!campaign)e.minutes.value=version.game==='kt'?'90':'180'
   }
  }
  if(!incoming){
   const conflicts=()=>{
    const start=new Date(e.start.value)
    const list=db().meets.filter(x=>api.overlap(x,{id:m.id,start,minutes:+e.minutes.value,status:e.state.value}))
    d.querySelector('[data-clash]').textContent=list.length?'时间重叠 · '+list.map(x=>x.name).join('、'):''
   }
   e.start.oninput=e.minutes.oninput=e.state.onchange=conflicts
   e.game.onchange=e.edition.onchange=()=>{sync();conflicts()}
   conflicts()
  }
  e.friend.onchange=()=>{
   const f=find('friends',e.friend.value)
   if(f){e.rival.value=f.name;if(!incoming&&!e.place.value)e.place.value=f.area}
  }
  e.campaign.onchange=()=>{
   const c=find('campaigns',e.campaign.value),f=c&&find('forces',c.force)
   if(f)e.team.innerHTML=chooseTeam(f)
  }
  sync()
 }
 function events(){
  const ref=route(),m=find('meets',ref)
  if(m){
   const b=match(m),f=friendOf(m),c=find('campaigns',m.campaign),t=api.teamOf(m,teams)
   const can=!['cancel','no'].includes(m.status),conflicts=db().meets.filter(v=>api.overlap(v,m))
   const invite=()=>outgoing(m.host?'rsvp':'invite',m)
   const launch=b?act(path('battles',b.game,'view-'+b.battleId),b.done?'打开战报':'继续对战','solid6'):
    can?act(path('battles',m.game,'event-'+m.id),'开始对战','solid6'):''
   head(m.name,locationName(m),act(path('events',m.game),'全部约战')+launch+
    (m.host&&m.status!=='cancel'?button('reply','答复邀请'):'')+
    (!m.host||['yes','no'].includes(m.status)?button('invite',m.host?'分享回执':m.status==='cancel'?'分享取消通知':'分享邀请'):'')+
    button('ics','保存到日历'),m.game)
   body.innerHTML=`<article class="sc-sheet"><small>${esc(api.response[m.status])}　·　邀请版本 ${m.rev}</small>
    <h2>${esc(cards.period(m))}</h2>${prose(m.place)}
    ${conflicts.length?`<p class="warn6">与 ${esc(conflicts.map(v=>v.name).join('、'))} 时间重叠。</p>`:''}
    ${tip('对手 · '+(m.rival||f?.name||'等待回执'))}${m.reply?prose((m.host?'我的回执 · ':'对方回执 · ')+m.reply):''}
    ${prose(m.rules)}${m.note?tip('私有备忘 · '+m.note):''}
    ${m.team&&!t?tip('原军表已移除、改名或存在重名。开局前请重新选择。'):''}
    ${row(can?act(path('checks',m.game,m.id),'双方核对'):'',t?act(path('planning',t.game,t.i),'备战 · '+t.name):'',c?act(path('campaigns',c.game,c.id),c.name):'',
     !b?button('edit','编辑约战'):'',!m.host&&can&&!b?button('cancel','取消约战'):'',!b?button('drop','移除记录'):'')}
    ${!m.host?tip('手动确认或导入对方的回执。改期和取消后，请重新分享最新邀请。'):''}</article>${row(io())}`
   on('ics',()=>files.download(new Blob([cards.calendar(m)],{type:'text/calendar;charset=utf-8'}),'约战-'+m.id+'.ics'))
   on('edit',()=>eventForm(m))
   on('invite',invite)
   on('reply',()=>form('回复邀请',menu('answer','是否参加',option('yes','确认赴约',m.status)+option('no','这次无法参加',m.status))+
    area('reply','回执留言',m.reply,500),'保存答复',e=>put('meets',{...m,status:e.answer.value,reply:field(e,'reply')},'答复已保存，点击「分享回执」发给对方。')))
   on('cancel',()=>form('取消约战',prose('确认取消「'+m.name+'」？请将取消通知发给对方。'),'确认取消',()=>
    put('meets',{...m,status:'cancel',rev:m.rev+1,reply:''},'已取消，请分享取消通知。')))
   on('drop',()=>remove('meets',m,path('events',m.game),'','此操作不会通知对方。'))
   return
  }
  head('约战日程','按本地时间安排对战，确认后可带军表开局。',button('new','安排约战',true)+io())
  on('new',()=>eventForm())
  search('对手、地点、赛制或任务',(box,has)=>{
   const rows=db().meets.filter(x=>filter(x)&&has(x.name,x.place,x.rival,x.rules,x.format,friendOf(x)?.name)).sort((a,b)=>a.start.localeCompare(b.start))
   const upcoming=x=>cards.end(x)>Date.now()&&!['no','cancel'].includes(x.status)&&!match(x)
   const tile=x=>`<a class="sc-date g-${x.game}" href="${path('events',x.game,x.id)}"><i class="mark" aria-hidden="true"></i><div>
    <small>${esc(cards.period(x))}</small><h3>${esc(x.name)}</h3>${esc([locationName(x),x.place,x.rival].filter(Boolean).join(' · '))}</div>
    <b>${match(x)?match(x).done?'已对战':'计分中':api.response[x.status]}</b></a>`
   const next=rows.filter(upcoming),past=rows.filter(x=>!upcoming(x)).reverse()
   box.innerHTML=(next.map(tile).join('')||blank('暂无即将开始的约战',tip('安排一场对战或导入好友发来的邀请文件。')))+
    (past.length?'<h2>其他与往期约战</h2>'+past.map(tile).join(''):'')
  })
  const c=ref.startsWith('campaign-')&&find('campaigns',ref.slice(9))
  const t=ref.startsWith('list-')&&teams.find(t=>t.game===chosen&&String(t.i)===ref.slice(5))
  if(c&&c.game===chosen&&c.status!=='closed'||t)eventForm(null,null,c,t)
 }
 function friends(){
  head('我的好友',profile()?'当前昵称 · '+profile().name:'先做一张名片，或手动添加一起打过的对手。',
   button('add','添加好友',true)+button('self','我的名片')+button('send-card','分享名片')+io())
  on('self',()=>personForm(profile(),true));on('send-card',()=>outgoing('friend'))
  on('add',()=>personForm())
  search('昵称、地点、常玩游戏或备注',(box,has)=>{
   const list=db().friends.filter(x=>(!chosen||x.games.includes(chosen))&&has(x.name,x.area,x.note,x.contact,...x.games.map(gname)))
   box.innerHTML=deck(list.map(x=>{
    const events=db().meets.filter(m=>m.friend===x.id)
    const played=data.battles.filter(b=>b.done&&(b.friendId===x.id||events.some(m=>b.meetId===m.id)))
    const wins=played.filter(b=>api.outcome(b)==='win').length
    return `<article class="sc-sheet"><h2>${esc(x.name)}</h2>${tip(x.games.map(gname).join('、')||'未选择常玩游戏')}
     ${prose([x.contact,x.area,x.note].filter(Boolean).join('\n'))}${tip('交手 '+played.length+' 场 · 我方 '+wins+' 胜')}
     ${events.length?`<details><summary>约战记录 · ${events.length}</summary>${row(...events.map(m=>act(path('events',m.game,m.id),m.name)))}</details>`:''}
     ${row(button('play-'+x.id,'约战',true),button('edit-'+x.id,'编辑'),button('drop-'+x.id,'移除'))}</article>`
   }),'可以手动登记玩家，也可以导入好友名片。仅从关联的对战计算交手记录。')
   for(const x of list){
    on('play-'+x.id,()=>eventForm(null,x))
    on('edit-'+x.id,()=>personForm(x))
    on('drop-'+x.id,()=>remove('friends',x,null,db().meets.some(m=>m.friend===x.id)?'请先解除与约战的关联。':''))
   }
  })
 }
 function share(seed={}){
  const parent=find('posts',seed.parent),kind=parent?'reply':seed.kind||'message'
  const html=input('author','分享昵称',profile()?.name||'',80,'required')+gameField(parent?.game||seed.game||chosen||GAMES[0].k,!!parent||!!seed.game)+
   input('label','标题',parent?'回复 · '+parent.name.slice(0,150):seed.name,160,'required')+
   area('body','可分享的正文',seed.body||'',30000,6)+
   (seed.image?check('attach','使用当前作品照片',true):parent?'':'<label>可选配图<input type="file" name="extra" accept="image/jpeg,image/png,image/webp"></label>')+
   tip('这里的内容会存入本机分享墙。请先检查私人信息，保存后再选择分享方式。')
  const d=form(parent?'写评论':'准备分享 · '+api.publicTypes[kind],html,'保存到分享墙',async e=>{
   const author=field(e,'author'),name=field(e,'label'),body=field(e,'body')
   if(!author||!name)return '请填写昵称和标题。'
   const game=e.game.value
   const file=e.extra?.files[0],image=file?await files.storeFile(file,true):e.attach?.checked?seed.image:null
   if(!d.open)return '已取消'
   if(!body&&!image)return '请写正文或添加一张照片。'
   const me={...profile()||{id:id(),contact:'',games:[]},name:author}
   const post={id:id(),by:me.id,author,name,game,kind,body,at:new Date().toISOString(),image,star:false,mine:true,parent:parent?.id||''}
   return update(d=>{d.profile=me;d.posts.unshift(post)},'已存到本机分享墙。',path('community',game,parent?.id||post.id))
  })
 }
 async function sendPost(p){
  try{
   const image=p.image?await cards.encode(await cards.resize(await files.attachment(p.image.hash))):null
   outgoing('post',{...p,image},p.id,p.at)
  }catch(e){say('分享准备失败。'+e.message)}
 }
 function compose(){
  const reports=data.battles.filter(b=>b.done&&filter(b))
  const lists=teams.filter(filter)
  const opts=option('','自由投稿','')+db().works.filter(filter).map(w=>option('work-'+w.id,'作品 · '+w.name)).join('')+
   reports.map((b,i)=>option('report-'+i,'战报 · '+b.date+' '+b.name+' 对阵 '+b.opponent)).join('')+
   lists.map((t,i)=>option('list-'+i,'军表 · '+edition(t.game,api.edition(t))+' · '+t.name)).join('')+
   db().notes.filter(filter).map(n=>option('tale-'+n.id,'故事 · '+n.name)).join('')
  form('选择内容',menu('source','从已有记录带入',opts)+tip('战报只带入比分、任务和胜负。军表文字可能含备注，请在下一步修改后再保存。'),'继续',e=>{
   const [kind]=e.source.value.split('-'),k=e.source.value.slice(kind.length+1)
   if(kind==='work'){
    const w=find('works',k)
    share({game:w.game,name:w.name,body:w.story,image:w.photos[0],kind})
   }else if(kind==='tale'){
    const n=find('notes',k)
    share({game:n.game,name:n.name,body:n.story,kind})
   }else if(kind==='report')shareReport(reports[+k])
   else if(kind==='list')shareList(lists[+k])
   else share()
   return true
  })
 }
 function shareList(t){
  share({game:t.game,kind:'list',name:t.name,body:[edition(t.game,api.edition(t)),t.text].join('\n')})
 }
 function shareReport(b){
  const r=api.record(b)
  share({game:b.game,kind:'report',name:(r.mission||gname(b.game)+' 战报').slice(0,160),body:[edition(b.game,api.edition(b)),api.points(r),
   ...b.rounds.map((_,i)=>'第 '+(i+1)+' '+operations.turnWord(b)+'　'+operations.points(b,i).join(' － '))].join('\n')})
 }
 function circle(){
  const ref=route(),d=db(),active=d.posts.find(p=>p.id===ref&&!p.parent)
  if(active){
   head(active.name,[gname(active.game),api.publicTypes[active.kind]].join(' · '),
    act(path('community',active.game),'返回分享墙')+button('star',active.star?'取消星标':'星标')+button('comment','写评论')+io(),active.game)
   const replies=d.posts.filter(p=>p.parent===active.id).sort((a,b)=>a.at.localeCompare(b.at))
   const article=p=>`<article class="sc-sheet sc-article"><h3>${esc(p.author)}${p.mine?' · 我':''}</h3>
    <small>${esc(new Date(p.at).toLocaleString('zh-CN'))}</small>${photo(p.image,p.name,'sc-post-photo')}${prose(p.body)}
    ${row(p.mine?button('share-'+p.id,p.parent?'分享评论':'分享这条内容',true):'',button('drop-'+p.id,'移除'))}</article>`
   body.innerHTML=article(active)+`<h2>评论　${replies.length}</h2>`+replies.map(article).join('')+
    tip('要在其他设备看到评论，先收录原分享，再导入评论卡。')
   on('star',()=>put('posts',{...active,star:!active.star},active.star?'已取消星标':'已星标'))
   on('comment',()=>share({parent:active.id}))
   for(const p of [active,...replies]){
    on('share-'+p.id,()=>sendPost(p))
    on('drop-'+p.id,()=>remove('posts',p,p.parent?null:path('community',p.game),
     !p.parent&&replies.length?'先移除本条分享下的评论，避免它们失去原文。':'','已导出的卡片不受影响。'))
   }
   return
  }
  head('分享墙','在本机整理作品、战报和故事。与好友交换分享卡，或从共同文件夹选取。',button('compose','新建分享',true)+io())
  on('compose',compose)
  let mode=''
  search('作者、作品、军表或正文',(box,has)=>{
   const posters=d.posts.filter(x=>!x.parent&&filter(x)&&has(x.name,x.author,x.body)&&
    (!mode||mode==='mine'&&x.mine||mode==='received'&&!x.mine||mode==='star'&&x.star))
   box.innerHTML=menu('category','来源',option('','全部内容',mode)+option('mine','我的分享',mode)+option('received','好友来稿',mode)+option('star','我的星标',mode))+
    deck(posters.map(p=>`<a class="sc-work" href="${path('community',p.game,p.id)}">${photo(p.image,p.name)}
     <div><small>${esc(gname(p.game)+'　'+api.publicTypes[p.kind])}　${p.star?'已星标':''}</small>
     <h2>${esc(p.name)}</h2>${p.image?'':`<p>${esc(p.body.slice(0,150))}</p>`}
     <b>${esc(p.author)}</b>　${d.posts.filter(x=>x.parent===p.id).length} 条评论</div></a>`),
     '没有匹配的内容。新建一条分享或导入好友发来的卡片。')
   el('[name=category]').onchange=e=>{mode=e.target.value;el('[name=query]').oninput()}
  })
  const b=ref.startsWith('report-')&&data.battles.find(b=>b.battleId===ref.slice(7)&&b.done&&filter(b))
  const t=ref.startsWith('list-')&&teams.find(t=>filter(t)&&String(t.i)===ref.slice(5))
  if(b)shareReport(b)
  if(t)shareList(t)
 }
 function show(node){
  body=node
  if(page==='checks')showCheck(ctx,node,io,outgoing)
  else ({events,friends,community:circle})[page]()
  on('open',openFile);on('inbox',inbox)
 }
 return {show,share,close:()=>{folder=null}}
}
