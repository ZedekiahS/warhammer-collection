// Per-rulebook comparison records live outside the army bank. Only the army editor
// writes the bank. Price changes always use the same saved composition on both sides.
const ruleImpact=(()=>{
 const keyFor=bank=>bank+'.impact.v1'
 const key=hh=>keyFor(hh?rosterKey:armyKey)
 const rev=hh=>{
  const label=hh?'荷鲁斯之乱 · 第三版':G.edition+' · '+G.updated
  const tag=hh?'hh':G.editionNo||'current'
  const stamp=typeof ruleRevisions==='undefined'?'demo':ruleRevisions[tag]||ruleRevisions.current
  return {label,stamp}
 }
 const str=s=>typeof s==='string'
 const number=n=>n===null||Number.isFinite(n)
 const rows=(a,hh)=>hh?a.dets.flatMap(d=>d.rows):a.rows
 function valid(d,hh){
  const batch=b=>b&&str(b.label)&&str(b.stamp)&&str(b.at)&&Number.isFinite(Date.parse(b.at))&&
   Array.isArray(b.lists)&&b.lists.every(l=>l&&Number.isSafeInteger(l.i)&&l.i>=0&&str(l.name)&&number(l.total)&&number(l.cap)&&
    Array.isArray(l.issues)&&l.issues.every(str)&&Array.isArray(l.lines)&&l.lines.every(r=>r&&str(r.name)&&str(r.key)&&
     number(r.cost)&&str(r.note)&&Array.isArray(r.marks)&&r.marks.every(Number.isInteger))&&
    Array.isArray(l.raw?.dets)&&str(l.raw.name)&&(hh?l.units&&l.charts&&l.raw.dets.every(g=>g&&Array.isArray(g.rows)&&
     Array.isArray(l.charts[g.k])&&g.rows.every(r=>r&&r.count&&Array.isArray(l.units[r.id]))):
     Array.isArray(l.raw.rows)&&l.raw.rows.every(r=>r&&str(r.u)&&r.g&&typeof r.g==='object')))
  return d?.version===1&&batch(d.last)&&(!d.before||batch(d.before))&&(!d.pinned||batch(d.pinned))
 }
 function read(hh){
  const raw=localStorage.getItem(key(hh))
  if(raw===null)return null
  const d=JSON.parse(raw)
  if(!valid(d,hh))throw Error('已有版本对照无法读取，未覆盖。请使用完整备份核对。')
  return d
 }
 // Compact change indicators for cards referenced by a list. They are not used
 // for prices, legality decisions or matching identities.
 const marks=new WeakMap()
 function fingerprints(u,hh){
  if(marks.has(u))return marks.get(u)
  const parts=hh?[u.models,u.gear.flatMap(([,g])=>g.flatMap(w=>w[2].map(i=>weapons[i]?.row))),[u.rules,u.effects,u.related,u.traits],u.opts]:
   [u.stats,u.wp,[u.sec,u.kw,u.lead],[u.opt,u.load,u.kit]]
  const tags=parts.map(x=>{
   const s=JSON.stringify(x??null)
   let value=0
   for(let i=0;i<s.length;i++)value=(Math.imul(31,value)+s.charCodeAt(i))|0
   return value
  })
  marks.set(u,tags)
  return tags
 }
 function describe(a,i,hh){
  const old=hh?draftView6:null
  if(hh)draftView6=a
  try{
   const rs=rows(a,hh),raw=structuredClone(a)
   const lines=rs.map(r=>{
    const u=hh?byID[r.id]:units.get(r.u)
    return {name:hh?u.t:u.n,key:hh?JSON.stringify([u.fac,u.en]):String(r.id),
     cost:hh?price6(r):scored?costOf(a,r):null,note:hh?describe6(r):rowInfo(a,r),marks:fingerprints(u,hh)}
   })
   const record={i,name:a.name,raw,lines,issues:[...new Set(warnings(a))],
    total:hh?sum6(rs):scored?total(a):null,cap:hh?a.limit:scored?limitOf(a):null}
   if(hh){
    record.units=Object.fromEntries(rs.map(r=>[r.id,unitName(byID[r.id])]))
    record.charts=Object.fromEntries(a.dets.map(d=>[d.k,chartName(charts[d.k])]))
    for(const r of rows(raw,true))r.gear=gearText(r)
   }
   return record
  }finally{if(hh)draftView6=old}
 }
 function preserveSpots(fn){
  const previous=new Map(spots)
  try{return fn()}finally{spots.clear();previous.forEach((v,k)=>spots.set(k,v))}
 }
 function batch(hh){
  return {...rev(hh),at:new Date().toISOString(),lists:preserveSpots(()=>armies.lists.flatMap((a,i)=>
   rows(a,hh).length?[describe(a,i,hh)]:[]))}
 }
 let failure=''
 function capture(hh){
  try{
   const saved=read(hh)
   if(!saved&&!armies.lists.some(a=>rows(a,hh).length))return
   const last=batch(hh),item={...saved,version:1,last}
   if(saved?.last.stamp===last.stamp&&saved.last.label===last.label){
    if(JSON.stringify(saved.last.lists)===JSON.stringify(last.lists)){failure='';return}
   }else if(saved?.last.lists.length)item.before=saved.last
   if(!valid(item,hh))throw Error('军表资料不完整，未写入对照。')
   localStorage.setItem(key(hh),JSON.stringify(item))
   failure=''
  }catch(e){failure='未更新版本对照。'+e.message}
 }
 function reprice(l,hh){
  return preserveSpots(()=>{
   const raw=structuredClone(l.raw)
   let a,lost,changed,extra=[]
   if(hh){
    const parsed=parseBackup({armies:{active:0,lists:[raw]},units:l.units,charts:l.charts,owned:[]})
    a=parsed.armies.lists[0];lost=parsed.lost;changed=parsed.changed
    extra=parsed.lostCharts.map(n=>'原编制已找不到 · '+n)
   }else{
    const missing=new Set(),altered=new Set()
    a=readArmies({active:0,lists:[raw]},missing,altered).lists[0]
    lost=[...missing].map(k=>l.lines[l.raw.rows.findIndex(r=>r.u===k)]?.name||k)
    changed=[...altered]
    if(a.size!==raw.size)extra.push('原对战规模已变化，请复核分值上限。')
    for(const det of raw.dets)if(!a.dets.includes(det))extra.push('原分队或所选规则不再适用 · '+det)
   }
   if(a.fac!==raw.fac)extra.push('原派系不再可用。')
   const notes=[...lost.map(n=>'缺少单位 · '+n),...changed.map(n=>'装备或规格失效，需复核 · '+n),...extra]
   if(!a.fac&&raw.fac)return {notes}
   const updated=describe(a,l.i,hh)
   // Queue repeated units instead of treating duplicate HH profiles as a single entry.
   const pool=[...updated.lines]
   const changes=[],labels=['属性','武器','能力或关键词','换装选项']
   for(const old of l.lines){
    const index=pool.findIndex(u=>u.key===old.key)
    if(index<0)continue
    const [now]=pool.splice(index,1)
    const updates=labels.filter((v,i)=>old.marks[i]!==now.marks[i])
    if(now.cost!==old.cost||old.note!==now.note||old.name!==now.name||updates.length)
     changes.push({old,now,updates})
   }
   const newIssues=updated.issues.filter(t=>!l.issues.includes(t)),fixed=l.issues.filter(t=>!updated.issues.includes(t))
   return {updated,notes,changes,newIssues,fixed}
  })
 }
 const over=x=>x.total!==null&&x.total>x.cap
 const points=x=>x.total===null?x.lines.length+' 名特工':x.total+' / '+x.cap+' 分'
 const delta=n=>(n>0?'+':'')+n
 const tag=x=>`<span title="资料编号 ${esc(x.stamp)}">${esc(x.label)}</span>`
 const when=x=>new Date(x.at).toLocaleString('zh-CN',{hour12:false})
 const list=(arr,cls='')=>arr.length?`<ul class="${cls}">${arr.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:''
 function links(hh){
  let updated=false
  try{updated=!!read(hh)?.before}catch(e){failure=e.message}
  return `<div class="tools6"><a class="act6" href="#tactics">战术实验室</a><a class="act6" href="#impact">${updated?'资料已更新 · ':''}版本变化</a></div>${failure?`<p class="warn6">${esc(failure)}</p>`:''}`
 }
 function historical(l,hh,now){
  try{
   const {updated:u,notes,changes,newIssues,fixed}=reprice(l,hh)
   const same=u&&now.lists.find(x=>JSON.stringify(x.raw)===JSON.stringify(u.raw))
   const priced=u&&l.total!==null&&u.total!==null
   const incomplete=notes.some(t=>/缺少单位|原编制已找不到|原派系不再可用/.test(t))
   const detail=!u?'无法按当前资料完整重算':points(l)+' → '+points(u)+(priced?'（'+delta(u.total-l.total)+' 分）':'')
   const parts=(changes||[]).map(({old,now,updates})=>`<li><b>${esc(old.name)}${old.name!==now.name?' → '+esc(now.name):''}</b>
    ${old.cost!==now.cost?` · ${old.cost} → ${now.cost} 分`:''}${updates.length?' · '+updates.join('、')+'有变动':''}
    ${old.note!==now.note?`<small>原配置 · ${esc(old.note||'默认')}</small><small>当前 · ${esc(now.note||'默认')}</small>`:''}</li>`).join('')
   return `<article class="impact-item"><div class="lab-sub"><h3>${esc(l.name)}</h3><b>${incomplete?'仅余下单位 · ':''}${esc(detail)}</b></div>
    <small>${same?'现有军表与重算配置相同':'按原留档重算。当前军表可能已修改、调序或移除。'}</small>
    ${u&&over(u)?`<p class="warn6">${over(l)?'仍然超分':'更新后超分'} · 超出 ${u.total-u.cap} 分</p>`:''}
    ${list(notes,'warn6')}${parts?`<ul>${parts}</ul>`:''}
    ${newIssues?.length?`<h4>新增检查提示</h4>${list(newIssues,'warn6')}`:''}
    ${fixed?.length?`<details><summary>不再出现的提示 · ${fixed.length}</summary>${list(fixed)}</details>`:''}
    ${u&&!notes.length&&!parts&&!newIssues.length&&!fixed.length&&l.total===u.total&&l.cap===u.cap?'<p>未发现分数、单位档案或建军检查变化。</p>':''}
    </article>`
  }catch(error){
   return `<article class="impact-item"><h3>${esc(l.name)}</h3><p class="warn6">无法按当前资料重算，请核对旧军表与编制。${esc(error.message)}</p></article>`
  }
 }
 function show(root,hh){
  let history,now,section='',error='',info=''
  const bank=hh?rosterKey:armyKey
  const locked=hh?saveError:unsaved
  let before
  try{
   before=localStorage.getItem(bank)
   history=read(hh)
  }catch(e){error='对照记录读取失败。'+e.message}
  try{now=batch(hh)}catch(e){
   now={...rev(hh),lists:[]}
   error='当前军表含无法解析的档案，请保留备份并核对。'+e.message
  }
  const last=history?.last
  const prior=last&&(last.stamp!==now.stamp||last.label!==now.label)?last:history?.before
  section=prior?'before':'pinned'
  function draw(){
   const base=section==='before'?prior:history?.pinned
   const cross=!hh&&other40
   const count=now.lists.filter(over).length
   root.innerHTML=`<div class="lab-title"><div><small>${tag(now)}</small><h1>版本变化</h1></div>
    <a class="act6" href="#lists">我的军表</a></div>
    ${cross?editionBar():''}
    <div class="lab-row">
    ${now.lists.length&&!error&&!locked?'<button class="act6 solid6" data-pin-version>保存当前对照</button>':''}
    ${prior?`<button class="act6" data-prior aria-pressed="${section==='before'}">上次资料更新</button>`:''}
    ${history?.pinned?`<button class="act6" data-pinned aria-pressed="${section==='pinned'}">手动留档</button>`:''}</div>
    <p role="status">${esc(info)}</p>
    ${error||failure||locked?`<p class="warn6">${esc(error||failure||'本机军表尚未保存，请先导出备份。')}</p>`:''}
    <h2>按当前规则检查</h2>
    <p>有单位的军表共 ${now.lists.length} 份${!hh&&!scored?'':'，超分 '+count+' 份'}，有检查提示 ${now.lists.filter(l=>l.issues.length).length} 份。</p>
    ${now.lists.map(l=>`<article class="impact-item">
     <div class="lab-sub"><h3>${esc(l.name)}</h3><b>${points(l)}</b></div>
     ${over(l)?`<p class="warn6">超出 ${l.total-l.cap} 分</p>`:''}
     ${l.issues.length?`<details ${l.issues.length<=4?'open':''}><summary>编制与装备核对 · ${l.issues.length} 项</summary>${list(l.issues)}</details>`:'<p>现有检查未报问题。</p>'}
     <div class="lab-row"><a class="act6" href="#army/${l.i}">核对军表</a>
     <a class="act6" href="#tactics/list-${l.i}">试算本表</a>
     ${cross?`<a class="act6" href="?edition=${cross.editionNo}#lists/from/${l.i}">与${esc(cross.edition)}比较 ›</a>`:''}</div></article>`).join('')||
    '<p>先在军表中添加单位，就能在这里查看分数、装备与编制提示。</p>'}
    <h2>旧配置重算</h2>
    ${base?`<p>对照 · ${tag(base)}　留档于 ${esc(when(base))}</p>
     <p>只按原配置重算。后来手动增减单位或修改装备，不计入版本分差。</p>
     ${base.lists.map(l=>historical(l,hh,now)).join('')}`:
    '<p>还没有历史对照。现在的资料会随军表保存，下一次本地规则库更新后即可比较。也可以手动留档。</p>'}
    <small>各版分开保留最近一次更新前的军表和一份手动对照。沿用当前建军检查，未结构化的规则仍需查卡。完整备份包含这些对照。</small>`
   const btn=key=>root.querySelector('[data-'+key+']')
   if(btn('prior'))btn('prior').onclick=()=>{section='before';draw()}
   if(btn('pinned'))btn('pinned').onclick=()=>{section='pinned';draw()}
   const pin=btn('pin-version')
   if(pin)pin.onclick=()=>{
    if(history?.pinned&&!pin.dataset.confirmed){
     pin.dataset.confirmed='yes'
     pin.textContent='确认替换手动留档'
     root.querySelector('[role=status]').textContent='将替换 '+when(history.pinned)+' 保存的对照。军表与上次更新记录不变。'
     return
    }
    try{
     if(localStorage.getItem(bank)!==before||JSON.stringify(read(hh))!==JSON.stringify(history))throw Error('军表或对照已在另一页面变更，请刷新后重试。')
     const next={...history,version:1,last:now,pinned:{...now,at:new Date().toISOString()}}
     if(!valid(next,hh))throw Error('当前军表记录不完整。')
     localStorage.setItem(key(hh),JSON.stringify(next))
     history=next;section='pinned';failure=''
     info='已留档 '+now.lists.length+' 份军表。'
    }catch(e){info='留档失败，旧对照未更改。'+e.message}
    draw()
   }
  }
  draw()
 }
 function crossPrice(bank,index,source,price){
  try{
   const item=JSON.parse(localStorage.getItem(keyFor(bank)))?.last?.lists.find(l=>l.i===index)
   if(!item||item.total==null||JSON.stringify(source)!==JSON.stringify(item.raw))return ''
   return `<div class="impact-delta">原表 ${esc(item.total)} 分 → 本版带入 ${esc(price)} 分（${esc(delta(price-item.total))} 分）</div>`
  }catch{return '<p class="warn6">原版本对照不可用，请打开原版核对分数。</p>'}
 }
 return {capture,valid,keyFor,show,links,crossPrice}
})()
