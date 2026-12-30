// The journal keeps its own identities. Reordering a roster, renaming a player or
// deleting an inventory lot must never transfer a history to the next item.
const chronicleData=(()=>{
 const empty=()=>({forces:[],campaigns:[],entries:[],works:[],notes:[],friends:[],meets:[],posts:[],profile:null})
 const id=s=>typeof s==='string'&&/^[a-z0-9-]{1,90}$/.test(s)
 const opt=s=>s===''||id(s)
 const str=(s,max=160)=>typeof s==='string'&&s.length<=max
 const name=(s,max)=>str(s,max)&&!!s.trim()
 const game=g=>GAMES.some(x=>x.k===g)
 const gameList=a=>Array.isArray(a)&&a.every(game)&&a.length===new Set(a).size
 const version=v=>game(v.game)&&(v.game==='40k'?[10,11].includes(v.edition):v.edition===0)
 const date=s=>str(s,10)&&/^\d{4}-\d\d-\d\d$/.test(s)&&!s.startsWith('0000')&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s
 const time=s=>str(s,24)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s
 const qty=(n,lo=0,hi=99999)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi
 const file=f=>f&&str(f.name,300)&&/^[0-9a-f]{64}$/.test(f.hash)&&str(f.hash,64)&&['image/jpeg','image/png','image/webp'].includes(f.type)
 const profile=v=>v&&id(v.id)&&name(v.name,80)&&str(v.contact,200)&&gameList(v.games)
 const edition=b=>b.game==='40k'?(b.editionNo||b.ops40?.edition||11):0
 const same=(a,b)=>a.game===b.game&&a.edition===b.edition
 const compatible=(a,b)=>a.game===b.game&&a.edition===edition(b)
 const outcome=b=>{
  const [x,y]=operations.totals(b)
  return b.override||operations.decision(b)||(x===y?'draw':x>y?'win':'loss')
 }
 const result={win:'胜',draw:'平',loss:'负'}
 const record=b=>({id:b.battleId,date:b.date,opponent:b.opponent,mission:b.mission||livePack40(b)?.title||'',points:operations.totals(b),result:outcome(b)})
 const points=r=>r.points.join(' － ')+'　'+result[r.result]
 const status={draft:'筹备中',live:'进行中',closed:'已完结'}
 const response={pending:'待答复',yes:'已确认',no:'已婉拒',cancel:'已取消'}
 const publicTypes={work:'作品',tale:'故事',report:'战报',list:'军表',message:'动态',reply:'评论'}
 const appointment=v=>version(v)&&time(v.start)&&qty(v.minutes,15,1440)&&name(v.place,240)&&str(v.format)&&str(v.rules,1000)
 const uniq=a=>new Set(a.map(v=>v.id)).size===a.length
 const units=a=>Array.isArray(a)&&a.every(v=>v&&id(v.id)&&name(v.name)&&str(v.role,320)&&date(v.since)&&str(v.story,3000)&&str(v.card,500)&&
  (v.hh==null||qty(v.hh,0,9999999))&&str(v.gear,1000)&&typeof v.retired==='boolean')&&uniq(a)
 const feat=v=>v&&id(v.id)&&qty(v.xp)&&qty(v.kills)&&str(v.honour,320)&&str(v.scar,320)&&str(v.upgrade,320)&&typeof v.healed==='boolean'
 const meet=v=>appointment(v)&&str(v.status)&&Object.hasOwn(response,v.status)&&opt(v.friend)&&opt(v.campaign)&&str(v.team,500)&&
  str(v.rival,160)&&str(v.note,1000)&&opt(v.host)&&qty(v.rev,1,999999)&&str(v.reply,500)&&(v.replyAt==null||time(v.replyAt))&&(!v.replyBy||id(v.replyBy))
 const post=v=>game(v.game)&&str(v.kind)&&Object.hasOwn(publicTypes,v.kind)&&name(v.author,80)&&id(v.by)&&time(v.at)&&str(v.body,30000)&&
  (v.image===null||file(v.image))&&opt(v.parent)&&(!!v.parent===(v.kind==='reply'))&&typeof v.star==='boolean'&&typeof v.mine==='boolean'
 function valid(d){
  if(!d||d.profile!==null&&!profile(d.profile))return false
  if(d.checks!==undefined&&(!Array.isArray(d.checks)||!d.checks.every(v=>v&&matchCheck.valid(v))||!uniq(d.checks)))return false
  for(const key of Object.keys(empty())){
   if(key==='profile')continue
   const rows=d[key]
   if(!Array.isArray(rows)||!rows.every(x=>x&&id(x.id)&&name(x.name))||!uniq(rows))return false
  }
  const forces=new Map(d.forces.map(f=>[f.id,f])),campaigns=new Map(d.campaigns.map(c=>[c.id,c]))
  if(!d.forces.every(f=>version(f)&&str(f.fac,320)&&date(f.since)&&str(f.leader)&&str(f.colours,300)&&str(f.story,6000)&&str(f.team,500)&&(f.badge===null||file(f.badge))&&units(f.units)))return false
  if(!d.campaigns.every(c=>version(c)&&forces.has(c.force)&&same(c,forces.get(c.force))&&str(c.status)&&Object.hasOwn(status,c.status)&&
    date(c.since)&&str(c.place)&&str(c.goal,1000)&&str(c.rules,3000)&&str(c.resource,40)&&qty(c.initial,-99999)))return false
  const counted=new Set()
  return d.entries.every(e=>{
   const c=campaigns.get(e.campaign)
   if(!c||!date(e.date)||!str(e.story,6000)||!qty(e.change,-99999)||!Array.isArray(e.feats)||!e.feats.every(feat)||!uniq(e.feats))return false
   const members=new Set(forces.get(c.force).units.map(u=>u.id))
   if(!e.feats.every(v=>members.has(v.id)))return false
   const r=e.report
   if(r===null)return true
   if(!r||!id(r.id)||counted.has(r.id))return false
   counted.add(r.id)
   return date(r.date)&&str(r.opponent,300)&&str(r.mission,500)&&str(r.result)&&Object.hasOwn(result,r.result)&&Array.isArray(r.points)&&r.points.length===2&&r.points.every(Number.isFinite)
  })&&d.works.every(w=>game(w.game)&&date(w.date)&&str(w.unit,320)&&str(w.story,3000)&&opt(w.recipe)&&opt(w.force)&&
    (!w.force||forces.get(w.force)?.game===w.game)&&Array.isArray(w.photos)&&w.photos.length>=1&&w.photos.length<=8&&w.photos.every(file))&&
   d.notes.every(v=>game(v.game)&&date(v.date)&&str(v.kind,40)&&str(v.story,6000)&&str(v.url,2048)&&studioData.url(v.url)&&opt(v.force)&&(!v.force||forces.get(v.force)?.game===v.game))&&
   d.friends.every(v=>profile(v)&&str(v.note,1000)&&str(v.area)&&opt(v.by))&&
   d.meets.every(v=>meet(v)&&(!v.friend||d.friends.some(f=>f.id===v.friend))&&(!v.campaign||campaigns.has(v.campaign)&&same(v,campaigns.get(v.campaign))))&&
   d.posts.every(p=>post(p)&&(!p.parent||d.posts.some(x=>x.id===p.parent&&!x.parent&&x.game===p.game)))
 }
 function files(d){
  const out=new Map()
  if(d)for(const f of [...d.forces.map(v=>v.badge),...d.works.flatMap(w=>w.photos),...d.posts.map(p=>p.image)]){
   if(f)out.set(f.hash,f.type)
  }
  return out
 }
 function teamOf(v,teams){
  const hits=teams.filter(t=>compatible(v,t)&&v.team&&t.name===v.team)
  return hits.length===1?hits[0]:null
 }
 // Keep the written account if a source battle is removed. Until it is relinked
 // it does not contribute a second result or award points by accident.
 function history(d,battles,c){
  const rows=d.entries.filter(e=>e.campaign===c.id)
  const total={win:0,draw:0,loss:0,played:0,pool:c.initial,members:new Map(),rows:[]}
  for(const e of rows){
   const b=e.report&&battles.find(x=>x.battleId===e.report.id&&compatible(c,x))
   const issue=!e.report?'':!b?'原战报已移除':!b.done?'对战已恢复编辑':''
   const r=b?.done?record(b):e.report
   total.rows.push({e,issue,r,changed:!!r&&JSON.stringify(r)!==JSON.stringify(e.report)})
   if(issue)continue
   if(r){total.played++;total[r.result]++}
   total.pool+=e.change
   for(const feat of e.feats){
    const u=total.members.get(feat.id)||{played:0,xp:0,kills:0,log:[]}
    if(r)u.played++
    u.xp+=feat.xp;u.kills+=feat.kills
    u.log.push({date:r?.date||e.date,caption:e.name,feat})
    total.members.set(feat.id,u)
   }
  }
  total.rows.sort((a,b)=>(b.r?.date||b.e.date).localeCompare(a.r?.date||a.e.date))
  return total
 }
 const overlap=(a,b)=>a.id!==b.id&&[a,b].every(v=>['pending','yes'].includes(v.status))&&
   Date.parse(a.start)<Date.parse(b.start)+60000*b.minutes&&Date.parse(b.start)<Date.parse(a.start)+60000*a.minutes
 return {empty,valid,files,id,str,name,file,date,game,gameList,profile,version,appointment,time,publicTypes,response,edition,same,compatible,outcome,result,record,points,status,teamOf,history,overlap}
})()
