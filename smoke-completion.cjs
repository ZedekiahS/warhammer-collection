// Public army completion checks, using only the fictitious demo factions.
const {chromium}=require('playwright')
const {resolve}=require('node:path')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')

;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined})
 try{
  const url=pathToFileURL(resolve(process.argv[2]||'dist/codex','demo.html')).href
  const page=await browser.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  for(const [query,action] of [['?ranks','completeranks'],['?regiment','completehost']]){
   await page.goto(url+query+'#army')
   await page.click('[data-run="fac:lamp"]')
   const button=page.locator('[data-run="'+action+'"]')
   await button.click()
   await page.reload()
   assert.equal(await page.evaluate(()=>army().rows.length>1&&!warnings(army()).length&&total(army())<=limitOf(army())),true)
   const source=await page.evaluate(()=>{
    const a=army(),leader=a.rows.find(r=>r.w||r.g['c:General'])
    leader.note='keep me'
    a.rows=[leader];redraw()
    return structuredClone(a)
   })
   await button.click()
   await page.reload()
   const [before,after]=await page.evaluate(()=>armies.lists)
   assert.deepEqual(before,source)
   assert.equal(after.rows[0].note,'keep me')
   assert.equal(await page.evaluate(()=>!warnings(army()).length),true)
   const invalid=await page.evaluate(()=>{army().size='x';army().limit=1;redraw();return structuredClone(armies)})
   await button.click()
   assert.deepEqual(await page.evaluate(()=>armies),invalid)
  }
  await page.goto(url+'#army')
  const stock=await page.evaluate(()=>{
   const a={...blankArmy(1),fac:'lamp'}
   armies={active:0,lists:[a]}
   owned=G.units.slice(0,3).map(u=>({...fresh(u,a),n:1}))
   redraw()
   return structuredClone(owned)
  })
  await page.click('[data-run="draftowned40"]')
  await page.reload()
  assert.deepEqual(await page.evaluate(()=>owned),stock)
  assert.deepEqual(await page.evaluate(()=>army().rows.map(r=>r.u).sort()),['a1','a2','a3'])
  assert.equal(await page.evaluate(()=>!warnings(army()).length&&!!standardDraft40(army(),[]).issue),true)
  await page.goto(url+'?squad#army')
  assert.equal(await page.evaluate(()=>{
   const a=blankArmy(1);pickTeam(a,'lamp')
   const next=draftTeam(a)
   A.ops={setup:{}}
   const plan=wavePlan(next)
   if(plan.byRow.size!==next.rows.length||plan.issues.length)return false
   for(const r of next.rows)r.wave=1
   const saved=readArmies({active:0,lists:[next]},new Set()).lists[0]
   return saved.rows.every(r=>r.wave===1)&&wavePlan(saved).issues.length>0
  }),true)
  assert.deepEqual(errors,[])
  console.log('Demo completion, preservation, stock and deployment checks passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
