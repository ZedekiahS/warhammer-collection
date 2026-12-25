// Run with Node.js and Playwright, using the installed Chrome or a bundled Chromium.
const assert = require('node:assert/strict')
const {resolve} = require('node:path')
const {readFileSync} = require('node:fs')
const {pathToFileURL} = require('node:url')
const {chromium} = require('playwright')

// Rules the demo has no units for: the data is extended in the page, which has a storage of its own.
async function rules(browser,url,errors) {
  const page = await browser.newPage()
  page.on('pageerror', e=>errors.push(e.message))
  await page.goto(url)
  await page.waitForSelector('.tile6')
  await page.evaluate(()=>{
    byID[1001].roster.officer=2
    byID[1001].rules.push(['',['Officer of the Line (2)']])
    byID[1002].roster.tags.push('single')
    byID[1002].en='0-1 Hill Observer'
    charts.push({cn:'勘测队',en:'Survey team',i:0,typ:'辅助',slots:{Support:1},primes:{},by:[[1001],'哨站指挥员']},
      {cn:'友军',en:'Friends',i:0,typ:'盟军',slots:{Command:1},primes:{}},
      {cn:'高台',en:'High seat',i:0,typ:'战争之王',slots:{Command:1,Troops:1},primes:{}},
      {cn:'专精队',en:'Picked column',i:0,typ:'主力',slots:{Command:1,Troops:3},primes:{Troops:1},prime:'战斗老兵',also:['Observation post'],most:{'Observation post':1},plus:{per:['Troops'],to:['Support']}})
    byID[1003].roster.tags.push('envoy')
    byID[1003].rules.push(['',['Consul-Delegatus']])
    const boon=(t,prime)=>{Object.assign(prime,{key:t,books:[1]});rcards.push({id:9000+boons.size,cat:'专属优选',t,en:t,url:'',summary:t,prime});boons.set(t,prime)}
    boon('开路',{fac:'Iron Warriors',role:'Command',add:['Troops','Support'],lure:true})
    boon('校镜',{fac:'Iron Warriors',units:[1000,1001,1002,1003,1004],pick:[['单筒镜',0],['双筒镜',5]],must:true,once:true})
    boon('守望',{fac:'Imperial Fists'})
    window.offered = j=>[...new DOMParser().parseFromString(editor6(force().dets[0].rows[j],0,j),'text/html').querySelectorAll('[data-prop="prime"] option')].map(o=>o.value).filter(p=>boons.has(p))
    window.give = (j,prime,extra)=>{Object.assign(force().dets[0].rows[j],{prime,extra});return warnings().filter(t=>/优选增益|派系与分队不同|超出基础|位置可收|增加的位置/.test(t))}
    // Detachments as [chart, faction, ...units]; the first one also holds an observer, whose missing place is not looked at.
    window.army = (...dets)=>{
      const a=force();a.fac='Iron Warriors';a.limit=9000;a.at=0
      a.dets=dets.map(([k,fac,...ids])=>({k,fac,rows:ids.map(id=>({id,adj:0,count:{},note:'',prime:'',extra:''}))}))
      return warnings().filter(t=>/解锁|至多一支|须全部选自|只可另选|至多带|至多一名/.test(t))
    }
  })
  const army = (...dets)=>page.evaluate(d=>army(...d),dets)
  const main = [0,'',1001,1000], post = [1,''], survey = [3,''], ally = (...ids)=>[4,'Imperial Fists',...ids]
  assert.deepEqual(await army(main,post,post),[],'an Officer of the Line (2) unlocks two detachments')
  assert.match((await army(main,post,post,post)).join(),/主力有 3 个辅助分队，现有指挥只能解锁 2 个/)
  assert.deepEqual(await army(main,survey),[])
  assert.match((await army([0,'',1000],survey)).join(),/勘测队 · 须有哨站指挥员占用指挥位/)
  assert.match((await army(main,survey,survey)).join(),/勘测队 · 须有另一个哨站指挥员占用指挥位/)
  // What an ally unlocks is for that ally only.
  assert.deepEqual(await army(main,ally(1001),post,post,[1,'Imperial Fists']),[])
  const borrowed = (await army([0,'',1000],ally(1001),post)).join()
  assert.match(borrowed,/主力有 1 个辅助分队，现有指挥只能解锁 0 个。帝国之拳的指挥位还可解锁 2 个，但只能由该盟军使用/)
  assert.match((await army(main,[5,'',1001,1003],[5,'Iron Warriors',1001,1004])).join(),/日冕守望队 · 与分队派系不同，战争之王分队须全部选自同一派系/)
  assert.deepEqual(await army(main,[1,'',1002]),[])
  assert.match((await army(main,[1,'',1002,1002])).join(),/0–1 单位，全军至多一支/)
  // Only prime advantages the unit may take are offered.
  await army([0,'',1001,1000])
  const primes = await page.evaluate(()=>[...new DOMParser().parseFromString(editor6(force().dets[0].rows[1],0,1),'text/html').querySelectorAll('[data-prop="prime"] option')].map(o=>o.value))
  assert.ok(primes.includes('战斗老兵') && primes.includes('后勤优势') && !primes.includes('特别委任') && !primes.includes('资深士官'),primes.join())
  // A special primary detachment names the detachments that may join it, adds positions and may allow a single advantage.
  const picked = [6,'',1001,1000]
  assert.deepEqual(await army(picked,post),[])
  assert.match((await army(picked,survey)).join(),/勘测队 · 专精队只可另选观测组（至多 1 支）/)
  assert.match((await army(picked,post,post)).join(),/观测组 · 专精队至多带 1 支，现有 2 支/)
  await army([6,'',1001,1000,1000])
  assert.deepEqual(await page.evaluate(()=>{
    const html=x=>new DOMParser().parseFromString(x,'text/html')
    return [slotsOf(force().dets[0]).slots.Support,[...html(editor6(force().dets[0].rows[1],0,1)).querySelectorAll('[data-prop="prime"] option')].map(o=>o.value),[...html(addPanel()).querySelectorAll('[data-run^="det:"]')].map(e=>e.dataset.run)]
  }),[2,['','战斗老兵'],['det:1']])
  assert.deepEqual(await army([0,'',1003]),[])
  assert.match((await army([0,'',1003],ally(1003))).join(),/军团代表全军至多一名，现有 2 名/)
  // Advantages of the books: who may take them, the position or the wargear they bring, units on loan from other legions.
  await army([0,'',1001,1000,1000,1000,1004])
  assert.deepEqual(await page.evaluate(()=>[offered(0),offered(1)]),[['开路','校镜'],['校镜']])
  const give = (...x)=>page.evaluate(x=>give(...x),x)
  assert.match((await give(0,'开路','Support')).join(),/日冕守望队 · 派系与分队不同.*部队 超出基础编制 1 位/)
  assert.deepEqual(await give(0,'开路','Troops'),[])
  assert.match((await give(1,'开路','Troops')).join(),/限指挥单位/)
  assert.match((await give(1,'守望','')).join(),/限帝国之拳/)
  assert.match((await give(1,'校镜','')).join(),/须从单筒镜、双筒镜中选一件/)
  assert.deepEqual(await give(1,'校镜','双筒镜'),[])
  assert.deepEqual(await page.evaluate(()=>{const r=force().dets[0].rows[1];return [price6(r)-price6({...r,extra:'单筒镜'}),prime6(r)]}),[5,'校镜 · 双筒镜 +5 分'])
  assert.match((await give(2,'校镜','单筒镜')).join(),/「校镜」全军至多 1 次/)
  // Options and unlocks use typed fields even when the text is edited after importing a roster.
  const checks=await page.evaluate(()=>{
    const d=force().dets[0],e=byID[1000],r={id:e.id,count:{},prime:'',extra:'',adj:0,note:''}
    const groups=groupsFor(r),before=groups.length
    const item=name=>({name,note:'仅限具有「不存在」',v:2})
    groups.push({h:'设备',cap:0,per:[5,2],items:[item('A')]},
      {h:'队员',cap:0,perModel:true,same:true,items:[item('甲'),item('乙')]},
      {h:'附加',cap:0,needs:[before+'-0'],explain:'需要设备',items:[item('B')]})
    const run=(extra,n,left,right,b)=>{
      r.count={'0-0':extra,[before+'-0']:n,[(before+1)+'-0']:left,[(before+1)+'-1']:right,[(before+2)+'-0']:b}
      const issues=[]
      checkOptions(r,d,s=>issues.push(s))
      return [nModels(r),price6(r),issues.join()]
    }
    const valid=run(1,2,5,0,2),over=run(0,2,4,0,0),mixed=run(1,2,3,2,2),missing=run(1,1,4,0,2)
    const names=[e.cnComp,e.cnType,e.cnTraits]
    e.cnComp='100 名';e.cnType=['独一无二'];e.cnTraits=['叛乱派']
    groups[before].h='每 99 个模型中，1 名'
    const renamed=run(1,2,5,0,2)
    ;[e.cnComp,e.cnType,e.cnTraits]=names
    groups.length=before
    return {valid,over,mixed,missing,renamed}
  })
  assert.deepEqual(checks.valid,[5,64,''])
  assert.deepEqual(checks.renamed,checks.valid)
  assert.match(checks.over[2],/超过当前人数/)
  assert.match(checks.mixed[2],/全队须选同一项/)
  assert.match(checks.missing[2],/须逐人选武器.*需要设备/)
  // A replacement consumes the original weapon on the model that took it.
  const assigned=await page.evaluate(()=>{
    const groups=choices6.get(1000)
    groups.push({cap:4,h:'选装信标',fit:{take:[['signal']]},items:[{name:'信标',v:2,note:''}]},
                {cap:4,h:'备用接收器',fit:{keep:['signal']},items:[{name:'接收器',v:3,note:''}]})
    const r={id:1000,count:{'3-0':1,'4-0':1},pins:{'3-0:0':'0:0','4-0:0':'0:0'}}
    const issue=modelPlan6(r).issue
    delete r.pins['4-0:0']
    const next=modelPlan6(r)
    const ids=Object.values(next.placed).map(x=>x.m.key)
    r.pins['3-0:0']='0:4'
    const stale=modelPlan6(r).issue
    r.count['0-0']=1
    const grown=modelPlan6(r).issue
    groups.splice(-2)
    return {issue,ids,stale,grown}
  })
  assert.match(assigned.issue,/无法分给/)
  assert.deepEqual(assigned.ids,['0:0','0:1'])
  assert.match(assigned.stale,/已不在队内/)
  assert.equal(assigned.grown,'')
  // A primarch's rule: four matching troop units make every troop position of the primary detachment a prime one.
  await army([0,'',1001,1000,1000,1000,1000])
  const troops = ()=>page.evaluate(()=>[warnings().filter(t=>t.includes('部队 优选位不足')).join(),plan().blocks[0].parts.find(x=>x.id==='Troops').lim])
  await page.evaluate(()=>force().dets[0].rows.forEach((r,j)=>Object.assign(r,j?{prime:'战斗老兵',extra:''}:{prime:'开路',extra:'Troops'})))
  assert.deepEqual(await troops(),['先遣队 · 部队 优选位不足。','4 / 4　◆ 4 / 1'])
  await page.evaluate(()=>{
    sires.set('Sire of the demo',{t:'军团之父',sire:{fac:'Iron Warriors',gear:{tag:'signal-flag'},every:true,say:'每队须有号旗'}})
    byID[1000].roster.groups[1].tag='signal-flag'
    choices6.set(1000,groups6(byID[1000]))
    byID[1001].rules.push(['',['Sire of the demo']])
  })
  assert.match((await troops())[0],/优选位不足。「军团之父」每队须有号旗/)
  await page.evaluate(()=>force().dets[0].rows.forEach((r,j)=>{r.note=j?'号旗':''}))
  assert.match((await troops())[0],/优选位不足。「军团之父」每队须有号旗/)
  await page.evaluate(()=>force().dets[0].rows.forEach((r,j)=>{if(j)r.count['1-0']=1}))
  assert.deepEqual(await troops(),['','4 / 4　◆ 4 / 4'])
  // Another one lets transport positions become support positions, for the units it names.
  const swapped = (ens,id,n=1)=>page.evaluate(([ens,id,n])=>{
    const s=sires.get('Sire of the demo').sire,d=force().dets[0];charts[0].slots.Transport=2;s.swap=['Transport','Support',ens]
    d.rows=[...d.rows.slice(0,5),...Array.from({length:n},()=>({id,adj:0,count:{},note:'',prime:'',extra:''}))]
    const lim=Object.fromEntries(plan().blocks[0].parts.map(x=>[x.id,x.lim]));return [lim.Transport,lim.Support,warnings().filter(t=>t.includes('支援')).join()]
  },[ens,id,n])
  const support = await page.evaluate(()=>{const e=cards.find(e=>e.role==='Support');return [e.id,e.en,e.t]})
  assert.deepEqual(await swapped([support[1]],support[0]),['0 / 1','1 / 2',''])
  assert.deepEqual(await swapped([support[1]],support[0],2),['0 / 0','2 / 2',''])
  assert.match((await swapped([support[1]],support[0],3))[2],/支援 超出基础编制 1 位/)
  assert.match((await swapped(['Rhino'],support[0]))[2],/支援 由其他位置换来的只能填入.*现有 1 支不符/)
  await page.evaluate(()=>{force().dets[0].rows[1].note=''})
  assert.deepEqual(await swapped([support[1]],support[0]),['0 / 1','1 / 2',''])
  await page.evaluate(()=>{delete force().dets[0].rows[1].count['1-0']})
  assert.match((await swapped([support[1]],support[0]))[2],/支援 超出基础编制 1 位.*「军团之父」每队须有号旗，才可把运输位换成/)
  // The armoury of a legion: open to its own units, within the models and the weapons they have to exchange.
  await army([0,'',1001,1000,1002])
  await page.evaluate(()=>{
    const leg='Iron Warriors',arm={models:[0],from:['signal'],pack:1}
    byID[1000].roster.groups.push({table:0,h:'工兵武备',leg,cap:0,items:[
      {name:'远讯发射器',v:4,note:'',leg,arm},{name:'近讯发射器',v:2,note:'',leg,arm},
      {name:'校准镜',v:3,note:'',leg,arm:{models:[0],side:'叛乱派'}}
    ]})
    byID[1002].roster.groups.push({table:0,h:'领队升级',cap:1,items:[
      {name:'领队',v:7,note:'',arm:{en:'Patrol officer',models:[0]}}
    ]})
    for(const e of cards)choices6.set(e.id,groups6(e))
    charts[0].seat={Command:['Patrol officer']}
    window.arm = (j,want)=>{
      const r=force().dets[0].rows[j];r.count={}
      groupsFor(r).forEach((g,a)=>g.items.forEach((x,b)=>{if(want[x.name])r.count[a+'-'+b]=want[x.name]}))
      return [price6(r)-byID[r.id].pt,warnings().filter(t=>/发射器|校准镜|领队|占用/.test(t)).join()]
    }
    window.asked = j=>new DOMParser().parseFromString(editor6(force().dets[0].rows[j],0,j),'text/html').body.textContent
  })
  assert.deepEqual(await page.evaluate(()=>arm(1,{远讯发射器:4,校准镜:4})),[28,''])
  assert.match((await page.evaluate(()=>arm(1,{远讯发射器:5})))[1],/选了 5 件，可换下的信号发射器只有 4 件/)
  assert.deepEqual(await page.evaluate(()=>arm(1,{队员:1,远讯发射器:5})),[26,''])
  assert.match((await page.evaluate(()=>arm(1,{远讯发射器:3,近讯发射器:2})))[1],/与近讯发射器共换 5 件，可换下的信号发射器只有 4 件/)
  assert.match((await page.evaluate(()=>arm(1,{校准镜:5})))[1],/选了 5 份，合适的模型只有 4 个/)
  assert.match((await page.evaluate(()=>{force().side='忠诚派';return arm(1,{校准镜:1})}))[1],/校准镜 限叛乱派/)
  assert.equal(await page.evaluate(()=>{arm(1,{});return asked(1).includes('远讯发射器')}),true)
  assert.equal(await page.evaluate(()=>{force().fac='Imperial Fists';return asked(1).includes('远讯发射器')}),false,'other legions do not see it')
  assert.match((await page.evaluate(()=>arm(1,{远讯发射器:1})))[1],/远讯发射器 限钢铁勇士/)
  // A chart may let units with an upgrade take another position.
  const seats = k=>page.evaluate(k=>{const d=force().dets[0],r=d.rows[2];if(k!=null)sit(r,d,k);const lim=Object.fromEntries(plan().blocks[0].parts.map(x=>[x.id,x.rows.length]));return [lim.Command,lim.Support||0,describe6(r)]},k)
  assert.deepEqual(await seats(),[1,1,''])
  assert.deepEqual(await seats('Command'),[2,0,'领队'])
  assert.match((await page.evaluate(()=>arm(2,{})))[1],/占用指挥位须选择相应的车长升级/)
  assert.deepEqual(await seats(''),[1,1,''])
  // Both the plus and the card's add button must honour the slot that quoted the price.
  for(const width of [1440,390]){
    await page.setViewportSize({width,height:900})
    const offer=page.locator('[data-part="0|Command"] .take6').filter({hasText:'Hill Observer'})
    for(const preview of [false,true]){
      await army([0,''])
      await page.evaluate(()=>{opened='';freshOffer();go6('build')})
      await offer.waitFor()
      assert.match(await offer.innerText(),/42 分/)
      if(preview){
        await offer.locator('a').click()
        await page.click(width===1440?'.peek6 [data-run^="add:"]':'.bar6 [data-run^="add:"]')
      }else await offer.locator('button').click()
      await page.waitForFunction(()=>allRows().length===1)
      assert.deepEqual(await page.evaluate(()=>{const r=allRows()[0];return [roleOf(r,det()),price6(r),describe6(r)]}),['Command',42,'领队'])
    }
  }
  await page.setViewportSize({width:1440,height:900})
  const exported = async()=>{
    const [f]=await Promise.all([page.waitForEvent('download'),page.click('[data-run="export"]')])
    return readFileSync(await f.path(),'utf8')
  }
  assert.match(await exported(),/指挥　高地观测员/)
  await page.evaluate(()=>{sit(allRows()[0],det(),'');redraw6()})
  assert.match(await exported(),/支援　高地观测员/)
  await page.close()
}

async function test() {
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || undefined})
  try {
    const page = await browser.newPage()
    const errors = []
    page.setDefaultTimeout(4500)
    page.on('pageerror', e=>errors.push(e.message))
    page.on('request', r=>{if (/^https?:/.test(r.url())) errors.push(r.url())})
    const url = pathToFileURL(resolve(process.argv[2] || 'index.html')).href
    await page.goto(url)
    await page.waitForSelector('.tile6')
    assert.equal(await page.locator('.tile6').count(), 5)
    await page.click('[data-star="1000"]')
    await page.click('#nav a[href="#stars"]')
    await page.click('[data-run="add:1000"]')
    const cost = async n=>assert.equal(await page.locator('#rows6 [data-cost]').innerText(), n+' 分')
    const problems = ()=>page.locator('.issues6 p').allTextContents()
    const entry = (name,i=0)=>page.locator('#rows6 .entry6',{hasText:name}).nth(i).locator('.entry6main')
    await cost(40)
    await page.fill('[data-cnt="0-0"]', '2')
    await cost(52)
    // One of a table: ticking another item replaces the first.
    await page.click('details:has([data-cnt="1-0"]) summary')
    await page.check('[data-cnt="1-1"]')
    await cost(52)
    await page.check('[data-cnt="1-0"]')
    assert.deepEqual([await page.isChecked('[data-cnt="1-1"]'),await page.locator('.edit6 [data-tally="1"]').innerText()],[false,'1 / 1'])
    await cost(57)
    assert.equal(await page.locator('#opts6 [data-cost]').innerText(),'57 分')
    await page.check('[data-cnt="2-0"]')
    await cost(65)
    await page.reload()
    await cost(65)
    const [download] = await Promise.all([
      page.waitForEvent('download'), page.click('[data-run="export"]')
    ])
    assert.match(download.suggestedFilename(), /\.txt$/)
    await page.keyboard.press('/')
    await page.fill('#query','Beacon Patrol')
    await page.keyboard.press('Enter')
    await page.waitForSelector('.stats3')
    assert.match(await page.locator('main h1').innerText(),/远灯巡逻队/)
    // Collection: quantity, configuration, totals, reload, split, undo and the link to army building.
    const totals = async (...parts)=>{
      const text = await page.locator('#ownsum').innerText()
      for (const part of parts) assert.ok(text.includes(part),`${part} missing from ${text}`)
    }
    await page.click('[data-run="own:1000"]')
    assert.match(await page.locator('[data-run="own:1000"]').innerText(),/已拥有 1 队/)
    await page.goto(url+'#owned')
    await page.waitForSelector('#own-0')
    await totals('40 分','1 队','4 个模型','1 种单位')
    await page.click('[data-run="ownmore:0"]')
    await totals('80 分','2 队','8 个模型')
    await page.click('[data-run="ownedit:0"]')
    await page.click('[data-run="ownsplit:0"]')
    assert.equal(await page.locator('#ownlist .line6').count(),2)
    await page.fill('[data-own="1"] [data-cnt="0-0"]','2')
    await page.selectOption('[data-own="1"] [data-ownset="fac"]','Iron Warriors')
    await page.fill('[data-own="1"] [data-ownset="note"]','已涂装')
    await totals('92 分','2 队','10 个模型')
    await page.reload()
    await page.waitForSelector('#own-1')
    await totals('92 分','2 队','10 个模型')
    assert.match(await page.locator('[data-owngroup="Iron Warriors"]').innerText(),/52 分.*1 队.*6 个模型/)
    // The faction choice survives a reload and applies to newly added shared units; clearing it is kept too.
    await page.selectOption('#ownfac','Imperial Fists')
    await page.reload()
    assert.equal(await page.inputValue('#ownfac'),'Imperial Fists')
    await page.click('#ownhit [data-run="own:1002"]')
    assert.match(await page.locator('[data-owngroup="Imperial Fists"]').innerText(),/35 分.*1 队/)
    await page.click('[data-run="ownedit:2"]')
    await page.click('[data-run="owndrop:2"]')
    await page.selectOption('#ownfac','')
    await page.reload()
    assert.equal(await page.inputValue('#ownfac'),'')
    await page.fill('#ownq','Station')
    await page.click('#ownhit [data-run="own:1001"]')
    await totals('147 分','3 队','2 种单位')
    await page.click('[data-run="ownedit:2"]')
    await page.click('[data-run="owndrop:2"]')
    await totals('92 分','2 队')
    await page.click('[data-run="ownundo"]')
    await totals('147 分','3 队')
    await page.click('[data-run="ownedit:1"]')
    await page.click('[data-run="deploy:1"]')
    await page.waitForSelector('#lack6')
    assert.equal(await page.locator('#rows6 [data-cost]').last().innerText(),'52 分')
    // The army now needs 6 + 6 of the 10 owned models.
    assert.match(await page.locator('#lack6').textContent(),/需要 12 个模型，已有 10 个，还差 2 个/)
    // Units, roster and options share one page. The roster lists every position of the chart, empty ones too.
    await page.goto(url+'#army')
    assert.deepEqual(await page.locator('#nav a[href="#build"], #nav a[href="#army"]').count(),0)
    assert.deepEqual(await page.locator('#rows6 .slot6:not(.blockhead6)').evaluateAll(xs=>xs.map(x=>x.innerText.replace(/\s+/g,' '))),['指挥 0 / 1','部队 2 / 3 ◆ 0 / 1'])
    await page.check('[data-find="own"]')
    assert.deepEqual(await page.locator('#hit6 .take6 a').evaluateAll(xs=>xs.map(x=>x.firstChild.textContent)),['哨站指挥员','远灯巡逻队'])
    const rows = ()=>page.locator('#rows6 .entry6').count(), taken = await rows()
    await page.locator('#hit6 [data-run="add:1001"]').click()
    assert.equal(await rows(),taken+1)
    assert.equal(await page.locator('#opts6 h2').innerText(),'哨站指挥员')
    await page.click('#hit6 [data-run="add:1001"]')
    assert.match((await problems()).join(),/先遣队 · 指挥 超出基础编制 1 位/)
    await page.click('#opts6 .edit6 [data-run^="remove:"]')
    // Settings and problems: choosing a faction hides the units of others.
    await page.uncheck('[data-find="own"]')
    await page.click('#rows6 [data-run="conf:fac"]')
    await page.selectOption('#armyFac6','Imperial Fists')
    assert.equal(await page.locator('#hit6 .take6',{hasText:'铸桥工兵'}).count(),0)
    assert.equal(await page.locator('#hit6 .take6',{hasText:'日冕守望队'}).count(),1)
    // A second detachment has positions of its own, takes only the units its chart names, and can be taken back.
    await page.click('[data-run="adddet"]')
    assert.match(await page.locator('#opts6 h3').first().innerText(),/辅助分队\s*0 \/ 1/)
    await page.locator('#opts6 .take6',{hasText:'观测组'}).locator('button').click()
    assert.deepEqual(await page.locator('#rows6 h2').allInnerTexts(),['配置','主力 · 先遣队','辅助 · 观测组'])
    assert.ok((await problems()).includes('观测组 · 还未加入单位。'))
    assert.deepEqual(await page.locator('#hit6 .take6 a').evaluateAll(xs=>xs.map(x=>x.firstChild.textContent)),['高地观测员'])
    await page.click('#hit6 [data-run="add:1002"]')
    assert.match(await page.locator('#block-1 .slot6:not(.blockhead6)').innerText(),/支援\s*1 \/ 2/)
    await page.selectOption('[data-move6]','0')
    await page.click('#flag6')
    await page.locator('.issues6 button',{hasText:'支援 超出基础编制'}).click()
    await page.click('#rows6 [data-run="detset:1"]')
    await page.click('[data-run="undet:1"]')
    assert.equal(await page.locator('#block-1').count(),0)
    await page.click('[data-run="undo"]')
    assert.equal(await page.locator('#block-1').count(),1)
    await page.click('#rows6 [data-run="detset:1"]')
    await page.click('[data-run="undet:1"]')
    await entry('高地观测员').click()
    // Leaving a field for a button does not lose the click.
    await page.fill('[data-prop="note"]','待涂装')
    await page.locator('#rows6 .entry6',{hasText:'高地观测员'}).locator('[data-run^="remove:"]').click()
    await page.locator('#rows6 .entry6',{hasText:'哨站指挥员'}).locator('[data-run^="remove:"]').click()
    assert.equal(await rows(),taken)
    await page.click('#rows6 [data-run="conf:fac"]')
    await page.selectOption('#armyFac6','')
    // The name of a unit shows its card beside the list.
    await page.click('#hit6 .take6 a')
    assert.match(await page.locator('.peek6').innerText(),/特殊规则/)
    await page.click('[data-run="unpeek"]')
    // Narrow screens show one column at a time, and several units can be added in a row.
    const seen = ()=>Promise.all(['#shop6','#roster6','#opts6'].map(s=>page.isVisible(s)))
    await page.setViewportSize({width:390,height:800})
    assert.deepEqual(await seen(),[false,true,false])
    await page.click('.tally6 a[href="#build"]')
    await page.waitForSelector('.bench6[data-view="build"]')
    for (let i=0;i<2;i++) await page.click('#hit6 [data-run="add:1000"]')
    assert.deepEqual(await seen(),[true,false,false])
    await page.click('.tally6 a[href="#army"]')
    await page.waitForSelector('.bench6[data-view="army"]')
    assert.equal(await rows(),taken+2)
    for (let i=0;i<2;i++) {
      await entry('远灯巡逻队',2-i).click()
      await page.waitForSelector('.bench6[data-view="opts"] .edit6')
      await page.click('.edit6 [data-run^="remove:"]')
      await page.waitForSelector('.bench6[data-view="army"]')
    }
    assert.equal(await rows(),taken)
    await page.setViewportSize({width:1280,height:720})
    // The overview copies and deletes rosters; deleting can be undone. A new one starts with name, limit and faction.
    await page.click('#nav a[href="#lists"]')
    await page.click('[data-run="dup:0"]')
    await page.click('[data-run="drop:1"]')
    assert.equal(await page.locator('.listrow6').count(),1)
    await page.click('[data-run="undo"]')
    assert.equal(await page.locator('.listrow6').count(),2)
    await page.click('[data-run="drop:1"]')
    // Long lists open with their categories. The demo is too small for that, so it gets more units and weapons first.
    await page.evaluate(()=>{
      for (let i=0;i<90;i++) cards.push({...cards[0],id:90000+i,t:'演示单位 '+i,en:'Sample '+i,role:i%2?'Troops':'Elites',g:roles[i%2?'Troops':'Elites']})
      const names=[['Boltgun','爆弹枪'],['Meltagun','热熔枪'],['Chainsword','链锯剑']]
      for (let i=0;i<90;i++) wcards.push({...wcards[0],id:91000+i,en:names[i%3][0]+' '+i,cn:names[i%3][1],t:names[i%3][1]+' '+i,group:i%3>1?'近战武器':'远程武器',row:[...wcards[0].row.slice(0,7),'-','-']})
    })
    for (const [route,q] of [['all','sample 7'],['weapons','meltagun 7']]) {
      await page.evaluate(r=>{location.hash=r},route)
      await page.waitForSelector('.cats')
      const sizes = (await page.locator('.cats a small').allTextContents()).map(Number)
      assert.ok(sizes.length>1&&sizes.reduce((a,b)=>a+b)>90,route)
      await page.fill('[data-seek=""]',q)
      assert.equal(await page.locator('.cats').count(),0,route)
      const found = await page.locator('#browsehit [data-star]').count()
      assert.ok(found>1&&found<25,`${route}: ${found}`)
      await page.click('[data-seekclear]')
      await page.locator('.cats a').first().click()
      await page.waitForSelector('.pickcat')
    }
    assert.ok((await page.locator('.pickcat a').allTextContents()).some(t=>/热熔与聚变/.test(t)))
    await page.evaluate(()=>{location.hash='army'})
    await page.waitForSelector('#hit6 .parthead6')
    assert.equal(await page.locator('#hit6 .take6').count(),0)
    await page.click('#hit6 [data-part="0|Troops"] .parthead6')
    assert.ok(await page.locator('#hit6 .take6').count()>40)
    // Backup: export, replace, undo, merge, renumbered or missing units, and files that must be refused.
    const saved = ()=>page.evaluate(()=>[storagePrefix+'liber-cn-owned-v1',storagePrefix+'liber-cn-rosters-v1'].map(k=>localStorage.getItem(k)))
    const pick = (data,name='backup.json')=>page.setInputFiles('#backupFile',{name,mimeType:'application/json',buffer:Buffer.from(typeof data==='string'?data:JSON.stringify(data))})
    await page.goto(url+'#owned')
    const before = await saved()
    // The summary for the personal page follows every change, and its links open a certain roster.
    const brief = ()=>page.evaluate(()=>JSON.parse(localStorage.getItem(storagePrefix+'liber-cn-mine-v1')))
    assert.match((await brief()).own.t,/^147 分　·　3 队/)
    await page.goto(url+'#lists')
    await page.click('[data-run="new"]')
    await page.waitForSelector('.start6')
    await page.fill('#start6','帝国之拳')
    assert.equal(await page.locator('.start6 [data-run^="fac:"]:visible').count(),1)
    assert.deepEqual((await brief()).lists.map(l=>l.none),[false,true])
    const [sum,limit] = (await brief()).lists[0].p
    await page.goto('about:blank')
    await page.goto(url+'#army/0')
    await page.waitForFunction(()=>location.hash==='#army')
    assert.deepEqual(await page.evaluate(()=>[armies.active,sum6(allRows()),force().limit]),[0,sum,limit])
    await page.evaluate(([own,rosters])=>{localStorage.setItem(storagePrefix+'liber-cn-owned-v1',own);localStorage.setItem(storagePrefix+'liber-cn-rosters-v1',rosters)},before)
    await page.reload()
    await page.goto(url+'#owned')
    const [file] = await Promise.all([page.waitForEvent('download'), page.click('[data-run="backup"]')])
    assert.match(file.suggestedFilename(),/^军团档案馆备份-\d{4}-\d\d-\d\d\.json$/)
    const backup = readFileSync(await file.path(),'utf8')
    await pick(backup)
    await page.click('[data-run="importadd"]')
    assert.deepEqual(await saved(),before,'merging a file into the same data changes nothing')
    await page.evaluate(()=>localStorage.clear())
    await page.reload()
    await totals('0 队')
    await pick(backup)
    await page.waitForSelector('[data-run="importall"]')
    assert.equal(await page.locator('[data-run="importadd"]').count(),0)
    await page.click('[data-run="importall"]')
    await totals('147 分','3 队')
    await page.reload()
    await totals('147 分','3 队')
    assert.deepEqual((await saved()).map(s=>JSON.parse(s)),before.map(s=>JSON.parse(s)))
    const moved = JSON.parse(backup)
    moved.units[1001] = ['Unknown unit','Common','不存在的单位']
    for (const [a,b] of [[1000,1001],[1001,1000]]) moved.units['x'+a] = moved.units[b]
    moved.owned = moved.owned.map(r=>({...r,id:'x'+(r.id===1000?1001:1000)}))
    await pick(moved)
    await page.waitForSelector('[data-run="importall"]')
    assert.match(await page.locator('#backup6').innerText(),/将跳过：不存在的单位/)
    await page.click('[data-run="importall"]')
    assert.equal(await page.locator('#ownlist .line6').count(),2,'rows follow the unit name, not its number')
    await totals('92 分','2 队')
    await page.click('[data-run="importundo"]')
    await totals('147 分','3 队')
    assert.deepEqual((await saved()).map(s=>JSON.parse(s)),before.map(s=>JSON.parse(s)))
    for (const [data,text] of [['{','无法读取'],['[]','不是军团档案馆的备份'],[{...JSON.parse(backup),version:2},'更新的版本'],[{...JSON.parse(backup),armies:{lists:[]}},'无法读取'],[{...JSON.parse(backup),owned:null},'无法读取']]) {
      await pick(data)
      await page.waitForFunction(t=>document.querySelector('#notice').textContent.includes(t),text)
      assert.equal(await page.locator('[data-run="importall"]').count(),0)
      await page.evaluate(()=>{document.querySelector('#notice').textContent=''})
    }
    assert.deepEqual((await saved()).map(s=>JSON.parse(s)),before.map(s=>JSON.parse(s)))
    for (const width of [1280,360]) {
      await page.setViewportSize({width,height:860})
      for (const route of ['home','owned','stars','lists','army','build','opts','all','org','traits','history','weapons','rules','gear','about','e/1000','e/2000','e/3000','e/4000','e/5000']) {
        await page.goto(url+'#'+route)
        await page.waitForFunction(id=>id.startsWith('e/')?entry?.id===Number(id.slice(2)):current===id,route)
        const content = await page.locator('main').innerText()
        assert.doesNotMatch(content,/undefined|NaN/,route)
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route)
      }
    }
    await rules(browser,url,errors)
    assert.deepEqual(errors,[])
    console.log('Demo checks passed:',url)
  } finally {
    await browser.close()
  }
}
test().catch(e=>{console.error(e);process.exitCode=1})
