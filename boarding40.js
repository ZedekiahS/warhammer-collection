// A Boarding Patrol has one mustering table, not the points-game detachment pool.
// Namespace the saved key: some names also occur in regular games.
const patrol=a=>!!A.patrol&&a?.size===A.patrol.k
const patrolDets=f=>f?.dets?.filter(d=>d.ba)||[]
const patrolKey=d=>'ba:'+d.en
const patrolDet=a=>patrolDets(facs.get(a.fac)).find(d=>a.dets.includes(patrolKey(d)))
const patrolRules=a=>patrolDet(a)?.ba
const patrolAllowed=(a,u)=>patrolRules(a)?.sizes[u.k]||[]
const musterSizes=()=>A.patrol?[A.patrol,...A.sizes]:A.sizes
const rosterSizes=u=>u.boardingSizes?[...u.buy.s,...u.boardingSizes]:u.buy.s
const patrolSizes=(a,u)=>rosterSizes(u).filter(x=>patrolAllowed(a,u).includes(x[0]))
const patrolSplit=(a,r)=>patrolRules(a)?.split[r.u]?.[r.s]
const isCharacter40=r=>has(units.get(r.u),'C')
const patrolChief=(a,u)=>(!has(u,'N')||patrolRules(a)?.losePack?.includes(u.k))&&(has(u,'C')||!a.rows.some(isCharacter40))
const patrolFirst=(r,s)=>{
 const xs=bodies40(r)
 if(s.platform)xs.sort((a,b)=>+(b.type===s.platform)-+(a.type===s.platform))
 return r.first||xs.slice(0,s.first).map(b=>b.id)
}
function patrolEnh(a){
 const d=patrolDet(a)
 if(!d||d.ba.noEnh)return []
 return [...d.ba.e,...A.patrol.common.map(([n,en])=>[n,en,0,0,d.ba.bearers])].map(e=>({e,d}))
}
function patrolRead(r){
 const out={}
 if(Array.isArray(r.first))out.first=[...new Set(r.first.slice(0,64).map(id=>int(id,1,999999)))]
 if(r.secondToken)out.secondToken=true
 if(r.gun)out.gun=String(r.gun).slice(0,200)
 if(r.chief)out.chief=int(r.chief,1,999999)
 return out
}
function patrolEdit(a,r,d,el){
 if(d.set==='s'||d.set==='mix'){delete r.first;delete r.chief;delete r.secondToken}
 if(d.set==='e')delete r.gun
 if(d.set==='gun')r.gun=el.value
 if(d.set==='chief')r.chief=+el.value
 if(d.set==='token')r.secondToken=el.value==='2'
 if(d.set==='squad'){
  const first=patrolFirst(r,patrolSplit(a,r))
  r.first=el.checked?[...first,+el.value]:first.filter(i=>i!==+el.value)
 }
}
function patrolGroupMax(a,g){
 return g.max*(g.per?a.rows.filter(r=>g.per.includes(r.u)).length:1)
}
const patrolLimit=(a,g)=>g.distinct?1:patrolGroupMax(a,g)
function patrolGroupTitle(g,i){
 const us=g.keys.map(k=>units.get(k)),labels=[...new Set(us.map(u=>u.r))]
 return '编组 '+(i+1)+' · '+(us.length===1?us[0].n:labels.length===1?labels[0]:'可选单位')
}
function patrolGroupNote(g){
 const names=ks=>ks.map(k=>units.get(k).n).join('、')
 return [g.per?'每支'+names(g.per)+'提供下列各一支的名额':'',g.need?'需先编入'+names(g.need):'',g.others===0?'不能有其他角色':g.others===1?'需恰好另有一个角色单位':'',g.distinct?'同一单位卡不可重复':''].filter(Boolean).join('。')
}
function patrolChecks(a,quick=false){
 const p=patrolRules(a),rows=a.rows,w=[],chars=rows.filter(isCharacter40)
 const on=(r,t)=>w.push(quick?t:spot('open:'+r.id,t))
 const conf=t=>w.push(quick?t:spot('conf:det',t))
 if(!p||a.dets.length!==1){conf('请为跳帮巡逻队选择一个本派系的跳帮分队。');return w}
 const of=ks=>rows.filter(r=>ks.includes(r.u)),count=ks=>of(ks).length,names=ks=>ks.map(k=>units.get(k).n).join('、')
 if(!rows.length)conf('请添加单位，或使用自动建军。')
 for(const r of rows){
  const u=units.get(r.u),ss=p.sizes[r.u]
  if(p.alias?.[r.u])on(r,u.n+' 对应征召表旧名 '+p.alias[r.u]+'，请与对手确认对应关系。')
  if(!ss){
   const rejected=p.review?.find(x=>x.reject===r.u||x.condition?.keys?.includes(r.u))
   on(r,u.n+' 不能加入当前分队。'+patrolCondition(rejected?.condition)+(rejected?.note||''))
   continue
  }
  if(!ss.includes(r.s))on(r,u.n+' 允许的起始人数为 '+patrolSizes(a,u).map(s=>s[2]).join(' 或 ')+'。')
  if(p.escort?.[r.u]&&!count(p.escort[r.u]))on(r,u.n+' 需要可率领的单位「'+names(p.escort[r.u])+'」。')
  if(has(u,'E')&&rows.some(x=>r!==x&&units.get(x.u).en===u.en))on(r,'史诗英雄「'+u.n+'」只能编入一次。')
  if(p.protect?.includes(r.u)&&!count(p.hosts))on(r,u.n+' 必须加入一支指挥小队。')
 }
 for(const [i,g] of p.groups.entries()){
  const cur=of(g.keys),max=patrolGroupMax(a,g)
  if(!cur.length)continue
  if(!g.each&&cur.length>max)on(cur.at(-1),patrolGroupTitle(g,i)+' 合计 '+cur.length+' 支，上限 '+max+' 支。')
  if(g.each||g.distinct)for(const id of new Set(cur.map(r=>r.u))){
   const n=count([id]),cap=patrolLimit(a,g)
   if(n>cap)on(cur.findLast(r=>r.u===id),units.get(id).n+' 共 '+n+' 支，上限 '+cap+' 支。'+(g.per?patrolGroupNote(g):''))
  }
  if(g.need&&!count(g.need)||g.others!=null&&chars.filter(r=>!g.keys.includes(r.u)).length!==g.others)on(cur[0],units.get(cur[0].u).n+' · '+patrolGroupNote(g))
 }
 for(const [left,right] of p.limits)if(count(left)>count(right))on(of(left).at(-1),names(left)+' 合计不可超过 '+names(right)+' 的数量，当前 '+count(left)+' / '+count(right)+'。')
 for(const [x,y,n] of p.rivals||[])if(rows.some(r=>has(units.get(r.u),x))&&rows.some(r=>has(units.get(r.u),y)))conf(n+' 部队不能同时编入。')
 for(const [xs,ys] of A.exclusive||[])if(count(xs)&&count(ys))on(of(ys)[0],which(a,of(xs)[0])+' 与 '+which(a,of(ys)[0])+' 不能同时编入。')
 const chapters=new Set([p.chapter,...rows.flatMap(r=>units.get(r.u).fk.filter(c=>A.chapters?.[c]))].filter(Boolean))
 if(chapters.size>1)conf('跳帮部队必须来自同一战团，当前有 '+[...chapters].map(c=>A.chapters?.[c]).join('、')+'。')
 for(const [c,ks,t] of A.ban||[])if(chapters.has(c)&&count(ks))on(of(ks)[0],t)
 const lords=rows.filter(r=>r.w),must=rows.filter(r=>has(units.get(r.u),'M'))
 if(rows.length&&lords.length!==1)on(lords[1]||rows.find(r=>patrolChief(a,units.get(r.u)))||rows[0],'跳帮行动须指定一位军阀。有角色时必须由角色担任。')
 for(const r of lords)if(!patrolChief(a,units.get(r.u)))on(r,which(a,r)+' 不能在当前编制下担任军阀。')
 for(const r of must)if(!r.w)on(r,which(a,r)+' 必须担任军阀。')
 if(quick)return w
 const pts=total(a)
 if(pts>limitOf(a))conf('跳帮巡逻队超出 '+(pts-limitOf(a))+' 分。')
 const picked=rows.filter(r=>r.e)
 if(picked.length>A.patrol.enh)on(picked.at(-1),'跳帮行动最多选择两项强化。')
 for(const r of rows){
  const u=units.get(r.u),warn=t=>on(r,which(a,r)+' · '+t)
  if(r.to||r.ride||r.character)warn('跳帮不使用常规附属、载具和分队角色设置，请清除旧设置。')
  if(r.e){
   if(!patrolEnh(a).some(({e})=>e[1]===r.e&&e[4].includes(r.u)))warn('当前模型不能使用所选的跳帮强化。')
   if(picked.some(x=>x!==r&&x.e===r.e))warn('同一项跳帮强化不能重复。')
   if(r.e==='Trademark Weapon'&&!patrolGuns(r).some(x=>x[1]===r.gun))warn('请指定持有者配备的非喷流远程武器。')
  }
  if(r.w&&r.chief&&!bodies40(r).some(b=>b.id===r.chief))warn('军阀模型已移除。')
  const s=patrolSplit(a,r)
  if(s){
   const first=patrolFirst(r,s),bs=bodies40(r)
   if(first.length!==s.first||first.some(id=>!bs.some(b=>b.id===id)))warn('第一队须分配 '+s.first+' 个当前模型。')
   if(s.platform&&bs.some(b=>b.type===s.platform&&!first.includes(b.id)))warn('武器平台或蛇鳞平台必须在六人队内。')
  }
  for(const t of plan40(r).issues)warn(t)
 }
 return [...new Set([...w,...gearWarnings(a)])]
}

// Try different first units, then fill under the same caps as manual lists.
// The result is a starting roster, not a promise to maximise the points spent.
function patrolDraft(a,required){
 const p=patrolRules(a)
 if(!p)return null
 const picks=Object.keys(p.sizes).filter(k=>!p.alias?.[k]).flatMap(k=>{
  const u=units.get(k)
  return patrolSizes(a,u).map(s=>({u,s:s[0],pts:s[3][0],hero:has(u,'C'),leg:u.leg}))
 }).sort((x,y)=>Number(!!x.leg)-Number(!!y.leg)||y.pts-x.pts)
 const available=picks.filter(x=>!x.leg)
 const anchor=required&&available.find(x=>x.u.k===required.u&&x.s===required.s)
 if(required&&!anchor)return null
 const troops=available.filter(x=>!x.hero)
 const starters=[...troops.filter(x=>has(x.u,'B')),...troops.filter(x=>!has(x.u,'B')),...available.filter(x=>x.hero)]
 let best=null,score=-1
 for(const seed of [...starters.slice(0,12),...available.filter(x=>x.hero).slice(0,8),null]){
  const next={...a,rows:[],next:1},order=seed?[seed,...available]:available
  if(anchor){
   for(let i=0;i<(required.copies||1);i++){
    const row=addRow(next,{...fresh(anchor.u,next),s:anchor.s,g:required.g||{}})
    row.w=i===0
   }
   if(total(next)>limitOf(a)||patrolChecks(next).length)return null
  }
  for(let pass=0;pass<7;pass++){
   const n=next.rows.length
   for(const x of order){
    if(next.rows.length>15||x.pts+total(next)>limitOf(a))continue
    const r=addRow(next,{...fresh(x.u,next),s:x.s})
    const chief=next.rows.find(v=>has(units.get(v.u),'M'))||next.rows.find(v=>patrolChief(next,units.get(v.u)))
    for(const v of next.rows)v.w=v===chief
    if(total(next)>limitOf(a)||patrolChecks(next,true).length||plan40(r).issues.length){
     next.rows.pop();next.next--
     const restore=next.rows.find(v=>has(units.get(v.u),'M'))||next.rows.find(v=>patrolChief(next,units.get(v.u)))
     for(const v of next.rows)v.w=v===restore
    }
   }
   if(next.rows.length===n||total(next)===limitOf(a))break
  }
  const value=total(next)-(troops.length&&next.rows.every(isCharacter40)?limitOf(a):0)
  if(value>score&&!patrolChecks(next).length){best=next;score=value}
  if(score===limitOf(a))break
 }
 return best
}
function patrolMeter(a){
 const sum=total(a),max=limitOf(a),n=a.rows.filter(r=>r.e).length
 return `<div class="meter6"><div><strong>${num(sum)}</strong> / ${max} 分</div><span class="${sum>max||n>2?'warn6':''}">跳帮行动　·　强化 ${n} / 2　·　${sum>max?'超出':'剩余'} ${Math.abs(max-sum)} 分</span><div class="track6"><i style="width:${Math.min(100,sum/max*100)}%"></i></div></div>`
}
function patrolBoard(a){
 const d=patrolDet(a),parts=[],p=d?.ba
 const invalid=a.rows.filter(r=>!p?.sizes[r.u])
 for(const [i,g] of (p?.groups||[]).entries()){
  const rows=a.rows.filter(r=>g.keys.includes(r.u)),cap=patrolGroupMax(a,g),max=patrolLimit(a,g)
  const entries=g.keys.map(k=>{
   const u=units.get(k),ss=patrolSizes(a,u)
   return offered(a,u,{max,sub:[ss.map(s=>s[2]).join('/')+' 人',...u.fk.filter(c=>A.chapters?.[c]).map(c=>A.chapters?.[c]),u.leg?G.legWord:'',p.alias?.[k]?'旧名待核对':'',u.en].filter(Boolean).join(' · ')})
  })
  parts.push({id:String(i),t:patrolGroupTitle(g,i),lim:g.each?'每种 ≤ '+cap:rows.length+' / '+cap,note:patrolGroupNote(g),bad:!g.each&&rows.length>cap||entries.some(x=>x.have>max),rows:rows.map(r=>armyRow(a,r)),units:entries})
 }
 if(invalid.length)parts.push({id:'?',t:'不在当前征召表中',bad:true,rows:invalid.map(r=>armyRow(a,r))})
 return [{id:'',t:d?.n||'请先选择跳帮分队',place:1,parts}]
}
function patrolPicker(a){
 const ds=patrolDets(facs.get(a.fac)),d=patrolDet(a)
 const pick=field('跳帮分队',`<select data-army="patrol">${opt('','请选择一个分队',d?'1':'')}${ds.map(t=>opt(patrolKey(t),t.n+' · '+t.en,a.dets[0])).join('')}</select>`)
 if(!d)return spotted('det',pick)
 const p=d.ba,link='f/'+a.fac+'/det/'+facs.get(a.fac).dets.indexOf(d)
 return spotted('det',pick+`<div class="tools6">${act('draft',a.rows.length?'另建自动军表':'自动建军','plus','solid6')}${jump(link,'分队规则','book')}</div>
 <p class="hint6">用初始装备和非传奇单位生成一份不超过 500 分的参考军表，自动指定军阀。${a.rows.length?'当前军表会保留。':''}</p>`+patrolTable(d))
}
function patrolChanges(c){
 if(!c||!Object.keys(c).length)return ''
 const notes=[c.secure?.length?c.secure.join('、')+' 可视作战线单位执行「控制阵地」。':'',c.noSecure?.length?c.noSecure.join('、')+' 不能执行「控制阵地」。':'',c.soloEntry?.length?c.soloEntry.join('、')+' 部署时各自独占一个入口区。':'',c.play].filter(Boolean)
 return `<details class="bundle6"><summary>跳帮部署与能力调整</summary>${notes.map(s=>`<p>${esc(s)}</p>`).join('')}${c.lost?.length?`<p class="hint6">以下单位在本分队中失去相应能力或关键词。若新版单位卡已移除该项，无需重复处理。</p>${c.lost.map(([who,xs])=>`<div><b>${esc(who)}</b>　${esc(xs.join('、'))}</div>`).join('')}`:''}</details>`
}
function patrolCondition(c){
 if(c?.kind==='strength')return '征召要求 '+c.need.join(' 或 ')+' 人，现行分表仅有 '+c.available.join('、')+' 人档。'
 if(c?.kind==='excluded')return '分队排除关键词 '+c.keyword+'。'
 if(c?.kind==='absent')return '本派系没有 '+c.need.join(' 或 ')+' 人的计分卡。'
 return ''
}
function patrolReview(d){
 const checked=d.ba.review
 if(!checked?.length)return ''
 const f=G.fac.find(t=>t.dets?.includes(d)),route='patrol:'+f.id+'/'+f.dets.indexOf(d)
 const eligible=r=>!!(r.unit||r.proxy)
 const ready=checked.filter(eligible).length
 const link=(url,label)=>`<a href="${esc(url)}" target="_blank" rel="noopener">${label} ↗</a>`
 const group=(yes,label,n)=>n?`<details class="bundle6 review40"><summary>${label} · ${n}</summary>
 ${yes?'<p class="hint6">按现行卡计分。选择配置后另建军表，现有军表会保留。</p>':''}
 ${checked.map((r,i)=>{
  if(eligible(r)!==yes)return ''
  const target=r.instead&&patrolDets(f).find(t=>t.en===r.instead)
  const actions=(r.options||[]).map((o,j)=>{
   const u=units.get(o.u||r.unit||r.alternative),s=rosterSizes(u).find(t=>t[0]===o.s)
   const label=r.proxy?'按'+u.n+'建军 · '+s[2]+' 人':target?'另建'+target.n+' · '+s[2]+' 人':o.copies?'改用 '+o.copies+' 支 '+s[2]+' 人队':'带 '+s[2]+' 人建军'
   return act(route+'/'+i+'/'+j,label+' · '+s[3][0]*(o.copies||1)+' 分','plus')
  }).join('')
  const summary=patrolCondition(r.condition)
  const title=r.unit?`<a href="#u/${esc(r.unit)}">${esc(units.get(r.unit).n)}</a> · ${r.shared?'共用名额':'可自动编入'}`:esc(r.title)+(r.proxy?' · 模型替代':'')
  return `<div class="match40"><b>${title}</b>
  <div class="hint6" lang="en">${esc(r.old)}</div>${summary?`<div class="hint6">${esc(summary)}</div>`:''}<p>${esc(r.note)}</p>
  <div class="hint6">${link(r.points,'官方分表')}${r.source?'　'+link(r.source,'核对依据'):''}</div>
  ${actions?`<div class="tools6">${actions}</div>`:''}</div>`
 }).join('')}</details>`:''
 return group(true,'旧名与现行卡 · 指定单位建军',ready)+group(false,'未开放的旧条目与原因',checked.length-ready)
}
function patrolTable(d){
 const p=d.ba,labels=xs=>xs.map(k=>units.get(k).n).join('、')
 const notes=[p.losePack?.length?labels(p.losePack)+' 在本分队失去小队长能力，可担任军阀并获得强化。':'',p.chapter?'仅限'+A.chapters[p.chapter]+'战团及通用单位。':'',...p.limits.map(([xs,ys])=>labels(xs)+' 合计不得多于 '+labels(ys)+'。'),...Object.entries(p.escort||{}).map(([k,v])=>units.get(k).n+' 需要 '+labels(v)+'。'),...(p.rivals||[]).map(v=>v[2]+'不能同编。'),p.protect?.length?'忠诚护卫必须随指挥小队行动。':'',p.noEnh?'此分队不能选择强化。':'',p.extra?'允许由指定模型获得强化 · '+labels(p.extra):''].filter(Boolean)
 return `<div class="hint6">${notes.map(n=>`<p>${esc(n)}</p>`).join('')}</div><details class="bundle6"><summary>跳帮征召表 · ${Object.keys(p.sizes).length} 张卡</summary>${p.groups.map((g,i)=>`<p><b>${esc(patrolGroupTitle(g,i))}　${g.each?'每种':'合计'} ≤ ${g.max}</b>　${esc(patrolGroupNote(g))}</p><p class="hint6">${g.keys.map(k=>`<a href="#u/${esc(k)}">${esc(units.get(k).n)}</a>（${rosterSizes(units.get(k)).filter(x=>p.sizes[k].includes(x[0])).map(x=>x[2]).join('/')} 人）`).join('、')}</p>`).join('')}</details>${patrolReview(d)}${patrolChanges(p.changes)}${p.alias?`<details class="bundle6"><summary>待确认的旧名对应关系 · ${Object.keys(p.alias).length}</summary><p class="hint6">可手动编入，自动建军会跳过。${Object.entries(p.alias).map(([k,t])=>`<br>${esc(t)} → ${esc(units.get(k).n)}`).join('')}</p></details>`:''}${p.unavailable?.length?`<details class="bundle6"><summary>旧名称或人数档待核对 · ${p.unavailable.length}</summary><p class="hint6">征召表列有以下条目，当前军书没有可确认的对应卡或点数档。自动建军已排除这些条目。</p><p>${esc(p.unavailable.join('、'))}</p></details>`:''}<a href="${esc(p.url)}" target="_blank" rel="noopener">核对征召原表 ↗</a>`
}
// In split-role units the first model is the character (or designated bearer).
function patrolGuns(r){
 const b=plan40(r).bodies[0],stock=b?.equipped||b?.stock||[]
 return (units.get(r.u).baGuns||[]).filter(x=>stock.includes(x[2]))
}
function patrolGunOptions(r){
 const gs=patrolGuns(r)
 return opt('',gs.length?'选择一件非喷流远程武器':'当前没有可选武器',r.gun)+(r.gun&&!gs.some(x=>x[1]===r.gun)?opt(r.gun,r.gun+'（未配备）',r.gun):'')+gs.map(([n,en])=>opt(en,n,r.gun)).join('')
}
function patrolFields(a,r){
 const p=patrolRules(a),u=units.get(r.u),bs=bodies40(r),s=patrolSplit(a,r),es=patrolEnh(a).filter(x=>x.e[4].includes(r.u)),entry=es.find(x=>x.e[1]===r.e),controls=[]
 if(patrolChief(a,u)||r.w)controls.push(`<label class="lord6"><input type="checkbox" data-set="w" ${r.w?'checked':''}> 军阀</label>`)
 if(r.w&&bs.length>1&&!has(u,'C'))controls.push(field('军阀模型',`<select data-set="chief">${bs.map(b=>opt(b.id,b.name,r.chief||bs[0].id)).join('')}</select>`))
 if(es.length||r.e)controls.push(field('跳帮强化 · 免费',`<select data-set="e">${opt('','不使用',r.e)}${r.e&&!entry?opt(r.e,r.e+'（不可用）',r.e):''}${es.map(({e})=>opt(e[1],e[0],r.e)).join('')}</select>`))
 if(r.e==='Trademark Weapon')controls.push(field('招牌武器 · 须已配备',`<select data-set="gun">${patrolGunOptions(r)}</select>`))
 if(entry)controls.push(`<p class="hint6">${esc(A.patrol.common.find(x=>x[1]===r.e)?.[2]||patrolDet(a).sec.flatMap(s=>s.items).find(x=>x[1]===r.e)?.[2]||'')}</p>`)
 if(r.to||r.ride||r.character)controls.push(act('clearstandard:'+r.id,'清除常规附属和角色设置'))
 if(p?.protect?.includes(r.u))controls.push(`<p class="hint6">${esc(patrolHost(a,r))}</p>`)
 if(s){
  const first=patrolFirst(r,s)
  if(s.token)controls.push(field(s.token,`<select data-set="token">${opt('1','第一队',r.secondToken?2:1)}${opt('2','第二队',r.secondToken?2:1)}</select>`))
  controls.push(`<details class="bundle6 split40" ${r.first?'open':''}><summary>跳帮分组 · ${first.length} + ${bs.length-first.length} 人</summary><p class="hint6">勾选第一队的 ${s.first} 个模型，其他模型编入第二队。${s.platform?'六人队必须包含平台。':''}${esc(s.bearer||'')}</p>${bs.map(b=>`<label class="lord6"><input type="checkbox" data-set="squad" value="${b.id}" ${first.includes(b.id)?'checked':''}> ${esc(b.name)}</label>`).join('')}${r.first?act('resplit:'+r.id,'恢复自动分组'):''}</details>`)
 }
 return controls.join('')
}
function patrolHost(a,r){
 const p=patrolRules(a)
 if(!p?.protect?.includes(r.u))return ''
 const host=a.rows.find(x=>p.hosts.includes(x.u))
 return host?'忠诚护卫 · 随'+which(a,host):'待编入指挥小队'
}
function patrolInfo(a,r,full=false){
 const s=patrolSplit(a,r),bs=bodies40(r),gun=units.get(r.u).baGuns?.find(x=>x[1]===r.gun)
 const bits=[patrolHost(a,r),r.e==='Trademark Weapon'&&gun?gun[0]:'',r.w&&!isCharacter40(r)&&bs.length>1?(bs.find(b=>b.id===r.chief)||bs[0]).name:'']
 if(s){
  const first=patrolFirst(r,s)
  bits.push('分组 '+first.length+' + '+(bs.length-first.length)+' 人',s.token?s.token+'随第'+(r.secondToken?'二':'一')+'队':'')
  if(full)for(const yes of [true,false])bits.push((yes?'第一队':'第二队')+' · '+bs.filter(b=>first.includes(b.id)===yes).map(b=>b.name).join('、'))
 }
 return bits.filter(Boolean).join('　·　')
}
function startPatrol(a,v,fill){
 const [id,index,i,j]=v.split('/'),f=facs.get(id),source=f?.dets?.[index]
 const match=source?.ba?.review?.[i],option=match?.options?.[j]
 if(i!=null&&!option)return
 const d=match?.instead?patrolDets(f).find(t=>t.en===match.instead):source
 if(!fill&&!d?.ba)return
 let next=fill?a:{...blankArmy(armies.lists.length+1),size:A.patrol.k,fac:id,dets:[patrolKey(d)],name:d.n+' · 跳帮巡逻队'}
 if(fill||option){
  const picked=option?.u||match?.unit||match?.alternative
  next=patrolDraft(next,option&&{...option,u:picked})
  if(!next)return notice('当前分队未找到可自动完成的编组，请按征召表手动添加。')
  if(match?.proxy)next.rows[0].note='替代模型 · '+match.old
  if(match)next.name=(d.n+' · '+units.get(picked).n+' '+(armies.lists.length+1)).slice(0,54)
  else if(a.rows.length)next.name=(patrolDet(a).n+' · 跳帮 '+(armies.lists.length+1)).slice(0,54)
 }
 if(fill&&!a.rows.length)Object.assign(a,next)
 else armies.active=armies.lists.push(next)-1
 openRow=0;freshOffer();save()
 if(page==='army')redraw();else go('army')
}
