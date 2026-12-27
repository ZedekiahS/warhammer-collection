// Collection-only lists with the public, fictitious card set.
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),{resolve}=require('node:path'),{chromium}=require('playwright')

;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined})
 try{
  const page=await browser.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const url=pathToFileURL(resolve(process.argv[2]||'dist/codex','demo.html')).href
  for(const [game,action] of [['ranks','ownedranks'],['regiment','ownedhost'],['squad','ownedteam']]){
   await page.goto(url+'?'+game+'#army')
   const inv=await page.evaluate(game=>{
    const a={...blankArmy(1),fac:'lamp'}
    if(game==='squad')pickTeam(a,a.fac)
    const full=game==='squad'?draftTeam(a):game==='regiment'?draftHost(a).next:draftRanks(a).next
    owned=full.rows.map(r=>({u:r.u,s:r.s,g:game==='ranks'?rankOwnedGear(r):r.g,note:'collection',n:1}))
    armies={active:0,lists:[a]}
    redraw()
    return owned
   },game)
   const button=page.locator('[data-run="'+action+'"]')
   await button.click()
   await page.reload()
   assert.equal(await page.evaluate(()=>army().rows.length>1&&!warnings(army()).length),true,game)
   assert.deepEqual(await page.evaluate(()=>owned),inv)
   const held=await page.evaluate(game=>{
    const inventory=owned.map(r=>({...r,stockMode:'old'}))
    const a=armies.lists[0]
    const result=game==='squad'?ownedTeam(a,inventory):game==='regiment'?draftHost(a,inventory,true):draftRanks(a,inventory,true)
    const saved=readOwned(inventory,new Set())
    return [!!result.next,ownSum(saved).models===ownSum(owned).models,ownSum(saved).pts,saved.every(r=>r.stockMode==='old')]
   },game)
   assert.deepEqual(held,[false,true,0,true],game)
   const snapshot=await page.evaluate(()=>{owned=[];redraw();return armies})
   await button.click()
   assert.deepEqual(await page.evaluate(()=>armies),snapshot)
  }
  await page.goto(url+'#army')
  const result=await page.evaluate(()=>{
   // Leader plus one ten-model unit, including one shield per model.
   const u=units.get('a2'),a={...blankArmy(1),fac:'lamp',size:'x',limit:40+110+10}
   u.load={sizes:{5:[[5]],10:[[10]]},names:['巡灯人'],stock:[['lamp']]}
   u.opt=[]
   const captain={...fresh(units.get('a1')),n:1},squad={...fresh(u),n:2}
   const merged=standardDraft40(a,[captain,squad],true).next
   const stock=[captain,{...squad,n:1,s:'10'}]
   addRow(a,squad)
   const strict=standardDraft40(a,stock)
   a.limit=40+2*(60+5)
   const split=standardDraft40(a,stock,true).next
   return [merged.rows.map(r=>r.s).sort(),!!strict.issue,split.rows.map(r=>r.s).sort(),
    !!draftStock40(split,stock,true).issue,a.rows.length,stock[1].s,total(merged),total(split)]
  })
  assert.deepEqual(result,[['1','10'],true,['1','5','5'],false,1,'10',160,170])
  const availability=await page.evaluate(()=>{
   const u=units.get('a2'),a={...blankArmy(1),fac:'lamp'},r={...fresh(u),n:1,stockMode:'old'}
   owned=[r];addRow(a,r)
   const available=()=>[draftStock40({...a,rows:[]},owned,true).byUnit.size,!!draftStock40(a,owned,true).issue,ownSum(owned).models,ownSum(owned).pts,lack(a).includes('收藏缺口')]
   const old=available()
   switchStock(r)
   const confirmed=available()
   u.stockOnly=true
   const restricted=available()
   return [old,confirmed,restricted]
  })
  assert.deepEqual(availability,[[0,true,5,0,true],[1,false,5,65,false],[0,true,5,0,true]])
  const lots=await page.evaluate(()=>{
   const r={...fresh(units.get('a2')),n:1,lot40:'same'}
   const a=[{...r,stockMode:'old'}],b=[{...r,stockMode:'checked'}]
   mergeStock6(a,b,sameRow)
   const first=a.map(x=>[x.stockMode,x.n])
   mergeStock6(a,[...b,{...r,stockMode:'old'}],sameRow)
   mergeStock6(a,[...b,{...r,stockMode:'old'}],sameRow)
   mergeStock6(a,[{...r,lot40:'other',stockMode:'shelf'}],sameRow)
   return [first,a.map(x=>[x.stockMode,x.n])]
  })
  assert.deepEqual(lots,[[['old',1]],[['old',1],['checked',1],['shelf',1]]])
  assert.deepEqual(errors,[])
  console.log('Collection-only muster and model regrouping passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
