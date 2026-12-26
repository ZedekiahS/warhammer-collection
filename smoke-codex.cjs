// Portal and generic reader. Run build_codex.py first, then: node smoke-codex.cjs [folder]
const assert = require('node:assert/strict')
const {readFile} = require('node:fs/promises')
const {resolve} = require('node:path')
const {pathToFileURL} = require('node:url')
const {chromium} = require('playwright')

// The page to write a list: units on offer, the list by category, the options of the chosen entry or the settings.
const problems = page=>page.locator('.issues6 p').allTextContents()
const entry = (page, name, i=0)=>page.locator('#rows6 .entry6').filter({has:page.locator('.entry6main b', {hasText:name})}).nth(i)
const edit = (page, name, i=0)=>entry(page, name, i).locator('.entry6main').click()
const setting = (page, at)=>page.click(`#rows6 [data-run="conf:${at}"]`)
const parts = page=>page.locator('#rows6 h3').allTextContents()

// Synthetic two-role roster, independent of any licensed unit or language.
async function modelAssignments(page) {
  const results = await page.evaluate(() => {
    const u = {k:'models-test', n:'巡灯班', buy:{s:[['3','3 人',3,[20]],['2','2 人',2,[15]]]},
      load:{names:['班长','队员'],sizes:{3:[[1,2]],2:[[1,1]]},stock:[['horn'],['lamp']]},
      opt:[
        {t:'灯具',i:[['灯塔','beacon']],m:['m',1],fit:{who:[1],take:['lamp'],items:[{give:['beacon']}]}},
        {t:'防风罩',i:[['灯罩','shade']],m:['n',1],fit:{who:[1],need:['lamp'],items:[{give:['shade']}]}},
        {t:'灯芯',i:[['芯','wick']],m:['n',1],fit:{who:[1],take:['beacon'],items:[{give:['wick']}]}}
      ]}
    units.set(u.k,u)
    try {
      const r={u:u.k,s:'3',g:{'0:beacon':1,'1:shade':1},note:''}
      const answer=[optionMax(u.opt[0],r),plan40(r).issues.length,new Set(plan40(r).jobs.map(j=>j.body?.id)).size]
      r.pins={'0:beacon':[1001],'1:shade':[1001]}
      answer.push(plan40(r).issues.length>0)
      r.pins['1:shade'][0]=1002
      r.g['2:wick']=1
      const stored=readRow(JSON.parse(JSON.stringify(r)))
      answer.push(plan40(stored).issues.length,sameRow(stored)===sameRow(r))
      stored.s='2'
      answer.push(plan40(stored).issues.some(t=>t.includes('指定模型')))
      delete r.g['0:beacon']
      answer.push(plan40(r).issues.length>0)
      return answer
    } finally { units.delete(u.k) }
  })
  assert.deepEqual(results,[2,0,2,true,0,true,true,true])
}

// Two patrols are built from a fictional mustering table, without any private data.
async function boarding(page) {
  const result=await page.evaluate(()=>{
    const f=facs.get('lamp')
    const u={k:'patrol-test',f:f.id,n:'巡灯队',en:'Lamp Patrol',r:'守卫',fk:[],fl:'B',buy:{t:[1],s:[['6','6 人',6,[251]]]},
      boardingSizes:[['ba-3','3 人',3,[126]]],load:{names:['队员'],sizes:{'6':[[6]],'ba-3':[[3]]},stock:[['lamp']]}}
    const d={en:'Night Watch',n:'夜巡',ba:{groups:[{keys:[u.k],max:2}],sizes:{[u.k]:['6','ba-3']},split:{[u.k]:{6:{first:3}}},e:[],limits:[],bearers:[]}}
    units.set(u.k,u)
    A.patrol={k:'ba',pts:500,enh:2,common:[]}
    f.dets.push(d)
    try {
      const a={...blankArmy(1),size:'ba',fac:f.id,dets:[patrolKey(d)]}
      const draft=patrolDraft(a),back=readArmies({active:0,lists:[draft]},new Set(),new Set()).lists[0]
      const full=back.rows.find(r=>r.s==='6'),short=back.rows.find(r=>r.s==='ba-3')
      const out=[a.rows.length,total(back),warnings(back).length,back.rows.filter(r=>r.w).length,patrolFirst(full,patrolSplit(back,full)).length,readRow(short).s]
      full.first=[1,2]
      out.push(warnings(back).some(t=>t.includes('第一队')))
      delete full.first
      addRow(back,fresh(u,back))
      const w=warnings(back)
      out.push(w.some(t=>t.includes('上限 2 支')),w.some(t=>t.includes('超出')))
      return out
    } finally {
      f.dets.pop()
      delete A.patrol
      units.delete(u.k)
    }
  })
  assert.deepEqual(result,[0,377,0,1,3,'6',true,true,true])
}

// A legacy equipment preset uses the current card and does not grant another slot.
async function boardingPresets(page) {
  const result=await page.evaluate(()=>{
    const f=facs.get('lamp')
    const u={k:'lamp-post',f:f.id,n:'巡灯哨',en:'Beacon Watch',r:'守卫',fk:[],fl:'B',
      buy:{t:[1],s:[['3','3 人',3,[100]]]},
      load:{names:['守卫'],sizes:{3:[[3]]},stock:[['lamp']]},
      opt:[{t:'灯具',i:[['火炬','torch']],m:['m',1],fit:{take:['lamp'],items:[{give:['torch']}]}}]}
    const old={old:'Torch Watch',unit:u.k,options:[{s:'3',g:{'0:torch':3}}],shared:true,note:'每名守卫换火炬。'}
    const d={en:'Beacon Patrol',n:'灯塔巡逻队',ba:{groups:[{keys:[u.k],max:1}],sizes:{[u.k]:['3']},split:{},e:[],limits:[],bearers:[],review:[old]}}
    units.set(u.k,u)
    A.patrol={k:'ba',pts:500,enh:2,common:[]}
    f.dets.push(d)
    try {
      const a={...blankArmy(1),size:'ba',fac:f.id,dets:[patrolKey(d)]}
      const z=patrolDraft(a,{u:old.unit,...old.options[0]})
      const restored=readArmies({active:0,lists:[z]},new Set(),new Set()).lists[0]
      const items=plan40(restored.rows[0]).bodies.filter(b=>b.equipped?.includes('torch')).length
      return [a.rows.length,restored.rows.length,items,total(restored),warnings(restored).length,
        patrolDraft(a,{u:old.unit,s:'6'})===null,patrolDraft(a,{u:old.unit,s:'3',g:{'0:torch':4}})===null]
    } finally {
      f.dets.pop()
      delete A.patrol
      units.delete(u.k)
    }
  })
  assert.deepEqual(result,[0,1,3,100,0,true,true])
}

// The old miniature has two playable stand-ins. Each uses its own existing unit key.
async function boardingAlternatives(page) {
  const result=await page.evaluate(()=>{
    const f=facs.get('lamp'),rows=[
      {proxy:true,title:'旧巡灯者',old:'Old Watch',options:[{u:'a1',s:'1'},{u:'a2',s:'5'}]},
      {old:'Six Keepers',title:'旧编组',condition:{kind:'strength',need:[6],available:[5,10],keys:['a2']}},
      {old:'Winged',title:'空中',condition:{kind:'excluded',keyword:'SKY'}},
      {old:'Missing',title:'缺失',condition:{kind:'absent',need:[7]}}]
    const d={en:'Test Watch',ba:{review:rows}}
    f.dets.push(d)
    try {
      const box=document.createElement('div')
      box.innerHTML=patrolReview(d)
      const options=[...box.querySelectorAll('button')].map(b=>[b.dataset.run.split('/').slice(-2).join('/'),b.textContent.trim().split(' · ').pop()])
      return [options,...['5、10 人档','SKY','7 人的计分卡'].map(s=>box.textContent.includes(s))]
    } finally { f.dets.pop() }
  })
  assert.deepEqual(result,[[['0/0','40 分'],['0/1','60 分']],true,true,true])
}

// Complete a hand-picked split squad without replacing its setup. The second
// card is mandatory and the two halves have distinct landing locations.
async function boardingCompletion(page) {
  const result=await page.evaluate(()=>{
    const f=facs.get('lamp')
    const make=(k,n,fl,pts)=>({k,n:k,en:k,f:f.id,r:'夜巡',fk:[],fl,buy:{t:[1],s:[[String(n),n+' 人',n,[pts]]]},
      load:{names:['队员'],sizes:{[n]:[[n]]},stock:[['lamp']]}})
    const foot=make('beacons',6,'B',251),chief=make('warden',1,'C',170)
    const d={en:'Watchfire',ba:{groups:[{keys:[foot.k],need:[chief.k],max:1},{keys:[chief.k],max:1}],
      sizes:{beacons:['6'],warden:['1']},split:{beacons:{6:{first:3}}},e:[],limits:[],bearers:[]}}
    for(const u of [foot,chief])units.set(u.k,u)
    A.patrol={k:'ba',pts:500,enh:2,common:[]}
    f.dets.push(d)
    try{
      const a={...blankArmy(1),fac:f.id,size:'ba',dets:[patrolKey(d)],zones:1}
      const r=addRow(a,{...fresh(foot,a),first:[2,3,5],entry:[0,1],note:'west'})
      const before=JSON.stringify(a),next=patrolDraft(a,null,true)
      const saved=readArmies({lists:[next],active:0},new Set(),new Set()).lists[0]
      const out=[JSON.stringify(a)===before,saved.rows[0].first,saved.rows[0].note,saved.rows[1].w,total(saved),
        patrolLanding(saved).parts.map(x=>[x.z,x.pts]),warnings(saved)]
      saved.rows[0].entry=[1,1]
      r.w=true
      return [...out,warnings(saved).some(t=>t.includes('入口 1')),patrolDraft(a,null,true)===null]
    }finally{
      for(const u of [foot,chief])units.delete(u.k)
      f.dets.pop()
      delete A.patrol
    }
  })
  assert.deepEqual(result,[true,[2,3,5],'west',true,421,[[0,126],[1,126],[1,170]],[],true,true])
}

// A points-game draft preserves manually selected wargear, uses the real
// per-model price and refuses to replace an ineligible locked warlord.
async function regularCompletion(page) {
  const result=await page.evaluate(()=>{
    const a={...blankArmy(1),size:'s',fac:'lamp',dets:['Lamp patrol']}
    const r=addRow(a,{...fresh(units.get('a2'),a),g:{'0:1 flood lamp':1},note:'first watch'})
    const old=JSON.stringify(a),next=standardDraft40(a).next
    const out=[old===JSON.stringify(a),next.dets,JSON.stringify(next.rows[0])===JSON.stringify(r),
      next.rows.find(x=>x.w)?.u,costOf(next,next.rows[0]),total(next)<=limitOf(a),warnings(next)]
    r.w=true
    out.push(!!standardDraft40(a).issue,r.w)
    const empty={...blankArmy(2),size:'l',fac:'lamp'}
    const draft=standardDraft40(empty).next
    return [...out,draft.dets.length,warnings(draft),empty.rows.length]
  })
  assert.deepEqual(result,[true,['Lamp patrol'],true,'a1',70,true,[],true,true,1,[],0])
}

// Passenger links belong to the army. An attached leader contributes its own seat cost.
async function transport(browser,url) {
  const page=await browser.newPage({viewport:{width:1500,height:920}})
  page.setDefaultTimeout(5000)
  try{
    await page.goto(url+'#u/a1')
    await page.click('[data-run="take:a1"]')
    await page.goto(url+'#army')
    await page.waitForSelector('#rows6 .entry6')
    for(const k of ['a2','a3'])await page.click('[data-run="add:'+k+'"]')
    await edit(page,'巡灯小队')
    await page.selectOption('[data-set="ride"]',{index:1})
    const meter=()=>entry(page,'灯塔车').innerText()
    assert.match(await meter(),/占位 5 \/ 7/)
    await edit(page,'提灯人')
    await page.selectOption('[data-set="to"]',{index:1})
    assert.match(await meter(),/占位 7 \/ 7/)
    assert.match(await entry(page,'提灯人').innerText(),/随队搭乘 灯塔车/)
    await page.reload()
    assert.match(await meter(),/占位 7 \/ 7/)
    await edit(page,'巡灯小队')
    await page.selectOption('[data-set="s"]','10')
    assert.match(await page.locator('#check6').textContent(),/占用 12 个模型位，容量 7，超出 5 个/)
    await entry(page,'灯塔车').locator('[data-run^="remove:"]').click()
    assert.doesNotMatch(await entry(page,'巡灯小队').innerText(),/搭乘/)
    await page.click('[data-run="undo"]')
    assert.match(await meter(),/占位 12 \/ 7/)
  }finally{await page.close()}
}

// Lists, checks, collection and backup on the fictional data.
async function muster(page) {
  const url = page.url().split('#')[0]
  const text = s=>page.locator(s).innerText()
  const checks = async (yes, no=[])=>{
    const t = await page.locator('#check6').textContent()
    for (const x of yes) assert.ok(t.includes(x), `${x} missing in: ${t}`)
    for (const x of no) assert.ok(!t.includes(x), `${x} unexpected in: ${t}`)
  }
  const add = async (q, key)=>{await page.fill('[data-find="q"]', q);await page.click(`[data-run="add:${key}"]`)}
  // Adding from a unit page picks the faction for an empty list.
  await page.goto(url+'#u/a1')
  await page.click('[data-run="take:a1"]')
  await page.click('#nav a[href="#lists"]')
  assert.match(await text('.listrow6'), /第 1 支军队\s+远灯会　·　1 支单位\s+40 \/ 400 分/)
  await page.click('.listrow6 a')
  await page.waitForSelector('#rows6 .entry6')
  // Every category is listed, empty ones too, and so are the allies with their points limit.
  assert.deepEqual(await parts(page), ['角色', '战线', '载具', '盟军：潮汐援军'])
  assert.match(await text('[id="slot-|+潮汐援军"]'), /0 \/ 100 分/)
  assert.ok(await page.locator('[data-army="fac"]').isDisabled())
  await checks(['还没有选择分队', '还没有指定军阀'])
  await page.check('[data-army="det"][value="Lamp patrol"]')
  await page.check('[data-army="det"][value="Tower guard"]')
  await checks(['分队点用了 3，大战上限为 2', '同标签只能选 1 个'])
  await page.uncheck('[data-army="det"][value="Tower guard"]')
  // Typing in the search box and clicking straight away must not lose the click.
  for (let i=0; i<3; i++) await add('Lamp Squad', 'a2')
  assert.equal(await text('#hit6 .lim6'), '3/4', 'copies of the unit and how many the battle size allows')
  await add('Pilot', 'b1')
  assert.match(await text('#meter6'), /290 \/ 400 分/) // 40, squads at 65, 65 and 75 (third copy), the ally at 45
  assert.match(await text('[id="slot-|+潮汐援军"]'), /45 \/ 100 分/)
  await checks(['领航员 是支援单位，必须附属'], ['分队点用了', '巡灯小队 有'])
  // The name of a unit shows its card next to the list.
  await page.click('#hit6 .take6 a')
  assert.match(await text('.peek6'), /步兵|领航员|分数/)
  await page.click('[data-run="unpeek"]')
  // A problem leads to the unit it is about. Attach the ally and the leader to the first squad.
  await page.click('#flag6')
  await page.locator('.issues6 button', {hasText:'领航员'}).click()
  assert.equal(await text('#opts6 h2'), '领航员')
  assert.equal(await page.locator('[data-set="e"], [data-set="w"]').count(), 0)
  await page.selectOption('[data-set="to"]', {index:1})
  await edit(page, '提灯人')
  await page.selectOption('[data-set="to"]', {index:1})
  await page.selectOption('[data-set="e"]', 'Everburning')
  assert.match(await text('.edit6 .ruletext'), /照明距离翻倍/)
  await page.check('[data-set="w"]')
  assert.equal(await page.locator('#rows6 .entry6', {hasText:'附属于 巡灯小队（第 1 支）'}).count(), 2)
  assert.match(await entry(page, '巡灯小队').innerText(), /附属角色：提灯人、领航员/)
  await checks(['已检查的项目没有冲突'])
  assert.equal(await text('#flag6'), '未发现冲突')
  // An enhancement of a detachment that is no longer chosen keeps its Chinese name.
  await setting(page, 'det')
  await page.uncheck('[data-army="det"][value="Lamp patrol"]')
  await checks(['提灯人 的强化「长明」不在所选分队中'], ['Everburning'])
  await page.check('[data-army="det"][value="Lamp patrol"]')
  await checks(['已检查的项目没有冲突'])
  assert.match(await text('#meter6'), /305 \/ 400 分/)
  // An upgrade on the squad is a second enhancement for the attached unit.
  await edit(page, '巡灯小队')
  await page.selectOption('[data-set="e"]', 'Spare oil')
  await checks(['合计只能有 1 个强化'])
  await page.selectOption('[data-set="e"]', '')
  // A group shows what is taken of what is allowed. With one choice, ticking another replaces it.
  const lamps = page.locator('[data-gear="0:1 flood lamp"]'), tally = ()=>text('.edit6 [data-tally="0"]')
  await lamps.check()
  await page.check('[data-gear="0:1 fog horn"]')
  assert.deepEqual([await lamps.isChecked(), await tally()], [false, '1 / 1'])
  await page.uncheck('[data-gear="0:1 fog horn"]')
  await page.selectOption('[data-set="s"]', '10')
  await lamps.fill('3')
  assert.equal(await tally(), '3 / 2')
  await checks(['选了 3 件，现有人数最多 2 件'])
  await lamps.fill('2')
  await page.fill('[data-gear="1:1 light lamp"]', '10')
  await page.fill('[data-set="note"]', '蓝色涂装')
  await checks(['已检查的项目没有冲突'])
  assert.match(await text('#meter6'), /360 \/ 400 分/) // 305 - 65 + 110 + 10 default gear + 2x5 - 10x1
  // The battle size decides the limits; a custom total has none. The settings open beside the list.
  await setting(page, 'size')
  await page.selectOption('[data-army="size"]', 's')
  await checks(['全军超出 160 分', '巡灯小队 有 3 支，上限 2 支'])
  await page.selectOption('[data-army="size"]', 'x')
  await page.fill('[data-army="limit"]', '10000')
  await page.locator('[data-army="limit"]').blur()
  await checks(['已检查的项目没有冲突'])
  assert.match(await page.locator('main').textContent(), /自定义分数不检查分队点/)
  await page.selectOption('[data-army="size"]', 'l')
  await page.reload()
  await page.waitForSelector('#rows6')
  assert.match(await text('#meter6'), /360 \/ 400 分/)
  await checks(['已检查的项目没有冲突'])
  await entry(page, '巡灯小队', 2).locator('[data-run^="remove:"]').click()
  assert.match(await text('#meter6'), /285 \/ 400 分/) // 65 less, and the former third copy drops from 75 to 65
  await page.click('[data-run="undo"]')
  assert.match(await text('#meter6'), /360 \/ 400 分/)
  let [file] = await Promise.all([page.waitForEvent('download'), page.click('[data-run="text"]')])
  const list = await readFile(await file.path(), 'utf8')
  for (const x of ['360 / 400 分', '巡灯队（1 点）', '强光灯 ×2、轻便灯 ×10　·　蓝色涂装', '军阀　·　强化：长明　·　附属于 巡灯小队（第 1 支）']) assert.ok(list.includes(x), x)
  // Collection: separate setups, totals, and the models still missing for the list.
  await page.click('#nav a[href="#owned"]')
  await page.fill('[data-ownfind="q"]', 'Lamp Squad')
  await page.click('[data-run="own:a2"]')
  await page.click('[data-run="own:a2"]')
  assert.match(await text('#ownsum'), /130 分[\s\S]*2 支[\s\S]*10 个模型/)
  await page.click('[data-run="ownedit:0"]')
  await page.click('[data-run="ownsplit:0"]')
  await page.check('[data-own="1"] [data-gear="0:1 flood lamp"]')
  assert.match(await text('#ownsum'), /135 分/)
  await page.goto(url+'#army')
  await page.waitForSelector('#lack6')
  assert.match(await page.locator('#lack6').textContent(), /巡灯小队 · 军表需要 20 个模型，已有 10 个，还差 10 个/)
  // The overview copies and deletes lists; deleting can be undone. A list without a faction is still a blank sheet.
  await page.click('#nav a[href="#lists"]')
  await page.click('[data-run="dup:0"]')
  await page.click('[data-run="drop:0"]')
  assert.match(await text('.lists6'), /^第 1 支军队（副本）/)
  await page.click('[data-run="undo"]')
  assert.equal(await page.locator('.listrow6').count(), 2)
  await page.click('[data-run="drop:1"]')
  await page.click('[data-run="new"]')
  await page.waitForSelector('.start6')
  await page.fill('[data-start]', 'tide')
  assert.deepEqual(await page.locator('.start6 .army:visible h3').allTextContents(), ['潮汐盟'])
  await page.evaluate(()=>{armies.lists.pop();armies.active=0;save()})
  await page.goto(url+'#lists')
  // Backup: restore into an empty browser, merge without duplicates, refuse other files.
  const state = ()=>page.evaluate(()=>[armyKey, ownKey].map(k=>localStorage.getItem(k)))
  const before = await state()
  ;[file] = await Promise.all([page.waitForEvent('download'), page.click('[data-run="backup"]')])
  const body = await readFile(await file.path(), 'utf8')
  const pick = t=>page.setInputFiles('#backupFile', {name:'b.json', mimeType:'application/json', buffer:Buffer.from(t)})
  await page.evaluate(()=>localStorage.clear())
  await page.reload()
  await pick('{"app":"other"}')
  await page.waitForSelector('text=不是演示战棋的备份文件')
  await pick(body.slice(0, 200))
  await page.waitForSelector('text=没有导入任何内容')
  await pick(body.replace('"u": "b1"', '"u": "gone"').replace('"b1": "领航员"', '"gone": "旧单位"'))
  await page.waitForSelector('text=当前资料里没有这些单位，将跳过：旧单位')
  await page.click('[data-run="importcancel"]')
  await pick(body)
  await page.click('[data-run="importall"]')
  assert.deepEqual(await state(), before)
  await pick(body)
  await page.click('[data-run="importadd"]')
  assert.deepEqual(await state(), before)
  // Unreadable storage is reported and left alone.
  await page.evaluate(()=>localStorage.setItem(armyKey, '{broken'))
  await page.reload()
  await page.waitForSelector('text=本地保存不可用')
  assert.equal((await state())[0], '{broken')
  await page.evaluate(v=>localStorage.setItem(armyKey, v), before[0])
  await page.reload()
  await page.waitForSelector('.listrow6')
}

// The same page without battle sizes: slots, shared limits, equipment and variants.
async function squad(page) {
  const url = page.url().split(/[?#]/)[0]+'?squad'
  const text = s=>page.locator(s).innerText()
  const checks = async want=>assert.deepEqual(await problems(page), want)
  await page.goto(url+'#army')
  await page.click('[data-run="fac:lamp"]')
  assert.equal(await page.locator('#rows6 .entry6').count(), 1) // the fixed leader joins at once
  await checks(['特工（2 个名额）：还差 2 个名额。', '特工（1 个名额）：还差 1 个名额。'])
  assert.deepEqual(await parts(page), ['固定成员', '特工（2 个名额）', '特工（1 个名额）'])
  assert.match(await page.locator('#check6').textContent(), /出发前选定一处信标/)
  const add = (part, k)=>page.click(`#hit6 [data-part="|${part}"] [data-run="add:${k}"]`)
  await add('特工（2 个名额）', 'a2')
  await add('特工（2 个名额）', 'a2')
  assert.match(await page.locator('#hit6 .take6', {hasText:'灯塔车'}).innerText(), /占半个名额\s+0\/1/)
  await add('特工（1 个名额）', 'a3')
  await add('特工（1 个名额）', 'a3')
  // The second squad got the other loadout; two half slots fill one, but the wagon is limited to one copy.
  await checks(['灯塔车 有 2 名，上限 1 名。', '灯塔车 还没有选择灯色。'])
  await entry(page, '灯塔车', 1).locator('[data-run^="remove:"]').click()
  await edit(page, '灯塔车')
  await page.check('[data-gear="0:Red"]')
  await page.check('[data-gear="0:Green"]')
  await page.check('[data-gear="0:Red"]')
  await checks([])
  assert.match(await text('#meter6'), /4[\s\S]*名特工[\s\S]*4\/4[\s\S]*0\/2/)
  // A shared limit, then a ploy that takes a slot, then too much equipment.
  await edit(page, '巡灯小队', 0)
  await page.selectOption('[data-set="s"]', 'lamp')
  await checks(['强光灯最多 1 盏，现有 2。'])
  await page.selectOption('[data-set="s"]', 'horn')
  await setting(page, 'ploy')
  await page.check('[data-army="det"][value="Long watch"]')
  await checks(['特工（2 个名额）：超出 1 个名额。'])
  await page.uncheck('[data-army="det"][value="Long watch"]')
  for (const x of ['Ladder', 'Sandbags', 'Spare wick']) await page.check(`[data-army="det"][value="${x}"]`)
  await checks(['装备选了 3 项，上限 2 项。'])
  assert.match(await text('#rows6 [data-run="conf:kit"]'), /装备 3 \/ 2/)
  await page.uncheck('[data-army="det"][value="Sandbags"]')
  await page.reload()
  await page.waitForSelector('#rows6')
  await checks([])
  let [file] = await Promise.all([page.waitForEvent('download'), page.click('[data-run="text"]')])
  const list = await readFile(await file.path(), 'utf8')
  for (const x of ['4 名特工', '装备：绳梯、备用灯芯', '- 巡灯小队：雾号', '- 灯塔车：红灯', '- 提灯人：信号枪']) assert.ok(list.includes(x), x)
  assert.ok(!/分\b|undefined/.test(list), list)
  // Another variant has other slots; units from outside it are reported.
  await page.selectOption('[data-army="size"]', 'ally')
  await checks(['借调：还差 1 个名额。', '灯塔车 不在当前的编制清单中。'].map(x=>x.replace('借调', '领航员')))
  await page.goto(url+'#u/b1')
  await page.click('[data-run="take:b1"]')
  await page.click('[data-run="own:b1"]')
  await page.click('#nav a[href="#owned"]')
  assert.equal(await text('#ownsum'), '1 个模型')
  assert.ok(!/ 分/.test(await text('#ownlist')))
  await page.goto(url+'#army')
  await page.waitForSelector('#lack6')
  await checks(['灯塔车 不在当前的编制清单中。'])
  // Changing the team replaces the operatives and can be undone; the backup restores everything.
  await page.selectOption('[data-army="fac"]', 'tide')
  assert.equal(await page.locator('#rows6 .entry6').count(), 1)
  await page.click('[data-run="undo"]')
  assert.equal(await page.locator('#rows6 .entry6').count(), 5)
  // This team chooses two of its rules, one under each heading.
  await page.selectOption('[data-army="fac"]', 'tide')
  await checks(['还没有选择晨间航线。', '还没有选择夜间航线。'])
  await setting(page, 'slot-0')
  await page.selectOption('[data-slot="0"]', {label:'近岸'})
  await page.selectOption('[data-slot="1"]', {label:'近岸'})
  await checks(['晨间航线和夜间航线都选了「近岸」，效果不叠加。'])
  await page.selectOption('[data-slot="1"]', {label:'外海'})
  await checks([])
  assert.match(await text('#opts6'), /晨间航线：近岸\s+沿岸航行。\s+夜间航线：外海\s+驶向外海。/)
  ;[file] = await Promise.all([page.waitForEvent('download'), page.click('[data-run="text"]')])
  assert.match(await readFile(await file.path(), 'utf8'), /晨间航线：近岸\s+夜间航线：外海/)
  await page.goto(url+'#lists')
  const state = ()=>page.evaluate(()=>[armyKey, ownKey].map(k=>localStorage.getItem(k)))
  const before = await state()
  ;[file] = await Promise.all([page.waitForEvent('download'), page.click('[data-run="backup"]')])
  await page.evaluate(()=>localStorage.clear())
  await page.reload()
  await page.setInputFiles('#backupFile', await file.path())
  await page.click('[data-run="importall"]')
  assert.deepEqual(await state(), before)
  await page.goto(url.replace('?squad', ''))
}

async function regiment(page) {
  // Games in which heroes lead regiments.
  const url = page.url().split(/[?#]/)[0]+'?regiment', text = s=>page.locator(s).innerText(), sum = ()=>text('#meter6 strong')
  const checks = async want=>assert.deepEqual((await problems(page)).sort(), [...want].sort())
  const add = async (k, n=1)=>{for(let i=0;i<n;i++)await page.click(`#hit6 [data-run="add:${k}"]`)}
  const place = t=>page.locator('#hit6 .force6', {hasText:t}).click(), offers = ()=>page.locator('#hit6 .take6 a').evaluateAll(xs=>xs.map(x=>x.firstChild.textContent))
  await page.goto(url+'#army')
  // A faction without an army of its own is not offered.
  assert.deepEqual(await page.locator('.start6 .army h3').allTextContents(), ['远灯会'])
  await page.click('[data-run="fac:lamp"]')
  assert.deepEqual(await page.locator('#hit6 .force6 b').allTextContents(), ['第 1 团', '辅助单位', '派系地形'])
  // A regiment starts with its hero, who becomes the general; then it offers what this hero may take.
  assert.deepEqual(await offers(), ['提灯人'])
  await add('a1')
  assert.deepEqual(await page.locator('#hit6 .parthead6 b').allTextContents(), ['0-1 辆灯塔车', '任意巡灯小队'])
  assert.deepEqual(await offers(), ['灯塔车', '巡灯小队'])
  await add('a3')
  await add('a2', 3)
  await place('辅助单位')
  await add('a3')
  await add('a2')
  await place('派系地形')
  await add('a4')
  assert.match(await text('#hit6 .take6'), /灯塔[\s\S]*1\/1/)
  assert.deepEqual(await page.locator('#rows6 h2').allTextContents(), ['配置', '第 1 团 · 将军', '辅助单位', '派系地形'])
  assert.match(await text('#rows6 .blockhead6:has-text("第 1 团")'), /提灯人　4\/4/)
  assert.match(await text('#rows6 .act6[data-run="fill:new|"]'), /增设军团（1 \/ 2）/)
  // 40 + 90 + 3 × 60, auxiliaries 90 and 60 + 10, terrain 20
  assert.equal(await sum(), '490')
  await checks(['全军超出 90 分。', '还没有选择战斗阵型。'])
  await page.click('#flag6')
  await page.locator('.issues6 button', {hasText:'战斗阵型'}).click()
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.slot), 'F', 'the problem leads to the setting')
  await page.selectOption('[data-slot="F"]', {label:'一字阵 · 10 分'})
  await page.selectOption('[data-slot="M"]', {label:'海雾 · 10 分'})
  await page.selectOption('[data-slot="R"]', {label:'港口守望 · 60 分'})
  assert.equal(await sum(), '570')
  assert.match(await text('#renown6'), /领航员（1 个模型）/)
  // Enhancement, reinforcement and a limited option that is already taken
  await edit(page, '提灯人')
  await page.selectOption('[data-set="power"]', {label:'长明 · 15 分'})
  assert.match(await text('.edit6'), /提灯人的照明距离翻倍[\s\S]*可带成员：0-1 辆灯塔车；任意巡灯小队/)
  assert.equal(await sum(), '585')
  await page.locator('#rows6 .entry6', {hasText:'加收 10 分'}).locator('.entry6main').click()
  await page.selectOption('[data-set="s"]', '2')
  assert.equal(await sum(), '645')
  await edit(page, '灯塔车', 1)
  await page.selectOption('[data-set="to"]', {index:0})
  await checks(['全军超出 235 分。', '第 1 团（提灯人）带了 5 支单位，上限 4 支。', '第 1 团（提灯人）的「0-1 辆灯塔车」已有单位，灯塔车 超出名额。'])
  assert.match(await text('#rows6 .slot6.bad6'), /0-1 辆灯塔车\s*2 \/ 1/)
  await page.click('.edit6 [data-run^="remove:"]')
  assert.equal(await sum(), '545')
  // A leader that becomes an auxiliary leaves its units behind; the general must lead.
  await edit(page, '提灯人')
  await page.selectOption('[data-set="to"]', '-1')
  assert.deepEqual(await page.locator('#rows6 h2').allTextContents(), ['配置', '第 1 团', '辅助单位', '派系地形']) // an empty regiment waits for a hero
  assert.match(await text('#rows6 .blockhead6:has-text("辅助单位")'), /6 支/)
  assert.match((await problems(page)).join(), /至少需要 1 个由英雄率领的军团。[\s\S]*还没有指定将军。/)
  await page.selectOption('[data-set="to"]', '0')
  await page.check('[data-set="w"]')
  // A themed army has its own roster, general and choices.
  await setting(page, 'slot-A')
  await page.selectOption('[data-slot="A"]', {label:'巡灯队'})
  assert.equal(await page.locator('[data-army="slot"]').count(), 1)
  assert.ok((await problems(page)).includes('提灯人 的强化「长明」不在当前军队的可选范围内。'))
  await edit(page, '提灯人')
  await page.click('[data-run^="unpower:"]')
  await edit(page, /^灯塔$/)
  // Its five former units are auxiliaries now: 100 points of surcharge. Choices of the normal army are gone.
  await checks(['全军超出 150 分。', '灯塔 不能加入远灯会的「巡灯队」军队。', '「巡灯队」必须包含领航员。'])
  await page.click('.edit6 [data-run^="remove:"]')
  await page.click('#rows6 [data-run="fill:new|"]')
  await add('b1')
  assert.deepEqual(await offers(), ['巡灯小队'])
  assert.match(await text('#rows6 .slot6.bad6'), /巡灯小队（必选）\s*0 \/ 1/)
  await add('a2')
  assert.match((await problems(page)).join(), /「巡灯队」的将军必须是领航员。/)
  assert.ok(!/必须带上/.test((await problems(page)).join()))
  // Cards chosen for the army, whatever its kind
  await setting(page, 'tac')
  await page.check('[data-army="det"][value="B:Ebb"]')
  assert.match(await text('#rows6 [data-run="conf:tac"]'), /潮汐卡 1 \/ 1\s+退潮/)
  await page.check('[data-army="det"][value="B:Flood"]')
  assert.ok((await problems(page)).includes('潮汐卡选了 2 张，上限 1 张。'))
  await page.uncheck('[data-army="det"][value="B:Ebb"]')
  assert.ok(!/潮汐卡/.test((await problems(page)).join()))
  // Collection-only units have no place in an army.
  await page.goto(url+'#u/a5')
  assert.equal(await page.locator('[data-run="take:a5"]').count(), 0)
  await page.click('[data-run="own:a5"]')
  let [file] = await Promise.all([page.waitForEvent('download'), page.goto(url+'#army').then(()=>page.click('[data-run="text"]'))])
  assert.match(require('fs').readFileSync(await file.path(), 'utf8'), /类型：巡灯队\s+潮汐卡：涨潮[\s\S]*第 2 团[\s\S]*领航员/)
  const state = ()=>page.evaluate(()=>[armyKey, ownKey].map(k=>localStorage.getItem(k)))
  const before = await state()
  await page.goto(url+'#lists')
  ;[file] = await Promise.all([page.waitForEvent('download'), page.click('[data-run="backup"]')])
  await page.evaluate(()=>localStorage.clear())
  await page.reload()
  await page.setInputFiles('#backupFile', await file.path())
  await page.click('[data-run="importall"]')
  assert.deepEqual(await state(), before)
  await page.goto(url)
}

async function ranks(page) {
  // Rank-and-file games: categories with shares of the points, model counts, options, detachments and allies.
  const url = page.url().split(/[?#]/)[0]+'?ranks', text = s=>page.locator(s).innerText(), sum = ()=>text('#meter6 strong')
  const checks = async want=>assert.deepEqual((await problems(page)).sort(), [...want].sort())
  const slot = i=>text(`[id="slot-|${i}"]`), add = (part, k)=>page.click(`#hit6 [data-part="|${part}"] [data-run="add:${k}"]`)
  await page.goto(url+'#army')
  await page.click('[data-run="fac:lamp"]')
  assert.equal(await page.locator('[data-army="size"]').inputValue(), 'l')
  assert.deepEqual(await parts(page), ['角色', '核心', '特殊', '稀有', '佣兵', '盟军'])
  assert.match(await slot(1), /0 分　至少 100/)
  assert.match(await page.locator('#hit6 .take6', {hasText:'灯塔车'}).innerText(), /0\/1/)
  for (const [part, k] of [[0, 'a1'], [1, 'a2'], [1, 'a2'], [2, 'a3']]) await add(part, k)
  assert.match(await page.locator('#hit6 .take6', {hasText:'灯塔车'}).innerText(), /1\/1/)
  assert.match(await slot(2), /90 \/ 200 分/)
  // 40 + 2 × 5 × 6 + 90; the first character is the general
  assert.equal(await sum(), '190')
  assert.match(await text('#rows6'), /主将/)
  await checks(['核心 60 分，至少需要 100 分（25%）。'])
  // Model count and options priced per model; half points are rounded up for the unit.
  await edit(page, '巡灯小队')
  await page.fill('.edit6 [data-gear="#"]', '13')
  await page.check('.edit6 [data-key="o:Wind shields"]')
  assert.equal(await sum(), '251') // 40 + 13 × 7 + 30 + 90
  await checks([])
  await page.check('.edit6 [data-key="o:Drilled"]')
  assert.equal(await sum(), '258')
  await page.uncheck('.edit6 [data-key="o:Drilled"]')
  // A detachment has at most half as many models, and no command group.
  await page.selectOption('.edit6 [data-set="attach"]', 'a4')
  assert.equal(await page.locator('.joined6').count(), 1)
  assert.equal(await sum(), '276')
  await edit(page, '守灯人')
  await page.fill('.edit6 [data-gear="#"]', '7')
  await checks(['巡灯小队的分遣队守灯人 有 7 个模型，应为 5 至 6 个。'])
  await page.fill('.edit6 [data-gear="#"]', '6')
  await checks([])
  // Copying and removing a unit takes its detachment along.
  await edit(page, '巡灯小队')
  await page.click('.edit6 [data-run^="copy:"]')
  assert.equal(await page.locator('.joined6').count(), 2)
  await page.click('.edit6 [data-run^="remove:"]')
  assert.equal(await page.locator('.joined6').count(), 1)
  // Mounts with options of their own, a menu of a fixed option, and magic items within an allowance
  await edit(page, '提灯人')
  await page.selectOption('.edit6 select:has(option[value="m:Skiff"])', 'm:Skiff')
  await page.check('.edit6 [data-key="m:Skiff/Bow lamp"]')
  await page.selectOption('.edit6 select:has(option[value="o:Apprentice/Senior"])', 'o:Apprentice/Senior')
  assert.equal(await sum(), '311') // 251 + 30 for the detachment; 15 + 5 + 10
  await page.selectOption('.edit6 select:has(option[value="m:Skiff"])', 'm:On foot')
  assert.equal(await sum(), '291')
  assert.ok(await page.evaluate(()=>!army().rows.some(r=>'m:Skiff/Bow lamp' in r.g)), 'options go with their mount')
  await page.selectOption('.edit6 [data-type="lamp"]', 'Ever lamp')
  await page.click('.edit6 [data-shelf$="|lamp"] summary')
  await page.fill('.edit6 [data-gear="i:Lamps~Lamp oil"]', '1')
  await checks([])
  await page.fill('.edit6 [data-gear="i:Lamps~Lamp oil"]', '2')
  assert.match(await text('.edit6'), /30 \/ 25 分/)
  assert.ok((await problems(page)).some(t=>/随身灯具用了 30 分魔法物品，上限 25 分/.test(t)))
  await page.fill('.edit6 [data-gear="i:Lamps~Lamp oil"]', '')
  // Another army list: the wagon has no place there, and comes back with the usual list.
  await setting(page, 'slot-A')
  await page.selectOption('[data-slot="A"]', 'A:patrol')
  await checks(['灯塔车 不能编入「巡灯队」。'])
  assert.match(await text('#rows6'), /不在当前军表/)
  await page.selectOption('[data-slot="A"]', '')
  await checks([])
  // Mercenaries and allies
  await page.selectOption('[data-slot="Y"]', 'Y:tide|')
  await add(5, 'b1')
  assert.ok((await problems(page)).includes('盟军至少需要 1 支非角色单位。'))
  await add(5, 'b2')
  assert.match(await slot(5), /盟军：潮汐盟\s*50 \/ 100 分/)
  await checks([])
  assert.equal(await sum(), '361') // 291 + 20 + 30 + 20
  // The general of the allies has the highest Leadership among them, and some units need a certain one.
  await add(5, 'b3') // its options open at once
  await page.selectOption('#opts6 [data-from="c:General"]', 'c:General')
  await checks(['盟军的主将必须是其中领导力最高的角色：大副 为 7，最高为 9。', '盟军的核心中带水手时，盟军主将必须是领航员。'])
  await edit(page, '领航员')
  await page.selectOption('#opts6 [data-from="c:General"]', 'c:General')
  await entry(page, '大副').locator('[data-run^="remove:"]').click()
  await checks([])
  // A small game switches to its own format.
  await setting(page, 'size')
  await page.selectOption('[data-army="size"]', 's')
  assert.match(await text('main'), /自动（小型赛）|小型赛：使用 100 至 200 分/)
  assert.match((await problems(page)).join(), /全军超出 161 分/)
  await page.selectOption('[data-army="size"]', 'l')
  let [file] = await Promise.all([page.waitForEvent('download'), page.click('[data-run="text"]')])
  assert.match(require('fs').readFileSync(await file.path(), 'utf8'), /赛制：常规赛[\s\S]*盟军：潮汐盟[\s\S]*分遣队/)
  // The collection counts models and leaves out what is chosen per army.
  await page.goto(url+'#u/a2')
  await page.click('[data-run="own:a2"]')
  await page.goto(url+'#owned')
  await page.click('[data-run="ownedit:0"]')
  assert.equal(await page.locator('.edit6 .shelf6').count(), 0)
  await page.fill('.edit6 [data-gear="#"]', '10')
  assert.match(await text('#own-0 [data-cost]'), /60/)
  const state = ()=>page.evaluate(()=>[armyKey, ownKey].map(k=>localStorage.getItem(k)))
  const before = await state()
  await page.goto(url+'#lists')
  ;[file] = await Promise.all([page.waitForEvent('download'), page.click('[data-run="backup"]')])
  await page.evaluate(()=>localStorage.clear())
  await page.reload()
  await page.setInputFiles('#backupFile', await file.path())
  await page.click('[data-run="importall"]')
  assert.deepEqual(await state(), before)
  await page.goto(url)
}

// Long lists open with their categories and have a search box. The demo is too small for that, so it gets more units first.
async function longLists(page) {
  const url = page.url().split('#')[0], rows = ()=>page.locator('main .entryrow').count(), text = s=>page.locator(s).innerText()
  await page.goto(url+'#f/lamp')
  assert.equal(await page.locator('.seek').count(), 0, 'a short list is shown at once')
  await page.evaluate(()=>{for(let i=0;i<90;i++){const u={...G.units[i%2],k:'x'+i,n:'演示单位 '+i,en:'Sample '+i,f:i<80?'lamp':'tide'};G.units.push(u);units.set(u.k,u)}})
  const go = h=>page.evaluate(h=>{location.hash=h},h)
  await go('all')
  await page.waitForSelector('.cats')
  assert.equal(await rows(), 0)
  const cards = page.locator('.cats a'), sizes = (await cards.locator('small').allTextContents()).map(Number)
  assert.equal(sizes.reduce((a,b)=>a+b), await page.evaluate(()=>G.units.length))
  await cards.first().click()
  await page.waitForSelector('main .fold') // factions are folded, because the category is long
  assert.equal(await rows(), sizes[0])
  await page.fill('[data-seek=""]', 'sample 8')
  assert.equal(await rows(), 13, 'inside a category only its units are searched') // the even numbers with an 8 among 0 to 89
  await page.click('.pickcat a')
  await page.waitForSelector('.pickcat', {state:'detached'})
  assert.equal(await page.inputValue('[data-seek=""]'), 'sample 8')
  assert.equal(await rows(), 18, 'and all of them otherwise')
  await page.selectOption('[data-seek="f"]', 'tide')
  assert.equal(await rows(), 10)
  await page.click('[data-seekclear]')
  assert.equal(await page.inputValue('[data-seek=""]'), '')
  // The same in the list builder: categories first, one opens at a click or with the plus of its heading.
  await go('army')
  await page.click('[data-run="fac:lamp"]')
  await page.waitForSelector('#hit6 .parthead6')
  assert.equal(await page.locator('#hit6 .take6').count(), 0)
  await page.locator('#hit6 .parthead6').first().click()
  const many = await page.locator('#hit6 .take6').count()
  assert.ok(many > 10)
  await page.locator('#shop6').evaluate(x=>{x.scrollTop=400})
  await page.locator('#hit6 [data-run^="add:"]').nth(8).click()
  assert.equal(await page.locator('#rows6 .entry6').count(), 1)
  assert.equal(await page.evaluate(()=>[location.hash,document.querySelector('#shop6').scrollTop].join()), '#army,400', 'adding keeps the place in the units')
  await page.locator('#rows6 [data-run^="fill:"]').nth(1).click()
  assert.deepEqual(await page.locator('#hit6 .parthead6[aria-expanded="true"] b').allTextContents(), ['战线'])
  await page.fill('[data-find="q"]', 'sample 7')
  assert.ok(await page.locator('#hit6 .take6').count() < 20, 'searching opens what it finds')
  assert.deepEqual(await page.evaluate(()=>[['Boltgun','爆弹枪'],['Meltagun','热熔枪'],['Plasma pistol','等离子手枪'],['Chainsword','链锯剑',1]].map(x=>family(...x))), ['爆弹','热熔与聚变','等离子','链锯'])
  await page.evaluate(()=>localStorage.clear())
  await page.goto(url);await page.reload()
}

// One page to write a list: three columns next to each other, or one at a time on narrow screens.
async function bench(page) {
  const url = page.url().split('#')[0], sum = ()=>page.locator('#meter6 strong').innerText()
  const seen = ()=>Promise.all(['#shop6', '#roster6', '#opts6', '.tally6 nav'].map(s=>page.locator(s).isVisible()))
  assert.deepEqual(await page.locator('#nav a[href="#owned"], #nav a[href="#lists"], #nav a[href="#army"], #nav a[href="#build"]').allInnerTexts().then(x=>x.map(t=>t.split('\n')[0])), ['我的收藏', '我的军表'])
  await page.click('#nav a[href="#lists"]')
  await page.waitForSelector('.start6') // no list yet: straight to a new one
  await page.click('[data-run="fac:lamp"]')
  await page.waitForSelector('#shop6')
  assert.deepEqual(await seen(), [true, true, true, false])
  await page.click('#hit6 [data-run="add:a2"]')
  assert.equal(await sum(), '65')
  assert.equal(await page.locator('#opts6 h2').innerText(), '巡灯小队', 'the options of a new unit open at once')
  assert.match(await page.locator('#flag6').innerText(), new RegExp(`待核对 · ${(await problems(page)).length} 项`))
  // Removing can be undone until something else is edited. Leaving a field for a button does not lose the click.
  await page.click('#hit6 [data-run="add:a1"]')
  await page.click('.edit6 [data-run^="remove:"]')
  await edit(page, '巡灯小队')
  assert.equal(await page.locator('[data-run="undo"]').count(), 1)
  await page.fill('[data-set="note"]', '蓝色')
  assert.equal(await page.locator('[data-run="undo"]').count(), 0)
  await page.click('#rows6 [data-run^="copy:"]')
  assert.equal(await page.locator('#rows6 .entry6', {hasText:'蓝色'}).count(), 2)
  // An open list of problems makes the bar higher; the columns stay below it.
  await page.click('#flag6')
  await page.waitForFunction(()=>document.querySelector('#shop6').getBoundingClientRect().top>=document.querySelector('.tally6').getBoundingClientRect().bottom)
  await page.click('#flag6')
  await page.setViewportSize({width:390, height:800})
  assert.deepEqual(await seen(), [false, true, false, true])
  await page.click('.tally6 a[href="#build"]')
  await page.waitForSelector('.bench6[data-view="build"]')
  assert.deepEqual(await seen(), [true, false, false, true])
  const before = await sum()
  await page.click('#hit6 [data-run="add:a2"]')
  await page.click('#hit6 [data-run="add:a2"]')
  assert.notEqual(await sum(), before)
  assert.deepEqual(await seen(), [true, false, false, true], 'several units can be added in a row')
  // A unit opens its options, and the way back leads to the list. Problems lead there too.
  await page.click('.tally6 a[href="#army"]')
  await page.waitForSelector('.bench6[data-view="army"]')
  await edit(page, '巡灯小队')
  await page.waitForSelector('.bench6[data-view="opts"]')
  assert.deepEqual(await seen(), [false, false, true, true])
  await page.click('.edit6 [data-run^="edit:"]')
  await page.waitForSelector('.bench6[data-view="army"]')
  await page.click('#flag6')
  await page.locator('.issues6 button', {hasText:'分队'}).first().click()
  await page.waitForSelector('.bench6[data-view="opts"] [data-army="det"]')
  await page.setViewportSize({width:1280, height:720})
  await page.evaluate(()=>localStorage.clear())
  await page.goto(url);await page.reload()
}

async function mine(page) {
  // The portal opens a personal page that sums up the armies and collections of all games.
  const home = page.url(), text = s=>page.locator(s).innerText()
  assert.equal(await text('#mycount'), '还没有记录')
  await page.click('.mycard')
  await page.waitForSelector('#me .mynone')
  assert.equal(await page.locator('.mygame .myrow').count(), 0)
  await page.click('.mynone a:text-is("写军表")')
  await page.fill('[data-army="name"]', '<b>灯塔</b>')
  await page.click('[data-run="fac:lamp"]')
  await page.click('#hit6 [data-run="add:a1"]')
  await page.goto(page.url().split('#')[0]+'#lists')
  // A second list, which becomes the current one, and two owned squads of five models
  await page.click('[data-run="new"]')
  await page.click('[data-run="fac:tide"]')
  await page.goto(page.url().split('#')[0]+'#u/a2')
  await page.click('[data-run="own:a2"]')
  await page.click('[data-run="own:a2"]')
  await page.goto(home)
  assert.equal((await text('#mycount')).replace(/\s+/g, ' '), '2 份军表 10 个模型')
  await page.click('.mycard')
  await page.waitForSelector('.mygame')
  const lists = page.locator('.myrow[href*="#army/"]')
  assert.match(await lists.nth(0).innerText(), /<b>灯塔<\/b>\n远灯会　·　1 支单位[\s\S]*40 \/ 400 分/)
  assert.match(await lists.nth(1).innerText(), /潮汐盟　·　0 支单位/)
  assert.match(await page.locator('.myrow[href$="#owned"]').innerText(), /远灯会\n130 分　·　2 支　·　10 个模型/)
  for (const width of [1280, 390]) {
    await page.setViewportSize({width, height:800})
    assert.ok(await page.evaluate(()=>{const a=document.querySelector('.portal'),b=document.querySelector('#me'),s=getComputedStyle(a);return document.documentElement.scrollWidth<=innerWidth&&Math.abs(b.getBoundingClientRect().left-a.getBoundingClientRect().left-parseFloat(s.paddingLeft))<1}), 'the page is not shifted')
  }
  await page.setViewportSize({width:1280, height:720})
  // A list opens as the current one and stays so after a reload.
  await lists.nth(0).click()
  await page.waitForSelector('#rows6')
  await page.reload()
  assert.equal(await page.locator('[data-army="name"]').inputValue(), '<b>灯塔</b>')
  // Records without a summary are counted until the page of the game has been opened once.
  await page.evaluate(()=>localStorage.removeItem(mineKey))
  await page.goto(home.replace('index.html', 'me.html'))
  assert.match(await text('#me'), /已有 2 份军表、1 条收藏/)
  await page.click('.mygame a.more')
  await page.waitForSelector('.listrow6, #rows6')
  await page.goto(home.replace('index.html', 'me.html'))
  assert.equal(await lists.count(), 2)
  for (const [key, value] of [['mine', '{}'], ['army', '{"lists":']]) {
    await page.evaluate(([key, value])=>localStorage.setItem(GAMES[0][key], value), [key, value])
    await page.reload()
    assert.match(await text('#me'), /记录无法读取/, 'damaged records are not shown as missing')
  }
  await page.goto(home)
  assert.equal(await text('#mycount'), '已有记录')
  await page.evaluate(()=>localStorage.clear())
  await page.goto(home)
}

async function test() {
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || undefined})
  try {
    const page = await browser.newPage()
    const errors = []
    page.setDefaultTimeout(4500)
    page.on('pageerror', e=>errors.push(e.message))
    page.on('request', r=>{if (/^https?:/.test(r.url())) errors.push(r.url())})
    await page.goto(pathToFileURL(resolve(process.argv[2] || 'dist/codex', 'index.html')).href)
    assert.equal(await page.locator('.game').count(), 5)
    await mine(page)
    await page.click('a.game')
    await page.waitForSelector('.armies a.army')
    assert.equal(await page.locator('.armies a.army').count(), 2)
    assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.face')].every(x=>getComputedStyle(x).backgroundImage.startsWith('url("data:image/'))), 'every faction has its emblem')
    const h1 = async t=>assert.equal(await page.locator('main h1').innerText(), t)
    // Search in either language, then follow the links between units and weapons.
    await page.keyboard.press('/')
    await page.fill('#query','Lamplighter')
    await page.keyboard.press('Enter')
    await page.waitForSelector('.codexstats')
    await h1('提灯人')
    assert.match(await page.locator('.codexwp').innerText(),/信号枪[\s\S]*12"/)
    assert.match(await page.locator('main').innerText(),/每轮一次[\s\S]*指定一处目标点/)
    await page.click('.codexwp a')
    await page.waitForSelector('text=使用此武器的单位')
    assert.equal(await page.locator('.entryrow').count(), 2)
    await page.click('a[href="#u/a2"]')
    await page.waitForSelector('text=可以带领本单位的角色')
    // Stars survive a reload; removing one from the list works too.
    await page.click('[data-star="u/a2"]')
    await page.reload()
    await page.click('#nav a[href="#stars"]')
    await page.waitForSelector('main h1:text-is("我的星标")')
    assert.equal(await page.locator('main .entryrow').count(), 1)
    await page.click('main [data-star="u/a2"]')
    await page.waitForSelector('.empty')
    // Rules inside a detachment are searchable and open at the right entry.
    await page.keyboard.press('/')
    await page.fill('#query','换灯')
    await page.keyboard.press('Enter')
    await page.waitForSelector('.hitrule')
    assert.match(await page.locator('.hitrule').innerText(),/1 CP[\s\S]*移动一处信标/)
    await longLists(page)
    await bench(page)
    await transport(browser,page.url().split('#')[0])
    await modelAssignments(page)
    await boarding(page)
    await boardingPresets(page)
    await boardingAlternatives(page)
    await boardingCompletion(page)
    await regularCompletion(page)
    await muster(page)
    await squad(page)
    await regiment(page)
    await ranks(page)
    await page.click('#nav a[href="index.html"]')
    await page.waitForSelector('.game')
    for (const width of [1280, 390]) {
      await page.setViewportSize({width, height:800})
      for (const hash of ['', '#f/lamp', '#u/a1', '#w/0', '#rules', '#about', '#lists', '#army', '#build', '#opts', '#owned', ...['squad', 'regiment', 'ranks'].flatMap(g=>['lists', 'army', 'build', 'opts'].map(h=>`?${g}#${h}`))]) {
        await page.goto(pathToFileURL(resolve(process.argv[2] || 'dist/codex', 'demo.html')).href+hash)
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), `${width} ${hash} overflows`)
      }
    }
    assert.deepEqual(errors, [])
    console.log('codex smoke test passed')
  } finally {
    await browser.close()
  }
}
test().catch(e=>{console.error(e);process.exitCode=1})
