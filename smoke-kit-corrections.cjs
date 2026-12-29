// Open receipts made by an earlier catalog in the new catalog without editing local records on load.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {readFile}=require('node:fs/promises')
const home='https://archive.test/me.html#purchases'
async function check(browser,doc,previousModels,current,sizes){
 const ctx=await browser.newContext({viewport:{width:375,height:820}})
 const p=await ctx.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(6000)
 let revised=false
 const title=n=>'旧版巡灯人（'+n+' 人）'
 const code='880022',card={n:'巡灯人',en:'Lamplighters',f:'远灯会',sizes}
 await ctx.route('**/*',r=>{
  const models=revised?current:previousModels
  const box={id:'lamp',n:title(models),en:'Lamp Patrol',codes:[code],url:home,status:'old',
   slots:[{models,units:['a2']}],...revised&&{previousModels}}
  const catalog={boxes40:{cards:{a2:card},boxes:[box]}}
  return r.fulfill({contentType:'text/html',body:doc.replace('const JOURNALS={}',()=> 'const JOURNALS='+JSON.stringify(catalog))})
 })
 const buy=k=>p.click('[data-buy="'+k+'"]'),save=()=>p.click('.buy-edit [type=submit]')
 const stock=()=>p.evaluate(()=>read(GAMES[0].own)),logs=()=>p.evaluate(()=>read(archiveKey).purchases)
 const count=()=>p.evaluate(()=>read(GAMES[0].mine).own.n)
 const correction='[data-correct-pack]',total=async n=>assert.match(await p.innerText('.kit40-total'),new RegExp('\\b'+n+' 个模型'))
 const undo=async()=>{await buy('delete');await p.check('.kit40-return input');await buy('remove')}
 await p.goto(home+'/40k/new-box')
 await p.fill('.kit40-search input',code)
 await p.press('.kit40-search input','Enter')
 await p.fill('[name=qty]','2')
 await total(previousModels*2)
 await save()
 const [first]=await logs(),initial=await stock()
 assert.equal(first.links[0].models,previousModels*2)
 assert.equal(first.kit40.stockMode,'old')
 revised=true
 await p.goto(home)
 await p.reload()
 assert.deepEqual(await stock(),initial)
 assert.deepEqual(await logs(),[first])
 assert.match(await p.innerText('#purchases'),/每盒数量有更正/)
 await buy('edit')
 assert.equal(await p.isChecked(correction),false)
 await total(previousModels*2)
 await p.fill('[name=price]','38.50')
 await save()
 assert.deepEqual(await stock(),initial)
 assert.deepEqual((await logs())[0].links,first.links)
 await buy('again')
 assert.equal(await p.inputValue('[name=product]'),title(current))
 await total(current)
 assert.equal(await p.locator(correction).count(),0)
 await buy('cancel')
 await buy('edit')
 await p.check(correction)
 await total(current*2)
 await p.uncheck(correction)
 await total(previousModels*2)
 await p.check(correction)
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
 await save()
 const [updated]=await logs()
 assert.equal(updated.name,title(current))
 assert.equal(updated.cents,3850)
 assert.equal(updated.id,first.id)
 assert.deepEqual(updated.kit40,first.kit40)
 assert.equal(updated.links[0].models,current*2)
 assert.equal(await count(),current*2)
 assert.ok((await stock()).every(r=>r.lot40===first.id&&r.stockMode==='old'))
 if(current===5)assert.ok((await stock())[0].loose)
 await p.reload()
 assert.doesNotMatch(await p.innerText('#purchases'),/每盒数量有更正/)
 await undo()
 assert.deepEqual(await stock(),[])
 assert.deepEqual(await logs(),[])
 assert.deepEqual(errors,[])
 await ctx.close()
}
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL})
 try{
  const doc=(await readFile('dist/codex/me.html','utf8')).replace('"k": "tow"','"k": "40k"')
   .replace('demo.html','40k.html').replaceAll('codex.demo.','codex.40k.')
  await check(browser,doc,3,9,[['3',3,40],['6',6,70]])
  await check(browser,doc,20,5,[['10',10,70],['20',20,110]])
  console.log('Pack corrections: old receipts, price edits, repurchase, opt-in sync, loose models and return passed.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
