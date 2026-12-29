// Run once with dist/codex and, for a local build, with its five-game folder.
// Two isolated profiles exchange a real downloaded file. No user profile is opened.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {readFile}=require('node:fs/promises'),{resolve}=require('node:path')
const dir=resolve(process.argv[2]||'dist/codex'),origin='https://archive.test/'
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL}),errors=[]
 try{
  async function device(width){
   const p=await browser.newPage({viewport:{width,height:850}})
   p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000)
   await p.route('**/*',r=>{
    const url=new URL(r.request().url())
    if(url.origin+'/'!==origin){errors.push(url.origin);return r.abort()}
    return r.fulfill({path:resolve(dir,decodeURIComponent(url.pathname.slice(1)))})
   })
   return p
  }
  const go=(p,page)=>p.goto(origin+page)
  const fits=async p=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
   [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)))
  const source=await device(1280),target=await device(360)
  await go(source,'me.html#backup')
  const games=await source.evaluate(()=>GAMES)
  const pictures=[]
  for(const g of games){
   await go(source,g.href+'#owned')
   const profile=await source.evaluate(k=>{
    if(k==='hh'){
     addOwn(1000);force().name='我的战斗群';keep()
     prefs.stars=[1000];prefs.history=[1000];persist();redrawOwn()
     return 1000
    }
    const u=G.units.find(x=>x.buy&&!x.stockOnly&&!x.buy.feature&&!x.buy.mixed&&!x.buy.own)
    addOwn(u)
    army().name='演习 '+k
    if(G.id==='40k'||G.id==='demo'){
     army().fac=u.f
     addRow(army(),fresh(u))
    }
    prefs.stars=['u/'+u.k];prefs.history=['u/'+u.k];persist();redraw()
    return u.k
   },g.k)
   pictures.push([g.href,g.k==='hh'?'e':'u',profile])
   await source.click('[data-progress="0"]')
   await source.click('[data-all-stage="4"]')
   await source.fill('[name="place"]','第三层 '+g.k)
   const image=await source.screenshot({clip:{x:0,y:0,width:72,height:72}})
   await source.selectOption('[data-album] select','4')
   await source.setInputFiles('[data-album] input',{name:'progress.png',mimeType:'image/png',buffer:image})
   await source.click('[data-front]')
   await source.waitForFunction(()=>document.querySelector('[data-album] [role=status]').innerText.includes('已保存在'))
   await source.click('.wk-dialog [type=submit]')
   if(g.army10){
    await go(source,g.href+'?edition=10#owned')
    await source.evaluate(()=>{
     army().name='十版 · 分开保留'
     prefs.stars=['u/'+G.units[0].k];persist();save()
    })
    assert.equal(await source.evaluate(()=>owned[0].craft.stages[4]),1)
   }
  }
  await go(source,'me.html#battles')
  await source.click('[data-battle="new"]')
  await source.fill('[data-bl-edit] [name=name]','友谊赛')
  await source.fill('[data-bl-edit] [name=opponent]','灰港守军')
  await source.click('[data-bl-edit] [type=submit]')
  await source.click('[data-battle="step/score/0/1"]')
  await source.evaluate(()=>{
   const journal=read(archiveKey)
   journal.purchases=[{id:'test',game:GAMES[0].k,name:'测试购买',unit:'件',cents:1200,currency:'CNY',channel:'自提',date:'',note:'',qty:1,links:[]}]
   localStorage.setItem(archiveKey,JSON.stringify(journal))
   localStorage.setItem('foreign','keep out')
  })
  await go(source,'me.html#backup')
  const snap=p=>p.evaluate(async()=>{const x=await archiveFiles.snapshot();return {stamp:x.stamp,bodies:x.summary,pics:x.blobs.length,raw:x.manifest.values}})
  const orig=await snap(source)
  assert.equal(orig.pics,games.length*2)
  assert.equal(orig.bodies.purchases,1);assert.equal(orig.bodies.battles,1)
  assert(orig.bodies.stats.every(x=>x.models>0&&x.stars>0))
  assert.equal(orig.raw.foreign,undefined)
  const [dl]=await Promise.all([source.waitForEvent('download'),source.click('[data-full-out]')])
  const file=await readFile(await dl.path())
  const upload=buffer=>target.setInputFiles('[data-full-file]',{name:'新设备.whpack',mimeType:'application/octet-stream',buffer})
  const message=(p,t)=>p.waitForFunction(s=>document.querySelector('[data-full-status]')?.textContent.includes(s),t)
  await go(target,'me.html#backup')
  await target.evaluate(()=>localStorage.setItem('foreign','device-local'))
  const blank=await snap(target)
  const damaged=Buffer.from(file);damaged[damaged.length-1]^=1
  await upload(damaged);await message(target,'照片校验失败')
  assert.deepEqual(await snap(target),blank)
  await upload(file)
  await target.waitForSelector('[data-full-apply]')
  await fits(target)
  await target.click('[data-cancel-full]')
  assert.deepEqual(await snap(target),blank)
  await upload(file)
  await target.waitForSelector('[data-full-apply]')
  // A write in another tab invalidates the preview. Keep the newer local edit.
  await target.evaluate(()=>localStorage.setItem(archiveKey,JSON.stringify({version:1,purchases:[],battles:[]})))
  await target.click('[data-full-apply]')
  await message(target,'预览后本机')
  assert.equal((await snap(target)).pics,0)
  await target.evaluate(()=>localStorage.removeItem(archiveKey))
  await upload(file)
  await target.waitForSelector('[data-full-apply]')
  // The photos have already been written when a localStorage write runs out of space.
  await target.evaluate(()=>{
   const set=Storage.prototype.setItem
   Storage.prototype.setItem=function(k,v){
    if(k===GAMES[0].mine){Storage.prototype.setItem=set;throw new DOMException('test','QuotaExceededError')}
    return set.call(this,k,v)
   }
  })
  await target.click('[data-full-apply]')
  await message(target,'恢复未完成')
  assert.deepEqual(await snap(target),blank,'all game banks and pictures roll back together')
  assert.equal(await target.evaluate(()=>archiveFiles.state('undo')),null,'a successful rollback is not an interrupted restore')
  await target.click('[data-full-apply]')
  await message(target,'已恢复完整档案')
  assert.deepEqual(await snap(target),orig)
  assert.equal(await target.evaluate(()=>localStorage.getItem('foreign')),'device-local')
  await target.reload()
  await target.click('[data-before]')
  await target.click('[data-full-apply]');await message(target,'已恢复完整档案')
  assert.deepEqual(await snap(target),blank)
  await target.click('[data-before]')
  await target.click('[data-full-apply]');await message(target,'已恢复完整档案')
  assert.deepEqual(await snap(target),orig)
  await go(target,'me.html#workshop')
  await target.waitForFunction(n=>document.querySelectorAll('.wk-picture img[src^="blob:"]').length===n,games.length)
  await fits(target)
  for(const [href,type,id] of pictures){
   await go(target,href+'#'+type+'/'+id)
   await target.locator('.model-caption').filter({hasText:'我的照片'}).waitFor()
   await go(target,href+'#owned/0')
   await target.waitForSelector('.wk-album img')
   await fits(target)
   assert.match(await target.inputValue('.wk-dialog [name="place"]'),/第三层/)
   await target.click('[data-wk-close]')
  }
  // Exercise actual browser file handles and persisted permissions with a
  // test-only private file. The picker itself remains under user control in the app.
  await source.evaluate(async()=>{
   const root=await navigator.storage.getDirectory()
   const file=await root.getFileHandle('share.whpack',{create:true})
   window.showSaveFilePicker=async()=>file
  })
  await source.click('[data-sync-new]')
  await message(source,'已建立同步文件')
  await source.reload()
  await source.click('[data-sync]')
  await message(source,'文件与本机一致')
  await source.evaluate(()=>{
   const log=read(archiveKey);log.purchases[0].note='本机修订'
   localStorage.setItem(archiveKey,JSON.stringify(log))
  })
  await source.click('[data-sync]');await source.waitForSelector('[data-push]')
  assert.equal(await source.locator('[data-full-apply]').count(),0)
  await source.click('[data-push]')
  await message(source,'已将本机档案写入')
  await source.evaluate(async()=>{
   const pair=await archiveFiles.state('sync')
   const next=await archiveFiles.snapshot()
   const log=read(archiveKey);log.purchases[0].note='另一台设备'
   next.manifest.values[archiveKey]=JSON.stringify(log)
   const out=await pair.handle.createWritable()
   await out.write(await archiveFiles.pack(next));await out.close()
  })
  await source.click('[data-sync]');await source.waitForSelector('[data-full-apply]')
  assert.equal(await source.locator('[data-push]').count(),0)
  await source.evaluate(()=>{
   const log=read(archiveKey);log.purchases[0].note='更新本机记录'
   localStorage.setItem(archiveKey,JSON.stringify(log))
  })
  await source.click('[data-sync]');await message(source,'同步冲突')
  await source.click('[data-cancel-full]')
  assert.equal(await source.evaluate(()=>read(archiveKey).purchases[0].note),'更新本机记录')
  await source.click('[data-sync]');await message(source,'同步冲突')
  await source.click('[data-full-apply]');await message(source,'已恢复完整档案')
  assert.equal(await source.evaluate(()=>read(archiveKey).purchases[0].note),'另一台设备')
  await source.click('[data-forget]');await message(source,'已断开连接')
  assert.equal(await source.evaluate(()=>archiveFiles.state('sync')),null)
  assert.deepEqual(errors,[])
  console.log('Complete archive verified across two browser profiles:',games.length,'games,',orig.pics,'photos. Integrity, rollback, undo, sync & conflicts passed.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
