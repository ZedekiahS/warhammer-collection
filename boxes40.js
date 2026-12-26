// The catalog contains verified physical counts. Card price bands describe playable squads.
const catalog40=JOURNALS.boxes40
const boxById40=id=>catalog40?.boxes.find(box=>box.id===id)
function kitOf40(p){
 const k=p?.kit40
 if(!k||!catalog40)return
 if(k.id!=='custom')return boxById40(k.id)
 if(!k.choices.every(u=>Object.hasOwn(catalog40.cards,u)))return
 return {id:'custom',n:p.name,slots:k.choices.map((u,i)=>({models:k.models[i],units:[u]}))}
}
function validKit40(p){
 const k=p.kit40
 if(k===undefined)return true
 if(!k||p.game!=='40k'||p.unit!=='盒'||typeof k.id!=='string'||!k.id||!Array.isArray(k.choices)||!k.choices.length||!k.choices.every(v=>typeof v==='string'&&v.length>0))return false
 if(k.id==='custom')return Array.isArray(k.models)&&k.models.length===k.choices.length&&
  k.models.every(n=>Number.isInteger(n)&&n>=1&&n<=9999)&&new Set(k.choices).size===k.choices.length
 const box=boxById40(k.id)
 return !box||box.slots.length===k.choices.length&&box.slots.every((s,i)=>s.units.includes(k.choices[i]))
}
function kitRows40(p){
 const {choices}=p.kit40,box=kitOf40(p)
 if(!box||!choices.length||choices.length!==box.slots.length||!Number.isInteger(p.qty)||p.qty<1||p.qty>9999)return
 const rows=[]
 for(const [i,slot] of box.slots.entries()){
  const {models,physical}=slot,u=choices[i]
  if(!slot.units.includes(u)||!Number.isInteger(models)||models<1||models>9999)return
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
function stock40(rows){
 const groups=new Map(),items=[]
 const sum={n:0,squads:0,pts:0}
 const display=x=>`${num(x.pts)} 分　·　${num(x.squads)} 支　·　${num(x.n)} 个模型`
 for(const r of rows){
  const u=catalog40.cards[r.u],size=u?.sizes.find(x=>x[0]===r.s)
  if(!size||!Number.isInteger(r.n)||r.n<1||!r.g)throw Error('库存中有无法识别的配置，请先打开 40K 收藏核对。')
  const [flat,each]=u.base||[0,0],fee=Object.entries(r.g).reduce((s,[k,n])=>s+n*(u.fees?.[k]||0),0)
  const models=r.loose?r.n:size[1]*r.n
  const squads=r.loose?0:r.n,pts=(size[2]+flat+each*size[1]+fee)*squads
  if(!Number.isFinite(pts))throw Error('无法计算收藏分数，请先打开 40K 收藏核对。')
  if(!groups.has(u.f))groups.set(u.f,{n:0,squads:0,pts:0})
  for(const v of [sum,groups.get(u.f)]){v.n+=models;v.pts+=pts;v.squads+=squads}
  const detail=[models+' 个模型',r.loose?'散模':r.n>1?`${size[1]} 人 × ${r.n}`:'',r.note].filter(Boolean).join(' · ')
  items.push({card:r.u,name:u.n,fac:u.f,models,detail})
 }
 return {items,t:display(sum),n:sum.n,f:Array.from(groups,([f,v])=>[f,display(v)])}
}
function kitLinks40(rows){
 const links=new Map()
 for(const x of stock40(rows).items){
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
 const keywords=box=>[box.n,box.en,box.alias,...box.codes||[],...box.slots.map(s=>s.physical),...box.slots.flatMap(s=>s.units.map(k=>{
  const u=cards[k];return [u.n,u.en,u.f].join(' ')
 }))].filter(Boolean).join(' ')
 const entries=catalog40.boxes.map(box=>({box,q:norm(keywords(box)),title:norm(box.n+box.en),
  subjects:[box.n.replace(/^战斗(?:巡逻队|部队) · /,''),box.en.replace(/^combat patrol:\s*/i,'')].map(norm)}))
 const source=old||copy
 let box=kitOf40(source),choices=source?.kit40.choices.slice()||[]
 if(copy)e.product.value=copy.name
 const recipe=()=>box?{id:box.id,choices,...box.id==='custom'&&{models:box.slots.map(s=>s.models)}}:null
 const plan=()=>box&&kitRows40({kit40:recipe(),qty:Number(e.qty.value),id:old?.id||'new'})
 function list(){
  const words=search.value.replace(/(?:战斗)?巡逻(?:队|盒)?/g,' 巡逻 ').replace(/战斗部队/g,' 战斗部队 ')
   .split(/\s+/).map(norm).filter(w=>w&&w!=='40k')
  const exact=entries.find(x=>x.box.codes?.includes(norm(search.value)))
  const matched=exact?[exact]:entries.filter(x=>words.every(w=>x.q.includes(w)))
  const rank=x=>!words.every(w=>x.title.includes(w))?2:
   x.subjects.some(s=>words.some(w=>s.startsWith(w)))?0:1
  matched.sort((a,b)=>rank(a)-rank(b))
  results.scrollTop=0
  results.innerHTML=matched.length?`<p>共 ${matched.length} 款 · 同名盒装请核对版本或条码</p>`+
   matched.map(({box:b},i)=>`<button data-kit="${i}" type="button">
    <span><b>${esc(b.n)}</b><small>${esc(b.en)}</small><small>${b.slots.map(s=>esc(s.physical||cards[s.units[0]].n)+' ×'+s.models).join(' · ')}</small></span>
    <strong>${b.slots.reduce((n,s)=>n+s.models,0)} 个</strong></button>`).join(''):
    '<p>没有匹配的盒装。请检查版本或条码，也可切换到手动登记。</p>'
  function choose(b){
   box=b;choices=box.slots.map(s=>s.units[0]);e.product.value=b.n
   render()
  }
  results.onclick=ev=>{const b=ev.target.closest('[data-kit]');if(b)choose(matched[+b.dataset.kit].box)}
  search.onkeydown=ev=>{
   if(ev.key!=='Enter')return
   ev.preventDefault()
   if(matched.length===1)choose(matched[0].box)
  }
 }
 function totals(){
  const rows=plan()
  const target=panel.querySelector('.kit40-total')
  submit.disabled=!rows
  if(!target)return
  if(!rows){target.textContent=choices.length?'请核对拼装选项及数量，每项最多登记 9,999 支或件。':'请添加至少一种模型。';return}
  const count=stock40(rows).n,loose=rows.reduce((n,r)=>n+(r.loose?r.n:0),0)
  target.innerHTML=`${old?'本笔合计':'将加入收藏'} <b>${num(count)} 个模型</b> · ${num(e.qty.value)} 盒${loose?`，含 ${loose} 个未满编散模`:''}`
 }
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
   const found=Object.entries(cards).filter(([k,u])=>{
    const q=norm([u.n,u.en,u.f,u.sub].join(' '))
    return !choices.includes(k)&&words.every(w=>q.includes(w))
   })
   hits.innerHTML=found.length?found.slice(0,25).map(([k,u])=>`<button type="button" data-add40="${esc(k)}">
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
   const lines=box.slots.map((s,i)=>{
    const u=cards[choices[i]],title=s.units.length===1?`<b>${esc(s.physical||u.n)}</b>`:
     `<select data-kit-choice="${i}" aria-label="第 ${i+1} 项拼装">${s.units.map(k=>`<option value="${esc(k)}" ${k===choices[i]?'selected':''}>${esc(cards[k].n)}</option>`).join('')}</select>`
    return `<li><div>${title}<small>${s.physical?'按 '+esc(u.n)+' 入库 · ':''}${esc(u.f)} · ${esc(u.en)}</small></div><strong>× ${s.models}</strong></li>`
   }).join('')
   preview.innerHTML=`<div class="kit40-top"><div><b>${esc(box.n)}</b><small>${esc(box.en)}</small></div>${old?'':'<button class="act6" type="button" data-change-kit>重选</button>'}</div>
   <p>每盒内容${box.slots.some(s=>s.units.length>1)?' · 下拉选择拼装方式，多盒沿用同一选择':''}</p>
   <ul>${lines}</ul>
   ${box.note?`<p>${esc(box.note)}</p>`:''}
   <div class="kit40-total" aria-live="polite"></div>
   <p>整队按单位卡默认配置入库，可在收藏中调整装备。散模只计入收藏人数。</p>
   <details><summary>来源与编号</summary>
   <a class="more" target="_blank" rel="noopener noreferrer" href="${esc(box.url)}">核对盒装内容 ↗</a>
   ${box.mapping?`<a class="more" target="_blank" rel="noopener noreferrer" href="${esc(box.mapping)}">核对代用规则 ↗</a>`:''}
   ${box.codes?.length?`<p>货号及条码　${box.codes.map(esc).join(' · ')}</p>`:''}</details>`
   for(const sel of preview.querySelectorAll('[data-kit-choice]'))sel.onchange=()=>{
    choices[+sel.dataset.kitChoice]=sel.value
    render()
    preview.querySelector(`[data-kit-choice="${sel.dataset.kitChoice}"]`).focus({preventScroll:true})
   }
  }
  if(!old)preview.querySelector('[data-change-kit]').onclick=()=>{box=null;e.product.value='';render()}
  totals()
 }
 panel.querySelector('[data-custom40]').onclick=()=>{
  box={id:'custom',slots:[]};choices=[]
  e.product.value=search.value.trim().slice(0,140)
  render();preview.querySelector('[type=search]').focus()
 }
 search.oninput=list
 e.qty.addEventListener('input',totals)
 render()
 return {recipe,plan}
}
