// Both perspectives, including a tie in totals with different round allocations.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{readFile}=require('node:fs/promises')
const {pathToFileURL}=require('node:url'),{resolve}=require('node:path')
const base=process.argv[2]||pathToFileURL(resolve('dist/codex/me.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL}),errors=[]
 const [a,b]=await Promise.all([320,800].map(width=>browser.newPage({viewport:{width,height:860}})))
 const open=(p,s)=>p.goto(base+'#'+s),sc=(p,k)=>p.click('[data-sc="'+k+'"]')
 const form=p=>p.click('dialog[open] [type=submit]'),close=p=>p.click('dialog[open] header button')
 const fill=(p,k,v)=>p.fill('dialog[open] [name='+k+']',v)
 const fit=async p=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
  [...document.querySelectorAll('dialog[open]')].every(e=>e.scrollWidth<=e.clientWidth+1)))
 const card=async p=>{
  await sc(p,'export-check')
  const [file]=await Promise.all([p.waitForEvent('download'),sc(p,'save-card')])
  await close(p)
  const raw=await readFile(await file.path())
  assert.doesNotMatch(raw.toString(),/机密|\.army|private|姓名|opponent|battleId|decks|note|contact|witness/)
  return raw
 }
 const receive=async(p,buffer,rejection)=>{
  await sc(p,'open')
  await p.setInputFiles('[data-card-file]',{name:'check.whpost',mimeType:'application/json',buffer})
  await sc(p,'read')
  if(rejection){
   await p.waitForSelector('dialog[open] [role=alert]:not(:empty)')
   assert.match(await p.innerText('dialog[open] [role=alert]'),rejection)
   await close(p);return
  }
  await p.waitForSelector('[data-sc=accept]');await fit(p)
  if(await p.locator('dialog [name=target] option').count()>1){
   assert.equal(await p.inputValue('dialog [name=target]'),'')
   await sc(p,'accept')
   await p.waitForSelector('dialog[open] [role=alert]:not(:empty)')
   assert.match(await p.innerText('dialog[open] [role=alert]'),/请先选择/)
   await p.selectOption('dialog [name=target]','0')
  }
  await sc(p,'accept')
  await p.waitForSelector('dialog[open]',{state:'hidden'})
 }
 const data=p=>p.evaluate(()=>read(archiveKey))
 const confirm=async(p,copy=false)=>{
  await sc(p,'consent')
  if(copy)await sc(p,'fill-peer')
  else await fill(p,'terrain','城门与壕沟')
  await p.check('[name=sign]');await fit(p);await form(p)
  await p.waitForSelector('[data-sc=export-check]')
 }
 try{
  for(const [p,first] of [[a,true],[b,false]]){
   p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6000)
   await open(p,'friends')
   await p.evaluate(first=>{
    const d=chronicleData.empty()
    d.profile={id:first?'alpha':'beta',name:first?'北门':'南门',games:[],contact:'机密'}
    const r=(i,j)=>({score:[i,j],note:'机密',cp:[1,2]})
    const battle={game:'tow',date:'2026-10-03',battleId:first?'battle-a':'battle-b',name:'首战',opponent:'姓名',fac:'',text:'机密',points:'',
     done:true,mission:'守住要塞',rounds:first?[r(1,2),r(3,1)]:[r(2,2),r(1,2)],override:'',decks:[[],[]]}
    const battles=[battle]
    if(!first)battles.push({...battle,battleId:'battle-c',name:'下次约战'})
    localStorage.setItem(archiveKey,JSON.stringify({version:1,chronicle:d,battles,purchases:[]}))
   },first)
   await open(p,'battles')
   await p.click('[data-battle="open/0"]');await p.click('[data-battle=check]')
  }
  await confirm(a)
  const c=await card(a),before=(await data(b)).battles
  assert.equal(JSON.parse(c).item.slip.book,'The Old World')
  await receive(b,c);await confirm(b,true);await fit(b)
  assert.equal(await b.locator('.mc-diff').count(),2)
  assert.deepEqual((await data(b)).battles,before)
  const back=await card(b)
  await receive(a,back);await fit(a)
  assert.equal(await a.locator('.mc-diff').count(),2)
  assert.match(await a.innerText('.mc-sheet'),/第 1 轮、 第 2 轮|第 1 轮、第 2 轮/)
  await receive(a,back,/已收到/)
  const bad=JSON.parse(back)
  bad.item.slip.rows[0].pts=[-2,0.1]
  await receive(a,Buffer.from(JSON.stringify(bad)),/格式/)
  await b.evaluate(()=>{
   const v=read(archiveKey)
   v.battles[0].rounds[0].score=[2,1];v.battles[0].rounds[1].score=[1,3]
   localStorage.setItem(archiveKey,JSON.stringify(v));draw()
  })
  assert.equal(await b.locator('[data-sc=export-check]').count(),0)
  assert.match(await b.innerText('.mc-sheet'),/请重核/)
  await confirm(b,true);await receive(a,await card(b))
  assert.match(await a.innerText('.mc-sheet'),/双方一致/)
  await receive(a,back,/更新版本/)
  await open(a,'events')
  await sc(a,'new');await fill(a,'label','桥头保卫战');await fill(a,'place','据点')
  await a.selectOption('dialog [name=game]','tow');await form(a)
  await a.click('[data-saga] [href^="#checks/"]')
  await sc(a,'consent')
  await a.selectOption('[name=first]','2');await fill(a,'witness','当面姓名')
  await a.check('[name=sign]');await form(a)
  assert.match(await a.innerText('.mc-sheet'),/当面已核对/)
  const invite=JSON.parse(await card(a))
  assert.equal(invite.item.slip.first,2)
  await a.click('[data-head] [href*="/event-"]')
  assert.equal(await a.locator('[data-bl-edit] [name=name]').evaluate(e=>e.validity.valueMissing),true)
  await a.fill('[data-bl-edit] [name=name]','北门')
  await a.fill('[name=opponent]','同桌')
  await a.click('[data-bl-edit] [type=submit]');await a.waitForSelector('.bl-score')
  const played=(await data(a)).battles.at(-1)
  assert.equal(played.rounds[0].table.starter,1)
  assert.equal(played.mission,'桥头保卫战')
  await a.click('[data-battle=check]')
  assert.match(await a.innerText('.mc-sheet'),/当面已核对/)
  assert.deepEqual(await a.evaluate(()=>{
   const d=read(archiveKey)
   d.battles.at(-1).rounds[0].table.starter=0
   const changed=matchCheck.sources(d).find(t=>t.invite)
   return [changed.stale,changed.s.started]
  }),[true,1])
  const event=await a.evaluate(()=>{
   const d=read(archiveKey).chronicle
   return clubCards.pack('invite',d.profile,d.meets[0])
  })
  await open(b,'events')
  await receive(b,Buffer.from(JSON.stringify(event)))
  await b.waitForSelector('[data-sc=reply]')
  await sc(b,'reply');await form(b)
  await b.click('[data-saga] [href^="#checks/"]')
  const wrong=structuredClone(invite)
  wrong.from.id='stranger'
  await receive(b,Buffer.from(JSON.stringify(wrong)),/另一位玩家/)
  wrong.from=invite.from;wrong.item.invite++
  await receive(b,Buffer.from(JSON.stringify(wrong)),/版本/)
  await receive(b,Buffer.from(JSON.stringify(invite)))
  await confirm(b,true)
  assert.match(await b.innerText('.mc-sheet'),/双方一致/)
  const answer=await card(b)
  assert.equal(JSON.parse(answer).item.slip.first,1)
  await receive(a,answer)
  assert.match(await a.innerText('.mc-sheet'),/双方一致/)
  assert.deepEqual((await data(a)).battles.at(-1),played)
  assert.deepEqual(errors,[])
  console.log('Match checks passed: private export, opposite sides, per-round differences, stale replies, local sign-off and initiative.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
