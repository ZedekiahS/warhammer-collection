const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),{resolve}=require('node:path')
const base=pathToFileURL(resolve('dist/codex/me.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL})
 const p=await browser.newPage({viewport:{width:320,height:800}}),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(5000)
 const click=s=>p.click(s),edit=i=>click('[data-mi-edit="'+i+'"]')
 const fill=(k,v)=>p.fill('dialog[open] [name='+k+']',String(v))
 const pick=(k,v)=>p.selectOption('dialog[open] [name='+k+']',v)
 const done=()=>click('dialog[open] [type=submit]')
 const saved=()=>p.evaluate(()=>read(archiveKey)?.planning?.inspections||[])
 const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
  [...document.querySelectorAll('dialog[open]')].every(el=>el.scrollWidth<=el.clientWidth+1)))
 try{
  await p.goto(base)
  await p.evaluate(()=>{
   const g=kitGame('tow'),unit={k:'lamp',n:'灯塔守卫',q:2,hp:1,gear:'戟',baseSize:'25×50 mm'}
   const army={active:0,lists:[{name:'双卫队',fac:'lamp',dets:[],rows:[{u:'lamp',g:{}}]}]}
   localStorage.setItem(g.army,JSON.stringify(army))
   localStorage.setItem(g.own,JSON.stringify([{u:'lamp',s:'1',n:3,g:{},note:''}]))
   const m={list:'军表',lists:[{i:0,n:'双卫队',u:'2 队',f:'守军',text:'两队持戟',field:{units:[unit,unit],rules:[]}}],
    own:{items:[{card:'lamp',name:'灯塔守卫',models:3,detail:'戟'}],n:3,f:[['守军','3 个']]}}
   localStorage.setItem(g.mine,JSON.stringify(m))
  })
  await p.goto(base+'#planning/tow/inspect-0')
  await edit(0);await fit();await fill('lot0',2);await fill('actual','25x50毫米')
  await pick('weapon','yes');await pick('shape','original')
  const png=await p.evaluate(()=>document.createElement('canvas').toDataURL().split(',')[1])
  await p.setInputFiles('input[name=photo]',{name:'本队实拍.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')})
  await done();await p.waitForSelector('[data-mi-row="0"][data-done=true]')
  assert.equal((await saved())[0].items.length,1)
  assert.match(await p.innerText('[data-mi-row="1"]'),/待验模/)
  await p.waitForSelector('[data-model-photo] img[src]');await click('[data-model-photo]');await fit()
  await p.keyboard.press('Escape')
  await edit(1);assert.equal(await p.getAttribute('[name=lot0]','max'),'1')
  await fill('lot0',2);await done()
  assert.equal((await saved())[0].items.length,1)
  await fill('lot0',1);await fill('actual','32 mm');await pick('weapon','yes');await pick('shape','proxy')
  await fill('note','代模');await done()
  await p.waitForSelector('dialog[open]',{state:'hidden'})
  assert.match(await p.innerText('[data-mi-row="1"]'),/差异待确认/)
  await edit(1);await pick('authority','judge');await done()
  await p.waitForSelector('[role=alert]:not(:empty)')
  await fill('by','裁判');await fill('terms','仅本周末友谊赛');await done()
  await p.waitForSelector('[data-mi-row="1"][data-done=true]')
  await fit()
  await click('[data-plan=tab-pack]')
  assert.match(await p.innerText('[data-pl-body]'),/已记例外/)
  assert.deepEqual(await p.evaluate(async()=>{
   const s=await archiveFiles.snapshot(),back=await archiveFiles.unpack(await archiveFiles.pack(s))
   return [s.summary.inspections,back.manifest.documents.length,back.stamp===s.stamp]
  }),[2,1,true])
  const state=await p.evaluate(()=>{
   const team=records(kitGame('tow')).rows[0],t={game:'tow',i:0,name:team.n,fac:team.f,points:team.u,text:team.text,field:team.field}
   const inv=supplyPlan.inventory(t),plan=read(archiveKey).planning
   const check=()=>modelChecks.list(t,inv,plan).rows.map(r=>r.state)
   const before=check();inv.groups[0].lots[0].ready=2
   return [before,check()]
  })
  assert.deepEqual(state,[['已核对','已记例外'],['批次待复核','批次待复核']])
  await p.evaluate(()=>{
   const g=kitGame('tow'),m=read(g.mine)
   m.lists[0].field.units[0].gear='盾'
   localStorage.setItem(g.mine,JSON.stringify(m))
  })
  await p.reload();await click('[data-plan=tab-inspect]')
  assert.equal(await p.locator('[data-done=true]').count(),0)
  assert.match(await p.innerText('.mi-archive'),/请重新核对/)
  await edit(0);await fill('lot0',1)
  await p.evaluate(()=>{
   const g=kitGame('tow'),rows=read(g.own)
   rows[0].note='另一页已修改'
   localStorage.setItem(g.own,JSON.stringify(rows))
  })
  await done();await p.waitForSelector('dialog[open] [role=alert]:not(:empty)')
  assert.equal((await saved()).length,1)
  assert.equal(await p.evaluate(()=>read(kitGame('tow').own)[0].note),'另一页已修改')
  assert.deepEqual(errors,[])
  console.log('Inspections passed: quantities, duplicate squads, shared batches, base comparison, proxy approval, new gear, private photos, backup and stale edits.')
 }catch(e){console.error(errors);throw e}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
