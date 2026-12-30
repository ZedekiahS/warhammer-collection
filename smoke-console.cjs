// Play one fictional battle per game. Reload from the journal, not the live list.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {readFile}=require('node:fs/promises')
const origin='https://archive.test/'
const systems=['hh','40k','kt','aos','tow']
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL})
 try{
  const games=systems.map(k=>({k,n:k,href:k+'.html',own:k+'.owned.v1',army:k+'.army',mine:k+'.mine'}))
  const html=(await readFile('dist/codex/me.html','utf8')).replace(/const GAMES=.*?<\/script>/,()=>`const GAMES=${JSON.stringify(games)}</script>`)
  const p=await browser.newPage({viewport:{width:360,height:800}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6000)
  await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
  const go=s=>p.goto(origin+'me.html#battles'+s),click=s=>p.click(s)
  const act=k=>click(`[data-battle="${k}"]`),field=k=>click(`[data-field="${k}"]`)
  const fill=(k,v)=>p.fill(`.journal-dialog [name="${k}"]`,v)
  const submit=()=>click('.journal-dialog [type=submit]')
  const last=()=>p.evaluate(()=>read(archiveKey).battles.at(-1))
  const table=async()=>(await last()).rounds.at(-1).table
  const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await go('')
  const stages=await p.evaluate(()=>{
   const phases={}
   for(const g of GAMES){
    const game=g.k,list=fieldGuide.make(game),p=game==='kt'?'交火阶段':'移动阶段'
    const row={n:'卫兵',q:3,hp:2,k:'patrol',gear:'信号灯',...game==='hh'&&{id:12}}
    list.units.push(row,{...row,relation:'搭乘 巡逻艇'})
    list.rule('信号旗','每场战斗一次，选择敌方单位。','你的'+p,'能力',0)
    list.rule('截击','时机：对手的'+p+'，选择你的单位。','','计策',1)
    list.rule('持续','直到下个'+p+'，本单位速度加一。','','持续时间',0)
    const l={n:'灯塔巡逻队',i:0,u:'2 支',text:'原始快照',f:'港湾',field:list.result()}
    localStorage.setItem(g.army,JSON.stringify({active:0,lists:[{name:l.n,fac:'lamp',rows:[],dets:game==='hh'?[{k:0,rows:[]}]:[],at:0}]}))
    localStorage.setItem(g.mine,JSON.stringify({list:'军表',lists:[l],own:{items:[],n:0,f:[],t:''}}))
    phases[game]=Object.keys(fieldGuide.phases(game))
   }
   return phases
  })
  assert.deepEqual(stages.kt,['setup','round','strategy','fire','close'])
  assert.ok(stages.tow.includes('strategy')&&stages.aos.includes('hero')&&stages.hh.includes('assault')&&stages['40k'].includes('command'))
  for(const [j,g] of systems.entries()){
   await go('/'+g+'/0')
   await p.fill('[name=opponent]','守塔人')
   await click('[data-bl-edit] [type=submit]')
   await p.waitForSelector('[data-console]');await fits()
   const b=await last()
   assert.equal(b.game,g)
   assert.equal(b.field.units.length,2)
   assert.deepEqual(b.field.rules.map(x=>[x.name,x.side,x.once]),[['信号旗',1,true],['截击',2,false]])
   assert.equal((await table()).units[1].position,'搭乘中')
   await field('next')
   assert.equal((await table()).phase,'round')
   const phase=g==='kt'?'fire':'move'
   await p.selectOption('[data-field-phase]',phase)
   await field('tab/rules')
   assert.match(await p.innerText('[data-fc-panel]'),/信号旗/)
   assert.doesNotMatch(await p.innerText('[data-fc-panel]'),/截击/)
   await field('rule/0')
   await field('tab/units');await field('acted/0')
   await field('count/0/-1');await field('hp/0/-1')
   const units=(await table()).units
   assert.deepEqual(units.map(s=>[s.n,s.hp,s.acted]),[[2,1,true],[3,2,false]])
   await field('undo')
   assert.equal((await table()).units[0].hp,2)
   await field('effect/0');await fill('effect','疾行');await submit()
   await p.selectOption('[data-field-side]','1')
   const active=(await table()).units[0]
   assert.equal(active.acted,g==='kt')
   assert.equal(active.fx.length,g==='kt'?1:0)
   await field('tab/rules')
   assert.match(await p.innerText('[data-fc-panel]'),/截击/)
   await field('rule/1')
   await field('tab/units');await field('edit/0')
   await p.selectOption('[name=position]','预备队')
   await fill('state','护盾');await p.check('[name=used]');await submit()
   await field('effect/0');await fill('effect','火光')
   await p.selectOption('[name=until]','manual');await submit()
   await act('next')
   const r=await table()
   assert.deepEqual(r.used,[0])
   assert.deepEqual(r.units[0].fx,[{note:'火光',until:'manual'}])
   assert.equal(r.units[0].n,2);assert.equal(r.units[0].acted,false)
   assert.equal(r.units[0].status,'护盾');assert.ok(r.units[0].used)
   await act('round/0')
   assert.equal(await p.locator('[data-field="edit/0"]').count(),0)
   await act('round/1')
   await field('add');await fill('unit','巡逻艇');await submit()
   assert.equal((await last()).field.units[2].enemy,true)
   await p.fill('[data-fc-search]','护盾')
   assert.equal(await p.locator('[data-field-unit]:visible').count(),1)
   await p.fill('[data-fc-search]','巡逻艇')
   assert.equal(await p.locator('[data-field-unit]:visible').count(),2)
   await p.fill('[data-fc-search]','')
   await field('tab/rules');await field('remind');await fill('title','清点信标');await submit()
   assert.match(await p.innerText('[data-fc-panel]'),/清点信标/)
   await field('tab/time')
   await field('cp/0');await fill('qty','3');await fill('why','初始补给');await submit()
   assert.equal(await p.inputValue('[data-value=cp][data-side="0"]'),'3')
   await act('step/cp/0/-1')
   assert.deepEqual((await last()).rounds[1].ledger.map(x=>[x.from,x.to,x.label]),[[null,3,'初始补给'],[3,2,'手动调整']])
   const balance=p.locator('[data-value=cp][data-side="1"]')
   await balance.pressSequentially('12')
   assert.deepEqual((await last()).rounds[1].ledger.slice(2),[{side:1,from:null,to:12,label:'手动调整'}])
   await field('undo')
   assert.deepEqual((await last()).rounds[1].cp,[2,null])
   await field('clock/0');await field('clock/1');await fits()
   const saved=await last()
   await p.reload()
   await act('open/'+j);await field('tab/time')
   assert.deepEqual(await last(),saved)
   await field('clock/-1')
   assert.equal((await last()).clock.running,-1)
   assert.ok((await last()).clock.spent[1]>0)
   await field('clock/0')
   await act('end');await act('finish')
   assert.equal((await last()).clock.running,-1)
   assert.ok((await last()).done)
   const verify=await p.evaluate(game=>{
    const b=read(archiveKey).battles.at(-1)
    const bad=change=>{const copy=structuredClone(b);change(copy);return validBattle(copy)}
    return [validBattle(b),read(game+'.mine').lists[0].field.units.length,
     bad(x=>x.rounds[0].table.units[0].n=8),bad(x=>x.field.rules[0].members=[99]),
     bad(x=>x.rounds[1].table.phase='wrong'),bad(x=>x.clock.running=0),bad(x=>x.rounds[1].ledger[0].to=-5)]
   },g)
   assert.deepEqual(verify,[true,2,false,false,false,false,false])
  }
  const transfer=await p.evaluate(async()=>{
   const snapshot=await archiveFiles.snapshot()
   const packed=await archiveFiles.unpack(await archiveFiles.pack(snapshot))
   return JSON.parse(packed.manifest.values[archiveKey]).battles.map(b=>[b.game,b.field.units.length,b.rounds[1].table.units[0].n])
  })
  assert.deepEqual(transfer,systems.map(g=>[g,3,2]))
  assert.deepEqual(errors,[])
  console.log('Five game consoles, phase timing, separate units, effects, clocks, CP history, undo and transfer passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
