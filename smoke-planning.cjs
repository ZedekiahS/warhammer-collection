// Fictional products. The working profile and the distribution data stay untouched.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {readFile}=require('node:fs/promises')
const origin='https://archive.test/'
const card=(n,en,sizes)=>({n,en,sizes,f:'远灯会'})
const cards={a:card('提灯人','Lamp',[['1',1,40]]),b:card('灯塔车','Wagon',[['1',1,60]]),
 c:card('巡灯小队','Patrol',[['5',5,50],['10',10,90]])}
const slot=(models,...units)=>({models,units})
const box=(id,n,...slots)=>({id,n,en:id,url:origin,codes:[],slots})
const boxes40={cards,cards10:{...cards,old:cards.c},aliases:{old:'c'},boxes:[
 box('big','巡逻套装',slot(1,'b','a'),slot(10,'c')),
 box('lamp','单人盒',slot(1,'a')),box('team','五人盒',slot(5,'c')),
 {...box('old','旧套装',slot(1,'a'),slot(5,'c')),status:'old'},
 {...box('soon','预告款',slot(1,'a'),slot(5,'c')),status:'preview'}]}
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL})
 try{
  const source=await readFile('dist/codex/me.html','utf8')
  const games=['40k','kt','tow'].map(k=>({k,n:k,army:k+'.army',own:k+'.owned.v1',mine:k+'.mine',href:k+'.html',...k==='40k'&&{army10:'40k.army10'}}))
  const tow={cards:{...cards,alt:{...cards.c,n:'巡灯小队 · 特遣队'}},boxes:[box('ranks','巡灯队列',slot(5,'c'))]}
  const html=source.replace(/const GAMES=.*?<\/script>/,()=>`const GAMES=${JSON.stringify(games)}</script>`)
   .replace('const JOURNALS={}',()=>`const JOURNALS=${JSON.stringify({boxes40,catalogs:{tow,kt:{cards,boxes:boxes40.boxes.slice(0,1)}}})}`)
  const p=await browser.newPage({viewport:{width:360,height:820}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6000)
  await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
  const go=hash=>p.goto(origin+'me.html#'+hash),click=s=>p.click(s)
  const cmd=k=>click(`[data-plan="${k}"]`),save=()=>click('.journal-dialog [type=submit]')
  const logs=()=>p.evaluate(()=>read(archiveKey)),stock=()=>p.evaluate(()=>read('40k.owned.v1'))
  const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await go('planning')
  await p.evaluate(()=>{
   const own=[{u:'c',s:'5',n:1,g:{},note:'',craft:{...bench.fresh(5),stages:[5,0,0,0,0],place:'蓝箱二层'}}]
   const army={active:0,lists:[{name:'灯台',fac:'lamp',dets:[],rows:[]}]}
   const unit=(k,n,q)=>({k,n,q,hp:1,gear:'短矛'})
   const list=(editionNo,k)=>({i:0,n:'灯台',u:'2 支单位',p:[130,300],f:'远灯会',text:'快照',editionNo,
    field:{units:[unit('a','提灯人',1),unit(k,'巡灯小队',10)],rules:[]}})
   for(const key of ['40k.army','40k.army10'])localStorage.setItem(key,JSON.stringify(army))
   localStorage.setItem('40k.owned.v1',JSON.stringify(own))
   localStorage.setItem('40k.mine',JSON.stringify({list:'军表',lists:[list(11,'c')],lists10:[list(10,'old')],own:stock40(own)}))
  })
  const check=await p.evaluate(()=>{
   const team={game:'40k',...read('40k.mine').lists[0]},inv=supplyPlan.inventory(team)
   const options=supplyPlan.options(inv),price=new Map([['40k/lamp',{cents:300}],['40k/team',{cents:400}],['40k/big',{cents:1250}]])
   const plan=mode=>supplyPlan.recommend(inv,options,price,mode)
   const wants={...team,field:{...team.field,units:[...team.field.units,{k:'b',n:'车',q:1,hp:1,gear:''}]}}
   const both=supplyPlan.inventory(wants)
   const one=supplyPlan.options(both).filter(x=>x.box.id==='big')
   const r={u:'x',s:'1',n:1,g:{},craft:{...bench.fresh(1),stages:[0,0,0,0,1],links:[{game:'40k',edition:11,n:1,name:'提灯人',unit:'a',size:'1',ok:true}]}}
   localStorage.setItem('kt.owned.v1',JSON.stringify([r]))
   const linked=supplyPlan.inventory(team).groups[0]
   const other=supplyPlan.inventory({...team,editionNo:10}).groups[0]
   localStorage.setItem('kt.owned.v1','[]')
   return {ids:options.map(x=>x.box.id),few:plan('few').boxes,spare:plan('spare').extra,cents:plan('price').cents,
    choices:one.map(x=>x.kit40.choices[0]).sort(),cover:one.map(x=>supplyPlan.compare(both,x).cover),
    cross:[linked.ready,linked.painted,other.ready],owned:inv.groups.map(x=>[x.all,x.ready,x.short])}
  })
  assert.deepEqual(check,{ids:['big','lamp','team'],few:1,spare:0,cents:700,choices:['a','b'],cover:[6,6],cross:[1,1,0],owned:[[0,0,1],[5,0,5]]})
  assert.deepEqual(await p.evaluate(()=>{
   const inv=supplyPlan.inventory({game:'tow',field:{units:[{k:'alt',n:'巡灯小队',q:5}]}})
   return [inv.current(inv.groups[0].key)?.n,supplyPlan.options(inv).map(x=>[x.box.id,supplyPlan.compare(inv,x).cover])]
  }),['巡灯小队 · 特遣队',[['ranks',5]]])
  await go('planning/40k/0')
  await p.waitForSelector('[data-pl-mode]')
  await fits()
  assert.match(await p.innerText('[data-pl-suggest]'),/巡逻套装/)
  await p.selectOption('[data-pl-mode]','price')
  assert.match(await p.innerText('[data-proposals]'),/当前报价未覆盖/)
  await p.selectOption('[data-pl-mode]','few')
  await click('[data-pl-suggest] [data-plan="pick-0"]')
  await p.fill('.journal-dialog [name=price]','156.70')
  await p.fill('.journal-dialog [name=qty]','2');await save()
  await cmd('tab-wishes')
  const planned=(await logs()).planning
  assert.deepEqual(planned.wishes[0].kit40.choices,['a','c'])
  assert.equal((await stock()).length,1)
  await cmd('budget');await p.fill('[name=budget]','250');await save()
  assert.match(await p.innerText('.pl-budget'),/超出 CNY 63.40/)
  await p.selectOption('[data-currency]','GBP')
  assert.match(await p.innerText('.pl-budget'),/2 件待报价/)
  await p.selectOption('[data-currency]','CNY')
  await click('[data-pl-wish] a[href*="/wish-"]')
  assert.equal(await p.inputValue('[name=qty]'),'2')
  assert.equal(await p.inputValue('[name=price]'),'')
  await p.fill('[name=qty]','1')
  await p.fill('[name=price]','142')
  assert.match(await p.innerText('[data-comparison]'),/匹配缺口 6 个，余出 5 个/)
  assert.match(await p.innerText('.pl-box'),/同货号/)
  await click('.buy-edit [type=submit]');await p.waitForSelector('[data-record]')
  assert.deepEqual((await stock()).map(x=>x.u),['c','a','c'])
  assert.equal((await logs()).purchases[0].wish,planned.wishes[0].id)
  await go('planning/wishes')
  await p.waitForSelector('[data-pl-wish]')
  assert.match(await p.innerText('[data-wish-list]'),/已购 1 · 待购 1/)
  await cmd('edit-0');await p.fill('.journal-dialog [name=price]','');await save()
  assert.match(await p.innerText('[data-wish-list]'),/历史实付 · 每盒 CNY 142.00/)
  await cmd('custom')
  await p.fill('[name=product]','<银色漆>');await save()
  await p.fill('[data-wish-search]','银色')
  assert.equal(await p.locator('[data-pl-wish]').count(),1)
  assert.match(await p.innerText('[data-wish-list]'),/已购 0 · 待购 1/)
  const before=await stock()
  await go('planning/40k/10-0')
  await p.waitForSelector('[data-goal=paint]')
  assert.match(await p.innerText('[data-proposals]'),/无需补购/)
  await click('[data-goal=paint]')
  assert.match(await p.innerText('[data-stock]'),/已涂完 0/)
  await cmd('tab-pack')
  assert.match(await p.locator('.pl-pack-row').nth(1).innerText(),/蓝箱二层/)
  const tick=k=>`[data-pl-check="0"][value="${k}"]`
  assert.ok(await p.isDisabled(tick('back')))
  await click(tick('out'));await click(tick('back'))
  await cmd('note-0');await p.selectOption('[name=issue]','补漆')
  await p.fill('[name=note]','矛尖');await save()
  await p.fill('[data-pl-extra] input','地形板')
  await click('[data-pl-extra] button');await p.reload()
  await p.waitForSelector('[data-pl-extra]');await fits()
  assert.equal(await p.inputValue('[data-plan-team]'),'40k/10-0')
  assert.ok(await p.isChecked(tick('back')))
  assert.match(await p.innerText('[data-pl-body]'),/补漆 · 矛尖/)
  assert.match(await p.innerText('[data-pl-body]'),/地形板/)
  await click(tick('out'))
  assert.ok(!(await p.isChecked(tick('back'))))
  await p.selectOption('[data-plan-team]','40k/0')
  assert.doesNotMatch(await p.innerText('[data-pl-body]'),/矛尖|地形板/)
  assert.deepEqual(await stock(),before)
  const checks=await p.evaluate(async()=>{
   const log=read(archiveKey),snapshot=await archiveFiles.snapshot()
   const unpacked=await archiveFiles.unpack(await archiveFiles.pack(snapshot))
   const bad=change=>{const d=structuredClone(log);change(d.planning);return validArchive(d)}
   return [unpacked.summary.wishes,unpacked.summary.trips,unpacked.manifest.values[archiveKey]===localStorage.getItem(archiveKey),
    bad(p=>p.wishes[0].qty=-1),bad(p=>p.wishes[0].kit40.choices[0]='wrong'),bad(p=>p.trips[0].items[0].back=true)]
  })
  assert.deepEqual(checks,[2,1,true,false,false,false])
  const more=await p.evaluate(()=>{
   const x=read('40k.mine'),list=x.lists[0]
   list.field.units[0].q=2;list.field.units[1].q=20
   localStorage.setItem('40k.mine',JSON.stringify(x))
   const inv=supplyPlan.inventory({game:'40k',...list})
   const options=[{total:7,counts:new Map([['a',1],['c',6]])},{total:8,counts:new Map([['a',1],['c',5],['b',2]])}]
   return ['few','spare'].map(mode=>supplyPlan.recommend(inv,options,new Map(),mode).out[0].item.total)
  })
  assert.deepEqual(more,[7,8])
  await go('planning/40k/0')
  await p.selectOption('[data-pl-mode]','spare')
  await cmd('all');await save()
  assert.deepEqual((await logs()).planning.wishes.slice(2).map(x=>x.kit40.id).sort(),['lamp','team'])
  assert.match(await p.innerText('[data-proposals]'),/这份方案已在愿望单中/)
  assert.deepEqual(await stock(),before)
  assert.deepEqual(errors,[])
  console.log('Planning, budgets, purchases, assembly choices, editions, packing and archive passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
