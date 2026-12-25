// Mission restrictions are opt-in. Extra charts keep their indices across mission changes.
if(org.missions)Object.assign(org.policy.bonuses,org.missions.bonuses)
function missionRule6(a=force()){
 const id=a.mission??({allowed:'explicitTitan',core:'core'}[a.titanMission])
 return org.missions?.rules[id]
}
function missionChart6(t){
 return !t.missions||t.missions.includes(force().mission)
}
function missionLayout6(t){
 const swap=t.typ==='盟军'&&missionRule6()?.allyLayout
 return swap?{...t,...swap}:t
}
function missionCountsLord6(r){
 const role=byID[r.id].role
 if(role==='Warlord')return true
 if(role!=='Lords of War')return false
 const d=force().dets.find(det=>det.rows.includes(r))
 return !d||!chartIndex(d).exemptLords||!missionChart6(chartIndex(d))
}
function missionHint6(a){
 const m=missionRule6(a)
 if(!m)return ''
 return '<p class="hint6">'+esc(m.hint)+' '+link(org.missions.sources[m.source],'任务原文')+'</p>'
}
const missionGroups6={patrol:'巡逻队',reaction:'反应部队'}
function missionRowField6(r){
 if(!missionRule6()?.patrol)return ''
 return field('任务分组','<select data-prop="missionGroup">'+opt6('','未分组',r.missionGroup)+
  Object.entries(missionGroups6).map(([k,n])=>opt6(k,n,r.missionGroup)).join('')+'</select>')
}
const missionRowText6=r=>missionRule6()?.patrol?missionGroups6[r.missionGroup]||'未分组':''
// Count only the model variants actually fielded. An infantry commander may, for example, have taken a mount.
function missionTypes6(r){
 const types=org.missions.models.nonInfantry[r.id]
 if(!types)return ['Infantry']
 const counts=bodies(r)
 return types.filter((_,i)=>counts[i]>0)
}
function missionPrime6(r,d,p){
 if(!p||!org.missions)return ''
 const b=org.missions.bonuses[p]
 if(chartIndex(d).onlyMissionPrime&&!b)return '该分队只能选任务专属增益'
 if(!b)return ''
 if(b.mission!==force().mission)return '该增益须用于'+org.missions.choice.values[b.mission]
 if(b.vehicleOnly&&!missionTypes6(r).every(k=>k==='Vehicle'))return '仅限纯载具单位'
 return ''
}
function missionWarnings6(a,conf,block,at){
 const m=missionRule6(a),primary=chartIndex(a.dets[0]),titan=primary.i===policy.books.titans
 if(titan&&!m?.titan)conf('mission','泰坦序列须获任务明确许可，核心任务不可用。')
 // Existing rosters retain their choices so switching back to the original mission is reversible.
 for(const d of a.dets){
  const t=chartIndex(d)
  if(!missionChart6(t))block(d,t.cn+'不能用于当前任务或攻守方。')
 }
 if(!m)return
 const units=allRows(),data=org.missions.models,allies=a.dets.filter(d=>chartIndex(d).typ==='盟军')
 if(m.titan==='required'&&!titan)block(a.dets[0],'本任务要求使用泰坦序列主力。')
 if(m.points&&a.limit!==m.points)conf('limit','该任务要求分数上限为 '+m.points+' 分。')
 if(m.minimum&&a.limit<m.minimum)conf('limit','该任务要求分数上限至少为 '+m.minimum+' 分。')
 if(m.side&&a.side!==m.side)conf('side','该任务的所选一方须为'+m.side+'。')
 if(m.requireRole&&!units.some(r=>byID[r.id].role===m.requireRole))conf('mission','本任务须有至少一支'+roles[m.requireRole]+'单位。')
 if(m.requireUnit&&!units.some(r=>r.id===m.requireUnit))conf('mission','本任务须有'+byID[m.requireUnit].t+'。')
 if(m.maxAllies!=null&&allies.length>m.maxAllies)block(allies.at(-1),m.maxAllies?'本任务至多允许 '+m.maxAllies+' 支盟军分队。':'本任务禁止盟军分队。')
 if(m.allyFac)for(const d of allies){
  if(factionOf(d)!==m.allyFac)block(d,'本任务的盟军只限'+factions[m.allyFac]+'。')
  else if(m.doctrine&&a.doctrine!==m.doctrine)conf('doctrine','本任务盟军须采用'+policy.choices.doctrine.values[m.doctrine]+'。')
 }
 if(m.tzeentchMinimum&&!allies.some(d=>sum6(d.rows)>=m.tzeentchMinimum&&d.rows.every(r=>data.tzeentch.includes(r.id)))){
  conf('mission','须有一支全部由奸奇恶魔组成、至少 '+m.tzeentchMinimum+' 分的盟军分队。')
 }
 if(m.moreVehicles){
  const counted=units.map(missionTypes6)
  const tanks=counted.filter(ts=>ts.every(t=>t==='Vehicle')).length
  const other=counted.filter(ts=>!ts.includes('Vehicle')).length
  if(tanks<=other)conf('mission','纯载具单位有 '+tanks+' 支，须多于不含载具的 '+other+' 支单位。')
 }
 if(m.patrol){
  const patrol=sum6(units.filter(r=>r.missionGroup==='patrol')),total=sum6(units)
  if(2*patrol>total)conf('mission','巡逻队共 '+patrol+' 分，超过实编 '+total+' 分的一半。')
 }
 for(const [i,d] of a.dets.entries())for(const [j,r] of d.rows.entries()){
  const e=byID[r.id],issue=text=>at(i,j,e.t+' · '+text)
  if(m.types&&!missionTypes6(r).every(t=>m.types.includes(t)))issue('本任务只允许'+m.typeLabel+'模型。')
  if(m.excludeUnit===r.id)issue('本任务禁止选入该单位。')
  // A Titan has stationary weapon sections but moves with its legs. Only wholly immobile vehicles are excluded.
  if(m.mobile&&data.immobile.includes(r.id))issue('本任务禁止移动值为 0 或横线的模型。')
  if(m.noFly&&data.flyers.includes(r.id))issue('死亡地带的飞行器不能部署。')
  if(m.patrol){
   if(!Object.hasOwn(missionGroups6,r.missionGroup))issue('须指派到巡逻队或反应部队。')
   else if(r.missionGroup==='patrol'&&(data.superheavy.includes(r.id)||data.flyers.includes(r.id)))issue('超重型载具和飞行器必须编入反应部队。')
  }
 }
}
