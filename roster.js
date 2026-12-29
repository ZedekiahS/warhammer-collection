// The page on which a list is written, shared by app.js and muster.js. It works like BattleScribe:
// what can be taken | the list by category, empty categories included | the options of the chosen entry.
// Narrow screens show one of the three at a time: #build, #army or #opts.
// A game provides plan(), which describes its list, and calls deskPage() for the whole page or drawDesk() after an edit:
//  {word, name, count, meter, issues, hint, undo, tools, top, conf, blocks, tail, opts()}
//  conf    settings of the list {at, t, v}; `at` names the field in the options column
//  blocks  what the list is made of (the whole army, a detachment, a regiment) {id, t, sub, sum, bad, note, tools, place, flat, head, add, parts}
//          place:1 units can be added here; flat:1 the list shows the rows without the names of the parts; head:1 a heading even when it is the only block; add: text of a button in place of an empty block
//  parts   {id, t, lim, sum, bad, note, to, rows, units}; lim is what is taken of what is allowed, `to` overrides the block's id as the place
//  units   {k, n, sub, pts, have, max, view, img, star, own, hay()}
// The personal page is included only in a portal build. Pass references, never private notes, in links.
function journalLink(section,label,ref){
 const game=document.body.dataset.journal
 if(!game)return ''
 const target=ref==null?'':('/'+encodeURIComponent(game)+'/'+encodeURIComponent(ref))
 return `<a class="act6" href="me.html#${section}${target}">${esc(label)}</a>`
}
// The eligibility of a unit card and a collector's choice for a particular lot are independent.
const stockFlags=r=>({...bench.fields(r),...['old','checked','shelf'].includes(r.stockMode)&&{stockMode:r.stockMode}})
const heldStock=(r,u)=>r.stockMode==='shelf'||r.stockMode==='old'||!!u?.stockOnly
const useNote=(r,u)=>[u?.stockLabel,r.stockMode==='old'?'旧盒待核对':r.stockMode==='checked'?'旧盒已核对':'',heldStock(r,u)?'仅收藏':''].filter(Boolean).join(' · ')
function stockControl(r,i,button,u){
 if(u?.stockOnly)return ''
 const label=r.stockMode==='old'?'已核对，允许建军':r.stockMode==='shelf'?'允许建军':'仅作收藏'
 return button('ownmode:'+i,label,'box')
}
function switchStock(r){
 if(r.stockMode==='shelf')delete r.stockMode
 else r.stockMode=r.stockMode==='old'?'checked':r.stockMode==='checked'?'old':'shelf'
}
// A change of use is not a second purchase. Keep local choices and import only the excess quantity.
function mergeStock6(local,incoming,profile){
 const key=r=>JSON.stringify([r.lot40,!!r.loose,profile(r)]),available=new Map()
 for(const r of local){
  const id=key(r)
  if(!available.has(id))available.set(id,[])
  available.get(id).push({row:r,n:r.n})
 }
 const pending=[]
 for(const r of incoming){
  const group=available.get(key(r))||[]
  let left=r.n
  for(const x of group)if(x.row.stockMode===r.stockMode){const n=Math.min(left,x.n);x.n-=n;left-=n}
  if(left)pending.push({r,group,left})
 }
 for(const {r,group,left} of pending){
  let n=left
  for(const x of group){const used=Math.min(n,x.n);n-=used;x.n-=used}
  if(!n)continue
  const existing=!r.craft&&group.find(x=>!x.row.craft&&x.row.stockMode===r.stockMode&&x.row.n+n<=9999)?.row
  if(existing)existing.n+=n
  else local.push(bench.split(structuredClone(r),n))
 }
}
const wide=matchMedia('(min-width:1200px)')
const offer={q:'',star:false,own:false,to:'',only:'',fold:new Map()}
let issuesOpen=false,waiting=null,peeking=false
const viewOf=()=>({'#build':'build','#opts':'opts'})[location.hash]||'army'
// Where the problems are. The checks fill this: text -> 'open:<row>', 'conf:<field>' or 'slot:<block>|<part>'.
const spots=new Map(),spot=(at,t)=>{spots.set(t,at);return t}
const badAt=at=>[...spots.values()].includes(at)
const small=(id,s,ic,off)=>`<button class="act6 icon6" data-run="${esc(id)}" aria-label="${esc(s)}" title="${esc(s)}" ${off?'disabled':''}>${icon(ic,15)}</button>`

// One entry of the list. `inner` are entries that belong to it.
const entryView=(x,inner='')=>`<section class="line6 entry6 ${x.on?'on':''} ${badAt('open:'+x.id)?'bad6':''} ${x.fresh?'new6':''}" id="row-${x.id}"><button class="entry6main" data-run="edit:${x.id}" aria-expanded="${!!x.on}">${x.img||''}<span><b>${esc(x.n)}</b><small data-info>${esc(x.sub)}</small></span></button><b data-cost>${esc(x.pts)}</b>${small('copy:'+x.id,'复制 '+x.n,'copy')}${small('remove:'+x.id,'移出 '+x.n,'close')}</section>${inner?`<div class="joined6">${inner}</div>`:''}`
const limitOfUnit=u=>u.max!=null&&u.max<Infinity?`<span class="lim6 ${u.have>u.max?'warn6':u.have===u.max?'done6':''}" title="${u.max?`已选 ${u.have}，上限 ${u.max}`:'需要先带上相应的单位'}">${u.have}/${u.max}</span>`:u.have?`<span class="lim6">×${u.have}</span>`:'<span></span>'
const unitLine=u=>`<div class="take6 ${u.have?'has6':''}">${u.img||''}<a href="#${esc(u.view)}" data-run="peek:${esc(u.k)}" title="查看单位卡">${esc(u.n)}<small>${esc(u.sub)}</small></a>${limitOfUnit(u)}<b>${esc(u.pts)}</b>${small('add:'+u.k,'加入 '+u.n,'plus')}</div>`

// Units on offer. Long offers start with closed categories; searching and the plus of a category open what is wanted.
function shopParts(b){
 const ws=offer.q.trim().split(/\s+/).map(norm).filter(Boolean),strict=ws.length||offer.star||offer.own
 const parts=b.parts.filter(p=>p.units).map(p=>({p,key:b.id+'|'+p.id,us:p.units.filter(u=>(!offer.star||u.star)&&(!offer.own||u.own)&&(t=>ws.every(w=>t.includes(w)))(ws.length?u.hay():''))})),many=parts.reduce((n,x)=>n+x.us.length,0)>40
 const show=strict?parts.filter(x=>x.us.length):parts
 return (b.note?`<p class="hint6">${esc(b.note)}</p>`:'')+show.map(({p,key,us})=>{
  const open=offer.fold.get(key)??(strict?!many||show.length===1||ws.length>0:offer.only?offer.only===key:!many)
  return `<section class="part6 ${p.bad?'bad6':''}" data-to="${esc(p.to??b.id)}" data-part="${esc(key)}"><button class="parthead6 ${String(p.lim??'').length>18?'long6':''}" data-run="fold:${esc(key)}" aria-expanded="${open}">${rolePicture(p.t)}<b>${esc(p.t)}</b><span>${esc(p.lim??'')}</span><small>${us.length||''}</small>${icon('next',14)}</button>${p.note?`<p class="hint6">${esc(p.note)}</p>`:''}${open?us.map(unitLine).join(''):''}</section>`
 }).join('')+(show.length?'':`<p class="hint6">没有符合条件的单位。${b.parts.length?'换个名称，或放宽筛选。':''}</p>`)
}
function shopView(blocks){
 const bs=blocks.filter(b=>b.place),at=bs.find(b=>b.id===offer.to)||bs[0]
 return bs.map(b=>(bs.length>1?`<button class="force6 ${b===at?'on':''}" data-run="place:${esc(b.id)}" aria-expanded="${b===at}"><b>${esc(b.t)}</b><small>${esc(b.sub||'')}</small></button>`:'')+(b===at?shopParts(b):'')).join('')
}
const plusFor=(b,p,t)=>small('fill:'+b.id+'|'+(p?p.id:''),'添加'+t,'plus')
function rosterView(d){
 const many=d.blocks.length>1
 return `<section class="block6"><div class="slot6 blockhead6"><h2>配置</h2></div>${d.conf.map(c=>`<button class="conf6 ${badAt('conf:'+c.at)?'bad6':''}" data-run="conf:${esc(c.at)}"><small>${esc(c.t)}</small><span>${esc(c.v)}</span>${icon('next',13)}</button>`).join('')}</section>`
 +d.blocks.map(b=>{
  if(b.add)return `<div class="tools6">${`<button class="act6" data-run="fill:${esc(b.id)}|">${icon('plus',15)}${esc(b.add)}</button>`}</div>`
  const bad=b.bad||badAt('block:'+b.id),rows=b.parts.flatMap(p=>p.rows||[])
  return `<section class="block6 ${bad?'bad6':''}" id="block-${esc(b.id)}">${many||b.head?`<div class="slot6 blockhead6"><h2>${esc(b.t)}</h2><span>${esc(b.sub||'')}</span><b>${esc(b.sum||'')}</b>${b.flat&&b.place?plusFor(b,null,b.t):''}</div>`:''}${b.tools||''}`
  +(b.flat?rows.join(''):b.parts.map(p=>{const key=b.id+'|'+p.id;return `<div class="slot6 ${p.bad||badAt('slot:'+key)?'bad6':''} ${p.rows?.length?'':'none6'}" id="slot-${esc(key)}"><h3>${esc(p.t)}</h3><span>${esc(p.lim??'')}</span><b>${esc(p.sum||'')}</b>${p.units&&b.place?plusFor(b,p,p.t):p.conf?small('conf:'+p.conf,'选择'+p.t,'plus'):''}</div>${(p.rows||[]).join('')}`}).join(''))+'</section>'
 }).join('')+(d.tail||'')
}
// Points and problems stay in sight. An illegal list can be written; every problem is named and leads to its place.
const barView=d=>`<h1>${esc(d.name)}</h1><div id="meter6">${d.meter}</div><button id="flag6" class="${d.issues.length?'warn6':''}" data-run="tocheck" aria-expanded="${issuesOpen}" aria-controls="check6">${d.issues.length?`待核对 · ${d.issues.length} 项`:'未发现冲突'}</button><span id="undo6">${d.undo||''}</span>${d.tools||''}`
const issuesView=d=>`<div class="issues6">${d.issues.map(t=>`<p>${spots.has(t)?`<button data-run="${esc(spots.get(t))}">${esc(t)}</button>`:esc(t)}</p>`).join('')||'已检查的项目没有冲突。'}</div>${d.hint}`
const navView=d=>`<a class="act6" href="#army">${icon('list',16)}${d.word} ${d.count}</a><a class="act6" href="#build">${icon('plus',16)}添加单位</a><a class="act6" href="#opts">${icon('flag',16)}选项</a>`
function deskPage(){
 const d=plan(),view=viewOf();peeking=false;queueMicrotask(deskReady)
 return `<div class="inside catalog desk6 bench6" data-view="${view}">${d.top||''}<div class="tally6"><div id="bar6">${barView(d)}</div><nav>${navView(d)}</nav><div id="check6" ${issuesOpen?'':'hidden'}>${issuesView(d)}</div></div>
 <div class="bench"><section id="shop6" aria-label="可选单位"><div class="seek6"><input type="search" data-find="q" placeholder="查找可选单位" aria-label="查找可选单位" value="${esc(offer.q)}"><label><input type="checkbox" data-find="star" ${offer.star?'checked':''}> 只看星标</label><label><input type="checkbox" data-find="own" ${offer.own?'checked':''}> 只看已拥有</label></div><div id="hit6">${shopView(d.blocks)}</div></section>
 <section id="roster6" aria-label="${d.word}"><div id="rows6">${rosterView(d)}</div></section><section id="opts6" aria-label="选项">${d.opts()}</section></div></div>`
}
// Everything but the options, so that the field being edited keeps its focus.
// Unchanged parts stay as they are: leaving a field reports its value once more, and new buttons would lose the click that is under way.
const put=(el,html)=>{if(el.shown!==html){el.shown=html;el.innerHTML=html}}
function drawDesk(){
 const d=plan();put($('bar6'),barView(d));put($('check6'),issuesView(d));put($('rows6'),rosterView(d))
 put(document.querySelector('.tally6 nav'),navView(d));drawShop(d)
}
const drawShop=(d=plan())=>put($('hit6'),shopView(d.blocks))
// The bar is taller while its problems are listed; the columns below it follow.
const barWatch=new ResizeObserver(([e])=>e.target.closest('.bench6')?.style.setProperty('--bar',e.target.offsetHeight+'px'))
// Draw a page again and keep the keyboard focus, the field that caused the change, and every column where it was.
function inPlace(draw){
 const el=document.activeElement,box=el?.closest('[data-row],[data-own],[data-code]'),id=x=>x.tagName+x.id+JSON.stringify(x.dataset)+(x.type==='checkbox'?x.value:''),was=el?.closest('main')&&(el.id||Object.keys(el.dataset).length)&&id(el)
 const at=!box?'main':['row','own','code'].filter(k=>box.dataset[k]).map(k=>`[data-${k}="${box.dataset[k]}"]`)[0],chosen=()=>{const x=$('opts6')?.querySelector('[data-row],[data-code]');return x&&(x.dataset.row||x.dataset.code)}
 const down=$('hit6')&&$('shop6').scrollTop,side=$('opts6')?.scrollTop,one=chosen()
 draw()
 if(down&&$('shop6'))$('shop6').scrollTop=down
 if(side&&$('opts6')&&chosen()===one)$('opts6').scrollTop=side
 if(was)[...document.querySelector(at)?.querySelectorAll(el.tagName)||[]].find(x=>id(x)===was)?.focus({preventScroll:true})
}
// Scroll and focus once the page is in place.
function deskReady(){
 const w=waiting,bar=document.querySelector('.tally6');waiting=null;if(!bar)return
 barWatch.disconnect();barWatch.observe(bar);bar.closest('.bench6').style.setProperty('--bar',bar.offsetHeight+'px')
 if(!w)return
 const flash=el=>{el.classList.remove('new6');void el.offsetWidth;el.classList.add('new6')}
 if(w.part!==undefined){
  const el=w.part&&[...document.querySelectorAll('#hit6 [data-part]')].find(x=>x.dataset.part===w.part),box=$('shop6')
  if(!wide.matches)window.scrollTo(0,0);else box.scrollTop=0
  if(el){if(wide.matches)box.scrollTop=el.offsetTop-box.querySelector('.seek6').offsetHeight;else el.scrollIntoView({block:'start'});flash(el)}
 }
 if(w.slot){const el=$(w.slot);if(el){el.scrollIntoView({block:'center'});flash(el)}}
 if(w.conf){const el=$('opts6').querySelector(`[data-at="${w.conf}"]`);if(el){el.scrollIntoView({block:'nearest'});flash(el);el.querySelector('input,select')?.focus({preventScroll:true})}}
}
// Show something in one of the three columns, on narrow screens by going there.
function showIn(view,w){
 waiting=w
 if(!wide.matches&&viewOf()!==view)location.hash=view
 else deskReady()
}
// Buttons that work alike in every game. `select(row)` and `showCard(key)` come from the game. True when the click was handled.
function deskRun(act,v,ev){
 if(act==='fold')offer.fold.set(v,ev.target.closest('button').getAttribute('aria-expanded')!=='true')
 else if(act==='place'){offer.to=v;offer.only='';offer.fold.clear()}
 else if(act==='fill'){const i=v.indexOf('|');Object.assign(offer,{to:v.slice(0,i),q:'',star:false,own:false,only:v.endsWith('|')?'':v});offer.fold.clear();document.querySelectorAll('[data-find]').forEach(x=>{x.value='';x.checked=false})}
 else if(act==='tocheck'){issuesOpen=!issuesOpen;$('check6').hidden=!issuesOpen;$('flag6').setAttribute('aria-expanded',issuesOpen);return true}
 else if(act==='slot'||act==='block'){showIn('army',{slot:act+'-'+v});return true}
 else if(act==='conf'){select('');showIn('opts',{conf:v});return true}
 else if(act==='open'){select(v);showIn('opts',{slot:wide.matches?'row-'+v:''});return true}
 else if(act==='peek'){
  if(!wide.matches)return true // the link opens the card
  ev.preventDefault();peeking=true;$('opts6').innerHTML=`<div class="peek6"><div class="tools6"><button class="act6" data-run="unpeek">${icon('back',15)}返回选项</button><button class="act6 solid6" data-run="add:${esc(v)}" data-to="${esc(ev.target.closest('[data-to]')?.dataset.to??offer.to)}">${icon('plus',15)}加入</button></div>${showCard(v)}</div>`;$('opts6').scrollTop=0;return true
 }
 else if(act==='unpeek'){peeking=false;$('opts6').innerHTML=plan().opts();return true}
 else return false
 drawShop()
 if(act==='fill')showIn('build',{part:offer.only})
 return true
}
function freshOffer(){Object.assign(offer,{q:'',star:false,own:false,to:'',only:''});offer.fold.clear()}
function deskFind(el){offer[el.dataset.find]=el.type==='checkbox'?el.checked:el.value;offer.fold.clear();offer.only='';drawShop()}

// Overview of all lists, the way in like BattleScribe's: open, copy, delete, or start a new one.
const listsView=(xs,word)=>`<div class="lists6">${xs.map(x=>`<div class="listrow6" style="--hue:${x.hue||'var(--brass)'}"><a href="#army/${x.i}"><b>${esc(x.n)}</b><small>${esc([x.f,x.u].filter(Boolean).join('　·　'))}</small></a>${x.p?`<strong class="${x.p[0]>x.p[1]?'warn6':''}">${x.p[0].toLocaleString('zh-CN')} / ${x.p[1].toLocaleString('zh-CN')} 分</strong>`:'<span></span>'}${small('dup:'+x.i,'复制 '+x.n,'copy')}${small('drop:'+x.i,'删除 '+x.n,'close')}</div>`).join('')||`<div class="empty">还没有${word}。</div>`}</div>`
