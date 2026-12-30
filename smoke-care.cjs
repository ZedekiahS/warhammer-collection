// Real browser storage. A second open ticket must not free another model.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),{resolve}=require('node:path')
const base=pathToFileURL(resolve('dist/codex/me.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL}),errors=[]
 const p=await browser.newPage({viewport:{width:340,height:850}})
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6000)
 const go=s=>p.goto(base+'#'+s),click=s=>p.click(s)
 const pick=(k,v)=>p.selectOption('dialog[open] [name='+k+']',v)
 const fill=(k,v)=>p.fill('dialog[open] [name='+k+']',String(v))
 const submit=()=>click('dialog[open] [type=submit]')
 const care=k=>click('[data-care="'+k+'"]')
 const saved=()=>p.evaluate(()=>read(archiveKey).planning?.care||[])
 const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
  [...document.querySelectorAll('dialog[open]')].every(el=>el.scrollWidth<=el.clientWidth+1)))
 const stock=()=>p.evaluate(()=>{
  const r=read(kitGame('tow').own)[0],plan=read(archiveKey).planning
  return [r.n,bench.away(r.craft),bench.usable(r,10),bench.local([r])[0]?.n||0,bench.allocations(r,'kt',0)[0].available,kitCare.consistent(plan?.care,'tow',[r])]
 })
 const settle=async(v,n,step='')=>{
  await care('settle-'+v.id);await pick('step',step);await fill('qty',n)
  await fill('note','返程后清点');await fit();await submit();await p.waitForSelector('dialog[open]',{state:'hidden'})
 }
 try{
  await go('friends')
  await p.evaluate(()=>{
   const g=kitGame('tow'),unit={k:'a',n:'斥候',q:5,hp:1,gear:'短弓'}
   const stock={u:'a',s:'5',n:2,g:{},note:'主力',craft:{...bench.fresh(10),tag:'our-lot',stages:[0,0,0,0,10],
    links:[{game:'kt',edition:0,unit:'x',name:'探子',size:'',ok:true,n:10}]}}
   localStorage.setItem(g.army,JSON.stringify({active:0,lists:[{name:'北岸',fac:'lamp',dets:[],rows:[{u:'a',g:{}}]}]}))
   localStorage.setItem(g.own,JSON.stringify([stock]))
   const m={list:'军表',lists:[{i:0,n:'北岸',u:'1 队',f:'守军',text:'测试',field:{units:[unit],rules:[]}}],
    own:{items:[{card:'a',name:'斥候',models:10,detail:'短弓'}],n:10,f:[['灯塔','10 个']]}}
   localStorage.setItem(g.mine,JSON.stringify(m))
   const d=chronicleData.empty()
   d.friends.push({id:'friend',by:'',name:'同伴',games:['tow'],area:'',note:'',contact:''})
   localStorage.setItem(archiveKey,JSON.stringify({version:1,chronicle:d,battles:[],purchases:[]}))
  })
  await go('planning/tow/inspect-0');await click('[data-mi-edit="0"]');await fill('lot0',5);await submit()
  await go('workshop')
  await click('a[href="#care/tow/lot-0"]');await pick('friend','friend');await fill('qty',3)
  await fill('date','2020-05-10');await fill('due','2020-05-11');await fit();await submit()
  await p.waitForSelector('[data-case]');await fit()
  assert.match(await p.innerText('[data-care-body]'),/同伴/)
  assert.match(await p.innerText('[data-case]'),/已逾期/)
  assert.deepEqual(await stock(),[2,3,7,1,7,true])
  const ticket=(await saved())[0]
  await settle(ticket,1)
  assert.deepEqual(await stock(),[2,2,8,1,8,true])
  await settle(ticket,1,'repair')
  assert.deepEqual(await stock(),[2,2,8,1,8,true])
  const repair=(await saved())[0]
  assert.equal(repair.kind,'repair')
  await settle(ticket,1)
  assert.deepEqual(await stock(),[2,1,9,1,9,true])
  const rolled=await p.evaluate(async()=>{
   const s=await archiveFiles.snapshot(),r=await archiveFiles.unpack(await archiveFiles.pack(s))
   return [s.stamp===r.stamp,s.summary.care]
  })
  assert.deepEqual(rolled,[true,2])
  await settle(repair,1)
  assert.deepEqual(await stock(),[2,0,10,2,10,true])
  await go('planning/tow/pack-0')
  await click('[data-plan="note-0"]');await pick('issue','丢失');await fill('note','草丛旁');await submit()
  await click('[href="#care/tow/trip-0.0"]')
  assert.equal(await p.inputValue('[name=lot]'),'0')
  assert.equal(await p.inputValue('[name=note]'),'草丛旁')
  await submit();await p.waitForSelector('dialog[open]',{state:'hidden'})
  assert.deepEqual(await stock(),[2,1,9,1,9,true])
  const lost=(await saved())[0]
  assert.equal(lost.id,await p.evaluate(()=>read(archiveKey).planning.trips[0].items[0].care))
  await settle(lost,1)
  await go('care/tow/lot-0')
  await pick('kind','paint');await fill('qty',4)
  await p.evaluate(()=>{
   const put=Storage.prototype.setItem
   Storage.prototype.setItem=function(k,v){
    if(k===archiveKey){Storage.prototype.setItem=put;throw new DOMException('Full','QuotaExceededError')}
    return put.call(this,k,v)
   }
  })
  await submit();await p.waitForSelector('dialog[open] [role=alert]:not(:empty)')
  assert.deepEqual(await stock(),[2,0,10,2,10,true])
  assert.equal((await saved()).length,3)
  await submit();await p.waitForSelector('dialog[open]',{state:'hidden'})
  assert.deepEqual(await stock(),[2,4,6,1,6,true])
  await settle((await saved())[0],4)
  const conflicts=await p.evaluate(()=>{
   const data=read(archiveKey),plan=data.planning,field=read(kitGame('tow').mine).lists[0].field
   const t={game:'tow',name:'北岸',fac:'守军',points:'1 队',text:'测试',i:0,field}
   const other={...t,name:'南岸',i:1}
   const events=[t,other].map((v,i)=>({id:'e'+i,team:v.name,game:'tow',edition:0,status:'yes',start:new Date(Date.now()+86400000).toISOString(),minutes:60}))
   data.chronicle.meets=events
   const copy=structuredClone(plan.inspections[0])
   copy.id=supplyPlan.teamKey(other);copy.signature=modelChecks.forTeam(other,plan).active.signature
   plan.inspections.push(copy)
   const trip=supplyPlan.trip(other,plan);trip.items[0].out=true;plan.trips.push(trip)
   const check=()=>kitCare.overlaps(t,[t,other],plan,data)
   const first=check()
   events[1].status='cancel';trip.items[0].back=true
   return [first.length,check().length]
  })
  assert.deepEqual(conflicts,[2,0])
  await go('planning/tow/pack-0')
  assert.match(await p.innerText('.pl-totals'),/待处理 0/)
  await click('[href="#care/tow/trip-0.0"]')
  await submit();await p.waitForSelector('dialog[open]',{state:'hidden'})
  const issue=(await saved())[0]
  await settle(issue,1,'repair')
  const link=(await saved())[0]
  assert.equal(link.ticket,issue.id)
  await go('planning/tow/pack-0')
  assert.match(await p.innerText('.pl-totals'),/待处理 1/)
  await click('[href="#care/tow/view-'+link.id+'"]')
  await settle(link,1,'paint')
  const paint=(await saved())[0]
  assert.equal(paint.ticket,issue.id)
  await go('planning/tow/pack-0')
  assert.equal(await p.locator('[href="#care/tow/trip-0.0"]').count(),0)
  await click('[href="#care/tow/view-'+paint.id+'"]')
  await settle(paint,1)
  await go('planning/tow/pack-0')
  assert.match(await p.innerText('.pl-totals'),/待处理 0/)
  assert.deepEqual(await stock(),[2,0,10,2,10,true])
  assert.deepEqual(errors,[])
  console.log('Care passed: partial loans, repair transfer, loss follow-up, real availability, shared links, conflicts, restore and rollback.')
 }catch(e){console.error(errors,await p.evaluate(()=>[location.hash,[...document.querySelectorAll('[role=alert]')].map(s=>s.innerText)]));throw e}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
