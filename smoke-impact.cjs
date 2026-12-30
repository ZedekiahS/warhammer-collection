// Change only fictional demo data. Verify that an upgrade reprices the old list,
// even after the user continues editing today's list.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{readFile}=require('node:fs/promises')
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL})
 try{
  const src=await readFile('dist/codex/demo.html','utf8')
  const p=await browser.newPage({viewport:{width:360,height:820}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6000)
  await p.route('**/*',route=>{
   const version=new URL(route.request().url()).searchParams.get('v')
   const change=version==='1'?'':version==='2'?
    `const updatedLamp=G.units.find(x=>x.k==='a2');updatedLamp.opt[0].i.shift();updatedLamp.buy.s[0][3][0]=100;updatedLamp.stats[0].r[0][2]='4'`:
    `G.units=G.units.filter(x=>x.k!=='a2')`
   const body=src.replace(/const ruleRevisions=.*?;/,()=>`const ruleRevisions={current:'demo-v${version}'};${change};`)
   return route.fulfill({contentType:'text/html',body})
  })
  const go=(version,hash='impact')=>p.goto('https://archive.test/demo.html?v='+version+'#'+hash)
  const records=()=>p.evaluate(()=>JSON.parse(localStorage.getItem(ruleImpact.keyFor(armyKey))))
  const active=()=>p.evaluate(()=>localStorage.getItem(armyKey))
  await go(1,'lists')
  const fees=await p.evaluate(()=>{
   const a=army()
   a.name='测试军表';a.fac='lamp';a.size='x';a.limit=75
   const row=addRow(a,fresh(units.get('a2')))
   row.g['0:1 flood lamp']=1
   const standard=costOf(a,row)
   // Five 1-point shields, each replaced by a light lamp (-1).
   // The upgrade removes only the +5 flood lamp, never these five replacements.
   row.g['1:1 light lamp']=5
   save()
   return [standard,costOf(a,row)]
  })
  assert.deepEqual(fees,[70,65])
  const checkpoint=await active()
  await go(1)
  await p.click('[data-pin-version]')
  assert.equal((await records()).pinned.lists[0].total,65)
  assert.equal(await active(),checkpoint)
  await go(2)
  const report=()=>p.locator('.impact-item').last().innerText()
  assert.match(await report(),/65 \/ 75 分 → 100 \/ 75 分（\+35 分）/)
  assert.match(await report(),/更新后超分/)
  assert.match(await report(),/装备或规格失效/)
  assert.equal((await records()).last.lists[0].raw.rows[0].g['1:1 light lamp'],5)
  assert.match(await report(),/属性/)
  assert.equal(await active(),checkpoint)
  assert.equal((await records()).before.stamp,'demo-v1')
  await p.evaluate(()=>{addRow(army(),fresh(units.get('a1')));save()})
  await p.reload()
  assert.equal((await records()).last.lists[0].total,140)
  assert.match(await report(),/65 \/ 75 分 → 100 \/ 75 分/)
  await p.click('[data-pinned]')
  assert.match(await report(),/装备或规格失效/)
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
  await go(3)
  assert.match(await report(),/缺少单位 · 巡灯小队/)
  assert.match(await report(),/仅余下单位/)
  assert.equal((await records()).pinned.stamp,'demo-v1')
  await p.click('[data-pinned]')
  assert.match(await report(),/缺少单位 · 巡灯小队/)
  await go(3,'tactics/a1')
  for(const [k,v] of [['hit',3],['strength',4],['damage',1],['hp',2]])await p.fill(`.lab-form [name=${k}]`,String(v))
  await p.waitForSelector('[data-metric=damage]')
  await p.click('[data-lab=pin]')
  await p.selectOption('[name=reroll]','fail')
  assert.equal(await p.locator('.lab-vs').count(),2)
  await go(1,'lists')
  const feesBySquad=await p.evaluate(()=>{
   const a=army(),u=units.get('a2')
   a.rows=[]
   const first=addRow(a,fresh(u)),second=addRow(a,fresh(u))
   first.g['0:1 flood lamp']=1;second.g['1:1 light lamp']=5;second.note='守桥'
   save()
   return a.rows.map(r=>String(costOf(a,r)))
  })
  assert.notEqual(feesBySquad[0],feesBySquad[1])
  const savedArmy=await active()
  await go(1,'army/0')
  await p.click('a[href="#tactics/list-0"]')
  assert.equal(await p.inputValue('[name=points]'),feesBySquad[0])
  await p.selectOption('[name=squad]','1')
  assert.equal(await p.inputValue('[name=points]'),feesBySquad[1])
  assert.match(await p.innerText('[data-config]'),/守桥/)
  assert.equal(await p.inputValue('[name=count]'),'1')
  assert.equal(await active(),savedArmy)
  assert.deepEqual(errors,[])
  console.log('Update report · new points, invalid gear, removed card, manual baseline, roster edits and tactical comparison passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
