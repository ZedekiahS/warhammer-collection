// Amounts are stored in hundredths of the selected currency. A blank amount
// is distinct from a free item. Each linked card is a purchase-time snapshot.
function validPurchase(b){
 const text=(s,max)=>typeof s==='string'&&s.length<=max
 const name=s=>typeof s==='string'&&!!s.trim()
 const game=k=>GAMES.some(g=>g.k===k)
 const quantity=n=>Number.isSafeInteger(n)&&n>0&&n<=999999999
 if(!b||!text(b.id,100)||!name(b.id)||!text(b.name,140)||!name(b.name)||!(b.game===''||game(b.game)))return false
 if(b.wish!==undefined&&!text(b.wish,90))return false
 if(!quantity(b.qty)||!['盒','件'].includes(b.unit)||!text(b.channel,100)||!text(b.note,1000))return false
 if(!text(b.currency,3)||!/^[A-Z]{3}$/.test(b.currency)||!(b.cents===null||Number.isSafeInteger(b.cents)&&b.cents>=0&&b.cents<=999999999999))return false
 if(!text(b.date,10))return false
 if(b.date){
  const d=new Date(b.date+'T00:00:00Z')
  if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==b.date||b.date.startsWith('0000'))return false
 }
 if(!Array.isArray(b.links)||!validKit40(b))return false
 const seen=new Set()
 for(const x of b.links){
  if(!x||!game(x.game)||!name(x.key)||seen.has(x.key)||!name(x.name)||typeof x.fac!=='string'||typeof x.detail!=='string'||!quantity(x.models))return false
  seen.add(x.key)
 }
 return true
}

function showPurchases(root,logs,save,stock,link={},beginKit=()=>true,planning){
 root.id='purchases'
 kitViewer40(root)
 const gameName=k=>GAMES.find(g=>g.k===k)?.n||'通用'
 const byKey=new Map(stock.map(x=>[x.key,x]))
 const button=(id,t,cls='')=>`<button type="button" class="act6 ${cls}" data-buy="${id}">${t}</button>`
 const option=(v,t,active)=>`<option value="${esc(v)}"${v===active?' selected':''}>${esc(t)}</option>`
 const games=(first,active)=>option('',first,active)+GAMES.map(g=>option(g.k,g.n,active)).join('')
 const gamesOf=b=>[...new Set([b.game,...b.links.map(x=>x.game)].filter(Boolean))]
 const money=(code,n)=>code+' '+(BigInt(n)/100n).toLocaleString('zh-CN')+'.'+String(BigInt(n)%100n).padStart(2,'0')
 const find=q=>root.querySelector(q)
 const selected=k=>find('[data-buy="'+k+'"]')
 const stat=(v,t)=>`<div><strong>${v}</strong><span>${t}</span></div>`
 const count=(rows,key)=>rows.reduce((n,r)=>n+r[key],0)
 const available=GAMES.filter(g=>kitCatalogs.get(g.k)?.boxes.length),kits=available.length>0
 const defaultGame=k=>available.some(g=>g.k===k)?k:available.some(g=>g.k==='40k')?'40k':available[0]?.k
 let search='',filter=''
 function allocated(skip){
  const used=new Map()
  for(const b of logs)if(b!==skip)for(const x of b.links)used.set(x.key,(used.get(x.key)||0)+x.models)
  return used
 }
 function replace(old,item,receipt){
  const index=old?logs.indexOf(old):0
  logs.splice(index,old?1:0,...item?[item]:[])
  let saved=false
  try{saved=save(receipt)}finally{
   if(!saved)logs.splice(index,item?1:0,...old?[old]:[])
  }
  return saved
 }
 function ledger(note=''){
  root.innerHTML=`<div class="buy-head"><h1>购买记录</h1><div class="buy-actions">${kits?button('kit','＋ 购入盒装','solid6'):''}${button('new','＋ 登记购买',kits?'':'solid6')}</div></div>
   <p class="buy-status" role="status">${esc(note)}</p>
   <div class="buy-tools"><input type="search" aria-label="搜索购买记录" placeholder="搜索品名、模型、渠道或备注" value="${esc(search)}">
    <select aria-label="按游戏筛选购买记录">${games('全部游戏',filter)}</select></div>
   <div class="buy-list"></div>
   <dialog aria-labelledby="buy-confirm"><h3 id="buy-confirm">删除购买记录？</h3><p></p>
    <label hidden class="kit40-return"><input type="checkbox"> 同时撤回本笔入库的模型、制作进度和配件（仅限原配置整批，保留照片）</label>
    <div class="buy-actions">${button('keep','取消')}${button('remove','确认删除','buy-delete')}</div></dialog>`
  selected('new').onclick=()=>edit()
  if(kits)selected('kit').onclick=()=>edit(null,{},true)
  const used=allocated(),dialog=find('dialog'),list=find('.buy-list')
  selected('keep').onclick=()=>dialog.close()
  function card(b){
   const gs=gamesOf(b),codes=gs.length?gs.map(k=>gameName(k)).join(' · '):'通用'
   const linked=b.links.map(x=>{
    const current=byKey.get(x.key)?.models||0,n=used.get(x.key),warn=n>current
    return `<li><div><b>${esc(x.name)}</b><small>${[gameName(x.game),x.fac,x.detail].filter(Boolean).map(esc).join(' · ')}</small>
     ${warn?`<span class="warn6">该卡累计关联 ${num(n)} 个，当前收藏 ${num(current)} 个。</span>`:''}</div><span>${num(x.models)} 个</span></li>`
   }).join('')
   return `<article class="buy-row" data-record="${esc(b.id)}">
    <div class="buy-item">${kitPicture40(b.game,kitOf40(b),['old','checked'].includes(b.kit40?.stockMode),b.kit40?.choices)}<small>${esc(codes)}${b.date?'　·　'+esc(b.date):''}</small>
     <h3>${esc(b.name)} <span>× ${num(b.qty)} ${b.unit}</span></h3>
     ${b.kit40?`<small>${[b.kit40.id==='custom'?'自填清单':'已登记盒装',kitSummary40(b)].filter(Boolean).join(' · ')}　<a class="more" href="${esc(kitGame(b.game).href)}#owned">查看 ${esc(kitLabel(b.game))} 收藏 ›</a></small>`:''}${b.channel?`<p>${esc(b.channel)}</p>`:''}${b.note?`<p class="buy-note">${esc(b.note)}</p>`:''}</div>
    <div class="buy-cost">${b.cents===null?'<small>未记金额</small>':esc(money(b.currency,b.cents))}</div>
    <div class="buy-actions">${kitOf40(b)?button('again','再买一笔'):''}${button('edit','编辑')}${button('delete','删除')}</div>
    ${linked?`<details><summary>已关联 ${b.links.length} 张卡 · ${num(count(b.links,'models'))} 个模型</summary><ul>${linked}</ul></details>`:''}</article>`
  }
  function refresh(){
   const q=search.trim().toLowerCase(),rows=logs.filter(b=>(!filter||gamesOf(b).includes(filter))&&(!q||[b.name,b.channel,b.note,b.date,b.currency,kitOf40(b)?.en,...kitOf40(b)?.codes||[],...b.links.flatMap(x=>[x.name,x.fac,x.detail])].join(' ').toLowerCase().includes(q)))
   const sums=new Map()
   for(const b of rows)if(b.cents!==null)sums.set(b.currency,(sums.get(b.currency)||0n)+BigInt(b.cents))
   const boxes=count(rows.filter(b=>b.unit==='盒'),'qty'),loose=count(rows.filter(b=>b.unit==='件'),'qty')
   const prices=[...sums].sort().map(([code,n])=>stat(esc(money(code,n)),'已记总价')).join('')
   list.innerHTML=rows.length?`<div class="buy-stats">${stat(num(rows.length),'笔购买')}${boxes?stat(num(boxes),'盒装数量'):''}${loose?stat(num(loose),'散件数量'):''}${prices}</div>
    ${rows.map(card).join('')}`:
    `<div class="buy-empty"><h3>${logs.length?'没有匹配的购买记录':'还没有购买记录'}</h3>
    ${logs.length?button('clear','清除筛选'):`<p>${kits?'从盒装库选购可自动加入对应游戏的收藏。':''}手动登记盒装与散件可关联已有收藏，不会重复加模型。</p>`}</div>`
   if(selected('clear'))selected('clear').onclick=()=>{search=filter='';ledger()}
  }
  list.onclick=e=>{
   const el=e.target.closest('[data-buy]'),row=el?.closest('[data-record]')
   if(!row)return
   const b=logs.find(x=>x.id===row.dataset.record)
   if(el.dataset.buy==='again')return edit(null,{copy:b},true)
   if(el.dataset.buy==='edit')return edit(b)
   if(el.dataset.buy==='delete'){
    if(kitOf40(b)&&!beginKit(b.game))return
    dialog.querySelector('p').textContent='将删除「'+b.name+'」及其购买关联，收藏和军表保留。'
    const option=dialog.querySelector('.kit40-return'),undo=option.querySelector('input')
    option.hidden=!kitOf40(b);undo.checked=false
    if(!option.hidden)dialog.querySelector('p').textContent='将删除「'+b.name+'」的购买记录。默认保留模型，不改动军表。'
    selected('remove').onclick=()=>{
     dialog.close()
     const receipt=!option.hidden&&undo.checked?{old:b}:null
     if(!replace(b,null,receipt))return
     if(receipt)return afterKit('已删除购买并撤回对应库存。')
     ledger('购买记录已删除。')
    }
    dialog.showModal()
   }
  }
  find('.buy-tools input').oninput=e=>{search=e.target.value;refresh()}
  find('.buy-tools select').onchange=e=>{filter=e.target.value;refresh()}
  refresh()
 }
 function afterKit(message){
  draw()
  document.querySelector('#purchases .buy-status').textContent=message
  window.scrollTo(0,0)
 }
 function edit(old,from={},kit=!!kitOf40(old)){
  const target=defaultGame(old?.game||from.copy?.game||from.game||filter)
  if(kit&&!beginKit(target))return
  const used=allocated(old),source=byKey.get(from.key),open=!!source&&source.game===from.game
  const room=x=>Math.max(0,(byKey.get(x.key)?.models||0)-(used.get(x.key)||0))
  const cap=x=>Math.max(room(x),old?.links.find(y=>y.key===x.key)?.models||0)
  const chosen=(old?.links||[]).map(x=>({...x}))
  function add(x){
   chosen.push({game:x.game,key:x.key,name:x.name,fac:x.fac||'',detail:x.detail||'',models:room(x)})
  }
  if(open&&room(source))add(source)
  const entry=old||{name:open?source.name:'',qty:1,unit:'盒',game:from.game||filter,date:'',channel:'',currency:'CNY',cents:null,note:''}
  if(from.wish)Object.assign(entry,{name:from.wish.name,unit:kit?'盒':'件',qty:from.qty,currency:from.currency})
  if(kit&&!old)entry.game=target
  const codes=[...new Set(['CNY','HKD','TWD','USD','GBP','EUR','JPY','AUD','CAD','SGD','NZD','KRW',entry.currency])]
  root.innerHTML=`<div class="buy-head"><h1>${old?'编辑购买':'登记购买'}</h1>${button('back','返回清单')}</div>
   <form class="buy-edit">
    ${kit?`<section class="kit40">
    <div class="kit40-search"><div class="kit40-top"><h3>${esc(kitLabel(target))} 盒装库</h3>
     ${!old&&available.length>1?`<label class="kit40-switch">入库游戏<select data-kit-game>${available.map(g=>option(g.k,kitLabel(g.k),target)).join('')}</select></label>`:''}</div>
     <div class="kit40-filters"><input type="search" placeholder="中英文盒名、兵种、版本、货号或条码" aria-label="查找 ${esc(kitLabel(target))} 盒装">
     <select data-kit-fac aria-label="筛选派系"><option value="">全部派系</option></select>
     <select data-kit-type aria-label="筛选商品"><option value="">全部商品</option><option value="now">现行商品</option><option value="kit">可入库单位</option><option value="part">零件与升级包</option><option value="display">展示模型</option><option value="old">旧版商品</option><option value="box">待清点整盒</option><option value="preview">预告款</option><option value="model">散模或改装 · 按单位</option></select></div>
     <div class="kit40-quick">
      <button type="button" data-age="now">现行</button><button type="button" data-age="old">旧版</button>
      <button type="button" data-covers>包装图</button><button type="button" data-series></button>
      <button type="button" data-refine aria-label="更多筛选" aria-expanded="false" aria-controls="kit40-extra"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 6h3m4 0h9M2 14h9m4 0h3"/><circle cx="7" cy="6" r="2"/><circle cx="13" cy="14" r="2"/></svg><span><span>更多</span>筛选</span></button></div>
     <div class="kit40-extra" id="kit40-extra" hidden>
      <label>商品系列<select data-series-filter><option value="">全部系列</option></select></label>
      <label>图片<select data-image-filter><option value="">全部图片</option><option value="any">有图</option><option value="cover">包装图</option><option value="product">商品图</option><option value="ref">参考图</option><option value="none">暂无图</option></select></label>
      <label>购买记录<select data-bought-filter><option value="">不限购买记录</option><option value="yes">已购</option><option value="no">未购</option></select></label>
      <label>每盒模型数<select data-size-filter><option value="">不限数量</option><option value="1">单个模型</option><option value="5">2–5 个</option><option value="10">6–10 个</option><option value="20">11–20 个</option><option value="21">21 个及以上</option></select></label>
      <label>拼装方式<select data-build-filter><option value="">不限拼装</option><option value="variant">整盒多方案</option><option value="choice">可选单位</option></select></label>
      <label>名称标注年份<select data-year-filter><option value="">全部年份</option></select></label>
      <label>排序<select data-order><option value="">默认排序</option><option value="photo">包装图优先</option><option value="name">名称顺序</option><option value="more">模型从多到少</option><option value="less">模型从少到多</option><option value="year">年份从新到旧</option></select></label>
      <button type="button" class="act6 solid6" data-apply-kit>查看结果</button>
     </div>
     <div class="kit40-active"></div>
     <div class="kit40-bar"><div><p role="status"></p><button type="button" data-kit-reset hidden>清空筛选</button><button type="button" data-compare-back hidden>返回结果</button></div><div role="group" aria-label="盒装显示方式">
      <button type="button" data-view="grid" aria-pressed="true"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1 1h5v5H1zM10 1h5v5h-5zM1 10h5v5H1zM10 10h5v5h-5z"/></svg>看图</button>
      <button type="button" data-view="list" aria-pressed="false"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M0 2h2m2 0h12M0 8h2m2 0h12M0 14h2m2 0h12"/></svg>清单</button></div></div>
     <div class="kit40-results"></div><button type="button" data-custom40 class="act6">没找到？自填盒内清单</button></div><div class="kit40-preview"></div>
     ${old?'':button('manual','切换到手动登记')}</section>`:kits&&!old&&!open?button('use-kit','选择盒装并自动入库'):''}
    <div class="buy-grid">
     <label class="buy-wide">品名<input name="product" ${kit?'readonly':''} required maxlength="140" placeholder="盒装名称或散件名称" value="${esc(entry.name)}"></label>
     <label>所属游戏<select name="game" ${kit?'disabled':''}>${games('通用 / 跨游戏',entry.game)}</select></label>
     <label>购买数量<span class="buy-pair"><input name="qty" type="number" inputmode="numeric" required min="1" max="999999999" value="${entry.qty}">
      <select name="unit" ${kit?'disabled':''} aria-label="计量单位">${option('盒','盒装',entry.unit)+option('件','散件',entry.unit)}</select></span></label>
     <label>实付总价（选填）<span class="buy-pair"><input name="price" type="number" inputmode="decimal" step="0.01" min="0" max="9999999999.99" placeholder="整笔金额" value="${entry.cents===null?'':(entry.cents/100).toFixed(2)}">
      <select name="currency" aria-label="购买币种">${codes.map(k=>option(k,k,entry.currency)).join('')}</select></span></label>
     <label>购买日期（选填）<input name="date" type="date" min="0001-01-01" max="9999-12-31" value="${esc(entry.date)}"></label>
     ${kit&&!old?`<label>模型入库进度<select name="stage"><option value="">未登记</option>${bench.labels.slice(0,5).map((s,i)=>`<option value="${i}">${s}</option>`).join('')}</select></label>`:''}
     <label class="buy-full">渠道（选填）<input name="channel" placeholder="店铺、平台或卖家" maxlength="100" value="${esc(entry.channel)}"></label>
     <label class="buy-full">备注（选填）<textarea name="note" rows="2" maxlength="1000">${esc(entry.note)}</textarea></label>
    </div>
    <div class="buy-link" ${kit?'hidden':''}><h3>关联收藏 <span>选填</span></h3>
     <p>可关联不同游戏的多张卡，按实际购入的模型数填写。这里只记录来源，关联不会增加库存。</p>
     ${open&&!room(source)?'<p class="warn6">这张卡的模型已全部关联，可编辑已有记录。</p>':''}
     <ul class="buy-selected"></ul>
     <div class="buy-tools"><input type="search" placeholder="查找收藏中的兵种或派系" aria-label="查找收藏中的兵种或派系"><select aria-label="筛选可关联收藏">${games('全部游戏',entry.game)}</select></div>
     <div class="buy-results"></div>
     <div class="buy-go"></div></div>
    <div class="buy-save"><span class="warn6" role="alert"></span>${button('cancel','取消')}<button class="act6 solid6" type="submit">${kit?(old?'保存并同步库存':'保存并加入收藏'):'保存记录'}</button></div>
   </form>`
  const form=find('form'),fields=form.elements,searchBox=find('.buy-tools input'),gameBox=find('.buy-tools select')
  const picker=kit?kitChooser40(form,old,from.copy,logs,planning):null
  const selector=find('[data-kit-game]')
  if(selector)selector.onchange=()=>switchEntry(true,selector.value)
  function switchEntry(useKit,key=fields.game.value){
   const values=Object.fromEntries(['qty','currency','price','channel','date','note','product'].map(k=>[k,fields[k].value]))
   const query=find('.kit40-search input')?.value??values.product
   edit(null,{game:key||target},useKit)
   const next=find('form').elements
   for(const [k,v] of Object.entries(values))if(k!=='product'||!useKit)next[k].value=v
   if(useKit){
    const search=find('.kit40-search input')
    search.value=query
    search.dispatchEvent(new Event('input'))
   }
  }
  if(selected('manual'))selected('manual').onclick=()=>switchEntry(false)
  if(selected('use-kit'))selected('use-kit').onclick=()=>switchEntry(true)
  const caption=x=>`<b>${esc(x.name)}</b><small>${[gameName(x.game),x.fac,x.detail].filter(Boolean).map(esc).join(' · ')}</small>`
  function picks(){
   if(selected('use-kit'))selected('use-kit').hidden=!!chosen.length
   const list=find('.buy-selected')
   list.innerHTML=chosen.map((x,i)=>`<li data-index="${i}"><div>${caption(x)}
    ${room(x)<x.models?'<span class="warn6">当前可用额度低于原记录，保留原快照。</span>':''}</div>
    <label>关联模型<input type="number" required min="1" max="${cap(x)}" value="${x.models}" inputmode="numeric" aria-label="${esc(x.name)}关联模型数"> / ${num(room(x))}</label>
    ${button('unlink','移除')}</li>`).join('')
   list.oninput=e=>{
    const i=Number(e.target.closest('li').dataset.index)
    chosen[i].models=e.target.value
   }
   list.onclick=e=>{
    const btn=e.target.closest('button')
    if(btn){chosen.splice(Number(btn.closest('li').dataset.index),1);picks();matches()}
   }
  }
  function matches(){
   const game=gameBox.value,q=searchBox.value.trim().toLowerCase()
   const existing=new Set(chosen.map(x=>x.key))
   const candidates=stock.filter(x=>(!game||x.game===game)&&!existing.has(x.key)&&room(x)&&[x.name,x.fac,x.detail].join(' ').toLowerCase().includes(q))
   const results=find('.buy-results')
   results.innerHTML=candidates.length?`<ul>${candidates.slice(0,30).map((x,i)=>`<li data-add="${i}"><div>${caption(x)}</div><span>可关联 ${num(room(x))} 个</span>${button('link','关联')}</li>`).join('')}</ul>
    ${candidates.length>30?'<p>仅显示前 30 条，请输入兵种或派系缩小范围。</p>':''}`:'<p>暂无匹配且有余量的模型。</p>'
   results.onclick=e=>{
    const line=e.target.closest('button')?.closest('[data-add]')
    if(line){
     add(candidates[Number(line.dataset.add)]);picks();matches()
     const input=find('.buy-selected li:last-child input')
     input.focus();input.select()
    }
   }
   find('.buy-go').innerHTML='去登记模型　'+GAMES.filter(g=>!game||g.k===game).map(g=>`<a href="${esc(g.href)}#owned" target="_blank" rel="noopener">${esc(g.n)} ↗</a>`).join('　')
  }
  fields.game.onchange=()=>{gameBox.value=fields.game.value;matches()}
  searchBox.oninput=gameBox.onchange=matches
  searchBox.onkeydown=e=>{if(e.key==='Enter')e.preventDefault()}
  selected('back').onclick=selected('cancel').onclick=()=>ledger()
  form.onsubmit=e=>{
   e.preventDefault()
   const val=k=>fields.namedItem(k).value.trim()
   const price=val('price'),links=chosen.map(x=>({...x,models:Number(x.models)}))
   const item={id:old?.id||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),name:val('product'),game:val('game'),
    qty:+val('qty'),unit:val('unit'),channel:val('channel'),date:val('date'),currency:val('currency'),cents:price===''?null:Math.round(Number(price)*100),note:val('note'),links}
   const warning=find('[role=alert]')
   if(!item.name){warning.textContent='请填写品名。';fields.product.focus();return}
   if(kit){
    const rows=picker.plan()
    if(!rows){warning.textContent='请先选择盒装并核对数量。';return}
    item.kit40=picker.recipe()
    item.links=kitLinks40(rows,item.game)
   }else if(old?.kit40)item.kit40=old.kit40
   const wish=old?.wish||from.wish?.id
   if(wish&&entry.game===item.game&&(old||from.wish)?.kit40?.id===item.kit40?.id)item.wish=wish
   if(!validPurchase(item)||(!kit&&links.some(x=>x.models>cap(x)))){warning.textContent='请检查金额、日期和关联模型数量。';return}
   const sync=kit&&(!old||picker.corrected()||old.qty!==item.qty||JSON.stringify(old.kit40)!==JSON.stringify(item.kit40))
   if(!replace(old,item,sync?{old,next:item,stage:fields.stage?.value}:null))return
   if(sync){
    const n=count(item.links,'models'),what=[n&&num(n)+' 个模型',kitSummary40(item)].filter(Boolean).join(' · ')
    return afterKit('已保存「'+item.name+'」，本笔共 '+what+'，已同步至 '+kitLabel(item.game)+' 收藏。')
   }
   search=filter='';ledger(old?'购买记录已更新。':'购买记录已保存。')
   root.scrollIntoView({block:'start'})
  }
  if(!kit){picks();matches()}
  root.scrollIntoView({block:'start'})
  if(!kit)fields.product.focus({preventScroll:true})
 }
 if(link.wish)edit(null,link,link.kit)
 else if(link.kit&&kits)edit(null,link,true)
 else if(link.game||link.key)edit(null,link)
 else ledger()
}
