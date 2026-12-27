// Build both releases from the fictional lamp game, without a private unit catalog.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {mkdir,writeFile,readFile}=require('node:fs/promises')
const {execFileSync}=require('node:child_process')
const base='https://editions.test/',folder='dist/editions40'
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL})
 try{
  const p=await browser.newPage(),errors=[]
  p.setDefaultTimeout(8000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',async r=>{
   const file=new URL(r.request().url()).pathname.slice(1)
   if(!['demo.html','me.html','40k.html'].includes(file))return r.abort()
   const dir=file==='demo.html'?'dist/codex':folder
   await r.fulfill({contentType:'text/html',body:await readFile(dir+'/'+file)})
  })
  await p.goto(base+'demo.html')
  const current=await p.evaluate(()=>structuredClone(G))
  Object.assign(current,{id:'40k',edition:'第 11 版'})
  const earlier=structuredClone(current)
  earlier.edition='第 10 版'
  earlier.army.singleDetachment=true
  earlier.army.sizes=[{k:'l',n:'大战',pts:400,cap:3,enh:3}]
  earlier.units[1].buy.s[0][3]=[80,80]
  earlier.units[1].opt.reverse()
  earlier.units[1].opt[1].m=['n',1]
  earlier.units[1].opt[1].i[0][2]=10
  earlier.units[2].k='old'
  for(const d of earlier.fac[0].dets)delete d.m.dp
  await mkdir(folder,{recursive:true})
  for(const [name,data] of [['40k',current],['40k-10',earlier]])await writeFile(folder+'/'+name+'.json',JSON.stringify(data))
  execFileSync(process.env.PYTHON||'python',['build_codex.py','--data',folder,'--out',folder])
  await p.goto(base+'40k.html#lists')
  assert.equal(await p.inputValue('[data-army=edition]'),'11')
  const orig=await p.evaluate(()=>{
   const a=army()
   a.fac='lamp';a.dets=['Lamp patrol']
   const x={u:'a2',s:'5',g:{'0:1 flood lamp':1},note:'彩灯',n:1,lot40:'abc'}
   owned.push(x,{...fresh(units.get('a3')),n:2})
   addRow(a,x)
   save();go('army')
   return [localStorage.getItem(armyKey),localStorage.getItem(ownKey),total(a)]
  })
  assert.equal(orig[2],70)
  const change=no=>p.selectOption('[data-army=edition]',no,{force:true})
  await change('10')
  await p.waitForSelector('.copy40')
  assert.match(await p.innerText('.copy40'),/95 \/ 400/)
  assert.equal(await p.evaluate(()=>localStorage.getItem(armyKey)),null)
  await p.click('[data-run=editioncopy]')
  await p.waitForSelector('[name=det40]',{state:'attached'})
  assert.equal(await p.locator('[name=det40]:checked').count(),1)
  await p.locator('[name=det40]').last().check({force:true})
  const out=await p.evaluate(()=>{
   const a=army(),r={...a.rows[0],s:'10',g:{'1:1 flood lamp':2}}
   const duplicate={...a,dets:['Lamp patrol','Tower guard']}
   return {key:armyKey,dets:a.dets,cost:total(a),sum:ownSum(owned),gear:a.rows[0].g,stock:storedStock40(owned[0]),
    ignored:ownedAs('a3').length,copy:mostOf(a,units.get('a2')),flags:warnings(duplicate),gearLimit:gearWarnings({rows:[r]}),
    old:localStorage.getItem('codex.40k.army.v1'),physical:localStorage.getItem(ownKey)}
  })
  assert.equal(out.old,orig[0]);assert.equal(out.physical,orig[1]);assert.equal(out.stock.lot40,'abc')
  assert.equal(out.key,'codex.40k.10.army.v1');assert.equal(out.cost,95);assert.equal(out.copy,6)
  assert.deepEqual(out.gear,{'1:1 flood lamp':1});assert.equal(out.sum.models,7);assert.equal(out.sum.pts,95)
  assert.deepEqual(out.dets,['Tower guard']);assert.equal(out.ignored,0)
  assert.match(out.flags.join(),/只能选择 1 个分队/)
  assert.equal(out.gearLimit.length,1)
  await p.evaluate(()=>{addOwn(units.get('old'));save();go('owned')})
  await p.waitForSelector('#ownsum')
  await change('11')
  await p.waitForSelector('#ownsum')
  assert.equal(await p.evaluate(()=>ownSum(owned).models),8)
  assert.equal(await p.evaluate(()=>total(army())),70)
  assert.equal(await p.evaluate(()=>gearWarnings({rows:[{u:'a2',s:'10',g:{'0:1 flood lamp':2}}]}).length),0)
  assert.equal(await p.evaluate(()=>storageRows40().find(r=>r.u==='old').stockEdition),10)
  await p.goto(base+'me.html')
  assert.equal(await p.locator('.list-and-play').count(),2)
  assert.match(await p.innerText('#me'),/8 个模型/)
  await p.locator('a.myrow[href*="edition=10"]').click()
  await p.waitForSelector('[name=det40]',{state:'attached'})
  assert.equal(await p.evaluate(()=>total(army())),95)
  assert.deepEqual(errors,[])
  console.log('Two packs, repricing, equipment, one detachment, shared lots, unavailable cards, independent saves and links passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
