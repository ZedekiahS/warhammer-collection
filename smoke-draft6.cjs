// Automatic and inventory-only muster using the fictional HH demo.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),{resolve}=require('node:path')
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined})
 try{
  const p=await browser.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href+'#army')
  const old=await p.evaluate(()=>{
   const a=force()
   setFac('Iron Warriors')
   a.limit=130
   const row=id=>({id,count:{},adj:0,prime:'',extra:'',note:''})
   owned=[1000,1001,1002].map(id=>({...row(id),fac:'Iron Warriors',n:1}))
   a.dets[0].rows.push({...row(1000),note:'on patrol'})
   a.dets.push({k:1,fac:'',rows:[]})
   keepOwn();redraw6()
   return [a,owned]
  })
  await p.click('[data-run="stock6"]')
  await p.reload()
  assert.deepEqual(await p.evaluate(()=>[armies.lists[0],owned]),old)
  assert.deepEqual(await p.evaluate(()=>[armies.lists.length,allRows().map(r=>r.id),sum6(allRows()),warnings()]),[2,[1000,1001,1002],130,[]])
  const blocked=await p.evaluate(()=>{
   const a=force(),other=owned.map(r=>({...r,fac:'Imperial Fists'}))
   return [draftArmy6(a,[]),draftArmy6(a,other),draftArmy6({...a,limit:129})].every(z=>z.issue&&!z.next)
  })
  assert.equal(blocked,true)
  assert.deepEqual(await p.evaluate(()=>{
   const held=owned.map(r=>({...r,stockMode:'old'}))
   const overall=ownSum(held)
   const refused=!!draftArmy6(force(),held).issue
   held.forEach(switchStock)
   return [overall.models===ownSum(owned).models,overall.squads,overall.pts,refused,!!draftArmy6(force(),held).next]
  }),[true,0,0,true,true])
  await p.evaluate(()=>{armies={active:0,lists:[{...blankArmy(1),fac:'Imperial Fists',limit:150}]};redraw6()})
  await p.click('[data-run="draft6"]')
  await p.reload()
  assert.equal(await p.evaluate(()=>armies.lists.length===1&&allRows().length>1&&!warnings().length&&allRows().every(r=>r.id!==1003)),true)
  assert.deepEqual(errors,[])
  console.log('HH demo auto-muster, command unlock, stock, preservation and reload passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
