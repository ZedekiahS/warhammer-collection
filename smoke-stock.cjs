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
  assert.deepEqual(errors,[])
  console.log('Collection-only muster and model regrouping passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
