// Run after build_codex.py. The subject and both images are local test fixtures.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {readFile}=require('node:fs/promises')
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL})
 try{
  const html=(await readFile('dist/codex/demo.html','utf8')).replace('// Generic reader',[
   "const sample=G.units.find(u=>u.k==='a1')",
   "sample.figure={n:'巡灯班与灯塔',en:'Watch & tower',file:'watch.svg',sku:'1234',source:'https://archive.test/source',kind:2}",
   "G.units.find(u=>u.k==='a2').figure={...sample.figure,file:'missing.svg'}",
   "sample.sec=[{h:'演习规则',items:[['巡夜','Night','夜间使用。','','Use at night.',{caption:'灯塔范围示意图',file:'watch.svg'}]]}]",
   '// Generic reader'
  ].join('\n'))
  const p=await browser.newPage({viewport:{width:360,height:820}})
  p.setDefaultTimeout(9000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>{
   if(r.request().resourceType()==='document')return r.fulfill({contentType:'text/html',body:html})
   if(r.request().url().endsWith('/guard.svg'))return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="80" height="120"><rect width="80" height="120" fill="#8ac"/></svg>'})
   if(r.request().url().endsWith('/watch.svg'))return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80"><circle cx="60" cy="40" r="30" fill="#c88"/></svg>'})
   return r.abort()
  })
  const root='https://archive.test/demo.html'
  await p.goto(root+'#u/a1')
  const caption=p.locator('.model-caption')
  assert.equal(await caption.innerText(),'关联套装')
  assert.equal(await p.locator('.model-shot img').evaluate(async el=>{await el.decode();return el.naturalWidth}),120)
  assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
  await p.click('.rule-diagram summary')
  const drawing=p.locator('.rule-diagram img')
  assert.equal(await drawing.getAttribute('alt'),'灯塔范围示意图')
  assert(await drawing.evaluate(async el=>{await el.decode();return el.width>0 && el.width<=el.parentElement.clientWidth}))
  await p.click('.source-copy summary')
  assert.equal(await p.innerText('.source-copy .ruletext'),'Use at night.')
  await p.click('.model-shot')
  assert.match(await p.innerText('.model-meta'),/巡灯班与灯塔.*Watch & tower/s)
  await p.click('.model-zoom')
  assert.equal(await p.getAttribute('.model-zoom','aria-pressed'),'true')
  await p.keyboard.press('Escape')
  await p.waitForSelector('dialog.model-dialog',{state:'detached'})
  const [chooser]=await Promise.all([p.waitForEvent('filechooser'),p.click('.model-input')])
  await chooser.setFiles({name:'local.png',mimeType:'image/png',buffer:await p.screenshot()})
  await caption.filter({hasText:'我的照片'}).waitFor()
  await p.reload()
  await caption.filter({hasText:'我的照片'}).waitFor()
  assert.match(await p.getAttribute('.model-shot img','src'),/^blob:/)
  await p.goto(root+'#all')
  await p.waitForSelector('a[href="#u/a1"] img[src^="blob:"]')
  await p.goto(root+'#u/a1')
  await p.click('.model-shot')
  p.once('dialog',d=>d.accept())
  await p.click('[data-restore]')
  await caption.filter({hasText:'关联套装'}).waitFor()
  await p.goto(root+'#all')
  const unit=p.locator('.unitrow a[href="#u/a1"]')
  for(const width of [320,970,1280]){
   await p.setViewportSize({width,height:820})
   const frame=await unit.evaluate(async a=>{
    const scene=a.querySelector('.unit-scene'),img=scene.querySelector('img')
    await img.decode()
    return {width:scene.offsetWidth/a.clientWidth,height:scene.offsetHeight/a.clientHeight,
     fit:getComputedStyle(img).objectFit,scale:img.offsetHeight/scene.clientHeight,
     overflow:document.body.scrollWidth>innerWidth}
   })
   assert.equal(frame.width,1)
   assert.equal(frame.height,1)
   assert.equal(frame.fit,'contain')
   assert(frame.scale>=1&&frame.scale<=1.2)
   assert(!frame.overflow)
  }
  const mark=p.locator('button[data-star="u/a1"]')
  await mark.click()
  assert.equal(await mark.getAttribute('aria-pressed'),'true')
  await p.emulateMedia({reducedMotion:'reduce'})
  await unit.hover()
  assert.equal(await unit.locator('img').evaluate(im=>getComputedStyle(im).transform),'none')
  await unit.click()
  await caption.filter({hasText:'关联套装'}).waitFor()
  assert(p.url().endsWith('#u/a1'))
  await p.setViewportSize({width:360,height:820})
  await p.emulateMedia({reducedMotion:'no-preference'})
  await p.goto(root+'#u/a2')
  await p.waitForSelector('.unitplate .model-shot',{state:'detached'})
  assert(await p.isVisible('.model-input'))
  assert(await p.isVisible('.unitplate h1'))
  await p.evaluate(()=>{sample.figure.member={n:'巡灯员',en:'Watchman',file:'guard.svg',source:'https://archive.test/watchman',kind:0,page:3}})
  await p.goto(root+'#u/a1')
  await caption.filter({hasText:'单兵图例'}).waitFor()
  assert.equal(await p.getAttribute('.model-shot img','src'),'media/guard.svg')
  await p.click('.model-shot')
  const gallery=p.locator('.model-dialog[open]')
  assert.match(await gallery.innerText(),/巡灯员.*第 3 页/s)
  await gallery.locator('[data-alternate]').click()
  assert.match(await gallery.innerText(),/巡灯班与灯塔.*货号 1234/s)
  assert.equal(await gallery.locator('img').getAttribute('src'),'media/watch.svg')
  await gallery.locator('[data-alternate]').click()
  assert.equal(await gallery.locator('img').getAttribute('src'),'media/guard.svg')
  await p.keyboard.press('Escape')
  await gallery.waitFor({state:'detached'})
  // Both sections use role marks, even when an individual portrait is available.
  await p.evaluate(()=>{
   for(let i=0;i<60;i++){
    const u={...sample,k:'old'+i,n:'旧提灯人 '+i,leg:1,figure:{...sample.figure,member:undefined}}
    G.units.push(u);units.set(u.k,u)
   }
  })
  const media=[]
  const track=r=>{if(r.url().includes('/media/'))media.push(r.url())}
  p.on('request',track)
  await p.goto(root+'#f/lamp')
  const current=p.locator('.unit-cats:not(.legacy-cats)'),older=p.locator('.legacy-cats')
  await current.waitFor()
  assert.deepEqual(await p.locator('#browsehit .shead .subcount').allTextContents(),['3','60'])
  assert.equal(await p.locator('.unit-cats :is(img,[data-model-key])').count(),0)
  const paths=await p.locator('.unit-cats .cat-mark svg path').evaluateAll(els=>els.map(el=>el.getAttribute('d')))
  assert.equal(new Set(paths.slice(0,3)).size,3,'different roles have distinct insignia')
  assert.equal(paths[0],paths[3],'the same role keeps its insignia in the legacy section')
  for(const width of [320,760,1280]){
   await p.setViewportSize({width,height:820})
   assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
   assert.equal(await p.locator('.unit-cats a .cat-mark svg:visible').count(),4)
  }
  p.off('request',track)
  assert.deepEqual(media,[],'the index must not request model photos')
  await current.locator('a').first().click()
  await p.locator('.unitrow img[src="media/guard.svg"]').waitFor()
  await p.locator('.pickcat a').first().click()
  await older.locator('a').click()
  await p.waitForSelector('.pickcat')
  assert.equal(await p.locator('#browsehit .shead h2').innerText(),'旧版 · 角色')
  assert.equal(await p.locator('#browsehit .unitrow').count(),60)
  assert.equal(await p.locator('#browsehit .unitrow .legacy').count(),60)
  assert.deepEqual(errors,[])
  console.log('Model gallery, card frames, bookmarks, reduced motion, source comparison, local photos and missing file fallback passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
