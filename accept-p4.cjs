// Run against a full local catalogue. Chromium uses a fresh profile for each run.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),{resolve}=require('node:path')
const base=process.argv[2]||pathToFileURL(resolve('dist/p4/index.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL})
 const ctx=await browser.newContext({viewport:{width:360,height:840}})
 const p=await ctx.newPage(),issues=[]
 let stage='setup'
 p.setDefaultTimeout(12000)
 p.on('pageerror',err=>issues.push([stage,err.message]))
 p.on('response',r=>{if(r.status()>=400)issues.push([stage,r.status(),r.url().slice(0,100)])})
 const go=href=>p.goto(new URL(href,base).href)
 const click=s=>p.locator(s).first().click()
 const cmd=k=>click('[data-sc="'+k+'"]'),action=k=>click('[data-battle="'+k+'"]')
 const fill=(k,v)=>p.fill('dialog[open] [name="'+k+'"]',String(v))
 const pick=(k,v)=>p.selectOption('dialog[open] [name="'+k+'"]',v)
 const save=async()=>{await click('dialog[open] [type=submit]');await p.waitForSelector('dialog[open]',{state:'hidden'})}
 const logs=()=>p.evaluate(()=>read(archiveKey))
 const get=k=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k)
 const fit=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=1&&
  [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)),stage)
 const start=async()=>{await click('[data-bl-edit] [type=submit]');await p.waitForSelector('.fc-desk');await fit()}
 const end=async side=>{
  await action('step/score/'+side+'/1');await action('end');await action('finish');await p.waitForSelector('[data-battle=review]')
 }
 const shot=async label=>{
  await fit()
  if(process.env.P4_SHOTS)await p.screenshot({path:resolve(process.env.P4_SHOTS,'p4-'+label+'.png')})
 }
 try{
  await go('index.html')
  const games=await p.evaluate(()=>GAMES),expected={}
  assert.equal(games.length,5)
  for(const g of games)for(const no of g.army10?[11,10]:[0]){
   const key=no===10?'10-0':'0',href=g.href+(no===10?'?edition=10':''),id=g.k+no
   const bank=no===10?g.army10:g.army
   stage='army '+id
   await p.setViewportSize({width:({hh:360,'40k':390,kt:1024,aos:768,tow:320})[g.k],height:840})
   await go(href+'#lists')
   const unit=await p.evaluate(g=>{
    if(g.k==='hh'){
     force().fac=cards[0].fac
     force().dets[0].rows=[{id:1000,adj:0,count:{},note:'',prime:'',extra:''}]
     keep();addOwn(1000)
     return briefOf().lists[0].field.units[0]
    }
    const u=G.units.find(x=>x.buy&&!x.stockOnly&&!x.buy.feature&&!x.buy.mixed&&!x.buy.own&&!A.allyOnly?.includes(x.f))
    enlist(army(),u);if(!owned.length)addOwn(u);save()
    return brief().lists[0].field.units[0]
   },g)
   await p.reload()
   const original=(await get(bank)).lists[0]
   stage='inspection '+id
   const inspect='me.html#planning/'+g.k+'/inspect-'+key
   await go(inspect)
   await click('[data-mi-edit="0"]');await fill('lot0',unit.q)
   if(g.k==='kt'){
    assert.ok(unit.baseSize)
    assert.equal(await p.inputValue('dialog [name=spec]'),unit.baseSize)
    await fill('actual',unit.baseSize)
   }else await pick('base','yes')
   await pick('weapon','yes');await pick('shape','original')
   const png=await p.evaluate(()=>document.createElement('canvas').toDataURL().split(',')[1])
   await p.setInputFiles('[name=photo]',{name:'inspection.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')})
   await fit();await save();await p.waitForSelector('[data-mi-row="0"][data-done=true]')
   await shot('inspection-'+id)
   stage='loan '+id
   await go('me.html#care/'+g.k+'/lot-0')
   await fill('person','北门俱乐部');await fill('qty',1);await fit();await save()
   const ticket=(await logs()).planning.care[0]
   assert.equal(ticket.game,g.k)
   assert.equal((await get(g.own))[0].craft.holds[0].n,1)
   await shot('loan-'+id)
   await go(inspect);await p.waitForSelector('[data-mi-row="0"]')
   assert.match(await p.innerText('[data-mi-row="0"]'),/批次待复核/)
   await go(href+'#owned')
   assert.equal(await p.evaluate(k=>bench.local(JSON.parse(localStorage.getItem(k))).length,g.own),0)
   await go('me.html#care/'+g.k)
   await click('[data-care="settle-'+ticket.id+'"]');await save()
   const stock=await get(g.own)
   assert.equal(stock[0].craft.holds,undefined)
   await go(inspect);await p.waitForSelector('[data-mi-row="0"][data-done=true]')
   stage='agreement '+id
   await go('me.html#events/'+g.k+'/list-'+key)
   await fill('label','周末对战 '+id);await fill('place','北厅');await fill('rival','守军')
   await pick('state','yes');await save()
   await click('[data-saga] [href^="#checks/"]')
   await cmd('consent')
   assert.equal(await p.inputValue('dialog [name=book]'),no?'第 '+no+' 版':g.edition)
   await fill('mission','夺取补给站');await pick('first','2')
   await fill('terrain','中央高地，左侧废墟');await fill('witness','同桌核对')
   await p.check('dialog [name=sign]');await fit();await save()
   const m=(await logs()).chronicle.meets[0]
   assert.equal(m.edition,no);assert.equal(m.team,original.name)
   await click('[data-head] [href*="/event-"]')
   assert.equal(await p.inputValue('[data-bl-edit] [name=mission]'),'夺取补给站')
   await start()
   const battle=(await logs()).battles.at(-1)
   assert.equal(battle.meetId,m.id)
   assert.equal(battle.rounds[0].table.starter,1)
   assert.equal(battle.replay.edition,no)
   assert.equal(battle.replay.last.lists[0].lines[0].name,unit.n)
   await end(1);await action('check')
   await p.waitForSelector('.mc-sheet')
   assert.match(await p.innerText('.mc-sheet'),/记录已变/)
   await cmd('consent');await fill('call0','首轮得分按现场裁定')
   await fill('witness','同桌核对');await p.check('dialog [name=sign]');await save()
   assert.match(await p.innerText('.mc-sheet'),/当面已核对/)
   await shot('check-'+id)
   stage='review '+id
   const path='me.html#reviews/'+g.k+'/'+battle.battleId
   await go(path);await click('[data-review="round-0"]')
   await pick('unit','第 1 队 · '+unit.n)
   await fill('reason','首轮未能占据中央目标');await fill('idea','改从左翼进入')
   await pick('metric','score');await fill('goal',1);await fit();await save()
   const source=(await logs()).battles.at(-1)
   const trial=source.observations[0].id
   await click('[data-observation] a[href*="#impact/trial/"]')
   await p.waitForSelector('#analysis form')
   await shot('trial-'+id)
   assert.equal((await get(bank)).lists.length,1)
   const stale=await ctx.newPage()
   await stale.goto(new URL(href+'#army',base).href)
   await click('#analysis form [type=submit]');await p.waitForURL(/#army$/)
   await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k))?.lists?.length===2,bank)
   const lists=(await get(bank)).lists
   assert.deepEqual(lists[0],original)
   assert.equal(lists[1].trialId,trial)
   assert.notEqual(lists[1].name,original.name)
   assert.deepEqual(await get(g.own),stock)
   expected[bank]=lists
   const blocked=await stale.evaluate(g=>{
    if(g.k==='hh'){force().name='过期窗口';keep();return saveError}
    army().name='过期窗口';save();return unsaved
   },g)
   await stale.close()
   assert.equal(blocked,true)
   assert.deepEqual((await get(bank)).lists,lists)
   stage='replay '+id
   await go(path);await click('[data-observation] a[href^="#battles/"]')
   await p.fill('[data-bl-edit] [name=opponent]','友军');await start();await end(0)
   await go(path);await p.waitForSelector('.rv-game')
   assert.match(await p.innerText('.rv-game'),/1 · 达标/)
   assert.ok((await p.innerText('.rv-game small')).includes('第 1 队 · '+unit.n))
   assert.match(await p.innerText('[data-observation]'),/1 \/ 1 场达标/)
   await shot('review-'+id)
   const log=await logs()
   assert.equal(log.battles.at(-1).trialId,trial)
   assert.deepEqual(log.battles.at(-2),source)
   assert.deepEqual(issues,[])
   console.log(id,unit.n,'inspection, stock, match and trial OK')
  }
  stage='archive'
  for(const [k,xs] of Object.entries(expected))assert.deepEqual((await get(k)).lists,xs)
  assert.equal(Object.keys(expected).length,6)
  const result=await p.evaluate(async()=>{
   const s=await archiveFiles.snapshot(),r=await archiveFiles.unpack(await archiveFiles.pack(s))
   const j=JSON.parse(r.manifest.values[archiveKey])
   return [r.stamp===s.stamp,j.planning.inspections.length,j.planning.care.length,j.chronicle.checks.length,
    j.battles.filter(x=>x.trialId).length,j.battles.filter(x=>x.replay).length]
  })
  assert.deepEqual(result,[true,6,6,6,6,12]);assert.deepEqual(issues,[])
  console.log('Five games and both 40K editions, original lists, twelve snapshots and archive verified.')
  stage='transfer with open tickets'
  for(const g of games){
   await go('me.html#care/'+g.k+'/lot-0');await fill('person','转移验证');await fill('qty',1);await save()
  }
  const signature=async page=>page.evaluate(async()=>{
   const s=await archiveFiles.snapshot()
   return [s.stamp,s.summary.care,s.summary.inspections,s.summary.checks,s.manifest.documents.length]
  })
  await go('me.html#backup')
  const before=await signature(p)
  assert.deepEqual(before.slice(1),[11,6,6,1])
  const [dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-full-out]')])
  const q=await browser.newPage({viewport:{width:360,height:800}})
  q.setDefaultTimeout(10000);q.on('pageerror',e=>issues.push(e.message))
  const visit=hash=>q.goto(new URL('me.html#'+hash,base).href)
  await visit('backup')
  await q.setInputFiles('[data-full-file]',{name:'device.whpack',mimeType:'application/octet-stream',buffer:await require('fs/promises').readFile(await dl.path())})
  await q.click('[data-full-apply]')
  await q.waitForFunction(()=>document.querySelector('[data-full-status]')?.textContent.includes('已恢复完整档案'))
  assert.deepEqual(await signature(q),before)
  for(const g of games){
   stage='check restore '+g.k
   await visit('planning/'+g.k+'/inspect-0')
   await q.waitForSelector('[data-mi-row="0"]')
   const openPhoto=async row=>{
    await q.waitForSelector(row+' [data-model-photo] img[src]')
    await q.click(row+' [data-model-photo]')
    await q.waitForFunction(()=>document.querySelector('dialog[open] .mi-full')?.naturalWidth>0)
    await q.keyboard.press('Escape')
    await q.waitForSelector('dialog[open]',{state:'hidden'})
   }
   await openPhoto('[data-mi-row="0"]')
   if(g.army10){
    assert.equal(await q.locator('.mi-archive [data-model-photo]').count(),1)
    assert.doesNotMatch(await q.innerText('.mi-archive summary'),/请重新核对/)
    await q.click('.mi-archive summary')
    await openPhoto('.mi-archive')
   }
   await q.waitForSelector('[data-model-photo] img[src]')
   assert.match(await q.innerText('[data-mi-row="0"]'),/批次待复核/)
   await visit('care/'+g.k);await q.click('[data-care^=settle-]');await q.click('dialog[open] [type=submit]')
   await q.waitForSelector('dialog[open]',{state:'hidden'})
   await visit('planning/'+g.k+'/inspect-0');await q.waitForSelector('[data-mi-row="0"][data-done=true]')
   if(g.army10){await visit('planning/'+g.k+'/inspect-10-0');await q.waitForSelector('[data-mi-row="0"][data-done=true]');await openPhoto('[data-mi-row="0"]')}
   console.log('photo and loan restored',g.k)
  }
  assert.deepEqual(await signature(p),before)
  assert.notEqual((await signature(q))[0],before[0])
  assert.deepEqual(issues,[])
  console.log('Clean profile import, five active loans, six inspections, one deduplicated private photo, all loans settled on target only.')
 }catch(err){
  if(process.env.P4_SHOTS){
   await p.screenshot({path:resolve(process.env.P4_SHOTS,'p4-last.png'),fullPage:true})
   console.error(await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,
    [...document.querySelectorAll('body *')].filter(el=>el.getBoundingClientRect().right>innerWidth+1).slice(0,20).map(el=>[el.localName,el.className,el.offsetWidth])]))
  }
  console.error(stage,issues,await p.evaluate(()=>[location.hash,document.querySelector('[role=alert]')?.innerText,
   document.querySelector('#analysis')?.innerText?.slice(0,430),document.querySelector('dialog[open]')?.innerText?.slice(-210)]))
  throw err
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
