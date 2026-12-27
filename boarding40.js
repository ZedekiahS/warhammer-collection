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
function patrolChiefConflict(p,u){
 if(!has(u,'C')||!has(u,'N')||p.losePack?.includes(u.k))return ''
 const alone=p.groups.some(g=>g.others===0&&g.keys.includes(u.k))
 if(!alone&&Object.keys(p.sizes).some(k=>has(units.get(k),'C')&&(!has(units.get(k),'N')||p.losePack?.includes(k))))return ''
 return u.n+' 是角色且不能担任军阀。'+(alone?'它不能与其他角色同编。':'本分队没有其他合资格的角色。')+'编入后无法指定合法军阀。'
}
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
 if(Array.isArray(r.entry))out.entry=r.entry.slice(0,2).map(n=>Number.isInteger(n)&&n>=0&&n<=99?n:null)
 if(Array.isArray(r.first))out.first=[...new Set(r.first.slice(0,64).map(id=>int(id,1,999999)))]
 if(r.secondToken)out.secondToken=true
 if(r.gun)out.gun=String(r.gun).slice(0,200)
 if(r.chief)out.chief=int(r.chief,1,999999)
 return out
}
function patrolEdit(a,r,d,el){
 if(d.set==='s'||d.set==='mix'){delete r.first;delete r.chief;delete r.secondToken;delete r.entry}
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
function patrolChecks(a,quick=false,missing){
 const p=patrolRules(a),rows=a.rows,w=[],chars=rows.filter(isCharacter40)
 const on=(r,t)=>w.push(quick?t:spot('open:'+r.id,t))
 // The builder can repair a shortfall by adding one of these cards. Every
 // other error remains a hard stop, including a player's locked warlord.
 const need=(r,ks,t)=>missing&&ks?.length?missing.push(ks):on(r,t)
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
  const conflict=patrolChiefConflict(p,u)
  if(conflict)on(r,conflict)
  if(p.escort?.[r.u]&&!count(p.escort[r.u]))need(r,p.escort[r.u],u.n+' 需要可率领的单位「'+names(p.escort[r.u])+'」。')
  if(has(u,'E')&&rows.some(x=>r!==x&&units.get(x.u).en===u.en))on(r,'史诗英雄「'+u.n+'」只能编入一次。')
  if(p.protect?.includes(r.u)&&!count(p.hosts))need(r,p.hosts,u.n+' 必须加入一支指挥小队。')
 }
 for(const [i,g] of p.groups.entries()){
  const cur=of(g.keys),max=patrolGroupMax(a,g)
  if(!cur.length)continue
  if(!g.each&&cur.length>max)on(cur.at(-1),patrolGroupTitle(g,i)+' 合计 '+cur.length+' 支，上限 '+max+' 支。')
  if(g.each||g.distinct)for(const id of new Set(cur.map(r=>r.u))){
   const n=count([id]),cap=patrolLimit(a,g)
   if(n>cap)need(cur.findLast(r=>r.u===id),g.distinct?null:g.per,units.get(id).n+' 共 '+n+' 支，上限 '+cap+' 支。'+(g.per?patrolGroupNote(g):''))
  }
  const other=chars.filter(r=>!g.keys.includes(r.u)).length
  if(g.need&&!count(g.need))need(cur[0],g.need,units.get(cur[0].u).n+' · '+patrolGroupNote(g))
  if(g.others!=null&&other!==g.others)need(cur[0],other<g.others?Object.keys(p.sizes).filter(k=>!g.keys.includes(k)&&has(units.get(k),'C')):null,units.get(cur[0].u).n+' · '+patrolGroupNote(g))
 }
 for(const [left,right] of p.limits)if(count(left)>count(right))need(of(left).at(-1),right,names(left)+' 合计不可超过 '+names(right)+' 的数量，当前 '+count(left)+' / '+count(right)+'。')
 for(const [x,y,n] of p.rivals||[])if(rows.some(r=>has(units.get(r.u),x))&&rows.some(r=>has(units.get(r.u),y)))conf(n+' 部队不能同时编入。')
 for(const [xs,ys] of A.exclusive||[])if(count(xs)&&count(ys))on(of(ys)[0],which(a,of(xs)[0])+' 与 '+which(a,of(ys)[0])+' 不能同时编入。')
 const chapters=new Set([p.chapter,...rows.flatMap(r=>units.get(r.u).fk.filter(c=>A.chapters?.[c]))].filter(Boolean))
 if(chapters.size>1)conf('跳帮部队必须来自同一战团，当前有 '+[...chapters].map(c=>A.chapters?.[c]).join('、')+'。')
 for(const [c,ks,t] of A.ban||[])if(chapters.has(c)&&count(ks))on(of(ks)[0],t)
 const lords=rows.filter(r=>r.w),must=rows.filter(r=>has(units.get(r.u),'M'))
 if(rows.length&&lords.length!==1){
  const able=rows.find(r=>patrolChief(a,units.get(r.u)))
  need(lords[1]||able||rows[0],!lords.length&&!able?Object.keys(p.sizes).filter(k=>patrolChief(a,units.get(k))):null,'跳帮行动须指定一位军阀。有角色时必须由角色担任。')
 }
 for(const r of lords)if(!patrolChief(a,units.get(r.u)))on(r,which(a,r)+' 不能在当前编制下担任军阀。')
 for(const r of must)if(!r.w)on(r,which(a,r)+' 必须担任军阀。')
 if(quick)return w
 if(a.zones)for(const t of patrolLanding(a).issues)conf(t)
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

function patrolLeader(a,locked){
 if(locked)return
 const chief=a.rows.find(v=>has(units.get(v.u),'M'))||a.rows.find(v=>patrolChief(a,units.get(v.u)))
 for(const r of a.rows)r.w=r===chief
}
// Repair prerequisites before spending on optional units. Try the smallest
// affordable supporting squads first and backtrack on any incompatible pick.
function patrolSupport(a,available,locked){
 patrolLeader(a,locked)
 const missing=[]
 if(total(a)>limitOf(a)||patrolChecks(a,true,missing).length)return false
 if(!missing.length)return !patrolChecks(a).length
 for(const x of available){
  if(!missing[0].includes(x.u.k)||x.pts+total(a)>limitOf(a)||!available40(a,x))continue
  addRow(a,x.r)
  if(patrolSupport(a,available,locked))return true
  a.rows.pop();a.next--
 }
 return false
}
// Try different first units, then fill under the same caps as manual lists.
// The result is a starting roster, not a promise to maximise the points spent.
function patrolDraft(a,required,keep=false,stock){
 const p=patrolRules(a)
 if(!p)return null
 const picks=Object.keys(p.sizes).filter(k=>!p.alias?.[k]).flatMap(k=>{
  const u=units.get(k)
  return patrolSizes(a,u).flatMap(([s,,,[price]])=>{
   const items=stock?(stock.get(k)||[]).filter(x=>x.r.s===s):[{r:{...fresh(u,a),s}}]
   return items.filter(x=>!stock||!plan40(x.r).issues.length&&!gearWarnings({rows:[x.r]}).length)
    .map(x=>({u,s,r:x.r,pts:price+gearCost(x.r),hero:has(u,'C'),leg:u.leg,stock:stock&&x}))
  })
 }).sort((x,y)=>Number(!!x.leg)-Number(!!y.leg)||y.pts-x.pts)
 const available=picks.filter(x=>!x.leg&&!patrolChiefConflict(p,x.u))
 const anchor=required&&available.find(x=>x.u.k===required.u&&x.s===required.s)
 if(required&&!anchor)return null
 const base=keep?structuredClone(a):{...a,rows:[],next:1}
 const locked=base.rows.some(r=>r.w)
 if(anchor)for(let i=0;i<(required.copies||1);i++)addRow(base,{...fresh(anchor.u,base),s:anchor.s,g:required.g||{}})
 if(base.rows.length&&!patrolSupport(base,available.slice().reverse(),locked))return null
 const troops=available.filter(x=>!x.hero)
 const starters=[...troops.filter(x=>has(x.u,'B')),...troops.filter(x=>!has(x.u,'B')),...available.filter(x=>x.hero)]
 let best=null,score=-1
 for(const seed of [...starters.slice(0,12),...available.filter(x=>x.hero).slice(0,8),null]){
  const next=structuredClone(base),order=seed?[seed,...available]:available
  for(let pass=0;pass<7;pass++){
   const n=next.rows.length
   for(const x of order){
    if(next.rows.length>15||x.pts+total(next)>limitOf(a)||!available40(next,x))continue
    const r=addRow(next,x.r)
    patrolLeader(next,locked)
    if(stock?patrolChecks(next).length:total(next)>limitOf(a)||patrolChecks(next,true).length||plan40(r).issues.length){
     next.rows.pop();next.next--
     patrolLeader(next,locked)
    }
   }
   if(next.rows.length===n||total(next)===limitOf(a))break
  }
  const value=total(next)-(troops.length&&next.rows.every(isCharacter40)?limitOf(a):0)
  if((!best||value>score)&&!patrolChecks(next).length){best=next;score=value}
  if(score===limitOf(a))break
 }
 return best
}
// Boarding uses its own size and deployment tables. Collection reservations
// use the same physical models as the points builder, before any deployment
// splits, including each supporting unit recruited during backtracking.
function ownedPatrol(a,inventory,regroup=false){
 const p=patrolRules(a)
 if(!p)return {issue:'请先选择跳帮分队。'}
 const stock=draftStock40(a,inventory.filter(r=>p.sizes[r.u]||a.rows.some(x=>x.u===r.u)),regroup)
 if(stock.issue)return stock
 const next=patrolDraft(a,null,true,stock.byUnit)
 if(next)return {next}
 return {issue:'收藏无法满足当前分队的人数档、前置单位或军阀要求，请核对配置和剩余分数。'}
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
   return offered(a,u,{max,sub:[ss.map(s=>s[2]).join('/')+' 人',...u.fk.filter(c=>A.chapters?.[c]).map(c=>A.chapters?.[c]),u.leg?G.legWord:'',p.alias?.[k]?'旧名待核对':'',patrolChiefConflict(p,u),u.en].filter(Boolean).join(' · ')})
  })
  parts.push({id:String(i),t:patrolGroupTitle(g,i),lim:g.each?'每种 ≤ '+cap:rows.length+' / '+cap,note:patrolGroupNote(g),bad:!g.each&&rows.length>cap||entries.some(x=>x.have>max),rows:rows.map(r=>armyRow(a,r)),units:entries})
 }
 if(invalid.length)parts.push({id:'?',t:'不在当前征召表中',bad:true,rows:invalid.map(r=>armyRow(a,r))})
 return [{id:'',t:d?.n||'请先选择跳帮分队',place:1,parts}]
}
// First deployment only. The mission supplies the number of usable entry
// zones. A saved choice belongs to the boarding squad, not a numbered model.
function patrolLanding(a){
 const p=patrolRules(a),rule=p.entry||{},pair=rule.together,parts=[],issues=[]
 const zones=Array.from({length:a.zones},()=>[])
 for(const r of a.rows){
  if(p.protect?.includes(r.u)&&a.rows.some(v=>p.hosts.includes(v.u)))continue
  const s=patrolSplit(a,r),first=s&&patrolFirst(r,s),n=costOf(a,r)
  const type=rule.asCharacter?.[r.u],chief=type!=null&&bodies40(r).find(b=>b.type===type)
  const guard=p.hosts?.includes(r.u)&&a.rows.find(v=>p.protect.includes(v.u))
  for(let i=0;i<(s?2:1);i++){
   const flex=chief&&(!s||first.includes(chief.id)===(i===0))
   const solo=rule.alone?.includes(r.u),hero=isCharacter40(r)
   const order=solo?5:r.u===pair?.host?0:pair?.guests.includes(r.u)?4:flex?3:hero?2:1
   const label=which(a,r)+(s?' · 第'+(i+1)+'队':'')+(guard?' + '+which(a,guard):'')
   const role=solo?'独占':flex?'可按角色':hero?'角色':'非角色'
   const pts=s?Math.ceil(n/2):n+(guard?costOf(a,guard):0)
   parts.push({r,i,label,role,pts,order,flex,solo,hero,z:r.entry?.[i]??null})
  }
 }
 function problem(xs){
  if(xs.length<2)return ''
  const single=xs.find(x=>x.solo)
  if(single)return single.label+' 必须独占入口区。'
  let left=xs
  if(pair&&xs.some(x=>x.r.u===pair.host)){
   const extra=new Set(pair.guests)
   left=xs.filter(x=>!extra.delete(x.r.u))
  }
  if(left.length>2||left.filter(x=>x.hero).length>1||left.filter(x=>!x.hero&&!x.flex).length>1)
   return '最多容纳 1 支角色和 1 支非角色单位。'
  return ''
 }
 for(const x of parts)if(x.z){
  if(x.z>a.zones)issues.push(x.label+' 指定的入口 '+x.z+' 已超出地图范围。')
  else zones[x.z-1].push(x)
 }
 for(const x of parts.filter(x=>x.z==null).sort((x,y)=>x.order-y.order)){
  const fits=ys=>!problem([...ys,x])
  // Kroot companions use a Carnivore zone before taking a zone on their own.
  let idx=pair?.guests.includes(x.r.u)?zones.findIndex(ys=>ys.some(y=>y.r.u===pair.host)&&fits(ys)):-1
  if(idx<0)idx=zones.findIndex(ys=>!ys.length)
  if(idx<0)idx=zones.findIndex(fits)
  x.z=idx+1
  if(idx>=0)zones[idx].push(x)
 }
 zones.forEach((xs,i)=>{
  const t=problem(xs)
  if(t)issues.push('入口 '+(i+1)+'（'+xs.map(x=>x.label).join('、')+'）'+t)
 })
 return {parts,issues}
}
const patrolZoneName=z=>z?'入口 '+z:'预备队'
function patrolLandingPicker(a){
 if(!a.rows.length)return ''
 const count=field('首轮部署可用入口区数量 · 按任务图填写',`<input type="number" min="0" max="99" placeholder="填写后预排" data-army="zones" value="${a.zones||''}">`)
 if(!a.zones)return count
 const {parts}=patrolLanding(a),n=parts.filter(x=>x.z>0).length
 const fields=parts.map(({r,i,label,pts,role,z})=>{
  const v=r.entry?.[i]??-1
  const opts=Array.from({length:a.zones+1},(_,j)=>opt(j,patrolZoneName(j),v))
  if(v>a.zones)opts.push(opt(v,'入口 '+v+'（超出）',v))
  return field(esc(label)+' · '+role+' · '+pts+' 分',`<select data-army="entry" data-id="${r.id}" data-part="${i}">${opt(-1,v<0?'自动 · '+patrolZoneName(z):'自动',v)}${opts.join('')}</select>`)
 }).join('')
 return count+`<details class="bundle6" open><summary>入口预排 · 上场 ${n} / ${parts.length}　预备 ${parts.length-n}</summary>
 <p class="hint6">先保留指定位置，再按分组自动排入。每区各限一支角色与非角色单位，分队特例另计。拆分后每队分数向上取整，建军仍按原价。任务地图、额外入口与实际增援方式请在对局时确认。</p>
 <div class="tools6">${fields}</div>${act('resetentries','恢复全部自动预排')}</details>`
}
function patrolLandingText(a){
 if(!a.zones)return []
 return ['','入口预排 · '+a.zones+' 个入口区',...patrolLanding(a).parts.map(x=>patrolZoneName(x.z)+' · '+x.label+' · '+x.role+' · '+x.pts+' 分')]
}
function patrolPicker(a){
 const ds=patrolDets(facs.get(a.fac)),d=patrolDet(a)
 const pick=field('跳帮分队',`<select data-army="patrol">${opt('','请选择一个分队',d?'1':'')}${ds.map(t=>opt(patrolKey(t),t.n+' · '+t.en,a.dets[0])).join('')}</select>`)
 if(!d)return spotted('det',pick)
 const p=d.ba,link='f/'+a.fac+'/det/'+facs.get(a.fac).dets.indexOf(d)
 return spotted('det',pick+`<div class="tools6">${a.rows.length?act('completepatrol','保留已选并补齐','plus','solid6'):''}${act('draft',a.rows.length?'另建自动军表':'自动建军','plus',a.rows.length?'':'solid6')}${act('ownedpatrol','仅用收藏补齐','box')}${jump(link,'分队规则','book')}</div>
 <label class="lord6"><input type="checkbox" id="regroupPatrol"> 允许按模型拆分、合并同卡收藏</label>
 <p class="hint6">仅用收藏时按征召表核对起始人数、模型类型和实有装备。已选单位优先占用库存，部署分组不重复计数。</p>
 <p class="hint6">${a.rows.length?'补齐会保留已选配置与指定军阀，优先补足前置单位。另建会从空表开始。两者都会保留原表。':'自动指定军阀。'}普通补齐使用初始装备。自动新增时跳过传奇单位，总分不超过 500 分。</p>`+patrolLandingPicker(a)+patrolTable(d,a))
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
  <div class="hint6">${link(r.points,r.pointsLabel||'官方分表')}${r.source?'　'+link(r.source,'核对依据'):''}</div>
  ${actions?`<div class="tools6">${actions}</div>`:''}</div>`
 }).join('')}</details>`:''
 return group(true,'旧名与现行卡 · 指定单位建军',ready)+group(false,'未开放的旧条目与原因',checked.length-ready)
}
// The mustering table lists these characters, but neither can lead their
// patrol. Switching to a different game size is always an explicit choice.
function patrolRemedies(d,a){
 const c=d.ba.chiefReview
 if(!c)return ''
 const u=units.get(c.unit),t=patrolChiefConflict(d.ba,u)
 if(!t)return ''
 const current=a?.rows.some(r=>r.u===c.unit)
 const route='remedy40:'+u.f+'/'+facs.get(u.f).dets.indexOf(d)+'/'+(current?'copy':'new')+'/'
 const btn=key=>{
  const target=units.get(key),size=rosterSizes(target).find(x=>x[0]===d.ba.sizes[key][0])
  return act(route+key,(current?'改选':'选')+target.n+' · '+size[3][0]+' 分','plus')
 }
 return `<details class="bundle6" data-remedy ${current?'open':''}><summary>${esc(u.n)} · 军阀资格冲突</summary>
 <p>${esc(t)} 跳帮勘误没有给出豁免。</p>
 <p class="hint6">继续跳帮 · ${current?'替换该单位，保留其余配置并重新指定军阀。':'选用同一征召表中的其他单位。'}各单位使用自己的卡和分数。</p>
 <div class="tools6">${c.choices.map(btn).join('')}</div>
 <p class="hint6">保留${esc(u.n)} · 另建常规军表，由其他合资格模型担任军阀。${current?'带入当前单位和装备，跳帮强化与部署不带入。':''}原表保留。</p>
 <div class="tools6">${act(route+'regular',detOf(u.f,c.regular).n+' · 1,000 分常规军表','plus')}</div>
 <p class="hint6"><a href="#u/${esc(u.k)}">查看单位卡</a>　<a href="${esc(A.patrol.url)}" target="_blank" rel="noopener">跳帮总则 ↗</a>　<a href="${esc(c.source)}" target="_blank" rel="noopener">GW 勘误 ↗</a></p></details>`
}
function remedy40(a,v){
 const [fac,i,action,key]=v.split('/'),d=facs.get(fac).dets[i],c=d.ba.chiefReview
 const copy=action==='copy',normal=key==='regular'
 const source=copy?a.rows:[fresh(units.get(c.unit))]
 const b={...blankArmy(armies.lists.length+1),fac,size:normal?'inc':A.patrol.k,dets:[normal?c.regular:patrolKey(d)]}
 let next
 if(normal){
  const changed=new Set()
  for(const r of source){
   const clean=readRow(r,changed,b)
   if(!clean||changed.size||units.get(r.u).boardingOnly)return notice('有跳帮专用配置无法直接带入，原表已保留。')
   addRow(b,clean)
  }
  const result=standardDraft40(b)
  if(!result.next)return notice('未能另建常规军表。'+result.issue)
  next=result.next
 }else{
  if(!c.choices.includes(key))return
  const base=copy?structuredClone(a):b
  if(copy)base.rows=base.rows.filter(r=>r.u!==c.unit)
  for(const r of base.rows){r.w=false;delete r.chief}
  addRow(base,fresh(units.get(key),base))
  next=patrolDraft(base,null,true)
  if(!next)return notice('已有配置与该选择不兼容，请检查名额、分数和装备。原表已保留。')
 }
 next.name=((normal?detOf(fac,c.regular):d).n+' · '+units.get(normal?c.unit:key).n+' '+(armies.lists.length+1)).slice(0,54)
 armies.active=armies.lists.push(next)-1
 openRow=0;freshOffer();save()
 if(page==='army')redraw();else go('army')
}
function patrolTable(d,a){
 const p=d.ba,labels=xs=>xs.map(k=>units.get(k).n).join('、')
 const notes=[p.losePack?.length?labels(p.losePack)+' 在本分队失去小队长能力，可担任军阀并获得强化。':'',p.chapter?'仅限'+A.chapters[p.chapter]+'战团及通用单位。':'',...p.limits.map(([xs,ys])=>labels(xs)+' 合计不得多于 '+labels(ys)+'。'),...Object.entries(p.escort||{}).map(([k,v])=>units.get(k).n+' 需要 '+labels(v)+'。'),...(p.rivals||[]).map(v=>v[2]+'不能同编。'),p.protect?.length?'忠诚护卫必须随指挥小队行动。':'',p.noEnh?'此分队不能选择强化。':'',p.extra?'允许由指定模型获得强化 · '+labels(p.extra):''].filter(Boolean)
 return patrolRemedies(d,a)+`<div class="hint6">${notes.map(n=>`<p>${esc(n)}</p>`).join('')}</div><details class="bundle6"><summary>跳帮征召表 · ${Object.keys(p.sizes).length} 张卡</summary>${p.groups.map((g,i)=>`<p><b>${esc(patrolGroupTitle(g,i))}　${g.each?'每种':'合计'} ≤ ${g.max}</b>　${esc(patrolGroupNote(g))}</p><p class="hint6">${g.keys.map(k=>`<a href="#u/${esc(k)}">${esc(units.get(k).n)}</a>（${rosterSizes(units.get(k)).filter(x=>p.sizes[k].includes(x[0])).map(x=>x[2]).join('/')} 人）`).join('、')}</p>`).join('')}</details>${patrolReview(d)}${patrolChanges(p.changes)}${p.alias?`<details class="bundle6"><summary>待确认的旧名对应关系 · ${Object.keys(p.alias).length}</summary><p class="hint6">可手动编入，自动建军会跳过。${Object.entries(p.alias).map(([k,t])=>`<br>${esc(t)} → ${esc(units.get(k).n)}`).join('')}</p></details>`:''}${p.unavailable?.length?`<details class="bundle6"><summary>旧名称或人数档待核对 · ${p.unavailable.length}</summary><p class="hint6">征召表列有以下条目，当前军书没有可确认的对应卡或点数档。自动建军已排除这些条目。</p><p>${esc(p.unavailable.join('、'))}</p></details>`:''}<a href="${esc(p.url)}" target="_blank" rel="noopener">核对征召原表 ↗</a>`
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
 if(p?.chiefReview?.unit===r.u)controls.push(patrolRemedies(patrolDet(a),a))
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
function startPatrol(a,v,fill,keep=false,inventory,regroup){
 const [id,index,i,j]=v.split('/'),f=facs.get(id),source=f?.dets?.[index]
 const match=source?.ba?.review?.[i],option=match?.options?.[j]
 if(i!=null&&!option)return
 const d=match?.instead?patrolDets(f).find(t=>t.en===match.instead):source
 if(!fill&&!d?.ba)return
 let next=fill?a:{...blankArmy(armies.lists.length+1),size:A.patrol.k,fac:id,dets:[patrolKey(d)],name:d.n+' · 跳帮巡逻队'}
 if(fill||option){
  const picked=option?.u||match?.unit||match?.alternative
  if(inventory){
   const result=ownedPatrol(a,inventory,regroup)
   if(result.issue)return notice('仅用收藏未能补齐，原表已保留。'+result.issue)
   next=result.next
  }else next=patrolDraft(next,option&&{...option,u:picked},keep)
  if(keep&&!next)return notice('保留当前选择时无法补齐。请检查军表提示、军阀人选和前置单位所需分数。')
  if(!next)return notice('当前分队未找到可自动完成的编组，请按征召表手动添加。')
  if(keep&&next.rows.length===a.rows.length&&a.rows.some(r=>r.w))return notice('未找到可追加的合法单位，已保留原军表。')
  if(match?.proxy)next.rows[0].note='替代模型 · '+match.old
  if(keep&&a.rows.length)next.name=a.name.slice(0,40)+(inventory?' · 收藏补齐 ':' · 补齐 ')+(armies.lists.length+1)
  else if(match)next.name=(d.n+' · '+units.get(picked).n+' '+(armies.lists.length+1)).slice(0,54)
  else if(a.rows.length)next.name=(patrolDet(a).n+' · 跳帮 '+(armies.lists.length+1)).slice(0,54)
 }
 if(fill&&!a.rows.length)Object.assign(a,next)
 else armies.active=armies.lists.push(next)-1
 openRow=0;freshOffer();save()
 if(page==='army')redraw();else go('army')
 if(inventory&&!unsaved)notice('已用收藏补齐至 '+num(total(next))+' 分，收藏数量不变。')
}
