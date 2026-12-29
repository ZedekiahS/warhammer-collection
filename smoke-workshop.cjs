// Synthetic box shared by two games. Uses the same browser entry points as a real purchase.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {readFile}=require('node:fs/promises')
const base='https://archive.test/',load=name=>readFile('dist/codex/'+name+'.html','utf8')
const games=['40k','aos'].map(k=>({k,n:k,href:k+'.html',army:'codex.'+k+'.army.v1',own:'codex.'+k+'.owned.v1',mine:'codex.'+k+'.mine.v1'}))
const set={cards:{a2:{n:'巡灯小队',en:'Lamp Squad',f:'远灯会',sizes:[['5',5,60],['10',10,110]]}},
 boxes:[{id:'dock',n:'海港巡灯队',en:'Lamps',url:base,codes:['800123'],slots:[{models:5,units:['a2']}]}]}
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL})
 try{
  const pages={'me.html':(await load('me')).replace(/const GAMES=.+?<\/script>/,()=>`const GAMES=${JSON.stringify(games)}</script>`)
   .replace('const JOURNALS={}',()=>`const JOURNALS=${JSON.stringify({boxes40:set,catalogs:{aos:set}})}`)}
  for(const g of games)pages[g.href]=(await load('demo')).replace("id:'demo'",`id:'${g.k}',boxCatalog:true`).replace('data-journal="tow"',`data-journal="${g.k}"`)
  const p=await browser.newPage({viewport:{width:360,height:800}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6500)
  await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:pages[new URL(r.request().url()).pathname.slice(1)]}))
  const go=file=>p.goto(base+file),click=s=>p.click(s)
  const fits=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
   [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)))
  const stock=()=>p.evaluate(()=>[ownSum(owned).models,bench.supply(owned).map(r=>[r.u,r.s,r.n])])
  await go('me.html#purchases/40k/new-box')
  await p.fill('.kit40-search input','800123');await p.press('.kit40-search input','Enter')
  await p.fill('[name=qty]','2');await p.selectOption('[name=stage]','0')
  await click('.buy-edit [type=submit]');await p.waitForSelector('[data-record]')
  assert.deepEqual(await p.evaluate(()=>{
   const old=read(archiveKey).purchases[0]
   const check=qty=>{
    const changes=changeKit40(localStorage.getItem(GAMES[0].own),old,qty?{...old,qty}:null)
    return JSON.parse(changes[0][1]).map(r=>bench.counts(r.craft))
   }
   return [check(1),check(3),check(0)]
  }),[[[5,0,0,0,0,0]],[[10,0,0,0,0,5]],[]])
  await go('40k.html#owned')
  assert.deepEqual(await stock(),[10,[]])
  await click('[data-progress="0"]');await fits()
  await p.fill('[data-bodies="0"]','5')
  await p.fill('[data-bodies="3"]','2')
  await p.fill('[data-bodies="4"]','4')
  assert.equal(await p.isDisabled('.wk-dialog [type=submit]'),true)
  await p.fill('[data-bodies="4"]','3')
  await p.fill('.wk-dialog [name=place]','A 箱 <第二层>')
  await click('.wk-dialog [type=submit]')
  await p.reload()
  assert.deepEqual(await stock(),[10,[['a2','5',1]]])
  await click('[data-work-row] a[href*="workshop"]');await p.waitForSelector('[data-allocate-add]');await fits()
  assert.match(await p.innerText('[data-evidence]'),/同货号/)
  await p.fill('[data-allocate]','11');await click('[data-allocate-add]')
  assert.equal(await p.locator('[data-ok]').count(),0)
  await p.fill('[data-allocate]','5');await click('[data-allocate-add]');await click('.wk-dialog [type=submit]')
  assert.equal(await p.evaluate(()=>{
   const old=read(archiveKey).purchases[0]
   try{changeKit40(localStorage.getItem(GAMES[0].own),old,{...old,qty:1})}
   catch(e){return e.message.includes('更正后数量不足')}
   return false
  }),true)
  await go('aos.html#owned')
  assert.deepEqual(await stock(),[0,[]],'Unreviewed suggestions are never stock')
  assert.match(await p.innerText('.wk-borrow'),/待核对/)
  await go('me.html#workshop/40k/0')
  await p.check('[data-ok]');await click('.wk-dialog [type=submit]')
  await p.fill('[data-wk-search]','第二层');await fits()
  assert.equal(await p.locator('.wk-lot').count(),1)
  await go('aos.html#owned')
  assert.deepEqual(await stock(),[0,[['a2','5',1]]],'A virtual supply is not another physical lot')
  assert.equal(await p.evaluate(()=>localStorage.getItem(ownKey)),null)
  await go('40k.html#owned')
  await click('[data-progress="0"]');await p.selectOption('[name=status]','lent');await click('.wk-dialog [type=submit]')
  assert.deepEqual(await stock(),[10,[]])
  await go('aos.html#owned')
  assert.deepEqual(await stock(),[0,[]])
  assert.match(await p.innerText('.wk-borrow'),/借出/)
  await go('40k.html#owned')
  await click('[data-progress="0"]');await p.selectOption('[name=status]','home');await click('.wk-dialog [type=submit]')
  await click('[data-run="ownedit:0"]');await click('[data-run="ownsplit:0"]')
  await p.reload()
  assert.deepEqual(await p.evaluate(()=>owned.map(r=>[r.craft.stages,r.craft.links.map(l=>l.n)])),
   [[[0,0,0,2,3],[5]],[[5,0,0,0,0],[]]])
  await click('[data-stage-filter="4"]')
  assert.equal(await p.locator('[data-work-row]:visible').count(),1)
  await click('[data-stage-filter=""]')
  assert.equal(await p.locator('[data-work-row]:visible').count(),2)
  await click('[data-run="ownedit:0"]');await click('[data-run="ownmode:0"]')
  await go('aos.html#owned')
  assert.deepEqual(await stock(),[0,[]],'Display stock cannot be borrowed')
  await go('40k.html#owned')
  const pack=await p.evaluate(()=>{
   const lots=owned.map((r,i)=>({...r,n:5,loose:true}))
   const dest=bench.pack(lots,7,{n:1})
   return [dest.craft.stages,dest.craft.links.length,lots[1].n,lots[1].craft.stages]
  })
  assert.deepEqual(pack,[[2,0,0,2,3],1,3,[3,0,0,0,0]])
  // Opening two lots to form a different unit must not duplicate bodies or
  // keep a prior approval for the converted miniatures.
  const mixed=()=>p.evaluate(()=>owned.map(r=>[r.u,r.n,r.craft?.stages,r.craft?.links.map(l=>[l.n,l.ok])]))
  await p.evaluate(()=>{
   G.mixed40=[{u:'a2',needs:{a1:3,a3:2}}]
   const link={game:'aos',edition:0,unit:'a2',size:'5',name:'巡灯小队',n:4,ok:true}
   owned=[{...fresh(units.get('a1')),n:4,craft:{...bench.fresh(4),stages:[0,0,0,1,3],links:[link]}},
    {...fresh(units.get('a3')),n:2,craft:{...bench.fresh(2),stages:[0,0,2,0,0],state:'repair'}}]
   redraw()
  })
  await click('.teams40 summary')
  assert.equal(await p.isDisabled('[data-run="combine40:0"]'),true)
  await p.evaluate(()=>{owned[1].craft.state='home';redraw()})
  const before=await mixed()
  await p.locator('.teams40').evaluate(d=>d.open=true)
  await click('[data-run="combine40:0"]')
  assert.deepEqual(await mixed(),[['a1',1,[0,0,0,0,1],[[1,true]]],['a2',1,[0,0,2,1,2],[[3,false]]]])
  await click('[data-run="undo"]')
  assert.deepEqual(await mixed(),before)
  assert.deepEqual(errors,[])
  console.log('Progress by model, storage, borrowing, approval, stock limits, availability, split, reassembly, conversion and undo passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
