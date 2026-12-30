// A player confirms a public sheet, never the battle object. Points on either
// device still come from that device's mission engine and original battle log.
const matchCheck=(()=>{
 const a=chronicleData
 const bySide=['现场决定','我方先手','对手先手']
 const parts={book:'规则版本与勘误',mission:'约定任务',scale:'规模与赛制',first:'首轮先手',terrain:'地形与部署',rules:'规则与例外',played:'实战任务',pack:'任务包与部署'}
 const rev=v=>Number.isSafeInteger(v)&&v>0&&v<=9999999
 const validSlip=v=>v&&a.name(v.book,200)&&a.name(v.mission,500)&&a.str(v.scale,200)&&[0,1,2].includes(v.first)&&[0,1,2].includes(v.started)&&a.str(v.terrain,800)&&a.str(v.rules,1500)&&
  a.str(v.played,500)&&a.str(v.pack,1200)&&['','win','loss','draw'].includes(v.result)&&typeof v.manual==='boolean'&&
  Array.isArray(v.rows)&&v.rows.length<=500&&!!v.rows.length===!!v.result&&(!v.manual||!!v.result)&&v.rows.every(r=>r&&a.str(r.call,360)&&
   Array.isArray(r.pts)&&r.pts.length===2&&r.pts.every(n=>Number.isSafeInteger(n)&&Math.abs(n)<1e11))
 const valid=v=>a.version(v)&&a.id(v.id)&&a.name(v.name)&&Number.isSafeInteger(v.invite)&&v.invite>=0&&v.invite<=999999&&
  (!v.own||rev(v.own.rev)&&validSlip(v.own.slip))&&(!v.witness||v.own&&a.name(v.witness,80))&&
  (!v.peer||rev(v.peer.rev)&&a.id(v.peer.by)&&a.name(v.peer.name,80)&&a.id(v.peer.key)&&validSlip(v.peer.slip))
 const validItem=x=>x&&a.version(x)&&a.id(x.id)&&rev(x.rev)&&Number.isSafeInteger(x.invite)&&x.invite>=0&&x.invite<=999999&&
  (x.to===''||a.id(x.to))&&validSlip(x.slip)
 function publicItem(x){
  const {id,rev,invite,to,game,edition,slip:s}=x
  const {book,mission,scale,first,started,terrain,rules,pack,played,result,manual}=s
  return {id,rev,invite,to,game,edition,slip:{book,mission,scale,first,started,terrain,rules,pack,played,result,manual,
   rows:s.rows.map(r=>({pts:[...r.pts],call:r.call}))}}
 }
 function opposite(s){
  return {...s,first:s.first?3-s.first:0,started:s.started?3-s.started:0,result:({win:'loss',loss:'win'})[s.result]??s.result,
   rows:s.rows.map(r=>({...r,pts:[r.pts[1],r.pts[0]]}))}
 }
 function mission(b){
  if(!b)return ''
  if(b.ops)return b.ops.title+' · '+b.ops.id
  const o=b.ops40,p=livePack40(b)
  if(!o)return ''
  if(!p)return o.id
  const names=[p.title,p.id,p.deployments?.[o.deployment]?.n,p.twists?.[o.twist]?.n]
  if(o.edition===10)names.push(formats10[o.kind],p.pool[o.pool]?.code,p.primary[o.shared]?.n)
  else if(p.twists?.[o.twist]?.effect==='mirror')names.push(p.primary[o.shared]?.[o.shared]?.n)
  else{
   if(o.deployment>=0)names.push(o.split?'双中心点':'单中心点')
   const [x,y]=o.stances
   names.push(...[p.primary[x]?.[y]?.n,p.primary[y]?.[x]?.n].filter(Boolean).sort())
  }
  return names.filter(Boolean).join(' · ')
 }
 function sheet(b,m,old){
  const s=old||{},missionName=s.mission??(b?.mission||m?.name||mission(b)||'')
  const first=s.first??0,starter=b?.rounds[0].table?.starter
  const version=m?.edition??a.edition(b)
  const book=s.book||(version?'第 '+version+' 版':kitGame(m?.game||b.game).edition)
  return {book,mission:missionName,scale:s.scale??m?.format??'',first,started:first&&starter!=null&&first!==starter+1?starter+1:0,
   terrain:s.terrain??'',rules:s.rules??m?.rules??'',played:b?.mission===missionName?'':b?.mission||'',pack:mission(b),
   result:b?.done?a.outcome(b):'',manual:!!(b?.done&&b.override),
   rows:b?.done?b.rounds.map((_,i)=>({pts:operations.points(b,i),call:s.rows?.[i]?.call||''})):[]}
 }
 const total=s=>[0,1].map(i=>s.rows.reduce((n,r)=>n+r.pts[i],0))
 const tally=p=>p.join(' － ')
 const verdict=s=>s.result?tally(total(s))+' · '+(s.manual?'手动判定 · ':'')+a.result[s.result]:'未结算'
 function compare(l,r){
  const lines=[]
  const add=(label,x,y)=>lines.push({label,x,y,diff:!!r&&x!==y})
  for(const [k,label] of Object.entries(parts)){
   const text=s=>!s?'':k==='first'?bySide[s.first]+(s.started?' · 计分台为'+bySide[s.started]:''):s[k]
   if(k==='played'||k==='pack'){if(!l[k]&&!r?.[k])continue}
   add(label,text(l),text(r))
  }
  for(let i=0;i<Math.max(l.rows.length,r?.rows.length||0);i++){
   const item=s=>s?.rows[i],label='第 '+(i+1)+' 轮'
   const score=s=>item(s)?tally(item(s).pts):'未记录'
   add(label,score(l),r?score(r):'')
   if(item(l)?.call||item(r)?.call)add(label+'判例',item(l)?.call||'',item(r)?.call||'')
  }
  if(l.result||r?.result)add('合计与胜负',verdict(l),r?verdict(r):'')
  return lines
 }
 function describe(v){
  const s=v.slip
  return [kitGame(v.game).n+(v.edition?' · 第 '+v.edition+' 版':''),v.invite?'邀请版本 '+v.invite:'独立对战',
   '确认单第 '+v.rev+' 版 · 以发送方为我方',...compare(s).filter(r=>r.x).map(r=>r.label+'　'+r.x)].join('\n')
 }
 function sources(data){
  const d=data.chronicle||a.empty()
  const one=(m,b)=>{
   const id=m?.id||b.battleId,game=m?.game||b.game,edition=m?.edition??a.edition(b)
   const invite=m?.rev||0
   const saved=d.checks?.find(v=>v.id===id)
   const current=saved&&saved.invite===invite&&a.same(saved,{game,edition})
   const name=m?.name||b.date+' · '+b.name+' 对阵 '+b.opponent
   const v=current?saved:{id,name:name.slice(0,160),game,edition,invite}
   const own=v.own?.slip,s=sheet(b,m,own),peer=v.peer?.slip
   const stale=!!own&&compare(s,own).some(l=>l.diff)
   const lines=compare(s,peer),diffs=lines.filter(l=>l.diff)
   const status=stale?'记录已变，请重核':!own?'待我方确认':!peer?(v.witness?'当面已核对':'待对方确认'):diffs.length?'有 '+diffs.length+' 处差异':'双方一致'
   return {id,game,edition,invite,name,m,b,v,s,stale,lines,diffs,status}
  }
  const all=d.meets.filter(m=>!['cancel','no'].includes(m.status)).map(m=>one(m,data.battles.find(b=>b.meetId===m.id&&a.compatible(m,b))))
  for(const b of data.battles)if(b.battleId&&!b.meetId)all.push(one(null,b))
  return all
 }
 function targets(data,c){
  const d=data.chronicle||a.empty(),x=c.item,by=c.from.id
  if(by===d.profile?.id)throw Error('这是自己的确认单。')
  const all=sources(data),prior=all.find(t=>t.v.peer?.by===by&&t.v.peer.key===x.id)
  const key=x.invite?x.id:x.to||prior?.id
  const boundTo=t=>t.m?.host||t.m?.replyBy||d.friends.find(f=>f.id===(t.m?.friend||t.b?.friendId))?.by
  const pool=all.filter(t=>key?t.id===key:!t.invite&&!t.v.peer&&a.same(t,x)&&(!boundTo(t)||boundTo(t)===by))
  if(!pool.length)throw Error(x.invite?'找不到对应约战，请先导入最新邀请，或检查是否已取消。':'请先建立同游戏、同版次的独立对战。')
  if(!key)return pool
  const t=pool[0],p=t.v.peer
  if(!a.same(t,x)||x.invite!==t.invite||x.to&&x.to!==key||prior&&prior.id!==key)throw Error('约战版本、游戏或确认单编号不符，请核对最新记录。')
  const bound=boundTo(t)
  if(bound&&bound!==by||p&&(p.by!==by||x.id!==p.key))throw Error('来自另一位玩家或另一场对战。')
  if(p&&p.rev>=x.rev)throw Error('已收到该确认单或已有更新版本。')
  return [t]
 }
 return {valid,validItem,publicItem,opposite,bySide,compare,sources,targets,describe,mission,sheet}
})()

function showCheck(ctx,body,io,outgoing){
 const {data,ref,chosen,filter,head,path,button,tip,row,search,deck,edition,form,input,area,menu,option,field,check,on,put,blank}=ctx
 const a=matchCheck,all=a.sources(data),t=all.find(s=>filter(s)&&s.id===ref())
 if(!t){
  head('双方核对','从约战或对战进入。双方可当面核对，也可以各自记录后交换确认单。',io())
  search('对手、约战或任务',(box,has)=>{
   const list=all.filter(v=>filter(v)&&has(v.name,v.m?.rival,v.b?.opponent,v.s.mission))
   box.innerHTML=deck(list.map(x=>`<a class="sc-reading" href="${path('checks',x.game,x.id)}"><div>
    <small>${esc(edition(x.game,x.edition))} · ${x.b?.done?'赛后':x.b?'进行中':'赛前'}</small><h3>${esc(x.name)}</h3>
    <b>${esc(x.status)}</b></div></a>`),'没有匹配记录。先安排约战，或从已有战报点击「双方核对」。')+
    row(act(path('events',chosen),'约战日程'),act('#battles','对战记录'))
  })
  return
 }
 const {id,m,b,v,s,lines,diffs,stale,status}=t,peer=v.peer
 const launch=b?act(path('battles',b.game,'view-'+b.battleId),b.done?'返回战报':'继续计分'):
  act(path('battles',m.game,'event-'+m.id),'开始对战')
 head(t.name,edition(t.game,t.edition)+' · '+(b?.done?'赛后结算':b?'进行中':'赛前约定'),launch+
  (m?act(path('events',m.game,m.id),'查看约战'):'')+act(path('checks',t.game),'全部核对单'),t.game)
 const starter=b?.rounds[0].table?.starter
 body.innerHTML=`<section class="sc-sheet mc-sheet">
  <div class="sc-totals"><h2>${esc(status)}</h2><small>${v.own?'我方第 '+v.own.rev+' 版':'尚未签认'}${peer?' · 对方第 '+peer.rev+' 版':''}</small></div>
  ${tip(peer?'来自 '+peer.name+'。双方比分已统一为我方在左、对手在右。':v.witness?'当面核对人 · '+v.witness:'请核对任务、部署和先手，赛后再确认每轮分数与判例。')}
  ${s.first&&starter!=null&&s.first!==starter+1?'<p class="warn6">计分台首轮先手与约定不一致，请回到记录核实。</p>':''}
  ${diffs.length?'<p class="warn6" role="status">待核对 · '+diffs.map(l=>l.label).join('、')+'</p>':''}
  ${row(button('consent',v.own?'重新核对':'填写并确认',true),v.own&&!stale?button('export-check','分享确认单'):'',button('open','导入对方确认单'))}
  <div class="mc-grid"><b>核对项目</b><b>我的记录</b><b>对方记录</b></div>
  ${lines.map(l=>`<div class="mc-grid ${l.diff?'mc-diff':''}"><strong>${l.label}${l.diff?' · 差异':''}</strong><span>${esc(l.x||'—')}</span><span>${esc(l.y||'—')}</span></div>`).join('')}
  ${tip('核对不会覆盖战报。需要改分时请回到战报恢复编辑。最后一轮包含游戏结算奖励。只有双方各自确认且各项吻合，才显示双方一致。')}
  ${stale?'<details><summary>查看上一次确认的原件</summary>'+ctx.prose(a.describe({...v,...v.own}))+'</details>':''}
  ${row(button('inbox','共享文件夹'))}</section>`
 on('export-check',()=>outgoing('check',{id,game:t.game,edition:t.edition,invite:t.invite,to:peer?.key||'',...v.own}))
 on('consent',()=>{
  const fields=x=>input('book','规则版本与勘误',x.book,200,'required')+input('mission','约定任务',x.mission,500,'required')+input('scale','规模与赛制',x.scale,200)+
   menu('first','首轮先手',a.bySide.map((text,i)=>option(i,text,x.first)).join(''))+
   area('terrain','地形与部署',x.terrain,800,2)+area('rules','规则、计分和例外',x.rules,1500,3)
  const rounds=s.rows.map((r,i)=>input('call'+i,'第 '+(i+1)+' 轮　'+r.pts.join(' − ')+' · 争议判定（可空）',r.call,360)).join('')
  const d=form('核对约定与比分',tip('以上桌双方所见为准。约定、实战任务、判例和结算分数可随确认单分享。私人笔记、抽牌与秘密选择不会带入。')+
   (peer?row(button('fill-peer','带入对方约定')):'')+'<div data-contract>'+fields(s)+'</div>'+
   tip([s.played,s.pack].filter(Boolean).join(' · '))+rounds+
   (!peer?input('witness','当面核对人（同屏确认时填写，仅本机保存）','',80):'')+
   check('sign','我已核对上面的内容和本场记录'),'确认并保存',e=>{
    if(!e.sign.checked||!field(e,'book')||!field(e,'mission'))return '请核对版本、任务并勾选确认。'
    const slip={...s,first:+e.first.value}
    for(const k of ['book','mission','scale','terrain','rules'])slip[k]=field(e,k)
    slip.rows=s.rows.map((r,i)=>({...r,call:field(e,'call'+i)}))
    const own={slip:a.sheet(b,m,slip),rev:(v.own?.rev||0)+1}
    return put('checks',{...v,own,witness:peer?'':field(e,'witness')},'已确认，比分与原战报均未改动。')
   })
  if(peer)d.querySelector('[data-sc=fill-peer]').onclick=()=>{
   d.querySelector('[data-contract]').innerHTML=fields(peer.slip)
   d.querySelector('[name=sign]').checked=false
  }
 })
}
