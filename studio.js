// Workshop notes describe real objects. A build plan or recipe never writes to a roster or stock.
const studioData=(()=>{
 const empty=()=>({manuals:[],parts:[],paints:[],recipes:[]})
 const str=(v,max=160)=>typeof v==='string'&&v.length<=max
 const named=v=>str(v)&&!!v.trim()
 const qty=n=>Number.isSafeInteger(n)&&n>=0&&n<=9999
 const url=v=>{
  if(!str(v,2048))return false
  if(!v)return true
  try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password}catch{return false}
 }
 const remaining=x=>x.qty-x.used.reduce((n,v)=>n+v.qty,0)
 const file=(v,photo)=>v==null||str(v.hash,64)&&/^[a-f0-9]{64}$/.test(v.hash)&&str(v.name,300)&&
  (['image/jpeg','image/png','image/webp'].includes(v.type)||!photo&&v.type==='application/pdf')
 function files(data){
  const out=new Map()
  for(const x of [...data?.manuals||[],...data?.recipes.flatMap(r=>r.layers)||[]]){
   if(x.file)out.set(x.file.hash,x.file.type)
  }
  return out
 }
 function valid(data){
  const ids=new Set()
  for(const key of Object.keys(empty())){
   if(!Array.isArray(data?.[key]))return false
   for(const v of data[key]){
    if(!v||!named(v.name)||!str(v.id,90)||!/^[a-z0-9-]+$/.test(v.id)||ids.has(v.id)||!str(v.note,3000))return false
    if(key!=='paints'&&!GAMES.some(g=>g.k===v.game))return false
    ids.add(v.id)
   }
  }
  const paints=new Set(data.paints.map(p=>p.id))
  return data.manuals.every(m=>str(m.sku)&&url(m.url)&&str(m.build,320)&&str(m.magnet,500)&&
   Array.isArray(m.steps)&&m.steps.every(s=>s&&str(s.label,300)&&s.label.trim()&&typeof s.done==='boolean')&&file(m.file,false))&&
   data.parts.every(p=>str(p.sku)&&str(p.code)&&str(p.place)&&qty(p.qty)&&Array.isArray(p.used)&&
    p.used.every(x=>x&&qty(x.qty)&&x.qty&&named(x.for))&&remaining(p)>=0)&&
   data.paints.every(p=>named(p.brand)&&str(p.line)&&str(p.code)&&str(p.place)&&qty(p.qty)&&
    typeof p.low==='boolean'&&typeof p.metal==='boolean'&&str(p.colour,7)&&/^#[a-fA-F0-9]{6}$/.test(p.colour))&&
   data.recipes.every(r=>url(r.url)&&str(r.unit)&&Array.isArray(r.layers)&&r.layers.length&&r.layers.every(l=>
    l&&named(l.stage)&&str(l.method,1000)&&file(l.file,true)&&Array.isArray(l.mix)&&l.mix.every(m=>
     m&&paints.has(m.paint)&&Number.isFinite(m.ratio)&&m.ratio>0&&m.ratio<=9999)))
 }
 // Compare screen colours in linear-light sRGB transformed to OKLab. Effects and opacity differ in use.
 function lab(colour){
  const [r,g,b]=colour.slice(1).match(/../g).map(t=>parseInt(t,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
  const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b)
  const m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b)
  const s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b)
  return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]
 }
 return {empty,valid,url,remaining,files,lab}
})()

const studioTabs={workshop:'制作进度',care:'借还维修',assembly:'拼装说明',parts:'零件盒',paints:'颜料库',recipes:'涂装配方'}
function studioNav(page){
 return '<nav class="st-nav st-shop" aria-label="模型工坊">'+Object.entries(studioTabs).map(([k,t])=>
  `<a href="#${k}" ${page===k?'aria-current="page"':''}>${t}</a>`).join('')+'</nav>'
}
function studioPage(root,page,game,ref,data,teams,planning,save){
 const api=studioData,library=JOURNALS.studio||{},catalog=library.paints||[]
 let current=data.studio||api.empty(),message='',filter=kitGame(game)?game:'',query='',mode='',selected='',amount=18
 let seed=''
 try{seed=decodeURIComponent(ref||'')}catch{message='链接格式无效，请重新查找。'}
 if(page==='recipes')query=seed
 if(page==='assembly'||page==='parts')selected=seed
 const el=s=>root.querySelector(s),bind=(sel,fn)=>root.querySelectorAll(sel).forEach((b,i)=>b.onclick=()=>fn(b,i))
 const gameList=(g,all='')=>(all?opt('',all,!g):'')+GAMES.map(v=>opt(v.k,v.n,v.k===g)).join('')
 const opt=(v,t,on)=>`<option value="${esc(v)}"${on?' selected':''}>${esc(t)}</option>`
 const btn=(k,t,fill=false)=>`<button type="button" class="act6${fill?' solid6':''}" data-st="${esc(k)}">${esc(t)}</button>`
 const on=(k,fn)=>{const b=el(`[data-st="${k}"]`);if(b)b.onclick=fn}
 const link=(url,title)=>url&&api.url(url)?`<a class="more" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)} ↗</a>`:''
 const input=(k,t,v='',hint='',attrs='')=>`<label>${t}<input name="${k}" value="${esc(v)}" placeholder="${esc(hint)}" maxlength="160" ${attrs}></label>`
 const notes=(v='',hint='')=>`<label>备注<textarea rows="2" name="note" maxlength="3000" placeholder="${esc(hint)}">${esc(v)}</textarea></label>`
 const count=(t,v,min=0)=>input('qty',t,v,'',`type="number" min="${min}" max="9999" step="1" required`)
 const gameField=g=>`<label>游戏<select name="game">${gameList(g||filter)}</select></label>`
 const source=v=>input('url','参考链接',v,'https://…','type="url"').replace('maxlength="160"','maxlength="2048"')
 const field=(e,k)=>e.namedItem(k).value.trim()
 const ident=v=>v.id||supplyPlan.id()
 const known=v=>api.url(v)||'请使用完整的 HTTPS 链接。'
 const has=(...x)=>query.toLowerCase().trim().split(/\s+/).every(w=>x.join(' ').toLowerCase().includes(w))
 const title=v=>[v.brand,v.line,v.code,v.name].filter(Boolean).join(' · ')
 const chip=colour=>`<span aria-hidden="true" class="st-chip" style="--ink:${colour}"></span>`
 const left=api.remaining
 const byId=(key,id)=>current[key].find(v=>v.id===id)
 const paint=id=>byId('paints',id)
 const route=(p,g,id)=>'#'+p+'/'+g+'/'+encodeURIComponent(id)
 const skuTitle=(g,id)=>boxById40(id,0,g)?.n||id
 const editBtns=(v,extra='')=>`<div class="st-row">${extra}${btn('edit-'+v.id,'编辑')}${btn('delete-'+v.id,'移除')}</div>`
 function commit(change,msg='已保存'){
  const next=structuredClone(current)
  change(next)
  const result=save(next)
  if(result!==true)return result
  current=next;message=msg
  render()
  return true
 }
 function put(key,v,msg){
  return commit(next=>{
   const i=next[key].findIndex(p=>p.id===v.id)
   if(i===-1)next[key].unshift(v)
   else next[key][i]=v
  },msg)
 }
 function remove(key,item){
  const used=key==='paints'&&current.recipes.filter(r=>r.layers.some(l=>l.mix.some(m=>m.paint===item.id)))
  if(used.length){
   message='这瓶颜料用于「'+used.map(r=>r.name).join('、')+'」。请先替换配方里的颜料，或把库存改成 0。'
   render();el('[role=status]').scrollIntoView({block:'nearest'});return
  }
  journalForm('移除工坊记录',`<p>确认移除「${esc(item.name)}」及其工坊记录？收藏、购买和军表不会改变。</p>`,'确认移除',()=>
   commit(next=>{next[key]=next[key].filter(v=>v.id!==item.id)},'已移除工坊记录'))
 }
 function editActions(key,edit){
  for(const item of current[key]){
   on('edit-'+item.id,()=>edit(item))
   on('delete-'+item.id,()=>remove(key,item))
  }
 }
 function upload(file,photo=false){
  return `<label>${photo?'参考照片':'我的说明书'} · 上限 32 MB<input type="file" name="attachment" accept="image/png,image/jpeg,image/webp${photo?'':',application/pdf'}"></label>
   ${file?`<label class="st-check"><input type="checkbox" name="clear"> 移除 ${esc(file.name)}（选新文件可替换）</label>`:''}`
 }
 async function attached(node,old,photo){
  const blob=node.querySelector('[name=attachment]').files[0]
  if(blob)return archiveFiles.storeFile(blob,photo)
  return node.querySelector('[name=clear]')?.checked?null:old||null
 }
 function attachment(file){
  return file?`<button class="act6" type="button" data-doc="${file.hash}">${file.type==='application/pdf'?'打开说明书':'查看图片'} · ${esc(file.name)}</button>`:''
 }
 root.addEventListener('click',async e=>{
  const id=e.target.closest('[data-doc]')?.dataset.doc
  if(!id)return
  const file=[...current.manuals,...current.recipes.flatMap(r=>r.layers)].find(r=>r.file?.hash===id)?.file
  const d=bench.modal('工坊附件')
  d.classList.add('st-doc')
  d.innerHTML=`<header><strong>${esc(file.name)}</strong><button class="act6">关闭</button></header><div>正在读取附件…</div>`
  d.querySelector('button').onclick=()=>d.close()
  d.showModal()
  const view=d.querySelector('div')
  try{
   const blob=await archiveFiles.attachment(id)
   if(!d.open)return
   if(blob?.type!==file.type)throw Error('附件缺失，请从完整备份中恢复。')
   const url=URL.createObjectURL(blob)
   d.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true})
   view.innerHTML=`<a class="more" href="${url}" download="${esc(file.name)}">保存到设备</a>`+(file.type==='application/pdf'?
    `<object type="application/pdf" data="${url}">浏览器无法预览，请保存到设备后打开。</object>`:`<img src="${url}" alt="${esc(file.name)}">`)
  }catch(err){view.textContent=err.message}
 })
 root.className='studio wk-hub planning'
 kitViewer40(root)
 function tools(hint,modes=[],more=''){
  return `<div class="st-tools">${page==='paints'?'':`<label>游戏<select data-filter>${gameList(filter,'全部游戏')}</select></label>`}
   <label>搜索<input type="search" value="${esc(query)}" placeholder="${hint}" data-query></label>
   ${modes.length?`<label>筛选<select data-mode>${modes.map(([k,v])=>opt(k,v,k===mode)).join('')}</select></label>`:''}${more}</div>`
 }
 function listArea(){
  return `<div data-results></div>`
 }
 function results(rows,row,empty){
  el('[data-results]').innerHTML=(rows.length?`<div class="st-grid">${rows.slice(0,amount).map(row).join('')}</div>`:`<p class="st-empty">${empty}</p>`)+
   (rows.length>amount?btn('more','再看 '+Math.min(18,rows.length-amount)+' 项 · 共 '+num(rows.length)+' 项'):'')
  on('more',()=>{amount+=18;drawRows()})
 }
 const pages={assembly,parts,paints,recipes}
 function drawRows(){pages[page](true)}
 function render(){
  root.innerHTML=`<div class="st-head g-${filter||'hh'}"><h1>${studioTabs[page]}</h1><div data-hero></div></div><div role="status">${esc(message)}</div>
   <div data-area></div>`
  pages[page](false)
  if(el('[data-query]'))el('[data-query]').oninput=e=>{query=e.target.value;amount=18;drawRows()}
  if(el('[data-filter]'))el('[data-filter]').onchange=e=>{
   filter=e.target.value;amount=18;selected='';seed=''
   history.replaceState(null,'','#'+page+(filter?'/'+filter:''))
   render()
  }
  if(el('[data-mode]'))el('[data-mode]').onchange=e=>{mode=e.target.value;amount=18;render()}
 }
 let compareTeam='',build=0,choices=[],classic=false,receipt=null
 const guides=(g,id)=>library.guides?.[g]?.[id]||[]
 const picked=(g,id)=>data.purchases.filter(p=>p.game===g&&(p.kit40?.source||p.kit40?.id)===id)
 function assembly(only){
  if(selected&&filter){
   const box=boxById40(selected,0,filter)
   el('[data-hero]').innerHTML=act('#assembly/'+filter,'‹ 返回盒装目录')
   el('[data-area]').innerHTML=box?`<div class="st-box">${kitPicture40(filter,box,box.status==='old')}<div><h2>${esc(box.n)}</h2>
    <small>${esc([kitLabel(filter),box.en,...box.codes||[box.id]].join(' · '))}</small>
    <p>${box.status==='old'?'旧版盒装 · ':''}${box.partial?'内容待清点 · ':''}${picked(filter,selected).length?'有购买记录 · ':''}${link(box.url,'核对商品')}</p>
    <div class="st-row">${btn('manual','记录步骤或说明书',true)}${act(route('parts',filter,selected),'本盒零件 · '+current.parts.filter(x=>x.game===filter&&x.sku===selected).length)}</div>
    </div></div><div data-manuals></div><div data-sources></div><div data-options></div>`:
    `<h2>${esc(selected)}</h2>${btn('manual','添加个人说明书')}<div data-manuals></div><p>这个货号未收录，仍可以记录个人拼装资料。</p>`
   manualRows(current.manuals.filter(m=>m.game===filter&&m.sku===selected))
   on('manual',()=>manualForm({game:filter,sku:selected,name:box?.n||selected,build:box?.variants?.[build-1]?.n||''}))
   if(!box)return
   const hits=guides(filter,selected)
   const search='https://buildinstructions.com/?s='+encodeURIComponent(box.en||box.n)
   const tutorials=filter==='40k'?{
    '99120110063':['https://harald85hobbyblog.blogspot.com/2011/12/magnetizing-necron-doomsdayghost-ark.html','方舟两种拼法的磁吸改造 · Harald85'],
    '99120110064':['https://themagnetbaron.com/blogs/necrons/annihilation-command-barge-magnetization-recommendations','歼灭与指挥驳船的磁吸位置 · The Magnet Baron']
   }[selected]:null
   el('[data-sources]').innerHTML=`<section class="st-card"><h3>拼装参考</h3>
    ${hits.length?'<p>Build Instructions · 同名候选。请对照板件、包装年份和零件编号确认版本。</p>':'<p>暂未找到同名说明书，可以用英文名检索，或保存自己的说明书。</p>'}
    ${hits.map((s,i)=>`<div class="st-row">${link('https://buildinstructions.com/'+s+'-instructions-free-download/',s.replaceAll('-',' '))} ${btn('pin-'+i,'核对后保存')}</div>`).join('')}
    <div class="st-row">${link(search,'检索更多说明书')}${tutorials?link(...tutorials):''}</div></section>`
   hits.forEach((s,i)=>on('pin-'+i,()=>manualForm({game:filter,sku:selected,name:box.n,url:'https://buildinstructions.com/'+s+'-instructions-free-download/'})))
   const lists=teams.filter(t=>t.game===filter&&t.field)
   const purchases=picked(filter,selected).filter(p=>p.kit40.id===selected&&validKit40(p))
   function details(){
    const team=lists.find(t=>supplyPlan.teamKey(t)===compareTeam)
    const catalog=kitCatalogs.get(filter)
    let inv,warning=''
    if(team)try{inv=supplyPlan.inventory(team)}catch(e){warning=e.message}
    const old=team?team.editionNo===10:classic
    const edition=filter==='40k'&&old?'40k-10':filter
    const lookup=new Map(Object.entries(catalog.aliases||{}).map(([a,b])=>[b,a]))
    const variant=receipt?receiptBox40(receipt):boxById40(selected,build,filter)||box
    const buildName=build?box.variants[build-1].n:box.baseLabel||'默认拼法'
    const weapon=(s,k,i)=>receipt?.kit40.choices[i]===k&&receipt.kit40.weapons?.[i]||k===s.units[0]&&s.weapon
    const card=(s,k,i)=>{
     const original=catalog.cards[k],code=edition==='40k-10'?lookup.get(k)||k:k
     const info=edition==='40k-10'?catalog.cards10?.[code]:original
     const group=inv?.groups.find(v=>v.key===inv.key(k))
     const arms=library.arms?.[edition]?.[code]||[]
     const cfg=info?.sizes?.find(v=>v[0]===s.fitted)||info?.sizes?.[0]
     const url=info&&!info.kind?supplyPlan.unitURL({game:filter,editionNo:edition==='40k-10'?10:null},{k:code,id:info.id}):''
     const fixed=[s.fitted,info?.mounts?.[s.mount]?.[0],info?.armaments?.[s.armament]?.[0],
      weapon(s,k,i)&&info?.loadouts?.find(w=>w[0]===weapon(s,k,i))?.[1]].filter(Boolean)
     const label=(info?.n||original.n)+' × '+(s.pieces||s.models)
     const photo=original.photo
     return `<article class="st-choice ${choices[i]===k?'is-picked':''}">
      ${photo?kitThumbnail40(photo,label,'模型参考',info?.en||original.en):''}<div>
      ${s.units.length>1?`<label class="st-check"><input type="radio" name="slot-${i}" data-slot="${i}" value="${esc(k)}" ${choices[i]===k?'checked':''}><b>${esc(label)}</b></label>`:`<b>${esc(label)}</b>`}
      <small>${esc(!info?'本版无对应卡':info.stockLabel||s.physical||info.kind&&kind40[info.kind]||info.f||'')}
      ${cfg&&filter!=='kt'?' · '+num(cfg[1])+' 个模型起 '+num(cfg[2])+' 分':''}</small>
      ${fixed.length?`<p>本盒配置 · ${esc(fixed.join('、'))}</p>`:''}
      ${arms.length?`<details><summary>${filter==='hh'?'基础装备':'卡面武器'} · ${arms.length}</summary>${esc(arms.join('、'))}</details>`:''}
      ${group?`<p class="st-demand">军表需要 ${group.need} · 已有 ${group.all} · 待上桌 ${group.unready}</p><small>${esc(group.configs.map(v=>v.gear).filter(Boolean).join(' / '))}</small>`:inv?'<small>所选军表未使用</small>':''}
      ${url?`<a class="more" href="${esc(url)}">查看单位与换装 ›</a>`:''}</div></article>`
    }
    variant.slots.forEach((s,i)=>{if(!s.units.includes(choices[i]))choices[i]=s.units[0]})
    const compare=inv&&supplyPlan.compare(inv,supplyPlan.contents(inv,variant,choices))
    const want=box.variants?.length||variant.slots.some(s=>s.units.length>1)
    el('[data-options]').innerHTML=`<h2>拼装方案</h2><div class="st-tools">
     ${purchases.length?`<label>购入时的拼法<select data-receipt>${opt('','自由试选',!receipt)}${purchases.map((p,i)=>opt(i,[p.date||'日期未记','第 '+(i+1)+' 笔',p.qty+' 盒',p.kit40.build?box.variants[p.kit40.build-1].n:''].filter(Boolean).join(' · '),p===receipt)).join('')}</select></label>`:''}
     ${box.variants?.length?`<label>整盒互斥方案<select data-build>${[box,...box.variants].map((v,i)=>opt(i,i?v.n:box.baseLabel||'默认拼法',i===build)).join('')}</select></label>`:''}
     <label>对照军表<select data-team>${opt('','不对照',!team)}${lists.map(t=>opt(supplyPlan.teamKey(t),[t.name,t.editionNo&&t.editionNo+' 版',t.points].filter(Boolean).join(' · '),t===team)).join('')}</select></label>
     ${filter==='40k'&&catalog.cards10&&!team?`<label>卡面版本<select data-edition>${opt(11,'第 11 版',!classic)}${opt(10,'第 10 版',classic)}</select></label>`:''}</div>
     ${warning?`<p class="warn6">${esc(warning)}</p>`:''}
     ${compare?`<p class="st-demand">按一盒所选拼法，可补目前缺口 ${compare.cover} 个模型。已购买入库的模型已计入库存。</p>`:''}
     <p>${receipt?'按这笔购买的单盒配置展示。':''}${want?'不同整盒方案或同一组内的选项互斥。':''}分数按卡面基础编制展示，武器列表包含可选装备。试选不会更改入库记录。</p>
     <div class="st-grid">${variant.slots.map((s,i)=>`<section class="st-card">${s.units.length>1?`<h3>第 ${i+1} 组 · ${s.units.length} 选 1</h3>`:''}${s.units.map(k=>card(s,k,i)).join('')}</section>`).join('')}</div>
     <div class="st-row">${btn('keep-build','把这份拼法记入说明',true)}${act(route('parts',filter,selected),'清点剩余零件')}</div>`
    if(el('[data-receipt]'))el('[data-receipt]').onchange=e=>{
     receipt=purchases[e.target.value]||null
     build=receipt?.kit40.build||0;choices=receipt?.kit40.choices.slice()||[];details()
    }
    if(el('[data-build]'))el('[data-build]').onchange=e=>{receipt=null;build=+e.target.value;choices=[];details()}
    if(el('[data-edition]'))el('[data-edition]').onchange=e=>{classic=e.target.value==='10';details()}
    el('[data-team]').onchange=e=>{compareTeam=e.target.value;details()}
    root.querySelectorAll('[data-slot]').forEach(r=>r.onchange=()=>{receipt=null;choices[+r.dataset.slot]=r.value;details()})
    on('keep-build',()=>manualForm({game:filter,sku:selected,name:box.n,build:[buildName,team?.name].filter(Boolean).join(' · '),
     steps:variant.slots.map((s,i)=>{
      const k=choices[i],card=catalog.cards[k],loadout=card.loadouts?.find(w=>w[0]===weapon(s,k,i))
      return {label:card.n+' × '+(s.pieces||s.models)+(loadout?' · '+loadout[1]:''),done:false}
     })}))
   }
   details()
   return
  }
  if(!only){
   el('[data-hero]').innerHTML=btn('manual','添加个人说明书',true)
   el('[data-area]').innerHTML=tools('中英文名称、货号或条码',[['','所有盒装'],['have','已购盒装'],['guide','有同名指南'],['multi','有不同拼法'],['mine','个人说明书']])+'<div data-manuals></div><div data-quantity></div>'+listArea()
   on('manual',()=>manualForm({}))
  }
  manualRows(current.manuals.filter(x=>(!filter||x.game===filter)&&has(x.name,x.sku,x.build,x.magnet,x.note)))
  const rows=[]
  for(const [g,db] of kitCatalogs)if(!filter||g===filter)for(const b of db.boxes){
   if(mode==='mine'||mode==='guide'&&!guides(g,b.id).length||mode==='multi'&&!b.variants?.length&&!b.slots.some(s=>s.units.length>1))continue
   if(!has(b.n,b.en,b.id,...b.codes||[]))continue
   const bought=picked(g,b.id).length
   if(mode!=='have'||bought)rows.push({b,g,bought})
  }
  rows.sort((a,b)=>b.bought-a.bought)
  el('[data-quantity]').textContent=mode==='mine'?'':num(rows.length)+' 款盒装 · 按包装年份或条码核对版本'
  results(rows,({b,g,bought})=>`<article class="st-card st-box">${kitPicture40(g,b,b.status==='old')}<a href="${route('assembly',g,b.id)}">
   <small>${esc(kitLabel(g))}${bought?' · 已购':''}${b.status==='old'?' · 旧版':''}</small><h3>${esc(b.n)}</h3><small>${esc(b.en)} · ${esc(b.id)}</small>
   <b>${guides(g,b.id).length?'同名指南 · ':''}${b.variants?.length||b.slots.some(s=>s.units.length>1)?'对照拼法':'查看清单'} ›</b></a></article>`,mode==='mine'?'可添加自己的 PDF、图片、参考链接和步骤。':'没找到盒装。可以直接添加个人说明书。')
 }
 function manualRows(items){
  el('[data-manuals]').innerHTML=items.map(m=>`<article class="st-card"><small>个人资料 · ${esc(kitLabel(m.game))} ${m.sku?act(route('assembly',m.game,m.sku),m.sku):''}</small>
   <h3>${esc(m.name)}</h3><div class="st-row">${attachment(m.file)}${link(m.url,'查看参考原文')}</div>
   ${m.build?`<p>拼法 · ${esc(m.build)}</p>`:''}${m.magnet?`<p>磁吸与互斥 · ${esc(m.magnet)}</p>`:''}
   ${m.steps.length?`<p>已完成 ${m.steps.filter(s=>s.done).length} / ${m.steps.length} 步</p>`:''}
   ${m.steps.map((s,i)=>`<label class="st-check"><input type="checkbox" data-step="${m.id}" value="${i}" ${s.done?'checked':''}><span>${esc(s.label)}</span></label>`).join('')}
   <p class="st-pre">${esc(m.note)}</p>${editBtns(m,act(route('parts',m.game,m.sku),'清点零件'))}</article>`).join('')
  editActions('manuals',manualForm)
  root.querySelectorAll('[data-step]').forEach(check=>check.onchange=()=>{
   const updated=commit(d=>{d.manuals.find(m=>m.id===check.dataset.step).steps[+check.value].done=check.checked},'已更新拼装步骤')
   if(updated!==true)check.checked=!check.checked
   else el(`[data-step="${check.dataset.step}"][value="${check.value}"]`)?.focus({preventScroll:true})
  })
 }
 function manualForm(m){
  const body=`${input('label','说明书名称',m.name,'盒装或改造项目','required')}
   <div class="wk-pair">${gameField(m.game)}${input('sku','来源货号',m.sku,'选填')}</div>
   ${source(m.url)}${upload(m.file)}${input('build','选定拼法',m.build).replace('160','320')}
   <label>我的步骤 · 每行一步，注明页码与板件编号<textarea rows="5" name="steps" placeholder="例：第 3 页 · 对照 A12、A13 的方向">${esc((m.steps||[]).map(s=>s.label).join('\n'))}</textarea></label>
   <label>磁吸部位与互斥零件<textarea name="magnet" maxlength="500" rows="2">${esc(m.magnet||'')}</textarea></label>
   ${notes(m.note,'记录版本、板件差异或教程出处')}`
  const d=journalForm(m.id?'编辑说明书':'保存拼装说明',body,'保存说明',async e=>{
   const get=k=>field(e,k),url=get('url')
   if(!get('label'))return '请填写名称。'
   if(!api.url(url))return known(url)
   const old=[...m.steps||[]]
   const steps=get('steps').split('\n').map(x=>x.trim()).filter(Boolean).map(label=>{
    const i=old.findIndex(s=>s.label===label)
    return i<0?{label,done:false}:old.splice(i,1)[0]
   })
   if(steps.some(s=>s.label.length>300))return '每行步骤限 300 字。'
   const file=await attached(d,m.file,false)
   if(!d.open)return
   if(!file&&!steps.length&&!url&&!get('note')&&!get('build')&&!get('magnet'))return '请添加说明书、链接、步骤或笔记。'
   return put('manuals',{id:ident(m),name:get('label'),sku:get('sku'),game:get('game'),url,steps,file,
    build:get('build'),magnet:get('magnet'),note:get('note')},'拼装说明已保存')
  })
 }
 function partForm(p){
  const spent=p.used?p.qty-left(p):0
  const body=`${input('label','零件名称',p.name,'例如左侧武器臂','required')}
   <div class="wk-pair">${gameField(p.game)}${input('sku','来源货号',p.sku,'可填盒装货号')}</div>
   <div class="wk-pair">${input('code','板件 / 编号',p.code,'例如 B12')}${count('总数 · 含已用 '+spent+' 件',p.qty??1,spent)}</div>
   ${input('place','存放位置',p.place,'零件盒与格位')}${notes(p.note,'适配型号、替换关系、来源或损坏情况')}`
  journalForm(p.id?'编辑零件':'登记零件',body,'保存零件',e=>{
   const get=k=>field(e,k)
   if(!get('label'))return '请填写零件名称。'
   return put('parts',{id:ident(p),name:get('label'),game:get('game'),sku:get('sku'),code:get('code'),qty:+e.qty.value,
    place:get('place'),note:get('note'),used:p.used||[]},'已登记零件')
  })
 }
 function parts(only){
  if(!only){
   el('[data-hero]').innerHTML=`${btn('new-part','登记零件',true)} ${selected?act('#parts','查看全部零件'):''}`
   const stock=[]
   for(const g of GAMES){
    if(filter&&filter!==g.k)continue
    try{
     for(const [i,r] of (read(g.own)||[]).entries()){
      if(r.s!=='part'||!r.loose)continue
      const kit=data.purchases.find(x=>x.game===g.k&&x.id===r.lot40)?.kit40
      const sku=kit?.source||kit?.id
      if(selected&&selected!==sku)continue
      const item=kitCatalogs.get(g.k)?.cards[g.k==='hh'?r.id:r.u]
      if(item)stock.push(act(g.href+'#owned/'+i,item.n+' × '+r.n+' · '+kitLabel(g.k)))
     }
    }catch{stock.push('请打开'+esc(g.n)+'核对收藏记录。')}
   }
   el('[data-area]').innerHTML=`${selected?act(route('assembly',filter,selected),'来源 · '+skuTitle(filter,selected)):''}
    ${stock.length?`<details class="st-card"><summary>收藏内的整包配件 · ${stock.length} 项</summary><p>以下是原入库记录，拆分后在零件盒另行清点，不重复计入散件。</p><div class="st-row">${stock.join('')}</div></details>`:''}
    ${tools('名称、板件号、位置或盒装',[['','全部零件'],['stock','还有余量'],['empty','已经用完']])}
    <div data-quantity></div>${listArea()}`
   on('new-part',()=>partForm({sku:selected,game:filter}))
  }
  const rows=current.parts.filter(p=>(!filter||filter===p.game)&&(!selected||selected===p.sku)&&(!mode||(mode==='stock')===(left(p)>0))&&
   has(p.name,p.code,p.place,p.note,p.sku,skuTitle(p.game,p.sku),...p.used.map(u=>u.for)))
  el('[data-quantity]').textContent=`${rows.length} 种散件 · 余 ${num(rows.reduce((a,p)=>a+left(p),0))} 件。零件不计入模型和军表。`
  results(rows,p=>`<article class="st-card"><small>${esc([kitLabel(p.game),p.code,p.place].filter(Boolean).join(' · '))}</small>
   <h3>${esc(p.name)}　<b>余 ${left(p)} / ${p.qty}</b></h3>${p.sku?act(route('assembly',p.game,p.sku),skuTitle(p.game,p.sku)):''}
   <p class="st-pre">${esc(p.note)}</p>
   ${p.used.map((u,i)=>`<div class="st-row"><small>已用 ${u.qty} · ${esc(u.for)}</small>${btn('back-'+p.id+'-'+i,'退回')}</div>`).join('')}
   ${editBtns(p,left(p)?btn('use-'+p.id,'领用',true):'')}</article>`,'没有符合条件的零件。把拆下来的零件与收纳位置记在这里。')
  editActions('parts',partForm)
  for(const p of rows.slice(0,amount)){
   p.used.forEach((u,i)=>on('back-'+p.id+'-'+i,()=>put('parts',{...p,used:p.used.filter((v,j)=>i!==j)},'已退回 '+u.qty+' 件')))
   on('use-'+p.id,()=>journalForm('领用 · '+p.name,count('数量 · 剩余 '+left(p),1,1).replace('max="9999"','max="'+left(p)+'"')+
    input('dest','装到哪里',undefined,'模型名称或项目','required'),'确认领用',e=>{
     const dest=field(e,'dest')
     if(!dest)return '请注明用途。'
     return put('parts',{...p,used:[...p.used,{qty:+e.qty.value,for:dest}]},'已记录去向')
    }))
  }
 }
 const paintCard=([brand,line,name,code,colour,retired,metal],i)=>({brand,line,name,code,colour,retired,metal,index:i})
 const matches=(p,v)=>[p.brand,p.line,p.name,p.code].every((s,i)=>s.trim().toLowerCase()===[v.brand,v.line,v.name,v.code][i].trim().toLowerCase())
 const paintName=p=>`<div class="st-swatch">${chip(p.colour)}<div><small>${esc([p.brand,p.line,p.code].filter(Boolean).join(' · '))}</small><h3>${esc(p.name)}</h3>
  <small>${esc(p.colour.toUpperCase())}${p.metal?' · 金属色':''}${p.retired?' · 色卡标为停产':''}</small></div></div>`
 const status=p=>!p.qty?'缺货':p.low?'余量低':p.qty+' 瓶'
 function paintForm(p,after){
  const body=`<div class="wk-pair">${input('brand','品牌',p.brand||'Citadel','','list="st-brands" required')}${input('line','系列',p.line,'例如 Base')}</div>
   <datalist id="st-brands">${['Citadel','Vallejo','AK Interactive','Army Painter'].map(n=>opt(n,n)).join('')}</datalist>
   <div class="wk-pair">${input('label','颜色名',p.name,'颜料名称','required')}${input('code','色号',p.code)}</div>
   <div class="wk-pair">${input('colour','参考色',p.colour||'#a46742','','type="color"')}${count('瓶数 · 缺货填 0',p.qty??1)}</div>
   <div class="st-row"><label class="st-check"><input name="metal" type="checkbox" ${p.metal?'checked':''}> 金属色</label>
   <label class="st-check"><input name="low" type="checkbox" ${p.low?'checked':''}> 余量低，提醒补货</label></div>
   ${input('place','存放位置',p.place)}${notes(p.note,'开瓶日期、稀释或使用习惯')}`
  journalForm(p.id?'编辑颜料':'登记颜料',body,'保存颜料',e=>{
   const get=k=>field(e,k)
   if(!get('brand')||!get('label'))return '请填写品牌和颜色名。'
   const v={id:ident(p),name:get('label'),brand:get('brand'),line:get('line'),code:get('code'),place:get('place'),colour:get('colour'),
    low:e.low.checked,metal:e.metal.checked,qty:+e.qty.value,note:get('note')}
   if(current.paints.some(x=>x.id!==v.id&&matches(x,v)))return '库中已有同款颜料，请直接编辑瓶数。'
   const result=put('paints',v,'已登记 '+v.name+' · '+status(v))
   if(result===true&&after)after(v)
   return result
  })
 }
 function wish(p,g){
  const name=title(p).slice(0,140)
  const existing=data.planning?.wishes.find(w=>w.name===name&&!w.kit40&&supplyPlan.done(w,data.purchases)<w.qty)
  planning.wish(existing||{name,game:g||filter||GAMES[0].k,note:'颜料补货 · '+status(p)},()=>{
   message='已更新愿望单，购买后请在颜料库更新瓶数。';render()
  })
 }
 function near(p){
  const d=bench.modal('近似颜色'),base=api.lab(p.colour)
  d.classList.add('st-sheet')
  d.innerHTML=`<header><h2>近似颜色</h2><button class="act6">关闭</button></header><section>${paintName(p)}
   <p>按屏幕色值的 OKLab 距离排序，只比较同类金属或非金属色。透明度、干燥效果和底色会影响实物。</p>
   <label>查找范围<select>${opt('mine','现有库存')}${catalog.length?opt('all','全部色卡'):''}</select></label><div data-near></div></section>`
  d.querySelector('button').onclick=()=>d.close()
  const sel=d.querySelector('select'),list=d.querySelector('[data-near]')
  sel.onchange=()=>{
   const options=sel.value==='all'?catalog.map(paintCard):current.paints.filter(x=>x.qty)
   const sorted=options.filter(x=>x.metal===p.metal&&!matches(x,p)).map(x=>[x,Math.hypot(...api.lab(x.colour).map((c,i)=>c-base[i]))]).sort((a,b)=>a[1]-b[1]).slice(0,8)
   list.innerHTML=sorted.map(([x])=>`<div class="st-row">${paintName(x)}${x.id?esc(status(x)):btn('add','登记')}</div>`).join('')||'<p>没有其他同类颜色。</p>'
   list.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{const x=sorted[i][0];paintForm(current.paints.find(v=>matches(v,x))||x,()=>d.close())})
  }
  sel.onchange();d.showModal()
 }
 let brand=''
 function paints(only){
  const owned=current.paints,libraryMode=mode==='catalog',missing=owned.filter(v=>!v.qty||v.low)
  if(!only){
   const brands=[...new Set([...catalog.map(x=>x[0]),...owned.map(x=>x.brand)])]
   el('[data-hero]').innerHTML=`${btn('add','登记颜料',true)}${catalog.length?btn('catalog',libraryMode?'返回库存':'按色卡查找'):''}${act('#recipes','涂装配方')}`
   el('[data-area]').innerHTML=`<div class="st-row">${num(owned.length)} 种 · ${num(owned.reduce((n,p)=>n+p.qty,0))} 瓶 · 五个游戏共用 ${btn('short','待补 '+missing.length+' 种')} ${act('#planning/wishes','愿望单')}</div>
    ${tools('颜色名称、色号、系列或位置',[['','我的颜料'],['short','待补货'],['stock','有库存'],...catalog.length?[['catalog','全部色卡']]:[]],
     `<label>品牌<select data-brand>${opt('','全部品牌')}${brands.map(n=>opt(n,n,n===brand)).join('')}</select></label>`)}
    <div data-quantity></div>${listArea()}
    <p>${link('https://paint.warhammer.com/','Warhammer Colour 官方教程')}</p>
    ${catalog.length?`<details><summary>参考色卡 · ${num(catalog.length)} 色 · 数据与许可</summary><p>屏幕近似色仅供检索。${link('https://github.com/s10-steve/paintdex/tree/'+library.revision+'/data/paints','Paintdex')}</p><p class="st-pre">${esc(library.license)}</p></details>`:''}`
   on('add',()=>paintForm({}))
   on('catalog',()=>{mode=libraryMode?'':'catalog';query='';brand='';amount=18;render()})
   on('short',()=>{mode='short';query='';brand='';amount=18;render()})
   el('[data-brand]').onchange=e=>{brand=e.target.value;amount=18;drawRows()}
  }
  const rows=(libraryMode?catalog.map(paintCard):mode==='short'?missing:owned).filter(p=>
   (mode!=='stock'||p.qty)&&(!brand||p.brand===brand)&&has(title(p),p.place,p.colour,p.note))
  el('[data-quantity]').textContent=(libraryMode?'参考色卡 · ':'颜料库 · ')+num(rows.length)+' 种'
  results(rows,(p,i)=>{
   const item=p.id?p:owned.find(x=>matches(x,p))
   return `<article class="st-card">${paintName(p)}<p>${item?esc([status(item),item.place].filter(Boolean).join(' · ')):'未登记'}</p>
    ${p.note?`<p class="st-pre">${esc(p.note)}</p>`:''}
    <div class="st-row">${btn('swatch-'+i,item?'编辑库存':'登记',!item)} ${btn('near-'+i,'近似色')}
     ${item&&(!item.qty||item.low)?btn('want-'+i,'加入愿望单'):''}${p.id?btn('delete-'+item.id,'移除'):''}</div></article>`
  },catalog.length?'没有符合条件的颜料。可从参考色卡登记，或自行填写其他品牌。':'还没有颜料。可以先填写常用颜色。')
  rows.slice(0,amount).forEach((p,i)=>{
   const item=p.id?p:owned.find(x=>matches(x,p))
   on('swatch-'+i,()=>paintForm(item||p))
   on('near-'+i,()=>near(p))
   on('want-'+i,()=>wish(item))
   if(p.id)on('delete-'+p.id,()=>remove('paints',p))
  })
 }
 const stages=['底漆','主色','渍洗','提亮','边缘高光','金属','镜片','战损','地台']
 function recipeForm(r){
  const body=`${input('label','配方名',r.name,'例如第三连蓝甲','required')}
   <div class="wk-pair">${gameField(r.game)}${input('unit','军团、模型或部位',r.unit,'可选收藏中的模型','list="st-units"')}</div>
   <datalist id="st-units"></datalist>${source(r.url)}
   <datalist id="st-stages">${stages.map(n=>opt(n,n)).join('')}</datalist>
   <div class="st-row"><h3>步骤与用量</h3>${btn('new-colour','登记新颜料')}</div>
   <small>比例按份记录，允许小数。步骤可以只写操作方法，跳过用色。</small>
   <div data-layers></div><div class="st-row">${btn('add-layer','添加步骤')}${btn('template','补齐常用步骤')}</div>
   ${notes(r.note,'试色结果、干燥时长或返工建议')}`
  const d=journalForm(r.id?'编辑配方':'新建配方',body,'保存配方',async e=>{
   const get=k=>field(e,k),url=get('url')
   if(!get('label'))return '请填写配方名。'
   if(!api.url(url))return known(url)
   const layers=[]
   for(const step of [...group.children]){
    const stage=step.querySelector('[name=stage]').value.trim(),method=step.querySelector('textarea').value.trim()
    if(!stage)return '请填写步骤名。'
    const mix=[...step.querySelectorAll('[data-portion]')].map(x=>({paint:x.querySelector('select').value,ratio:+x.querySelector('input').value}))
    if(mix.some(x=>!paint(x.paint)))return '请为每种用色选择已登记的颜料。'
    if(new Set(mix.map(x=>x.paint)).size!==mix.length)return '同一步骤请把相同颜料的份数合在一起。'
    const file=await attached(step,step.previousFile,true)
    if(!d.open)return
    if(!mix.length&&!method&&!file)return '请给「'+stage+'」添加用色、操作方法或照片，或移除这一步。'
    layers.push({stage,mix,method,file})
   }
   if(!layers.length)return '请至少保留一个步骤。'
   const v={id:ident(r),name:get('label'),game:get('game'),unit:get('unit'),url,layers,note:get('note')}
   const result=put('recipes',v,'配方已保存')
   if(result===true){query='';mode='';filter=v.game;render()}
   return result
  })
  d.classList.add('st-sheet')
  const group=d.querySelector('[data-layers]'),button=(k,fn)=>d.querySelector(`[data-st="${k}"]`).onclick=fn
  const gameBox=d.querySelector('[name=game]')
  gameBox.onchange=()=>{
   const recordsList=records(kitGame(gameBox.value))
   const names=new Set([...(recordsList.own?.items||[]).map(x=>x.name),...teams.filter(t=>t.game===gameBox.value).map(t=>t.fac)].filter(Boolean))
   d.querySelector('#st-units').innerHTML=[...names].map(n=>opt(n,n)).join('')
  }
  gameBox.onchange()
  const options=id=>opt('','选颜料',!id)+current.paints.map(p=>opt(p.id,title(p)+' · '+status(p),id===p.id)).join('')
  button('new-colour',()=>paintForm({},p=>{
   group.querySelectorAll('select').forEach(s=>{s.innerHTML=options(s.value||p.id);s.onchange()})
   if(!group.children.length)addLayer()
   if(!group.querySelector('select'))portion(group.lastElementChild,{paint:p.id,ratio:1})
  }))
  function portion(node,x={}){
   const row=document.createElement('div')
   row.dataset.portion=''
   row.innerHTML=`<span></span><label>颜料<select required>${options(x.paint)}</select></label>
    <label>份数<input type="number" min=".01" step=".01" max="9999" value="${x.ratio||1}" required></label>
    <button type="button" class="act6" aria-label="移除用色">×</button>`
   const sel=row.querySelector('select')
   sel.onchange=()=>{row.firstChild.innerHTML=sel.value?chip(paint(sel.value).colour):''}
   sel.onchange()
   row.querySelector('button').onclick=()=>row.remove()
   node.querySelector('[data-mixture]').append(row)
  }
  function addLayer(l={}){
   const node=document.createElement('fieldset')
   node.previousFile=l.file
   node.innerHTML=`<legend></legend><div class="st-row">${input('stage','步骤名',l.stage||stages[group.children.length]||'','','list="st-stages" required')}
    ${btn('up','上移')}${btn('drop','移除步骤')}</div><div data-mixture></div>${btn('add-mix','添加用色')}
    <label>操作方法<textarea rows="2" maxlength="1000">${esc(l.method||'')}</textarea></label>${upload(l.file,true)}`
   group.append(node)
   for(const x of l.mix||[])portion(node,x)
   node.querySelector('[data-st=up]').onclick=()=>{if(node.previousElementSibling)group.insertBefore(node,node.previousElementSibling)}
   node.querySelector('[data-st=drop]').onclick=()=>node.remove()
   node.querySelector('[data-st=add-mix]').onclick=()=>portion(node)
   return node
  }
  button('add-layer',()=>addLayer().querySelector('input').focus())
  button('template',()=>{
   const used=new Set([...group.querySelectorAll('[name=stage]')].map(s=>s.value))
   for(const stage of stages)if(!used.has(stage))addLayer({stage})
  })
  for(const l of r.layers||[{}])addLayer(l)
 }
 function recipes(only){
  if(!only){
   el('[data-hero]').innerHTML=btn('new-recipe','新建配方',true)+act('#paints','管理颜料')
   el('[data-area]').innerHTML=tools('配方名、模型、颜料或步骤',[['','全部配方'],['ready','颜料齐全'],['short','缺少或余量低']])+listArea()
   on('new-recipe',()=>recipeForm({game:filter,unit:seed}))
  }
  const rows=current.recipes.flatMap(r=>{
   if(filter&&filter!==r.game)return []
   const colors=[...new Set(r.layers.flatMap(l=>l.mix.map(x=>paint(x.paint))))]
   const missing=colors.filter(x=>!x.qty||x.low)
   if(mode==='short'&&!missing.length||mode==='ready'&&(missing.length||!colors.length))return []
   if(!has(r.name,r.unit,r.note,...colors.map(title),...r.layers.flatMap(l=>[l.stage,l.method])))return []
   return [{r,colors,missing}]
  })
  results(rows,({r,colors,missing})=>`<article class="st-card st-recipe"><small>${esc(kitLabel(r.game))} · ${esc(r.unit||'通用')}</small>
   <h3>${esc(r.name)}</h3><div class="st-row">${colors.map(p=>chip(p.colour)).join('')}<b>${!colors.length?'未指定颜料':missing.length?'待补 '+missing.length+' 种':'颜料齐全'}</b></div>
   ${missing.map(p=>`<div class="st-row"><span>${esc(p.name+' · '+status(p))}</span>${btn('wish-'+r.id+'-'+p.id,'加入愿望单')}</div>`).join('')}
   <ol>${r.layers.map(l=>`<li><b>${esc(l.stage)}</b>${l.mix.map(m=>{
    const p=paint(m.paint)
    return `<div class="st-row">${chip(p.colour)}<span>${esc(title(p))} · ${num(m.ratio)} 份</span></div>`
   }).join('')}<p class="st-pre">${esc(l.method)}</p>${attachment(l.file)}</li>`).join('')}</ol>
   <p class="st-pre">${esc(r.note)}</p>${link(r.url,'参考教程')}${editBtns(r,btn('copy-'+r.id,'复制配方'))}</article>`,
   '没有匹配的配方。新建后可以逐步记录用色、比例、操作方法和照片。')
  editActions('recipes',recipeForm)
  for(const {r,missing} of rows.slice(0,amount)){
   on('copy-'+r.id,()=>recipeForm({...r,id:null,name:(r.name+' · 副本').slice(0,160)}))
   for(const p of missing)on('wish-'+r.id+'-'+p.id,()=>wish(p,r.game))
  }
 }
 render()
}
