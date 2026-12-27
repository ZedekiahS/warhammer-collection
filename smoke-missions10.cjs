// Use the public fictional data so this test never requires the private mission packs.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {readFile}=require('node:fs/promises')
const home='https://archive.test/'
const named=n=>({n,en:'Harbour '+n,hint:'控制码头'})
const missions10={id:'port-10',title:'远灯港演习',sources:[],revision:'1',guide:[],layouts:[],
 deployments:['strike','incursion','asym'].map((kind,i)=>({...named('港湾'+i),kind,map:'port.png'})),
 primary:['normal','asym'].map((kind,i)=>({...named('守桥'+i),kind})),pool:[{code:'A',primary:0,deployment:0,layouts:[]}],
 twists:[{...named('机动'),effect:'adapt'}],
 challenges:[{...named('孤帆'),kind:'救援',move:'驶向东岸',goal:'抢滩',goalEn:'Crossing',vp:3}],
 cards:Array.from({length:12},(_,i)=>({...named('航线'+i),when:'轮末',tactical:'2',fixed:i<4?'1':undefined,
  swap:i===4?'mandatory':undefined,noTournament:i===3}))}
const missions40={id:'port-11',title:'远洋演习',sources:[],revision:'1',dispositions:[],cards:[],primary:[]}
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL})
 try{
  const me=(await readFile('dist/codex/me.html','utf8')).replace('"k": "tow"','"k": "40k"')
   .replace('const JOURNALS={}',()=>`const JOURNALS=${JSON.stringify({missions10,missions40})}`)
  const p=await browser.newPage({viewport:{width:390,height:860}})
  const errors=[],expected={eventFixed:3,combos:1,asym:1,adapt:0}
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>r.request().resourceType()==='document'?r.fulfill({contentType:'text/html',body:me}):r.abort())
  p.setDefaultTimeout(9000)
  const act=k=>p.click(`[data-battle="${k}"]`),first=k=>p.locator(`[data-battle^="${k}"]`).first().click()
  const choose=(field,v)=>p.selectOption(`[name=${field}]`,String(v))
  const submit=()=>p.click('[data-bl-edit] [type=submit]')
  const start=async()=>{
   await act('new')
   await choose('game','40k')
   await choose('edition40',10)
   await p.fill('[name=name]','东港');await p.fill('[name=opponent]','西港')
   assert.equal(await p.locator('[name=pack40]').count(),0)
   assert.equal(await p.locator('[name=pack10]').count(),1)
  }
  const last=()=>p.evaluate(()=>read(archiveKey).battles.at(-1))
  const count=async()=>assert.equal((await last()).decks[0].filter(c=>c.draw&&!c.result).length,2)
  const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
  await p.goto(home+'me.html#battles')
  await start()
  await choose('kind10','tournament')
  await choose('mode101','fixed')
  assert.equal(await p.locator('[name=pick1010] option').count(),expected.eventFixed+1)
  assert.equal(await p.locator('[name=pool10] option').count(),expected.combos)
  await choose('pick1010',0);await choose('pick1011',0)
  await submit();assert.match(await p.innerText('.bl-error'),/不同/)
  await choose('pick1011',1);await fits();await submit()
  const match=await last()
  assert.equal(match.editionNo,10);assert.equal(match.ops40.pool,0);assert.equal(match.ops40.twist,-1)
  assert.equal(match.decks[1].length,2)
  await act('deal40/0');await count()
  await first('pay40/0/');await count()
  assert.equal((await last()).ops40.paid[0],1)
  assert.equal(await p.locator('[data-battle^="pay40/"]').count(),0)
  await p.fill('[data-value=score][data-side="0"]','10');await act('next')
  assert.equal(await p.locator('[data-battle^="challenge10/"]').count(),0)
  await act('deal40/0');await count()
  await first('pay40/0/');await first('done/0/');await act('next');await act('deal40/0');await count()
  assert.equal((await last()).ops40.paid[0],2)
  assert.equal(await p.locator('[data-battle^="undo/"]').count(),0)
  await act('edit');await submit()
  await act('next');await act('next')
  assert.equal(await p.locator('[data-battle="next"]').count(),0)
  await act('back')
  await start()
  await choose('kind10','asym')
  assert.equal(await p.locator('[name=deployment10] option').count(),expected.asym+1)
  await choose('twist10',expected.adapt)
  await choose('mode101','fixed')
  await choose('pick1010',0);await choose('pick1011',1)
  await submit()
  await act('deal40/0')
  await first('adapt10/0/')
  assert.ok((await last()).ops40.pending[0])
  await act('next')
  assert.equal((await last()).rounds.length,1)
  await p.locator('[data-battle^="keep10/"]').last().click();await count()
  await p.locator('.bl-hand details').filter({hasText:'回合末更换'}).first().locator('summary').click()
  await first('trade10/1/')
  const trade=await last()
  assert.equal(trade.ops40.traded[1].turn,1)
  await p.fill('[data-value=score][data-side="1"]','6')
  await act('next');await act('challenge10/0/draw')
  const drawn=await last()
  assert.equal(drawn.ops40.challenges[0].turn,2)
  await act('challenge10/0/goal')
  assert.equal(await p.locator('[data-battle="challenge10/0/move"]').count(),0)
  await act('challenge10/0/undo');await act('challenge10/0/move')
  const saved=await last()
  assert.deepEqual(await p.evaluate(b=>{
   const copy=()=>structuredClone(b)
   const wrong=copy();wrong.editionNo=11
   const trick=copy();trick.ops40.challenges.push(trick.ops40.challenges[0])
   const mixing=copy();mixing.ops40.id=missionPack40?.id||'other';mixing.ops40.edition=11
   const deck=copy();deck.decks[0].find(c=>!c.draw).draw=1
   const missing=copy();missing.ops40.id='older-ten-release'
   return [b,wrong,trick,mixing,deck,missing].map(validBattle)
  },saved),[true,false,false,false,false,true])
  await p.reload();await act('open/1');await fits()
  assert.deepEqual(await last(),saved)
  await act('back');await start();await choose('pack10','custom')
  await p.locator('.bl-deckedit summary').click();await p.fill('[name=deck0]','船坞\n回港')
  await submit()
  const custom=await last()
  assert.equal(custom.editionNo,10);assert.equal(custom.ops40,undefined);assert.equal(custom.decks[0].length,2)
  await fits()
  assert.deepEqual(errors,[])
  console.log('10th edition missions, hand limits, Challenger, tournament and trade rules passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
