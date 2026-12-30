// Personal-page purchasing, wish list and two-way packing list.
function planningDesk(data,teams,save){
 const api=supplyPlan,logs=data.purchases
 let plan=data.planning||api.empty(),prices=api.prices(plan,logs)
 let root,team,tab='supply',mode='few',goal='stock',status='',filter='',lastCompare
 const option=(v,text,on)=>`<option value="${esc(v)}"${on?' selected':''}>${esc(text)}</option>`
 const button=(key,text,primary=false)=>`<button type="button" class="act6 ${primary?'solid6':''}" data-plan="${key}">${text}</button>`
 const title=t=>[kitLabel(t.game),t.editionNo&&t.editionNo+' 版',t.name,t.fac,t.points].filter(Boolean).join(' · ')
 const selector=(list,pick)=>list.map(t=>option(api.teamKey(t),title(t),pick===t)).join('')
 const choice=id=>teams.find(t=>api.teamKey(t)===id)
 const order=w=>({game:w.game,kit:!!w.kit40,wish:w,copy:w.kit40?w:null,
  qty:Math.max(1,w.qty-api.done(w,logs)),currency:plan.currency})
 const money=n=>plan.currency+' '+(n/100).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2})
 const priceKey=(game,id)=>game+'/'+id
 const amount=n=>n==null?'':(n/100).toFixed(2)
 const priceField=(name,value,hint='选填')=>`<input type="number" name="${name}" inputmode="decimal" min="0" max="9999999999.99" step="0.01" placeholder="${esc(hint)}" value="${amount(value)}">`
 const priority=['优先','计划','备选']
 const moneyOptions=()=>[...new Set(['CNY','HKD','TWD','USD','GBP','EUR','JPY','AUD','CAD','SGD','NZD','KRW',plan.currency,...logs.map(p=>p.currency)])]
 const currency=()=>`<label>币种<select data-currency>${moneyOptions().map(k=>option(k,k,k===plan.currency)).join('')}</select></label>`
 const budget=()=>plan.budgets.find(x=>x.currency===plan.currency)?.cents
 const balance=(cost,unknown)=>{
  const cap=budget()
  const total=unknown&&!cost?'暂无法估价':(unknown?'已知小计':'预计合计')+' <b>'+money(cost)+'</b>'
  return `<div class="pl-budget"><span>${total}${unknown?' · '+num(unknown)+' 件待报价':''}</span>
   <span>${cap!=null?`预算 ${money(cap)} · ${cost>cap?'<strong>超出 '+money(cost-cap)+'</strong>':(unknown?'已知部分余 ':'余 ')+money(cap-cost)}`:'未设预算'}</span>
   ${button('budget','设置预算')}</div>`
 }
 function commit(change,message='已保存',batches){
  const copy=structuredClone(plan)
  change(copy)
  if(!save(copy,batches))return false
  plan=copy;prices=api.prices(plan,logs);status=message
  return true
 }
 function quote(copy,key,value){
  copy.offers=copy.offers.filter(x=>x.key!==key||x.currency!==copy.currency)
  if(value!=='')copy.offers.push({key,currency:copy.currency,cents:Math.round(Number(value)*100)})
 }
 function wish(seed,after){
  const fixed=!!seed.kit40,editing=!!seed.id
  const id=seed.id||api.id(),key=api.wishKey({...seed,id})
  const before=prices.get(key),paid=api.done(seed,logs)
  const games=GAMES.map(g=>option(g.k,g.n,g.k===seed.game)).join('')
  const same=plan.wishes.filter(w=>w.id!==seed.id&&fixed&&api.wishKey(w)===key).reduce((s,w)=>s+Math.max(0,w.qty-api.done(w,logs)),0)
  const body=`<label>${fixed?'盒装':'模型或用品'}<input name="product" required maxlength="140" value="${esc(seed.name)}" ${fixed?'readonly':''}></label>
   <div class="wk-pair"><label>游戏<select name="game" ${fixed||paid?'disabled':''}>${games}</select></label>
   <label>优先级<select name="priority">${priority.map((n,i)=>option(i,n,i===(seed.priority??1))).join('')}</select></label></div>
   <div class="wk-pair"><label>计划${fixed?'盒':'件'}数<input type="number" min="${Math.max(1,paid)}" max="9999" step="1" required name="qty" value="${seed.qty||1}"></label>
   <label>${plan.currency} · 单价${priceField('price',before?.source==='手动报价'?before.cents:null,before?'实付 '+money(before.cents):'待报价')}</label></div>
   ${paid?`<p>已登记购买 ${num(paid)}，计划数量包含已购部分。</p>`:''}
   ${same?`<p class="warn6">同货号另有 ${num(same)} 盒待购，请确认是否还需要。</p>`:''}
   <label>备注<input name="note" maxlength="500" value="${esc(seed.note||'')}" placeholder="例如收货渠道、拼装方案"></label>
   <p class="hint6">${fixed?'同款盒装共用报价。':''}只记入愿望单，实际购买后再登记入库。</p>`
  return journalForm(editing?'编辑愿望':'加入愿望单',body,editing?'保存修改':'加入愿望单',e=>{
   if(!e.product.value.trim())return '请填写名称。'
   const next={id,game:e.game.value,name:e.product.value.trim(),priority:+e.priority.value,qty:+e.qty.value,note:e.note.value.trim(),
    ...(fixed?{kit40:structuredClone(seed.kit40)}:{})}
   if(!commit(copy=>{
    if(editing)copy.wishes[copy.wishes.findIndex(w=>w.id===id)]=next
    else copy.wishes.push(next)
    quote(copy,key,e.price.value)
   },editing?'愿望单已更新':'已加入愿望单 · '+next.name))return false
   after(next);return true
  })
 }
 function boxPanel(target,game,box,recipe,qty){
  const slot=document.createElement('div'),sku=priceKey(game,box.id),other=api.otherGames(game,box.id)
  slot.dataset.boxPlanning='';slot.className='pl-box'
  target.after(slot)
  const lists=teams.filter(t=>t.game===game&&t.field)
  const bought=logs.filter(p=>p.game===game&&p.kit40?.id===box.id).reduce((s,p)=>s+p.qty,0)
  slot.innerHTML=`<div class="pl-flex">${button('wish-kit','加入愿望单')} <a class="more" href="#planning/wishes">查看愿望单 ›</a>
   <a class="more" href="#assembly/${game}/${encodeURIComponent(box.id)}" target="_blank" rel="noopener">拼装说明 ↗</a>
   ${bought?`<span>已购过 ${num(bought)} 盒</span>`:''}</div><span role="status"></span>
   ${other.length?`<p>其他游戏的同货号清单 · ${esc(other.join('、'))}。请核对拼法、装备和底座。</p>`:''}
   ${lists.length?`<label>对照军表<select data-compare-team>${selector(lists,choice(lastCompare))}</select></label><p data-comparison></p>`:''}`
  const feedback=slot.querySelector('[role=status]')
  const refresh=()=>{
   const n=plan.wishes.filter(w=>api.wishKey(w)===sku).reduce((s,w)=>s+Math.max(0,w.qty-api.done(w,logs)),0)
   feedback.textContent=[n?'愿望单还有 '+n+' 盒待购':'',prices.has(sku)?prices.get(sku).source+'单价 '+money(prices.get(sku).cents):''].filter(Boolean).join(' · ')
  }
  slot.querySelector('[data-plan]').onclick=()=>wish({game,name:box.n,qty,kit40:recipe},refresh)
  refresh()
  if(!lists.length)return
  const select=slot.querySelector('select'),text=slot.querySelector('[data-comparison]')
  select.onchange=()=>{
   lastCompare=select.value
   try{
    const inv=api.inventory(choice(select.value)),parts=api.contents(inv,box,recipe.choices)
    const match=api.compare(inv,parts,api.gap(inv),qty)
    const held=recipe.stockMode==='old'||recipe.stockMode==='shelf'
    text.textContent='按 '+num(qty)+' 盒清点，可匹配缺口 '+match.cover+' 个，余出 '+match.extra+' 个，其中已拥有同款 '+match.duplicate+' 个。'+
     (held?'当前仅收藏，核对前不参与建军。':'实际装备与编制请在入库后核对。')
   }catch(e){text.textContent=e.message}
  }
  select.onchange()
 }
 function page(el,game,ref){
  root=el;root.className='planning';kitViewer40(root)
  team=choice(game+'/'+ref?.replace(/^(pack|inspect)-/,''))||teams.find(t=>t.field)||teams[0]
  tab=game==='wishes'||ref?.includes('unit-')?'wishes':game==='inspect'||ref?.startsWith('inspect-')?'inspect':game==='pack'||ref?.startsWith('pack-')?'pack':'supply'
  render()
  if(ref?.startsWith('unit-')||ref?.startsWith('oldunit-')){
   history.replaceState(null,'','#planning/wishes')
   const catalog=kitCatalogs.get(game)
   let k
   try{k=decodeURIComponent(ref.slice(ref.indexOf('-')+1))}catch{k=''}
   const card=(ref.startsWith('oldunit-')?catalog?.cards10:catalog?.cards)?.[k]
   if(card)wish({game,name:card.n,qty:1,note:card.en},render)
   else say('此卡没有盒装目录信息，可点「自填愿望」登记。')
  }
 }
 const el=q=>root.querySelector(q)
 function say(t){el('[data-plan-message]').textContent=t}
 const locationForTab=()=>tab==='wishes'?'#planning/wishes':team?'#planning/'+team.game+'/'+(tab==='supply'?'':tab+'-')+team.i:tab==='supply'?'#planning':'#planning/'+tab
 function render(){
  root.innerHTML=`<div class="pl-title"><h1>备战与愿望单</h1>${['supply','wishes'].includes(tab)?currency():''}</div>
   <div class="pl-tabs">${[['supply','购买建议'],['wishes','愿望单'],['inspect','实物验模'],['pack','装箱清单']].map(([k,t])=>`<button type="button" data-plan="tab-${k}" aria-pressed="${k===tab}">${t}</button>`).join('')}</div>
   <div role="status" data-plan-message>${esc(status)}</div>
   ${tab==='wishes'?'':team?`<section class="strip pl-team g-${team.game}"><i class="mark" aria-hidden="true"></i><label>备战军表<select data-plan-team>${selector(teams,team)}</select></label>
    <div class="pl-flex">${act(api.teamURL(team)+'#army/'+String(team.i).replace(/^10-/,''),'查看军表')}${act('#battles/'+api.teamKey(team),'开始对战','solid6')}</div></section>`:''}
   <div data-pl-body></div>`
  status=''
  root.onclick=e=>{
   const cmd=e.target.closest('[data-plan]')?.dataset.plan
   if(cmd?.startsWith('tab-')){
    tab=cmd.slice(4)
    history.replaceState(null,'',locationForTab())
    render()
   }
   if(cmd==='budget')journalForm('采购预算',`<label>${plan.currency} · 计划上限${priceField('budget',budget(),'留空取消上限')}</label><p class="hint6">同一币种下的待购总额和补购方案分别与上限比较。不同币种不换算。</p>`,'保存预算',e=>{
    if(!commit(copy=>{
     copy.budgets=copy.budgets.filter(x=>x.currency!==copy.currency)
     if(e.budget.value!=='')copy.budgets.push({currency:copy.currency,cents:Math.round(+e.budget.value*100)})
    },'预算已保存'))return false
    render();return true
   })
  }
  if(el('[data-currency]'))el('[data-currency]').onchange=e=>{
   if(commit(copy=>copy.currency=e.target.value,''))render()
   else e.target.value=plan.currency
  }
  if(el('[data-plan-team]'))el('[data-plan-team]').onchange=e=>{
   team=choice(e.target.value)
   history.replaceState(null,'',locationForTab())
   render()
  }
  const area=el('[data-pl-body]')
  if(tab==='wishes')return wishPage(area)
  if(!team){
   area.innerHTML=`<div class="pl-empty"><h2>选择一套规则开始写表</h2><p>写好军表后，这里会列出缺少的实物、制作进度和出门要带的东西。也可以先记愿望单。</p>
    <div class="pl-flex">${GAMES.map(g=>act(g.href+'#lists',g.n)).join('')}${button('tab-wishes','打开愿望单',true)}</div></div>`
   return
  }
  if(!team.field){
   area.innerHTML=`<p class="hint6">这份军表来自旧版。点「查看军表」打开一次，再返回此页，便可按单位核对人数和装备。</p>`
   return
  }
  let inv
  try{inv=api.inventory(team)}catch(e){area.innerHTML=`<p class="warn6">${esc(e.message)} 已暂停采购建议。</p>`;return}
  if(tab==='inspect')inspectionPage(area,team,inv,plan,commit,render)
  else if(tab==='pack')packPage(area,inv)
  else supplyPage(area,inv)
 }
 function supplyPage(area,inv){
  const groups=inv.groups
  const sum=k=>groups.reduce((n,x)=>n+x[k],0)
  const short=sum('short'),n=sum('need')
  const unbuilt=groups.reduce((s,x)=>s+Math.max(0,x.need-x.built),0)
  const stock=groups.filter(x=>x.unready||x.change)
  const goals=[['stock','零购入',sum('unready')],['built','尽快上桌',unbuilt],['paint','全涂装',sum('unpainted')]]
  area.innerHTML=`<div class="pl-summary"><h2>${num(n)} 个模型 <small>${short?'缺实物 '+num(short)+' 个':'实物数量已齐'}</small></h2>${button('tab-pack','去装箱 ›')}</div>
   <div class="pl-goals">${goals.map(([k,t,v])=>`<button type="button" data-goal="${k}" aria-pressed="${goal===k}"><span>${t}</span><b>${num(n-v)} <small>/ ${num(n)}</small></b></button>`).join('')}</div>
   <p class="hint6" data-goal-hint></p><div data-stock></div>
   <p class="hint6">只比较实物数量。在「实物验模」对照装备与底座，最终资格请回军表核对。借出、待拼和仅收藏的实物照常计入拥有数，避免重复购买。</p>
   <div data-proposals></div>`
  function showStock(){
   const have=x=>Math.min(x.need,goal==='paint'?x.painted:goal==='built'?x.built:x.ready)
   const left=x=>x.need-have(x)
   const byGoal=[...groups].sort((a,b)=>left(b)-left(a)||b.change-a.change)
   for(const b of area.querySelectorAll('[data-goal]'))b.setAttribute('aria-pressed',b.dataset.goal===goal)
   el('[data-goal-hint]').textContent=goal==='paint'?'仅计已登记涂完的在手模型。可先完成现有批次。':goal==='built'?'只计已明确拼好、涂装中或已涂完的在手整队。未登记的批次请先核对。':
    stock.length?'按原有可用整队和已核对的跨游戏借用计算。全批未登记时沿用原库存。':'现有可用库存已覆盖军表人数。'
   el('[data-stock]').innerHTML=byGoal.map((x,i)=>{
    const thumb=inv.current(x.key)?.photo||inv.catalog?.cards[x.key]?.photo
    return `<details class="pl-unit"><summary>${thumb?`<img src="media/${esc(thumb)}" loading="lazy" alt="">`:'<i aria-hidden="true"></i>'}<div><b>${esc(x.name)}</b>
     <small>需要 ${x.need} · 已有 ${x.all} · ${goal==='paint'?'已涂完':goal==='built'?'已拼好':'可用'} ${have(x)}${x.change?' · 武器待核对 '+x.change:''}</small>
     <div class="track6"><i style="width:${Math.round(100*have(x)/x.need)}%"></i></div></div>
     <span class="${x.short?'warn6':''}">${x.short?'缺 '+x.short:left(x)?'待准备 '+left(x):'已齐'}</span></summary>
     <div class="pl-parts">${x.lots.map(l=>`<p>${num(l.n)} 个 · ${esc([l.place,l.status].filter(Boolean).join(' · '))}</p>`).join('')}
     ${x.configs.map(u=>`<small>${num(u.q)} 个 · ${esc(u.gear||'默认配置')}</small>`).join('')}
     <div class="pl-flex">${act(api.unitURL(team,x.unit),'单位卡')+act(api.teamURL(team)+'#owned','核对收藏')+button('want-'+i,'记入愿望单')}</div></div></details>`
   }).join('')
   byGoal.forEach((x,i)=>el(`[data-plan="want-${i}"]`).onclick=()=>wish({game:team.game,name:x.name,qty:Math.max(1,x.short),note:team.name},render))
  }
  for(const b of area.querySelectorAll('[data-goal]'))b.onclick=()=>{goal=b.dataset.goal;showStock()}
  showStock()
  const box=el('[data-proposals]')
  if(!short){
   box.innerHTML=`<h2>当前无需补购</h2><p>${stock.length?'先核对已拥有模型的拼装、借出状态和武器。':'可以开始装箱或开局。'}</p><div class="pl-flex">${act('#workshop','模型工坊')+button('tab-pack','查看装箱清单',true)}</div>`
   return
  }
  const options=api.options(inv)
  const alternatives=[...new Map(options.map(x=>[x.box.id,x])).values()]
  const solution=api.recommend(inv,options,prices,mode)
  const missing=groups.filter(x=>solution.remaining.get(x.key))
  const assembly=k=>JSON.stringify([k.id,k.build||0,k.choices,k.weapons||[]])
  const reserved=new Map()
  for(const w of plan.wishes)if(w.game===team.game&&w.kit40&&!['old','shelf'].includes(w.kit40.stockMode)){
   const k=assembly(w.kit40)
   reserved.set(k,(reserved.get(k)||0)+Math.max(0,w.qty-api.done(w,logs)))
  }
  const rest=[]
  for(const {item,qty} of solution.out){
   const k=assembly(item.kit40),covered=Math.min(qty,reserved.get(k)||0)
   reserved.set(k,(reserved.get(k)||0)-covered)
   if(covered<qty)rest.push({id:api.id(),name:item.box.n,game:team.game,kit40:item.kit40,priority:1,qty:qty-covered,note:team.name.slice(0,500)})
  }
  box.innerHTML=`<div class="pl-summary"><h2>补购方案</h2>
   <label>优先考虑<select data-pl-mode>${[['few','少买盒子'],['spare','少买重复模型'],['price','已知报价低']].map(([k,t])=>option(k,t,mode===k)).join('')}</select></label></div>
   <p class="hint6">按每盒实际人数匹配，跳过旧盒、预告和未清点套装。${mode==='price'?'只比较当前币种有历史单价或手动报价的套装。':''}复杂组合按覆盖量估算，不保证全局最优。</p>
   ${solution.out.length?`<p>共 ${num(solution.boxes)} 盒 · 补齐 ${num(short-[...solution.remaining.values()].reduce((n,v)=>n+v,0))} 个 · 余出 ${num(solution.extra)} 个</p>${balance(solution.cents,solution.unknown)}`:''}
   ${solution.out.length>1?`<p class="pl-flex">${rest.length?button('all','整份方案加入愿望单',true):'这份方案已在愿望单中'}</p>`:''}
   <div data-pl-suggest></div>
   ${missing.length?`<p class="warn6">${mode==='price'?'当前报价未覆盖':'暂无完整盒装匹配'} · ${missing.map(x=>esc(x.name)+' × '+solution.remaining.get(x.key)).join('、')}</p>`:''}
   ${alternatives.length?`<details class="pl-catalog" ${solution.out.length?'':'open'}><summary>对比单盒与填写报价 · ${alternatives.length} 款</summary>
    <input type="search" placeholder="筛选名称、货号或条码" aria-label="筛选对比盒装" data-pl-alt-search><div data-pl-alts></div></details>`:''}
   <div class="pl-flex">${button('tab-wishes','查看愿望单')}${inv.catalog?act('#purchases/'+team.game+'/new-box','浏览盒装库'):''}</div>`
  el('[data-pl-mode]').onchange=e=>{mode=e.target.value;supplyPage(area,inv);el('[data-pl-mode]').focus({preventScroll:true})}
  const all=el('[data-plan="all"]')
  if(all)all.onclick=()=>journalForm('确认加入愿望单',`<p>已扣除愿望单里货号、拼法和武器相同的待购数量。这次将新增</p>
   ${rest.map(w=>`<p>${esc(w.name)} × ${w.qty}</p>`).join('')}
   <p class="hint6">确认后只更新待购清单。登记实际购买后才入库。</p>`,'确认加入',()=>{
   if(!commit(copy=>copy.wishes.push(...rest),'已加入 '+rest.length+' 项愿望'))return false
   render();return true
  })
  const cards=(node,rows)=>{
   node.innerHTML=rows.map(({item,qty,match},i)=>{
    const b=item.box,key=api.wishKey(item),price=prices.get(key),games=api.otherGames(team.game,b.id)
    const fit=item.kit40.build?b.variants[item.kit40.build-1].n:b.baseLabel
    const planned=plan.wishes.filter(w=>api.wishKey(w)===key).reduce((n,w)=>n+Math.max(0,w.qty-api.done(w,logs)),0)
    const choice=item.kit40.choices.map((k,j)=>b.slots[j].units.length>1?inv.catalog.cards[k].n:null).filter(Boolean)
    return `<article class="pl-product"><div>${kitPicture40(team.game,b,false,item.kit40.choices)}</div>
     <div><small>${esc(b.id)}${fit?' · '+esc(fit):''}</small><h3>${esc(b.n)} × ${qty}</h3>
     <p>补齐 ${match.lines.map(([t,n])=>esc(t)+' × '+num(n)).join('、')}</p>
     <small>额外 ${match.extra} 个 · 其中已有同款 ${match.duplicate} 个${item.held?' · 部分需核对':''}</small>
     ${choice.length?`<small>拼装选择 · ${esc(choice.join('、'))}</small>`:''}
     ${games.length?`<small>同货号清单 · ${esc(games.join('、'))}</small>`:''}
     ${planned?`<small class="pl-highlight">愿望单已有 ${planned} 盒待购</small>`:''}</div>
     <div><b>${price?money(price.cents*qty):'待报价'}</b><small>${price?price.source+' · 每盒 '+money(price.cents):'暂无价格参考'}</small>
     <div class="pl-flex">${button('quote-'+i,'报价')+button('pick-'+i,'加入愿望单',true)}</div></div></article>`
   }).join('')
   rows.forEach(({item,qty},i)=>{
    const b=item.box,key=api.wishKey(item),price=prices.get(key)
    node.querySelector(`[data-plan="pick-${i}"]`).onclick=()=>wish({game:team.game,name:b.n,kit40:item.kit40,qty,note:team.name},render)
    node.querySelector(`[data-plan="quote-${i}"]`).onclick=()=>journalForm('记录报价',`<p>${esc(b.n)}</p>
     <label>每盒单价 · ${plan.currency}${priceField('price',price?.source==='手动报价'?price.cents:null,'留空使用历史实付')}</label>
     <p class="hint6">仅用于对比与预算，实际成交金额在购入时另填。</p>`,'保存报价',e=>{
      if(!commit(copy=>quote(copy,key,e.price.value),'已按新报价重新计算'))return false
      render();return true
     })
   })
  }
  cards(el('[data-pl-suggest]'),solution.out)
  const search=el('[data-pl-alt-search]')
  if(search){
   let limit=10
   const show=()=>{
    const term=search.value.trim().toLowerCase()
    const rows=alternatives.filter(({box:b})=>[b.n,b.en,b.id,...b.codes||[]].join(' ').toLowerCase().includes(term))
     .map(item=>({item,qty:1,match:api.compare(inv,item)}))
     .sort((a,b)=>b.match.cover-a.match.cover||a.match.extra-b.match.extra)
    const out=el('[data-pl-alts]')
    cards(out,rows.slice(0,limit))
    if(!rows.length)out.textContent='没有符合条件的盒装。'
    if(rows.length>limit){
     out.insertAdjacentHTML('beforeend',button('more','再看 10 款'))
     el('[data-plan="more"]').onclick=()=>{limit+=10;show()}
    }
   }
   search.oninput=()=>{limit=10;show()}
   const detail=search.closest('details')
   detail.ontoggle=()=>{if(detail.open)show()}
   if(detail.open)show()
  }
 }
 function wishPage(area){
  const pending=plan.wishes.map(w=>({w,left:Math.max(0,w.qty-api.done(w,logs)),price:prices.get(api.wishKey(w))}))
  const cost=pending.reduce((s,x)=>s+(x.price?.cents||0)*x.left,0)
  const unknown=pending.reduce((s,x)=>s+(x.price?0:x.left),0)
  const g=GAMES.find(g=>g.k===filter)||GAMES.find(g=>g.k===team?.game)||GAMES[0]
  area.innerHTML=`<div class="pl-summary"><h2>待购 ${pending.filter(x=>x.left).length} 项</h2><div class="pl-flex">
   ${button('custom','自填愿望')}${kitCatalogs.size?act('#purchases/'+(kitCatalogs.has(g.k)?g.k:kitCatalogs.keys().next().value)+'/new-box','看图选盒','solid6'):''}</div></div>
   ${balance(cost,unknown)}
   <p class="hint6">预算汇总所有游戏的待购数量。进入盒装库选好拼装方式后，可直接加入愿望单。从本页登记购买会扣减待购数量。</p>
   <div class="pl-find"><select data-wish-game aria-label="按游戏筛选愿望">${option('','全部游戏',!filter)}${GAMES.map(x=>option(x.k,x.n,x.k===filter)).join('')}</select>
   <input type="search" data-wish-search aria-label="搜索愿望单" placeholder="查找名称、货号、备注"></div>
   <div data-wish-list></div>`
  el('[data-plan="custom"]').onclick=()=>wish({game:g.k,name:'',qty:1},render)
  const search=el('[data-wish-search]')
  function drawRows(){
   const q=search.value.trim().toLowerCase()
   const list=pending.filter(({w})=>(!filter||w.game===filter)&&[w.name,w.kit40?.id,w.note,kitOf40(w)?.en].join(' ').toLowerCase().includes(q))
    .sort((a,b)=>Number(!a.left)-Number(!b.left)||a.w.priority-b.w.priority)
   el('[data-wish-list]').innerHTML=list.map(({w,left,price},i)=>{
    const box=kitOf40(w),gone=w.kit40&&!box,qty=api.done(w,logs),unit=w.kit40?'盒':'件'
    const build=box?.build?box.variants[box.build-1].n:box?.baseLabel
    return `<article class="pl-product g-${w.game}" data-pl-wish>
     <div>${box?kitPicture40(w.game,box,w.kit40.stockMode==='old',w.kit40.choices):'<i class="mark" aria-hidden="true"></i>'}</div>
     <div><small>${esc([kitLabel(w.game),priority[w.priority],w.kit40?.id,build,box?.status==='old'&&'旧包装'].filter(Boolean).join(' · '))}</small>
     <h3>${esc(w.name)}</h3><p>计划 ${w.qty} ${unit} · 已购 ${qty} · <b>${left?'待购 '+left:'已购齐'}</b></p>
     ${w.note?`<small>${esc(w.note)}</small>`:''}${gone?'<small>盒装目录已变化，请按实物重新选择。</small>':''}</div>
     <div><b>${price?money(price.cents*left):left?'待报价':'已完成'}</b>
     ${price?`<small>${price.source} · 每${unit} ${money(price.cents)}</small>`:''}
     <div class="pl-flex">${button('edit-'+i,'编辑')+button('remove-'+i,'移除')}${left&&!gone?act('#purchases/'+w.game+'/wish-'+w.id,'登记购买','solid6'):''}</div></div></article>`
   }).join('')||`<div class="pl-empty"><h2>${pending.length?'没有匹配的愿望':'还没有待购清单'}</h2><p>从单位卡、盒装库或补购方案加入，也可以自填工具和用品。</p></div>`
   list.forEach(({w},i)=>{
    el(`[data-plan="edit-${i}"]`).onclick=()=>wish(w,render)
    el(`[data-plan="remove-${i}"]`).onclick=()=>journalForm('移出愿望单',`<p>移除「${esc(w.name)}」？已有购买记录、库存和盒装报价都会保留。</p>`,'确认移除',()=>{
     if(!commit(copy=>{
      copy.wishes=copy.wishes.filter(x=>x.id!==w.id)
      if(!w.kit40)copy.offers=copy.offers.filter(x=>x.key!==api.wishKey(w))
     },'已移出愿望单'))return false
     render();return true
    })
   })
  }
  el('[data-wish-game]').onchange=e=>{filter=e.target.value;wishPage(area)}
  search.oninput=drawRows
  drawRows()
 }
 function packPage(area,inv){
  let trip=api.trip(team,plan)
  const groups=new Map(inv.groups.map(x=>[x.key,x]))
  const units=team.field.units,checks=modelChecks.list(team,inv,plan).rows
  function rows(){
   const items=units.map((u,i)=>{
    const x=groups.get(inv.key(u.k))
    return {n:u.n+' × '+u.q,detail:[u.gear,u.relation&&!u.gear.includes(u.relation)&&u.relation].filter(Boolean).join(' · '),
     place:[x.places.join('、'),'验模 · '+checks[i].state].filter(Boolean).join('　'),href:api.unitURL(team,u),state:trip.items[i],warning:x.unready?'同类还需准备 '+x.unready+' 个':x.change?'武器配置待核对':''}
   })
   api.gear.forEach((n,i)=>items.push({n,state:trip.items[units.length+i]}))
   trip.extra.forEach((x,i)=>items.push({n:x.n,state:x,extra:i}))
   return items
  }
  function saveTrip(change){
   const next=structuredClone(trip)
   change(next)
   if(!commit(copy=>{
    copy.trips=copy.trips.filter(t=>t.id!==next.id)
    copy.trips.push(next)
   },'')){drawList();return false}
   trip=next;drawList();return true
  }
  function drawList(){
   const warning=kitCare.overlaps(team,teams,plan,data)
   const follow=(state,i)=>{
    const item=plan.care?.find(x=>x.id===state.care)
    if(!item&&!state.issue)return ''
    const open=kitCare.pending(plan.care,state.care)
    const detail=open.length?open.map(x=>act('#care/'+x.game+'/view-'+x.id,bench.holdNames[x.kind]+' · 余 '+kitCare.left(x))).join(''):
     item?act('#care/'+item.game+'/view-'+item.id,'已处理'):''
    return '<div class="pl-flex">'+detail+(state.issue&&!open.length?
     act('#care/'+team.game+'/trip-'+team.i+'.'+i,(item?'再次登记':'登记')+state.issue):'')+'</div>'
   }
   const list=rows(),count=k=>list.filter(x=>x.state[k]).length
   const issues=list.filter(({state:s})=>kitCare.pending(plan.care,s.care).length||s.issue&&!plan.care?.some(t=>t.id===s.care)).length
   area.innerHTML=`<div class="pl-summary"><h2>出发与返程</h2><div class="pl-flex">${button('print','打印清单')+button('reset','重新打包')}</div></div>
    <div class="pl-totals"><span>装箱 <b>${count('out')} / ${list.length}</b></span><span>收回 <b>${count('back')} / ${count('out')}</b></span><span>待处理 <b>${issues}</b></span></div>
    ${warning.map(s=>'<p class="warn6" data-trip-conflict>'+esc(s)+'</p>').join('')}
    <p class="hint6">按军表逐队打勾。${act('#planning/'+team.game+'/inspect-'+team.i,'核对实物与批次')}　登记返程异常后，可继续跟进维修与遗失。仅填写备注不会扣库存。</p>
    <div class="pl-pack-head"><b>部队与随行用品</b><span>装箱</span><span>收回</span><span>记录</span></div>
    ${list.map(({n,href,place,detail,warning,state,extra},i)=>`<div class="pl-pack-row ${i===units.length?'pl-divider':''}">
     <div>${href?`<a class="more" target="_blank" rel="noopener" href="${esc(href)}">${esc(n)} ↗</a>`:esc(n)}
      ${place?`<small class="pl-highlight">${esc(place)}</small>`:''}${detail?`<small>${esc(detail)}</small>`:''}
      ${warning?`<small class="warn6">${warning}</small>`:''}
      ${state.issue||state.note?`<small class="pl-highlight">${esc([state.issue,state.note].filter(Boolean).join(' · '))}</small>`:''}${follow(state,i)}</div>
     ${['out','back'].map((k,j)=>`<label><input type="checkbox" data-pl-check="${i}" value="${k}" aria-label="${esc(n)}${j?'收回':'装箱'}" ${state[k]?'checked':''} ${j&&!state.out?'disabled':''}></label>`).join('')}
     ${button('note-'+i,state.issue||'备注')}</div>`).join('')}
    <form data-pl-extra><input aria-label="额外用品" required maxlength="120" placeholder="例如地形板、备用底座"><button class="act6" type="submit">添加用品</button></form>
    <div class="pl-flex">${button('tab-supply','查看购买建议')+act('#workshop','更新实物状态')+act('#battles/'+api.teamKey(team),'开始对战','solid6')}</div>`
   const at=(t,i)=>i<t.items.length?t.items[i]:t.extra[i-t.items.length]
   for(const check of area.querySelectorAll('[data-pl-check]'))check.onchange=()=>{
    const i=+check.dataset.plCheck
    saveTrip(t=>{
     const x=at(t,i)
     x[check.value]=check.checked
     if(!x.out)x.back=false
    })
    area.querySelector(`[data-pl-check="${i}"][value="${check.value}"]`)?.focus({preventScroll:true})
   }
   el('[data-pl-extra]').onsubmit=e=>{
    e.preventDefault()
    const n=e.target.querySelector('input').value.trim()
    if(n)saveTrip(t=>t.extra.push({n,...api.checkRow()}))
   }
   list.forEach(({state,n,extra},i)=>el(`[data-plan="note-${i}"]`).onclick=()=>{
    journalForm(n,`<label>返程情况<select name="issue">${['','丢失','损坏','补漆'].map(x=>option(x,x||'正常',x===state.issue)).join('')}</select></label>
     <label>备注<input name="note" maxlength="180" value="${esc(state.note)}"></label>${extra!=null?'<label><input name="remove" type="checkbox"> 移除此项额外用品</label>':''}`,'保存记录',e=>saveTrip(t=>{
      if(e.remove?.checked)t.extra.splice(extra,1)
      else{
       const r=at(t,i)
       if(r.issue!==e.issue.value&&!kitCare.pending(plan.care,r.care).length)delete r.care
       Object.assign(r,{issue:e.issue.value,note:e.note.value.trim()})
      }
     }))
   })
   el('[data-plan="reset"]').onclick=()=>journalForm('重新打包','<p>清空这份军表的装箱和收回勾选。额外用品、异常和备注都会保留。</p>','确认重置',()=>saveTrip(t=>{
    for(const x of [...t.items,...t.extra])x.out=x.back=false
   }))
   el('[data-plan="print"]').onclick=()=>window.print()
  }
  drawList()
 }
 return {page,boxPanel,order,wish,commit}
}
