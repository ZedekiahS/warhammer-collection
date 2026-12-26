// The catalog contains verified physical counts. Card price bands describe playable squads.
const catalog40=JOURNALS.boxes40
const products40=new Map(catalog40?.boxes.map(b=>[b.id,b]))
function boxById40(id,build=0){
 const box=products40.get(id)
 if(build===0)return box
 const variant=box?.variants?.[build-1]
 if(Number.isInteger(build)&&variant)return {...box,slots:variant.slots,build}
}
function kitOf40(p){
 const k=p?.kit40
 if(!k||!catalog40)return
 if(k.id!=='custom')return boxById40(k.id,k.build)
 if(!k.choices.every(u=>catalog40.cards[u]?.sizes))return
 return {id:'custom',n:p.name,slots:k.choices.map((u,i)=>({models:k.models[i],units:[u]}))}
}
function validKit40(p){
 const k=p.kit40
 if(k===undefined)return true
 if(!k||p.game!=='40k'||p.unit!=='盒'||typeof k.id!=='string'||!k.id||!Array.isArray(k.choices)||!k.choices.length||!k.choices.every(v=>typeof v==='string'&&v.length>0))return false
 if(k.id==='custom')return Array.isArray(k.models)&&k.models.length===k.choices.length&&
  k.models.every(n=>Number.isInteger(n)&&n>=1&&n<=9999)&&new Set(k.choices).size===k.choices.length
 const box=boxById40(k.id,k.build)
 return !products40.has(k.id)||!!box&&box.slots.length===k.choices.length&&box.slots.every((s,i)=>s.units.includes(k.choices[i]))
}
function kitRows40(p){
 const {choices}=p.kit40,box=kitOf40(p)
 if(!box||!choices.length||choices.length!==box.slots.length||!Number.isInteger(p.qty)||p.qty<1||p.qty>9999)return
 const rows=[],groups40=[]
 for(const [i,slot] of box.slots.entries()){
  const u=choices[i],c=catalog40.cards[u]
  if(!slot.units.includes(u)||!c)return
  if(c.kind){
   rows.push({u,s:c.kind,loose:true,n:(slot.pieces||slot.models)*p.qty,g:{},note:'',lot40:p.id})
   continue
  }
  // A single optional leader can stay with the rest of its squad instead.
  const prev=groups40.at(-1)
  if(slot.join&&prev?.u===u)prev.models+=slot.models
  else groups40.push({u,models:slot.models,physical:slot.physical})
 }
 for(const {u,models,physical} of groups40){
  if(!Number.isInteger(models)||models<1||models>9999)return
  const sizes=catalog40.cards[u].sizes.slice().sort((a,b)=>b[1]-a[1])
  const note=physical?'实物为'+physical:''
  // Preserve separate squads in the box, even when both slots share a datasheet.
  const add=(s,n,loose=false)=>{
   const row=rows.find(r=>r.u===u&&r.s===s&&r.note===note&&!!r.loose===loose)
   if(row)row.n+=n
   else rows.push({u,s,n,g:{},note,lot40:p.id,...loose&&{loose:true}})
  }
  // Prefer an exact assembly (e.g. 2 + 2 over 3 plus a lone model).
  const groups=[{count:0}]
  for(let n=1;n<=models;n++)for(const size of sizes){
   const prev=groups[n-size[1]]
   if(prev&&(!groups[n]||prev.count+1<groups[n].count))groups[n]={count:prev.count+1,size}
  }
  const used=groups.length-1
  for(let left=used;left;){
   const [s,count]=groups[left].size
   add(s,p.qty)
   left-=count
  }
  if(models>used)add(sizes.at(-1)[0],(models-used)*p.qty,true)
 }
 return rows.every(r=>r.n<=9999)?rows:null
}
const kind40={part:'配件',box:'待清点',display:'展示模型'}
const extras40=v=>[v.part&&num(v.part)+' 件配件',v.box&&num(v.box)+' 盒待清点'].filter(Boolean)
function stock40(rows){
 const groups=new Map(),items=[]
 const sum={n:0,squads:0,pts:0}
 const display=x=>[num(x.pts)+' 分',num(x.squads)+' 支',num(x.n)+' 个模型',...extras40(x)].join('　·　')
 for(const r of rows){
  const u=catalog40.cards[r.u],size=u?.sizes?.find(x=>x[0]===r.s)
  if(!(size||u?.kind&&r.loose&&u.kind===r.s)||!Number.isInteger(r.n)||r.n<1||!r.g)throw Error('库存中有无法识别的配置，请先打开 40K 收藏核对。')
  if(!groups.has(u.f))groups.set(u.f,{n:0,squads:0,pts:0})
  if(u.kind){
   const key=u.kind==='display'?'n':u.kind
   for(const v of [sum,groups.get(u.f)])v[key]=(v[key]||0)+r.n
   items.push({card:r.u,name:u.n,fac:u.f,models:key==='n'?r.n:0,detail:kind40[u.kind]+' × '+r.n})
   continue
  }
  const [flat,each]=u.base||[0,0],fee=Object.entries(r.g).reduce((s,[k,n])=>s+n*(u.fees?.[k]||0),0)
  const models=r.loose?r.n:size[1]*r.n
  const squads=r.loose?0:r.n,pts=(size[2]+flat+each*size[1]+fee)*squads
  if(!Number.isFinite(pts))throw Error('无法计算收藏分数，请先打开 40K 收藏核对。')
  for(const v of [sum,groups.get(u.f)]){v.n+=models;v.pts+=pts;v.squads+=squads}
  const detail=[models+' 个模型',r.loose?'散模':r.n>1?`${size[1]} 人 × ${r.n}`:'',r.note].filter(Boolean).join(' · ')
  items.push({card:r.u,name:u.n,fac:u.f,models,detail})
 }
 return {items,t:display(sum),n:sum.n,f:Array.from(groups,([f,v])=>[f,display(v)]),extra:extras40(sum)}
}
function kitSummary40(p){
 const totals={}
 for(const s of kitOf40(p)?.slots||[])if(s.pieces){
  const kind=catalog40.cards[s.units[0]].kind
  totals[kind]=(totals[kind]||0)+s.pieces*p.qty
 }
 return extras40(totals).join(' · ')
}
function kitLinks40(rows){
 const links=new Map()
 for(const x of stock40(rows).items){
  if(!x.models)continue
  const key='40k/'+x.card
  if(links.has(key)){
   const prev=links.get(key)
   prev.models+=x.models;prev.detail+='；'+x.detail
  }else links.set(key,{game:'40k',key,name:x.name,fac:x.fac,models:x.models,detail:x.detail})
 }
 return [...links.values()]
}
// Only roll back a lot that still matches its original assembly. A receipt alone is not proof
// of ownership, in particular after importing the two independent backups in either order.
function changeKit40(initial,old,next){
 const g=GAMES.find(x=>x.k==='40k')
 if(initial!==localStorage.getItem(g.own))throw Error('40K 收藏已在另一个页面更改，请刷新后重试。')
 const rows=JSON.parse(initial||'[]'),lot=(old||next).id
 if(!Array.isArray(rows))throw Error('无法读取原有 40K 收藏，未写入。')
 const current=rows.filter(r=>r.lot40===lot)
 if(old){
  const original=kitRows40(old)
  if(!original||original.length!==current.length||!original.every(x=>current.some(r=>
   r.u===x.u&&r.s===x.s&&r.n===x.n&&!!r.loose===!!x.loose&&(r.note||'')===x.note&&!r.mix&&
   !Object.keys(r.g||{}).length&&!Object.keys(r.pins||{}).length)))
   throw Error('这批模型已拆分、换装或移出收藏。为保留改动，请在 40K 收藏里调整数量；购买记录仍可改价或单独删除。')
 }else if(current.length)throw Error('这笔购买已入库，请刷新后检查。')
 const add=next?kitRows40(next):[]
 if(!add)throw Error('盒装版本、拼装选择或数量无法确认。')
 const keep=rows.filter(r=>r.lot40!==lot),after=[...keep,...add]
 const brief=read(g.mine)
 if(!brief&&read(g.army)?.lists?.some(l=>l.fac||l.rows.length))throw Error('请先打开 40K 军表更新摘要，再登记入库。')
 const summary={...(brief||{list:'军表',lists:[]}),own:stock40(after)}
 // Keep the full equipment descriptions produced by the game for untouched models.
 const prior=brief?.own?.items
 if(prior?.length===rows.length){
  let i=0
  rows.forEach((r,j)=>{
   if(r.lot40===lot)return
   const item=summary.own.items[i++],oldItem=prior[j]
   if(oldItem?.card===item.card&&oldItem.models===item.models&&oldItem.detail)item.detail=oldItem.detail
  })
 }
 return [[g.own,JSON.stringify(after)],[g.mine,JSON.stringify(summary)]]
}

function kitChooser40(form,old,copy){
 const panel=form.querySelector('.kit40'),e=form.elements,search=panel.querySelector('[type=search]')
 const results=panel.querySelector('.kit40-results'),preview=panel.querySelector('.kit40-preview')
 const submit=form.querySelector('[type=submit]'),cards=catalog40.cards
 const norm=s=>s.toLowerCase().normalize('NFKD').replace(/\p{M}|[\s'’·:：()（）,，-]/gu,'')
 const filters=panel.querySelector('[data-kit-type]'),faction=panel.querySelector('[data-kit-fac]')
 const entries=[],codes=new Map(),allFac=new Set()
 const models=Object.entries(cards).filter(([,u])=>!u.kind).map(([k,u])=>{
  allFac.add(u.f)
  return {k,u,q:norm([u.n,u.en,u.f,u.sub].join(' '))}
 })
 for(const box of catalog40.boxes){
  const slots=[box,...box.variants||[]].flatMap(b=>b.slots)
  const units=slots.flatMap(s=>s.units.map(k=>cards[k]))
  const fac=new Set(units.map(u=>u.f))
  for(const name of fac)allFac.add(name)
  const q=norm([box.n,box.en,box.alias,...box.codes||[],...slots.map(s=>s.physical),
   ...units.flatMap(u=>[u.n,u.en,u.f,u.sub])].filter(Boolean).join(' '))
  const type=units.some(u=>!u.kind)?'kit':units.some(u=>u.kind==='display')?'display':units[0].kind
  const entry={box,fac,q,title:norm(box.n+box.en),type,
   subjects:[box.n.replace(/^战斗(?:巡逻队|部队) · /,''),box.en.replace(/^combat patrol:\s*/i,'')].map(norm)}
  for(const code of box.codes||[])codes.set(code.toUpperCase(),entry)
  entries.push(entry)
 }
 for(const name of [...allFac].sort((a,b)=>a.localeCompare(b,'zh-CN')))faction.add(new Option(name,name))
 const source=old||copy
 let box=kitOf40(source),choices=source?.kit40.choices.slice()||[]
 if(copy)e.product.value=copy.name
 const recipe=()=>box?{id:box.id,choices,...box.build&&{build:box.build},...box.id==='custom'&&{models:box.slots.map(s=>s.models)}}:null
 const plan=()=>box&&box.status!=='preview'&&kitRows40({kit40:recipe(),qty:Number(e.qty.value),id:old?.id||'new'})
 const labels={old:'旧版',preview:'预告'}
 function choose(b){
  box=b;choices=box.slots.map(s=>s.units[0]);e.product.value=b.n
  render()
  if(b.id==='custom'){
   const count=preview.querySelector('[data-models]')
   count.focus();count.select()
  }
 }
 function list(){
  const words=search.value.replace(/(?:战斗)?巡逻(?:队|盒)?/g,' 巡逻 ').replace(/战斗部队/g,' 战斗部队 ')
   .split(/\s+/).map(norm).filter(w=>w&&w!=='40k')
  const exact=codes.get(search.value.trim().toUpperCase()),type=filters.value,fac=faction.value
  const matches=x=>(!fac||x.fac.has(fac))&&(!type||type===x.box.status||type==='now'&&!x.box.status||
   type===x.type&&x.box.status!=='preview')
  const matched=exact?[exact]:type==='model'?[]:entries.filter(x=>matches(x)&&words.every(w=>x.q.includes(w)))
  const byCard=!exact&&(type==='model'||!type&&words.length&&!matched.length)
  if(byCard)for(const {k,u,q} of models){
   if(fac&&u.f!==fac||!words.every(w=>q.includes(w)))continue
   const box={id:'custom',n:u.n,en:u.en,slots:[{models:1,units:[k]}]}
   matched.push({box,subject:u,title:norm(u.n+u.en),subjects:[norm(u.n),norm(u.en)]})
  }
  const rank=x=>!words.every(w=>x.title.includes(w))?2:
   x.subjects.some(s=>words.some(w=>s.startsWith(w)))?0:1
  if(!exact)matched.sort((a,b)=>rank(a)-rank(b)||Number(!!a.box.status)-Number(!!b.box.status))
  results.scrollTop=0
  results.innerHTML=byCard&&matched.length?
   `<p>${type?'':'未找到整盒，'}按单位登记散模或改装 · 共 ${matched.length} 张卡，数量按实物填写</p>`:
   matched.length?`<p>${exact?'匹配货号或条码':'共 '+matched.length+' 款 · 同名商品请核对版本或条码'}</p>`:
   '<p>没有匹配的商品。请核对筛选条件，也可自填盒内清单。</p>'
  let shown=0
  function more(){
   const batch=matched.slice(shown,shown+30)
   results.insertAdjacentHTML('beforeend',batch.map(({box:b,type,subject},i)=>{
    if(subject)return `<button data-kit="${shown+i}" type="button"><span><b>${esc(subject.n)}</b>
     <small>${esc([subject.f,subject.en,subject.sub].filter(Boolean).join(' · '))}</small></span><strong>填数量</strong></button>`
    const tag=[labels[b.status],kind40[type]].filter(Boolean).join(' · ')
    const n=b.slots.reduce((sum,s)=>sum+s.models,0),count=n?n+' 个':type==='box'?'整盒':b.slots.reduce((sum,s)=>sum+s.pieces,0)+' 件'
    return `<button data-kit="${shown+i}" type="button">
     <span><b>${esc(b.n)}</b>${tag?`<em>${tag}</em>`:''}<small>${esc(b.en)}${b.codes?.length?' · '+esc(b.codes[0]):''}</small>
     <small>${b.slots.map(s=>esc(s.physical||cards[s.units[0]].n)+' ×'+(s.pieces||s.models)).join(' · ')}</small></span>
     <strong>${count}</strong></button>`
   }).join(''))
   shown+=batch.length
   if(shown<matched.length)results.insertAdjacentHTML('beforeend',`<button type="button" data-kit-more>显示更多 · 已显示 ${shown} / ${matched.length}</button>`)
  }
  more()
  results.onclick=ev=>{
   if(ev.target.hasAttribute('data-kit-more')){ev.target.remove();more();return}
   const b=ev.target.closest('[data-kit]');if(b)choose(matched[+b.dataset.kit].box)
  }
  search.onkeydown=ev=>{
   if(ev.key!=='Enter')return
   ev.preventDefault()
   if(matched.length===1)choose(matched[0].box)
  }
 }
 function totals(){
  const rows=plan(),target=panel.querySelector('.kit40-total')
  submit.disabled=!rows
  if(!target)return
  if(box?.status==='preview'){target.textContent='预告款 · 暂未开放入库';return}
  if(!rows){target.textContent=choices.length?'请核对拼装选项及数量，每项最多登记 9,999 支或件。':'请添加至少一种模型。';return}
  const inv=stock40(rows),loose=rows.reduce((n,r)=>n+(r.loose&&!cards[r.u].kind?r.n:0),0)
  const desc=[inv.n&&num(inv.n)+' 个模型',...inv.extra].filter(Boolean).join(' · ')
  target.innerHTML=`${old?'本笔合计':'将加入收藏'} <b>${desc}</b> · ${num(e.qty.value)} 盒${loose?`，含 ${loose} 个未满编散模`:''}`
 }
 filters.onchange=faction.onchange=list
 function custom(){
  const lines=choices.map((k,i)=>{
   const u=cards[k]
   return `<li><div><b>${esc(u.n)}</b><small>${esc(u.f)} · ${esc(u.en)} ${esc(u.sub||'')}</small></div>
    <input type="number" min="1" max="9999" required data-models="${i}" value="${box.slots[i].models}" aria-label="每盒${esc(u.n)}模型数">
    <button type="button" class="act6" data-take="${i}">移除</button></li>`
  }).join('')
  preview.innerHTML=`<div class="kit40-top"><b>自填盒内清单</b>${old?'':'<button type="button" class="act6" data-change-kit>返回盒装库</button>'}</div>
   <p>按每盒实际模型数填写，整队采用默认装备，未满编的散模也会入库。保存后可在这笔购买上点「再买一笔」。</p>
   <ul class="kit40-custom">${lines}</ul><label>添加模型<input type="search" placeholder="搜索单位或派系，中英文均可"></label>
   <div class="kit40-results"></div><div class="kit40-total" aria-live="polite"></div>`
  const find=preview.querySelector('[type=search]'),hits=preview.querySelector('.kit40-results')
  find.onkeydown=ev=>{if(ev.key==='Enter')ev.preventDefault()}
  find.oninput=()=>{
   const words=find.value.split(/\s+/).map(norm).filter(Boolean)
   if(!words.length){hits.innerHTML='';return}
   const found=models.filter(({k,q})=>!choices.includes(k)&&words.every(w=>q.includes(w)))
   hits.innerHTML=found.length?found.slice(0,25).map(({k,u})=>`<button type="button" data-add40="${esc(k)}">
    <span><b>${esc(u.n)}</b><small>${esc(u.f)} · ${esc(u.en)} ${esc(u.sub||'')}</small></span>＋</button>`).join('')+
    (found.length>25?'<p>显示前 25 项，请输入更完整的名称。</p>':''):'<p>没有匹配的单位，已添加的可直接修改数量。</p>'
  }
  hits.onclick=ev=>{
   const k=ev.target.closest('[data-add40]')?.dataset.add40
   if(!k)return
   choices.push(k)
   box.slots.push({units:[k],models:Math.min(...cards[k].sizes.map(s=>s[1]))})
   render()
   const count=preview.querySelector('[data-models="'+(choices.length-1)+'"]')
   count.focus();count.select()
  }
  for(const el of preview.querySelectorAll('[data-models]'))el.oninput=()=>{box.slots[+el.dataset.models].models=+el.value;totals()}
  for(const el of preview.querySelectorAll('[data-take]'))el.onclick=()=>{
   choices.splice(+el.dataset.take,1);box.slots.splice(+el.dataset.take,1);render()
  }
 }
 function render(){
  panel.querySelector('.kit40-search').hidden=!!box
  preview.hidden=!box
  e.product.readOnly=box?.id!=='custom'
  if(!box){
   submit.disabled=true
   if(old)preview.parentElement.querySelector('.kit40-search').innerHTML='此盒装暂不在本版目录。'
   else{list();search.focus({preventScroll:true})}
   return
  }
  if(box.id==='custom')custom()
  else{
   const parts=box.slots.some(s=>s.pieces),shelf=box.slots.every(s=>cards[s.units[0]].kind)
   const lines=box.slots.map((s,i)=>{
    const u=cards[choices[i]],groups=new Map()
    // The same build can belong to multiple armies. Keep that choice separate from the model.
    for(const k of s.units){
     const key=cards[k].en
     if(!groups.has(key))groups.set(key,[])
     groups.get(key).push(k)
    }
    const options=[...groups.values()].map(keys=>keys.includes(choices[i])?choices[i]:keys.find(k=>cards[k].f===u.f)||keys[0])
    const option=(k,name)=>`<option value="${esc(k)}" ${k===choices[i]?'selected':''}>${esc(name)}</option>`
    const title=options.length===1?`<b>${esc(s.physical||u.n)}</b>`:
     `<select data-kit-choice="${i}" aria-label="第 ${i+1} 项拼装">${options.map(k=>{
      const c=cards[k],same=options.some(id=>id!==k&&cards[id].n===c.n)
      return option(k,same?c.n+' · '+c.en:c.n)
     }).join('')}</select>`
    const armies=groups.get(u.en)
    const side=armies.length===1?'':`<label class="kit40-side">归属<select data-kit-side="${i}" aria-label="${esc(u.n)}的归属">${armies.map(k=>option(k,[cards[k].f,cards[k].sub].filter(Boolean).join(' · '))).join('')}</select></label>`
    return `<li><div>${title}${side}<small>${s.physical?'实物为'+esc(s.physical)+'，按 '+esc(u.n)+' 入库 · ':''}${u.kind?kind40[u.kind]+' · ':''}${side?'':esc(u.f)+' · '}${esc(u.en)}${u.sub&&!side?' · '+esc(u.sub):''}</small></div><strong>× ${s.pieces||s.models}</strong></li>`
   }).join('')
   preview.innerHTML=`<div class="kit40-top"><div><b>${esc(box.n)}</b><small>${esc(box.en)}</small></div>${old?'':'<button class="act6" type="button" data-change-kit>重选</button>'}</div>
   ${box.variants?`<label>整盒拼装方案<select data-kit-build>${[products40.get(box.id),...box.variants].map((v,i)=>`<option value="${i}" ${i===(box.build||0)?'selected':''}>${esc(v.n)}</option>`).join('')}</select></label>`:''}
   <p>${labels[box.status]?labels[box.status]+' · ':''}每盒内容${box.slots.some(s=>s.units.length>1)||box.variants?' · 多盒沿用同一拼装选择':''}</p>
   <ul>${lines}</ul>
   ${box.note?`<p>${esc(box.note)}</p>`:''}
   <div class="kit40-total" aria-live="polite"></div>
   ${shelf&&cards[choices[0]].kind==='box'?'<p>这款旧盒缺少可靠的分项清单，整盒保留在收藏中。确认实物后可在购买记录里编辑并清点。</p>':
    `<p>${shelf?'':'整队按单位卡默认配置入库，可在收藏中调整装备。'}${parts?'配件单独计数，可在 40K 收藏中查看。':''}${box.slots.some(s=>cards[s.units[0]].kind==='display')?'展示模型只计入收藏人数。':''}</p>`}
   ${shelf&&cards[choices[0]].kind!=='part'?'<button type="button" class="act6" data-unpack>按实物清点 · 自填盒内清单</button>':''}
   <details><summary>来源与编号</summary>
   <a class="more" target="_blank" rel="noopener noreferrer" href="${esc(box.url)}">${box.url===catalog40.source?'查看商品目录':box.status==='preview'?'查看官方预告':'核对盒装内容'} ↗</a>
   ${box.mapping?`<a class="more" target="_blank" rel="noopener noreferrer" href="${esc(box.mapping)}">核对代用规则 ↗</a>`:''}
   ${box.codes?.length?`<p>货号及条码　${box.codes.map(esc).join(' · ')}</p>`:''}</details>`
   const build=preview.querySelector('[data-kit-build]')
   if(build)build.onchange=()=>choose(boxById40(box.id,Number(build.value)))
   const unpack=preview.querySelector('[data-unpack]')
   if(unpack)unpack.onclick=()=>startCustom(e.product.value)
   for(const sel of preview.querySelectorAll('[data-kit-choice],[data-kit-side]'))sel.onchange=()=>{
    const field=sel.hasAttribute('data-kit-side')?'data-kit-side':'data-kit-choice',index=sel.getAttribute(field)
    choices[+index]=sel.value
    render()
    preview.querySelector(`[${field}="${index}"]`).focus({preventScroll:true})
   }
  }
  if(!old)preview.querySelector('[data-change-kit]').onclick=()=>{box=null;e.product.value='';render()}
  totals()
 }
 function startCustom(name){
  box={id:'custom',slots:[]};choices=[]
  e.product.value=name.trim().slice(0,140)
  render();preview.querySelector('[type=search]').focus()
 }
 panel.querySelector('[data-custom40]').onclick=()=>startCustom(search.value)
 search.oninput=list
 e.qty.addEventListener('input',totals)
 render()
 return {recipe,plan}
}
