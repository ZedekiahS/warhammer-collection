// Synthetic kits only. Run against the standalone demo, never the user's profile.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{readFile}=require('node:fs/promises')
const origin='https://archive.test/',keys=['hh','40k','kt','aos','tow']
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL}),errors=[]
 try{
  const games=keys.map(k=>({k,n:k,href:k+'.html',mine:k+'.mine',army:k+'.army',own:k+'.owned.v1'}))
  const cards={one:{n:'千灯骑士',f:'守望',en:'Beacon',sizes:[['1',1,100]],id:1000},two:{n:'巡灯人',f:'港口',en:'Keeper',sizes:[['1',1,60]],id:1001}}
  const kits={cards,boxes:[{id:'kit',n:'双灯',en:'Lights',slots:[{models:1,units:['one','two']}],variants:[{n:'结对',slots:[{models:2,units:['two']}]}]}]}
  const journals={catalogs:Object.fromEntries(keys.map(k=>[k,kits])),studio:{guides:{hh:{kit:['lights']}},paints:[['A','色盘','朱红','S1','#ae3439',false,false],['B','色盘','桃红','S2','#de3737',false,false]]}}
  const html=(await readFile('dist/codex/me.html','utf8')).replace(/const GAMES=.*?<\/script>/,()=>`const GAMES=${JSON.stringify(games)}</script>`)
   .replace('const JOURNALS={}',()=>`const JOURNALS=${JSON.stringify(journals)}`)
  const p=await browser.newPage({viewport:{width:360,height:820}})
  p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',route=>route.fulfill({contentType:'text/html',body:html}))
  const go=hash=>p.goto(origin+'me.html#'+hash)
  const click=s=>p.locator(s).first().click(),cmd=k=>click(`[data-st="${k}"]`),save=()=>click('dialog[open] [type=submit]')
  const fill=(key,v)=>p.fill(`dialog[open] [name="${key}"]`,v)
  const records=()=>p.evaluate(()=>read(archiveKey).studio)
  const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
   [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)))
  for(const g of keys){
   await go('assembly/'+g+'/kit')
   await p.waitForSelector('[data-build]')
   await click('[data-slot][value=two]')
   await fit()
   await p.selectOption('[data-build]','1')
   await cmd('keep-build');await save();await p.waitForSelector('[data-step]')
   await click('[data-step]')
  }
  assert.deepEqual((await records()).manuals.map(x=>x.steps[0]),keys.map(()=>({label:'巡灯人 × 2',done:true})))
  assert.ok((await records()).manuals.every(m=>m.build==='结对'))
  const original=await p.evaluate(()=>{
   const a=read(archiveKey)
   a.purchases.push({game:'hh',id:'receipt',name:'双灯',qty:2,unit:'盒',currency:'CNY',cents:null,date:'2025-01-01',channel:'',note:'',links:[],
    kit40:{id:'kit',choices:['two'],build:1}})
   localStorage.setItem(archiveKey,JSON.stringify(a))
   return a.purchases
  })
  await go('assembly/hh/kit')
  await p.selectOption('[data-receipt]','0')
  assert.equal(await p.inputValue('[data-build]'),'1')
  assert.match(await p.innerText('[data-options]'),/巡灯人 × 2/)
  await p.selectOption('[data-build]','0')
  assert.equal(await p.inputValue('[data-receipt]'),'')
  assert.deepEqual(await p.evaluate(()=>read(archiveKey).purchases),original)
  await cmd('pin-0');await fill('steps','第 3 页 · 灯架\n第 5 页 · 装甲')
  await p.setInputFiles('[name=attachment]',{name:'notes.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n% sample\n%%EOF')})
  await save();await p.waitForSelector('[data-doc]')
  await go('parts/hh/kit');await cmd('new-part')
  await fill('label','右臂');await fill('qty','3');await fill('place','三号抽屉')
  await save();await click('[data-st^=use-]');await fill('qty','2');await fill('dest','灯塔车');await save()
  assert.equal(await p.evaluate(()=>studioData.remaining(read(archiveKey).studio.parts[0])),1)
  await click('[data-st^=back-]');assert.equal((await records()).parts[0].used.length,0)
  await go('paints');await cmd('catalog');await cmd('swatch-0')
  await fill('qty','0');await save()
  await cmd('swatch-1');await save();await cmd('near-0')
  assert.match(await p.innerText('[data-near]'),/桃红/)
  await click('.st-sheet header button');await fit()
  await go('recipes/kt')
  const [rose,red]=(await records()).paints
  await cmd('new-recipe');await fill('label','双灯的高光')
  await cmd('add-mix');await cmd('add-mix')
  await p.locator('[data-portion] select').first().selectOption(red.id)
  await p.locator('[data-portion] input').first().fill('2.5')
  await p.locator('[data-portion] select').last().selectOption(rose.id)
  const png=await p.evaluate(()=>document.createElement('canvas').toDataURL().split(',')[1])
  await p.setInputFiles('[name=attachment]',{name:'example.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')})
  await fit();await save();await p.waitForSelector('.st-recipe');await fit()
  assert.equal((await records()).recipes[0].layers[0].mix[0].ratio,2.5)
  assert.match(await p.innerText('.st-recipe'),/待补 1/)
  await click('[data-st^=wish-]');await save()
  assert.equal(await p.evaluate(()=>read(archiveKey).planning.wishes[0].game),'kt')
  await click('[data-doc]');await p.waitForSelector('.st-doc img');await click('.st-doc button')
  await go('paints');await cmd('delete-'+red.id)
  assert.equal((await records()).paints.length,2)
  assert.match(await p.innerText('.studio [role=status]'),/请先替换/)
  assert.deepEqual(await p.evaluate(async()=>{
   const before=await archiveFiles.snapshot(),packed=await archiveFiles.pack(before)
   const bad=new Blob([packed.slice(0,-1),'x'])
   let rejected=false
   try{await archiveFiles.unpack(bad)}catch{rejected=true}
   const incoming=await archiveFiles.unpack(packed),data=read(archiveKey)
   const v=structuredClone(data)
   v.studio.manuals[0].url='javascript:alert(1)'
   localStorage.removeItem(archiveKey)
   for(const {hash} of incoming.manifest.documents)await archiveFiles.state(['studio',hash],null)
   await archiveFiles.restore(incoming,await archiveFiles.snapshot())
   return [rejected,validArchive(v),(await archiveFiles.snapshot()).stamp===before.stamp,incoming.manifest.documents.length,read(archiveKey).studio.recipes.length]
  }),[true,false,true,2,1])
  await go('backup')
  await p.setInputFiles('#log-file',{name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({app:'warhammer.collection.journals.v1',version:1,purchases:[],battles:[]}))})
  await click('#log-preview button')
  assert.equal((await records()).manuals.length,6)
  assert.deepEqual(errors,[])
  console.log('Workshop · all five games, kit choices, parts, paint matches, recipe and portable files passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
