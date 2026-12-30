const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),{resolve}=require('node:path')
const base=pathToFileURL(resolve('dist/codex/me.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL}),errors=[]
 const p=await browser.newPage({viewport:{width:360,height:840}})
 let step='setup'
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(7000)
 const go=s=>p.goto(new URL(s,base).href),click=s=>p.locator(s).first().click()
 const battle=k=>click('[data-battle="'+k+'"]'),review=k=>click('[data-review="'+k+'"]')
 const fill=(k,t)=>p.fill('dialog[open] [name='+k+']',String(t))
 const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
  [...document.querySelectorAll('dialog[open]')].every(el=>el.scrollWidth<=el.clientWidth+1)))
 const logs=()=>p.evaluate(()=>read(archiveKey).battles)
 const start=async()=>{
  await p.fill('[data-bl-edit] [name=opponent]','西港')
  await click('[data-bl-edit] [type=submit]');await p.waitForSelector('.bl-score')
 }
 const end=async()=>{await battle('end');await battle('finish');await p.waitForSelector('[data-battle=review]')}
 try{
  await go('demo.html#lists')
  const original=await p.evaluate(()=>{
   const a=army();a.name='起始军表';a.fac='lamp';a.limit=275
   const r=addRow(a,fresh(units.get('a2')));r.note='守桥';r.g['0:1 flood lamp']=1;save()
   return JSON.parse(localStorage.getItem(armyKey)).lists[0]
  })
  await go('me.html#battles/tow/0');await start()
  const first=(await logs())[0]
  assert.deepEqual(first.replay.last.lists[0].raw,original)
  await battle('step/score/1/1');await end();await battle('review')
  await review('round-0');await fill('reason','侧翼失守');await fill('idea','加入机动小队')
  await p.selectOption('dialog [name=metric]','score');await fill('goal',1);await fit()
  await click('dialog [type=submit]');await p.waitForSelector('[data-observation]')
  const result=(await logs())[0]
  assert.equal(result.observations[0].turn,0)
  await fit()
  step='change original'
  await go('demo.html#army')
  const changed=await p.evaluate(()=>{
   army().rows[0].note='后改的'
   army().name='已经改名';save();return JSON.parse(localStorage.getItem(armyKey)).lists[0]
  })
  const list=async()=>p.evaluate(()=>JSON.parse(localStorage.getItem(armyKey)).lists)
  const path='me.html#reviews/tow/'+first.battleId
  await go(path)
  await click('a[href*="#impact/trial/"]');await p.waitForSelector('#analysis form')
  await fit();step='conflict'
  await p.evaluate(()=>{
   const a=JSON.parse(localStorage.getItem(armyKey));a.lists[0].limit++
   localStorage.setItem(armyKey,JSON.stringify(a))
  })
  await click('#analysis form [type=submit]')
  await p.waitForSelector('#analysis [role=alert]:not(:empty)')
  assert.equal((await list()).length,1)
  step='clone'
  await p.reload()
  await click('#analysis form [type=submit]');await p.waitForURL(/#army$/)
  await p.waitForFunction(()=>typeof armies!=='undefined'&&armies.lists.length===2)
  const [kept,copy]=await list()
  assert.deepEqual(kept,{...changed,limit:changed.limit+1})
  assert.deepEqual(copy.rows,original.rows)
  assert.equal(copy.trialId,result.observations[0].id)
  assert.notEqual(copy.name,original.name)
  assert.equal(await p.evaluate(()=>localStorage.getItem(ownKey)),'[]')
  await p.evaluate(()=>{army().name='测试新配置';save()})
  step='trial'
  await go(path)
  assert.match(await p.innerText('[data-observation]'),/测试新配置/)
  await click('[data-observation] a[href^="#battles/"]');await start()
  await battle('step/score/0/1');await end()
  await go(path);await p.waitForSelector('.rv-game')
  assert.match(await p.innerText('.rv-game'),/1 · 达标/)
  assert.deepEqual((await logs())[0],result)
  const saved=await p.evaluate(async()=>{
   const snap=await archiveFiles.snapshot(),read=await archiveFiles.unpack(await archiveFiles.pack(snap))
   return [read.stamp===snap.stamp,JSON.parse(read.manifest.values[archiveKey]).battles[1].trialId]
  })
  assert.deepEqual(saved,[true,copy.trialId])
  await go('demo.html#impact/trial/'+first.battleId+'/'+copy.trialId)
  await p.waitForSelector('#analysis h1')
  assert.match(await p.innerText('#analysis'),/已建立实验军表/)
  assert.equal((await list()).length,2)
  assert.deepEqual(errors,[])
  console.log('Debrief passed: original snapshot, stale write protection, copy and rename, metrics and archive round trip.')
 }catch(e){
  console.error(step,errors,await p.evaluate(()=>[location.hash,document.querySelector('[role=alert]')?.textContent,document.querySelector('#analysis')?.innerText?.slice(0,240)]));throw e
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
