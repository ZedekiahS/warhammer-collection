// Fictional packs exercise the shared receipts and the four game-specific score sheets.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {readFile}=require('node:fs/promises')
const url='https://archive.test/'
const games=['hh','aos','tow','kt'].map(k=>({k,n:k,href:k+'.html',army:k+'-lists',own:k+'-owned',mine:k+'-brief'}))
const item=(n,extra={})=>({n,en:n,t:'沿海演习',...extra})
const crew=extra=>item('巡逻员',{f:'海港',sizes:[['1',1,5]],...extra})
const slot=(models,extra={})=>({models,units:['a'],...extra})
const box=(card,slots,goods={},more={})=>({cards:{a:card,...goods},
 boxes:[item('岸防队',{id:'bay',codes:['808080'],url,slots,...more})]})
const catalogs={
 hh:box(crew({id:7,card:'shore/a',side:'coast',sizes:[['3',3,30,{}],['4',4,36,{lamp:1}]]}),
  [slot(4),slot(0,{units:['b'],pieces:2})],{b:item('灯罩',{kind:'part',f:'海港'})}),
 aos:box(crew({sizes:[['3',3,70],['5',5,105]]}),[slot(7)],{},{variants:[item('灯塔组',{slots:[slot(6)]})]}),
 tow:box(crew({sizes:[['3',3,9]],ranks:[5,1,0,3]}),[slot(8)]),
 kt:box(crew({loadouts:[['1','短刀'],['2','长矛']]}),[slot(1)])}
// Historical releases can have fixed weapon teams, blind packs, or only a partial manifest.
catalogs.tow.cards.b=crew({sizes:[['1',1,15]],ranks:[5,1,0,15],
 gear:{'e:Pike':1},armaments:{Lamp:['提灯',4],Net:['渔网',2]}})
catalogs.tow.boxes.push(item('码头守卫',{id:'dock',url,codes:['808081','808082'],hasOld:true,oldCodes:['808082'],slots:[
 slot(2,{units:['b'],armament:'Lamp'}),slot(1,{units:['b'],armament:'Net'})]}))
for(const [k,n,kind] of [['c','少尉','display'],['d','大副','display'],['e','旧行李箱','box']])
 catalogs.aos.cards[k]=item(n,{kind,f:'其他收藏'})
catalogs.aos.boxes.push(
 item('巡逻员与雕像',{id:'pier-set',url,status:'old',slots:[slot(3),slot(2,{units:['c']})]}),
 item('船员盲盒',{id:'crew',url,status:'old',slots:[1,2].map(()=>slot(1,{units:['c','d']}))}),
 item('旧行李箱',{id:'chest',url,status:'old',slots:[slot(0,{units:['e'],pieces:1})],hintCards:['a'],note:'核对巡逻员',
  variants:[item('已开盒',{slots:[slot(4,{units:['d']})]})]}))
const pack=(plans,cards,extra={})=>({title:'海港',id:'pier.v1',intro:'岸防',url,plans,cards,...extra})
const check=(n,vp,requires)=>({n,when:'all',vp,requires})
const chart={url,zones:[[[[0,0],[100,0],[0,30]]],[[[100,100],[0,100],[100,70]]]]}
const decks={
 hh:pack([item('要塞',{kind:'supplies',group:'港口',values:[3],vp:[2,3,1,1]})],
  ['卫队','灯塔','码头','前哨'].map(n=>item(n)),{maps:[item('两岸',{kind:'long'})],controls:['驻守']}),
 aos:pack([item('岛屿',{layout:{...chart,goals:[['C',50,50]],terrain:[['P',60,30]]},checks:[check('甲',3),check('乙',3,[0]),check('丙',4,[0])]})],
  [item('岛链',{steps:['晨','昼','夜'].map(n=>item(n,{vp:5}))})]),
 tow:pack([item('守望',{kind:'hill',end:[0],markers:0,allowed:['feature'],layout:{...chart,note:'海湾'}})],
  Array.from({length:7},(_,i)=>item('港口 '+i,{vp:50,kind:'once'})),
  {extras:[item('灯塔',{kind:'strategic'}),item('渡口',{kind:'feature'})],bands:[[999999,100,200,400]]}),
 kt:pack([item('密码',{kind:'sequence'}),item('固守',{kind:'secure'})],
  [item('扫描',{kind:'scan',type:'水手'}),item('仪式',{kind:'blood',type:'水手'})],
  {grades:{5:[1,2,3,4,5]},teams:[{n:'甲板',id:'ship',types:['水手'],aspects:[]}],zones:['群岛'],initiative:'先手规则',
   layouts:[Array.from({length:6},(_,j)=>({edge:j<3?'top':'left',url,points:[[50,25],[40,40],[75,60]]}))]})}
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL})
 try{
  const html=(await readFile('dist/codex/me.html','utf8')).replace(/const GAMES=.+?<\/script>/,()=>`const GAMES=${JSON.stringify(games)}</script>`)
   .replace('const JOURNALS={}',()=>`const JOURNALS=${JSON.stringify({catalogs,operations:decks})}`)
  const page=await browser.newPage({viewport:{width:390,height:820}}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(8000)
  await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
  const go=tab=>page.goto(url+'me.html#'+tab)
  const act=k=>page.click(`[data-battle="${k}"]`),buy=k=>page.click(`[data-buy="${k}"]`)
  const select=(name,n)=>page.selectOption(`[name="${name}"]`,String(n))
  const log=()=>page.evaluate(()=>read(archiveKey))
  const stock=k=>page.evaluate(g=>read(kitGame(g).own),k)
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
  await go('purchases')
  for(const [k,n] of [['hh',4],['aos',6],['tow',8],['kt',1]]){
   await buy('kit')
   await page.selectOption('[data-kit-game]',k)
   await page.fill('.kit40-search input','808080')
   await page.press('.kit40-search input','Enter')
   if(k==='hh'){
    const totals=await page.innerText('.kit40-total')
    assert.match(totals,/2 件配件/)
    assert.doesNotMatch(totals,/未满编/)
   }
   if(k==='kt')await page.selectOption('[data-kit-weapon]','2')
   if(k==='aos')await page.selectOption('[data-kit-build]','1')
   await fits()
   await page.click('.buy-edit [type=submit]')
   await page.waitForSelector('[data-record]')
   assert.equal(await page.evaluate(g=>read(kitGame(g).mine).own.n,k),n)
  }
  // The ledger inserts a new purchase at the front.
  const receipts=(await log()).purchases
  assert.deepEqual(receipts.map(x=>x.game),['kt','tow','aos','hh'])
  assert.deepEqual(receipts.map(x=>x.links.reduce((n,r)=>n+r.models,0)),[1,8,6,4])
  assert.equal(new Set(receipts.map(x=>x.id)).size,4)
  assert.deepEqual((await stock('hh')).find(x=>x.id===7).count,{lamp:1})
  assert.equal((await stock('hh')).find(x=>x.loose).n,2)
  assert.equal((await stock('aos'))[0].n,2)
  assert.equal((await stock('tow'))[0].s,'4')
  assert.equal((await stock('kt'))[0].s,'2')
  await buy('delete');await page.check('.kit40-return input');await buy('remove')
  assert.deepEqual(await stock('kt'),[])
  assert.equal((await stock('aos'))[0].n,2)

  const pick=async(game,q)=>{
   await buy('kit');await page.selectOption('[data-kit-game]',game)
   await page.selectOption('[data-kit-type]','old')
   await page.fill('.kit40-search input',q)
   await page.click('[data-kit="0"]')
  }
  const saveKit=async()=>{await page.click('.buy-edit [type=submit]');await page.waitForSelector('[data-record]')}
  await pick('tow','提灯')
  await saveKit()
  const sentries=(await stock('tow')).filter(r=>r.u==='b')
  assert.deepEqual(sentries.map(r=>r.g),[{'e:Lamp':1},{'e:Net':1}])
  assert.deepEqual(await page.evaluate(()=>kitStock(read(kitGame('tow').own).filter(r=>r.u==='b'),'tow').items.map(v=>v.pts)),[38,17])
  await pick('tow','808082')
  assert.equal(await page.isChecked('[data-kit-hold]'),true)
  assert.match(await page.innerText('.kit40-total'),/仅收藏 3 个/)
  await saveKit()
  const held=(await stock('tow')).filter(r=>r.stockMode==='old')
  assert.equal(held.length,2)
  assert.equal(await page.evaluate(rows=>kitStock(rows,'tow').items.every(x=>x.pts===0),held),true)
  await buy('edit');await page.uncheck('[data-kit-hold]');await saveKit()
  assert.equal((await stock('tow')).filter(r=>r.stockMode==='checked').length,2)
  await buy('delete');await page.check('.kit40-return input');await buy('remove')
  assert.deepEqual((await stock('tow')).filter(r=>r.u==='b'),sentries)
  // Display figures stay on the shelf even after the unit in a mixed old box is approved.
  await pick('aos','巡逻员与雕像')
  assert.match(await page.innerText('.kit40-total'),/5 个模型 · 仅收藏 5 个/)
  await page.uncheck('[data-kit-hold]')
  assert.match(await page.innerText('.kit40-total'),/5 个模型 · 仅收藏 2 个/)
  await buy('cancel')
  await pick('aos','盲盒')
  await page.selectOption('[data-kit-choice="0"]','d')
  await page.selectOption('[data-kit-choice="1"]','d')
  await saveKit()
  assert.equal((await stock('aos')).filter(r=>r.u==='d').reduce((n,r)=>n+r.n,0),2)
  await buy('kit');await page.selectOption('[data-kit-game]','aos')
  await page.selectOption('[data-kit-type]','box')
  assert.match(await page.innerText('[data-kit="0"]'),/旧行李箱[\s\S]*整盒/)
  await page.click('[data-kit="0"]')
  await page.selectOption('[data-kit-build]','1')
  assert.match(await page.innerText('.kit40-total'),/4 个模型/)
  await page.selectOption('[data-kit-build]','0')
  assert.match(await page.innerText('.kit40-total'),/1 盒待清点/)
  await saveKit()
  assert.equal((await stock('aos')).find(r=>r.u==='e').s,'box')
  await buy('edit');await page.click('[data-unpack]')
  await page.fill('[data-models]','5');await saveKit()
  assert.equal((await stock('aos')).some(r=>r.u==='e'),false)
  assert.equal((await log()).purchases[0].kit40.source,'chest')
  await fits()

  await go('battles')
  await act('new');await select('game','kt');await select('opEnable',1)
  const map=page.locator('[data-layout] svg')
  assert.equal(await map.locator('circle').count(),3)
  await select('opMap',5)
  assert.match(await map.getAttribute('aria-label'),/地图 5/)
  await select('game','tow');await select('opEnable',1)
  assert.equal(await page.locator('[name=opExtra_strategic]').count(),0)
  await page.check('[name=opExtra_feature]')
  assert.equal(await map.locator('circle').count(),1)
  await select('game','aos');await select('opEnable',1)
  assert.match(await map.textContent(),/彗/)
  await fits()
  await page.fill('[name=name]','灯塔');await page.fill('[name=opponent]','港湾')
  await select('opTac00',0);await page.click('[data-bl-edit] [type=submit]')
  const op=k=>`[data-op="${k}"][data-side="0"]`
  await page.check(op('goal1'));await page.check(op('step0'))
  const battle=async()=>(await log()).battles[0]
  assert.deepEqual((await battle()).ops.awards.turns,[[11,0]])
  await page.selectOption(op('first'),'2')
  await act('next');await page.selectOption(op('first'),'1');await page.selectOption(op('winner'),'1')
  assert.equal(await page.isDisabled(op('step0')),true)
  await fits();await act('end');await act('finish')
  await page.reload();await act('open/0')
  assert.equal((await battle()).done,true)
  assert.match(await page.locator('[data-operation] svg').textContent(),/彗/)
  const audit=await page.evaluate(()=>{
   const round=(a={},b={})=>({score:[0,0],op:[a,b],cp:[null,null],note:''})
   const mission=(game,opts,rounds,final=[{},{}])=>{
    const value={...read(archiveKey).battles[0],game,rounds,ops:{id:'pier.v1',title:'海港',players:[{},{}],plan:0,final,...opts}}
    operations.record(value)
    if(!validBattle(value))throw Error(game+' fixture rejected')
    return value
   }
   const bad=(base,change)=>{
    const copy=structuredClone(base);change(copy);operations.record(copy)
    return validBattle(copy)
   }
   const hh=mission('hh',{deploy:0,hammer:false},[round({firstStrike:1}),round({held0:2},{held0:1}),round(),round(),round({die:3})])
   const stop=operations.progress(hh).next
   hh.rounds[4].op[0].die=4
   const last=operations.progress(hh).next
   const kt=mission('kt',{zone:0,map:1,deployer:1,players:[{team:0,major:1,size:5,tac:0},{team:0,major:2,size:5,tac:1}]},
    [round({kills:1}),round({kills:2,code1:1,code2:1,tac:2}),round({kills:1,code3:1,code6:1,tac:2}),round({kills:1,code4:1,code5:1,tac:2})])
   const tow=mission('tow',{limit:1200,event:'测试',end:0,markers:0,extras:[],
    players:[0,1].map(()=>({deck:[],secret:-1}))},[round({hill:1})])
   const draw=operations.decision(tow)
   tow.ops.final[0].loss=1;operations.record(tow)
   const aos=read(archiveKey).battles[0],retired=structuredClone(kt)
   retired.ops.id='pier.archived'
   const forged=structuredClone(kt);forged.ops.awards.end[0]++
   return {stop,last,hh:operations.totals(hh),kt:operations.totals(kt),draw,win:operations.decision(tow),
    archived:validBattle(retired)&&operations.totals(retired),bad:[validBattle(forged),
     bad(aos,v=>v.rounds[0].op[0].step0=2),bad(hh,v=>v.rounds[0].op[0].held0=1),
     bad(kt,v=>v.rounds[1].op[1].code1=1),bad(tow,v=>v.ops.final[1].zone0=200),
     bad(tow,v=>{v.ops.extras=['strategic'];v.ops.markers=3})]}
  })
  assert.deepEqual(audit,{stop:false,last:true,hh:[2,3],kt:[21,0],draw:'draw',win:'',archived:[21,0],bad:Array(6).fill(false)})
  assert.deepEqual(errors,[])
  console.log('Four catalogs, cross-game receipt isolation, scoring, round gates and archive validation passed.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
