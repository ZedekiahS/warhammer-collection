// Generic reader for the other game systems. G is injected by build_codex.py; see README for its shape.
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))
const paths={
 home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',star:'M12 2.8l2.8 5.7 6.4 1-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-1z',
 clock:'M3 10a9 9 0 1 1 1 7M3 4v6h5M12 7v5l3.4 2.2',book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
 units:'M4 4l8-2 8 2v7c0 5.5-4 8.5-8 11-4-2.5-8-5.5-8-11ZM8 7l4-1 4 1m-4-1v10m-3-3 3 3 3-3',weapon:'M4 3l4 1 11 13-2 2L4 7zm10.8 17.3 6-6M18 18l3.4 3.4',
 info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5M12 8v.1',sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
 moon:'M21 14.2A9 9 0 0 1 9.8 3 9.1 9.1 0 1 0 21 14.2Z',search:'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM16 16l5 5',menu:'M3 5h18M3 12h18M3 19h18',
 next:'M9 5l7 7-7 7',back:'M15 5l-7 7 7 7',external:'M11 5H4v15h15v-7M13 3h8v8m0-8-11 11',flag:'M5 22V3m0 1c6-5 8 5 15 0v11c-7 5-9-5-15 0'
}
const icon=(n,w=20)=>`<svg aria-hidden="true" width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[n]}"/></svg>`
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[\s’'‘"“”·・\-–—,，.。:：!！()（）「」]/g,'')
const facs=new Map(G.fac.map(f=>[f.id,f])),units=new Map([...G.units,...G.army?.patrolUnits||[]].map(u=>[u.k,u]))
const store='codex.'+G.id+(G.editionNo===10?'.10':'')+'.v1'
let prefs={stars:[],history:[],light:false}
try{prefs={...prefs,...JSON.parse(localStorage.getItem(store)||'{}')}}catch{}
function persist(){try{localStorage.setItem(store,JSON.stringify(prefs))}catch{notice('本地存储不可用，星标只在当前页面有效')}}
function notice(t){$('notice').textContent=t;$('notice').classList.add('show');clearTimeout(notice.t);notice.t=setTimeout(()=>$('notice').classList.remove('show'),2600)}
modelsView.start('codex.'+G.id+'.models',u=>G.stockAliases?.[u.k]||u.k,notice)
// Weapon index: one entry per name, with every distinct profile and the units that carry it.
const weapons=new Map()
for(const u of units.values())for(const t of u.wp||[])for(const r of t.r){
 const key=r[1]||r[0]
 if(!weapons.has(key))weapons.set(key,{n:r[0],en:r[1],p:new Map(),u:new Set()})
 const w=weapons.get(key);w.p.set(t.h+JSON.stringify(r.slice(2)),{h:t.h,c:t.c,r});w.u.add(u.k)
}
const wlist=[...weapons.values()],wid=new Map([...weapons.keys()].map((k,i)=>[k,i]))
const leaders=new Map()
for(const u of G.units)for(const k of u.lead||[])leaders.set(k,[...(leaders.get(k)||[]),u.k])
const index=[
 ...[...units.values()].map(u=>({h:'u/'+u.k,t:u.n,e:u.en,s:facs.get(u.f).n+' · '+u.r,k:'单位'})),
 ...G.fac.flatMap(f=>[{h:'f/'+f.id,t:f.n,e:f.en,s:G.facWord||'派系',k:'派系'},...(f.sec||[]).flatMap((s,i)=>s.items.map((x,j)=>({h:`f/${f.id}/rules/${i}-${j}`,t:x[0],e:x[1],s:f.n+' · '+s.h,k:'规则'}))),
  ...(f.dets||[]).flatMap((d,n)=>[{h:`f/${f.id}/det/${n}`,t:d.n,e:d.en,s:f.n+' · '+G.detWord,k:'规则'},...d.sec.flatMap((s,i)=>s.items.map((x,j)=>({h:`f/${f.id}/det/${n}/${i}-${j}`,t:x[0],e:x[1],s:f.n+' · '+d.n+' · '+s.h,k:'规则'})))])]),
 ...G.rules.map((r,i)=>({h:'r/'+i,t:r.n,e:r.en,s:r.c,k:'规则'})),
 ...wlist.map((w,i)=>({h:'w/'+i,t:w.n,e:w.en,s:w.u.size+' 个单位使用',k:'武器'}))
].map(x=>({...x,q:norm(x.t)+'|'+norm(x.e)}))
paths.lab='M3 12h5m8 0h5M12 3v5m0 8v5M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M11 12h2'
paths.delta='M5 5h14l-3-3m3 17H5l3 3M7 15l3-5 3 3 4-5'
const nav=[['home','home',(G.facWord||'派系')+'总览'],...(G.army?[['owned','box','我的收藏'],['lists','flag',G.army.sizes?'我的军表':'我的名单']]:[]),['tactics','lab','战术实验室'],...G.army?[['impact','delta','版本变化']]:[],['stars','star','我的星标'],['history','clock','最近查看'],['all','units','全部单位'],['weapons','weapon','武器库'],['rules','book','核心规则']].filter(([k])=>k!=='rules'||G.rules.length)
const names={...Object.fromEntries(nav.map(([k,,n])=>[k,n])),about:'版本与来源',...(G.army&&Object.fromEntries(['army','build','opts'].map(k=>[k,G.army.sizes?'我的军表':'我的名单'])))}
let page='home',args=[]
const text=t=>{
 let out='',list=false
 for(const l of String(t||'').split('\n')){
  const li=l.startsWith('• ')
  if(li!==list){out+=li?'<ul>':'</ul>';list=li}
  const deep=li?l.slice(2).match(/^\u200b*/)[0].length:0 // one mark per nested list level
  out+=li?`<li${deep?` class="sub" style="--deep:${Math.min(deep,3)}"`:''}>${esc(l.slice(2+deep))}</li>`:`<p>${esc(l)}</p>`
 }
 return out+(list?'</ul>':'')
}
const link=(url,t='查看原文')=>url?`<a class="out" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${t}${icon('external',14)}</a>`:''
const star=(h,full)=>{const on=prefs.stars.includes(h);return `<button class="bookmark ${on?'marked':''} ${full?'full':''}" data-star="${h}" aria-pressed="${on}" aria-label="${on?'取消星标':'星标'}" title="${on?'取消星标':'星标'}">${icon('star',18)}${full?on?'已星标':'星标':''}</button>`}
const head=(t,right='',id='')=>`<div class="shead" ${id?`id="${id}"`:''}><h2>${esc(t)}</h2><span class="rule"></span>${right}</div>`
const crumbs=(...xs)=>`<div class="topline"><div class="crumb"><a href="#home">${esc(G.title)}</a>${xs.map(([t,h])=>icon('next',14)+(h?`<a href="#${h}">${esc(t)}</a>`:`<span>${esc(t)}</span>`)).join('')}</div><button class="findbtn compact" data-do="find">${icon('search',18)}<span>搜索 ${esc(G.title)}</span><kbd>/</kbd></button></div>`
const cost=u=>{const v=(u.pts||[]).map(p=>+p[1]).filter(n=>!isNaN(n));return v.length?`<span class="points">${v[0]}<small> 分${v.some(x=>x>v[0])?'起':''}</small></span>`:''}
// Colour and emblem of a faction; LOOK is written by build_codex.py.
const hue=f=>LOOK[f]?.[1]||'#4a4536',face=f=>LOOK[f]?`<i class="face ${LOOK[f][0]} ${LOOK[f][2]?'photo':''}"></i>`:''
// Let a narrow card wrap between words without splitting the faction name in search or storage.
const plateName=n=>esc(n).replace(/^(.+)(星际战士|教派)$/,'$1<wbr>$2')
const plate=(f,tag,n,small)=>`<${tag==='a'?`a href="#f/${f.id}" title="${esc(f.en)}"`:tag==='button'?`button data-run="fac:${f.id}"`:'div'} class="army ${tag==='div'?'wide':''}" style="--hue:${hue(f.id)}">${face(f.id)}<div class="capt"><span class="roman">${esc(small)}</span>${tag==='div'?`<h1>${plateName(n)}</h1>`:`<h3>${plateName(n)}</h3>`}</div></${tag}>`
// The profile in one line, from the row with the most values.
function mini(u){
 const s=u.stats?.[0];if(!s)return ''
 const full=r=>r.slice(1).filter(v=>v&&v!=='-').length,r=[...s.r].sort((a,b)=>full(b)-full(a))[0]
 return `<span class="mini">${s.c.map((c,i)=>c==='底座'||!r[i+1]?'':`<i>${esc(c)}<b>${esc(r[i+1])}</b></i>`).join('')}</span>`
}
const unitRow=(u,withFac)=>`<div class="entryrow unitrow" style="--hue:${hue(u.f)}">
 <a href="#u/${u.k}"><span class="unit-scene">${modelsView.thumb(u)}${LOOK[u.f]&&!LOOK[u.f][2]?face(u.f):rolePicture(u.r)}</span>
 <div>${esc(u.n)}${u.leg?`<i class="legacy">${esc(G.legWord)}</i>`:''}<small>${esc(u.en)}${withFac?'　·　'+esc(facs.get(u.f).n):''}</small></div>${cost(u)}${mini(u)}</a>${star('u/'+u.k)}</div>`
const rows=a=>`<div class="rows">${a.join('')}</div>`
const linkRow=(h,t,e,right='')=>`<div class="entryrow"><a href="#${h}"><div>${esc(t)}<small>${esc(e)}</small></div>${right}</a>${star(h)}</div>`
const sourceText=s=>s?`<details class="source-copy"><summary>对照原文</summary><div class="ruletext">${text(s)}</div></details>`:''
const ruleDiagram=fig=>fig?`<details class="rule-diagram"><summary>查看${esc(fig.caption)}</summary><img src="media/${esc(fig.file)}" loading="lazy" alt="${esc(fig.caption)}"></details>`:''
const law=(x,i,j,prefix)=>`<section class="law" ${prefix?`id="i${i}-${j}"`:''}><div>${x[3]?`<div class="kicker">${esc(x[3])}</div>`:''}<b>${esc(x[0])}</b> <span>${esc(x[1])}</span>${prefix?star(`${prefix}/${i}-${j}`):''}</div><div class="ruletext">${text(x[2])}</div>${ruleDiagram(x[5])}${sourceText(x[4])}</section>`
function items(sec,prefix){
 return (sec||[]).map((s,i)=>(s.h?head(s.h,s.note?`<span class="hint6">${esc(s.note)}</span>`:''):'')+s.items.map((x,j)=>law(x,i,j,prefix)).join('')).join('')
}
function home(){
 const groups=[...new Set(G.fac.map(f=>f.group||''))]
 return `<div class="banner codexbanner"><div><div class="eyebrow">${esc(G.edition)}</div><h1>${esc(G.title)}</h1><button class="findbtn" data-do="find">${icon('search',22)}<span>搜索中英文单位、武器、规则…</span><kbd>/</kbd></button></div></div>
 <div class="inside landing">${G.army?mineStrip():''}${groups.length>1?`<div class="quick">${groups.map((g,i)=>`<button data-part="${i}">${esc(g)}</button>`).join('')}<button data-part="roles">按类别</button></div>`:''}
 ${groups.map((g,i)=>`<section id="part${i}">${head(g||G.facWord||'派系')}<div class="armies ${G.fac.length>40?'dense':''}">${G.fac.filter(f=>(f.group||'')===g).map(f=>plate(f,'a',f.n,`${G.units.filter(u=>u.f===f.id).length} ${G.army&&!G.army.sizes?'名特工':'个单位'}`)).join('')}</div></section>`).join('')}
 <section id="partroles">${head('按类别查单位')}${roleCards()}</section>
 <footer>数据更新于 ${esc(G.updated)}　<a href="#about">版本与来源</a></footer></div>`
}
function roleCards(){
 const l=bigLists.all()
 return `<div class="roles">${l.groups.map(([,g],i)=>`<a href="#all/${i}">${rolePicture(g)}${esc(g)}<small>${l.items.filter(x=>x.g===g).length}</small></a>`).join('')}</div>`
}
function faction(f,tab='units',a,b){
 const list=G.units.filter(u=>u.f===f.id),tabs=[['units','单位 '+list.length],...(f.sec?.length?[['rules',G.facRuleWord||'派系规则']]:[]),...(f.dets?.length?[['dets',G.detWord+' '+f.dets.length]]:[])]
 const top=crumbs([f.n,tab==='units'?'':'f/'+f.id],...(tab==='det'?[[G.detWord,`f/${f.id}/dets`],[f.dets[a]?.n||'']]:[]))
 const title=`<div class="readtools"><a href="#${tab==='det'?`f/${f.id}/dets`:'home'}">${icon('back',15)}${tab==='det'?esc(f.n)+' · '+G.detWord:'全部'+(G.facWord||'派系')}</a>${link(f.url,'原文')}</div>`
 if(tab==='det'&&f.dets[a]){
  const d=f.dets[a]
  return top+`<div class="inside paper">${title}<p class="kicker">${esc(f.n)}　/　${esc(d.tag||G.detWord)}</p><div class="utitle"><h1>${esc(d.n)}</h1>${star(`f/${f.id}/det/${a}`,true)}</div><div class="enname">${esc(d.en)}</div>${d.ba?`<div class="tools6">${act("patrol:"+f.id+"/"+a,"以此分队新建跳帮军表","plus","solid6")}</div>${patrolTable(d)}`:""}${items(d.sec,`f/${f.id}/det/${a}`)}</div>`
 }
 let body=''
 if(tab==='rules')body=factionRules(f,a)
 else if(tab==='dets'){
  const xs=f.dets.map((d,i)=>({s:'',g:d.group||'',t:d.n,q:norm(d.n+' '+d.en+' '+(d.tag||'')),x:[d,i]}))
  body=browse({k:`f/${f.id}/dets`,word:'个'+G.detWord,hint:'查找'+G.detWord,groups:groupsOf(xs),items:xs,draw:ys=>rows(ys.map(({x:[d,i]})=>linkRow(`f/${f.id}/det/${i}`,d.n,d.en,d.tag?`<span class="hint6">${esc(d.tag)}</span>`:'')))},a)
 }else{
  const xs=[...list].sort((x,y)=>(x.leg||0)-(y.leg||0)||x.o-y.o).map(u=>({s:u.leg?G.legWord:'',g:u.r,t:u.n,q:norm([u.n,u.en,...u.kw].join(' ')),x:u}))
  body=browse({k:`f/${f.id}/units`,unitHue:()=>hue(f.id),word:'个单位',hint:'按名称或关键词查找单位',groups:groupsOf(xs),items:xs,draw:ys=>rows(ys.map(y=>unitRow(y.x)))},a)
 }
 return top+`<div class="inside catalog">${title}${plate(f,'div',f.n,f.en)}<div class="tabs">${tabs.map(([k,n])=>`<a href="#f/${f.id}${k==='units'?'':'/'+k}" class="${tab===k?'on':''}">${n}</a>`).join('')}</div>${body}</div>`
}
// Categories in the order of their first entry, each with an optional note.
const groupsOf=xs=>[...new Map(xs.map(x=>[x.s+'|'+x.g,[x.s,x.g]])).values()]
function factionRules(f,at=''){
 const xs=f.sec.flatMap((s,i)=>s.items.map((x,j)=>({s:'',g:s.h,t:x[0],q:norm(x[0]+' '+x[1]),x:[x,i,j]}))),groups=groupsOf(xs),most=24
 // A link to one rule opens its category, or the whole list when that is short.
 const one=/^(\d+)-\d+$/.exec(at),open=one?xs.length>most?groups.findIndex(g=>g[1]===f.sec[one[1]]?.h):undefined:at
 return browse({k:`f/${f.id}/rules`,word:'条规则',most,hint:'按名称查找规则',groups,items:xs,draw:ys=>ys.map(({x:[x,i,j]},n)=>(f.sec[i].note&&(!n||ys[n-1].x[1]!==i)?`<p class="hint6">${esc(f.sec[i].note)}</p>`:'')+law(x,i,j,`f/${f.id}/rules`)).join('')},open)
}
// `marks` adds the number of units and a star to every weapon.
function grid(t,marks){
 const last=t.c.length-1
 return `<div class="xscroll" tabindex="0"><table class="wp3 codexwp"><thead><tr><th>${esc(t.h)}</th>${t.c.map(c=>`<th>${esc(c)}</th>`).join('')}${marks?'<th></th>':''}</tr></thead><tbody>${t.r.map(r=>`<tr><td><a href="#w/${wid.get(r[1]||r[0])}">${esc(r[0])}<small>${esc(r[1])}${marks?uses(r):''}</small></a></td>${r.slice(2).map((v,i)=>`<td class="${i===last&&t.kw!==false?'kwcell':''}">${esc(v)||'-'}</td>`).join('')}${marks?`<td>${star('w/'+wid.get(r[1]||r[0]))}</td>`:''}</tr>`).join('')}</tbody></table></div>`
}
const uses=r=>{const w=weapons.get(r[1]||r[0]);return `　·　${w.u.size} 个单位${w.p.size>1?`　·　共 ${w.p.size} 种属性`:''}`}
// Profile, weapons, abilities and points: the page of a unit, or a column beside a list
function unitPlate(u){
 const f=facs.get(u.f)
 return `<div class="unithead unitplate" style="--hue:${hue(u.f)}">${face(u.f)}<div class="model-heading"><p class="kicker">${G.editionNo?`<span class="model-edition">第 ${G.editionNo} 版</span>`:''}${esc(f.n)}　/　${esc(u.r)}${u.leg?'　/　'+esc(G.legWord):''}</p><div class="utitle"><h1>${esc(u.n)}</h1>${cost(u)}</div><div class="enname">${esc(u.en)}</div><div class="tags">${(u.kw||[]).map(k=>`<span>${esc(k)}</span>`).join('')}</div></div>${modelsView.hero(u)}</div>`
}
function unitCard(u){
 const by=(leaders.get(u.k)||[]).map(k=>units.get(k))
 const stats=(u.stats||[]).map(s=>`<div class="xscroll stats3 codexstats" tabindex="0"><table class="stat"><tr><th>${esc(s.h||'模型')}</th>${s.c.map(c=>`<th>${esc(c)}</th>`).join('')}</tr>${s.r.map(r=>`<tr>${r.map((v,i)=>i?`<td>${esc(v)||'-'}</td>`:`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</table></div>`).join('')
 const named=(h,ks)=>ks.length?head(h)+rows(ks.filter(Boolean).map(x=>unitRow(x))):''
 return `${stats}${u.note?`<div class="ruletext note6">${text(u.note)}</div>`:''}<article>${(u.wp||[]).filter(t=>t.r.length).length?head('武器')+u.wp.filter(t=>t.r.length).map(t=>grid(t)).join(''):''}
 ${items(u.sec)}${(u.li||[]).filter(l=>l.l.length).map(l=>head(l.h)+`<div class="ruletext">${text(l.l.map(x=>l.plain?x:'• '+x).join('\n'))}</div>${sourceText(l.original)}`).join('')}
 ${(u.pts||[]).length?head('分数')+`<div class="rows">${u.pts.map(p=>`<div class="entryrow prices"><div>${esc(p[0])}</div><b>${esc(p[1])} 分</b></div>`).join('')}</div>`:''}
 ${named(G.leadWord||'可以加入的单位',(u.lead||[]).map(k=>units.get(k)))}${named(G.ledWord||'可以带领本单位的角色',by)}</article>`
}
function unit(u){
 const f=facs.get(u.f)
 return crumbs([f.n,'f/'+f.id],[u.n])+`<div class="inside paper"><div class="readtools"><a href="#f/${f.id}">${icon('back',15)}${esc(f.n)}</a>${link(u.url,'原文')}${star('u/'+u.k,true)}</div>
 ${unitPlate(u)}
 ${u.buy?`<div class="tools6">${u.buy.own?'':act('take:'+u.k,'加入'+W.list,'plus')}${ownBtn(u)}<a class="act6" href="#tactics/${esc(u.k)}">${icon('lab',16)}战术试算</a>${journalLink('planning','加入愿望单',(G.editionNo===10?'oldunit-':'unit-')+u.k)}${modelsView.input(u)}</div>`:`<div class="tools6">${modelsView.input(u)}</div>`}${unitCard(u)}<footer><a href="#about">版本与来源</a><button data-do="top">回到顶部 ↑</button></footer></div>`
}
function weapon(i){
 const w=wlist[i],ps=[...w.p.values()],hs=[...new Set(ps.map(p=>p.h))]
 return crumbs(['武器库','weapons'],[w.n])+`<div class="inside paper"><div class="readtools"><a href="#weapons">${icon('back',15)}武器库</a>${star('w/'+i,true)}</div><h1>${esc(w.n)}</h1><div class="enname">${esc(w.en)}</div>${ps.length>1?'<p class="hint6">不同单位的同名武器属性可能不同，以单位卡为准。</p>':''}${hs.map(h=>grid({h,c:ps.find(p=>p.h===h).c,r:ps.filter(p=>p.h===h).map(p=>p.r)})).join('')}${head('使用此武器的单位',`<span class="subcount">${w.u.size}</span>`)}${rows([...w.u].map(k=>unitRow(units.get(k),true)))}</div>`
}
function resolve(h){
 const [a,b,c,d,e]=h.split('/')
 if(a==='u'){const u=units.get(b);return u&&unitRow(u,true)}
 if(a==='r'){const r=G.rules[b];return r&&linkRow(h,r.n,r.en+'　·　'+r.c)}
 if(a==='w'){const w=wlist[b];return w&&linkRow(h,w.n,w.en+'　·　武器')}
 const f=facs.get(b);if(!f)return ''
 if(c==='det'){const t=f.dets?.[d];if(!t)return '';const [i,j]=(e||'').split('-'),x=e&&t.sec[i]?.items[j];return linkRow(h,x?x[0]:t.n,(x?x[1]+'　·　':'')+f.n+' · '+(x?t.n:G.detWord))}
 if(c==='rules'){const [i,j]=(d||'').split('-'),x=f.sec?.[i]?.items[j];return x?linkRow(h,x[0],x[1]+'　·　'+f.n):''}
 return linkRow(h,f.n,f.en)
}
const simple=(k,body)=>crumbs([names[k]])+`<div class="inside catalog"><h1>${names[k]}</h1>${body}</div>`
function listPage(k){
 if(bigLists[k])return simple(k,browse(bigLists[k](),args[0]))
 const arr=prefs[k].map(resolve).filter(Boolean)
 return simple(k,arr.length?rows(arr):`<div class="empty">${icon(k==='stars'?'star':'clock',36)}<strong>${k==='stars'?'还没有星标':'还没有查看记录'}</strong>${k==='stars'?'点击单位或规则旁的星标，就能在这里快速查阅。':'查看过的单位、武器和规则会出现在这里。'}<a class="btn" href="#all">浏览全部单位${icon('next',15)}</a></div>`)
}
const byFaction={k:'f',n:G.facWord||'派系',all:'全部'+(G.facWord||'派系'),opts:G.fac.map(f=>[f.id,f.n])}
const bigLists={
 all(){
  const place=new Map(G.fac.map((f,i)=>[f.id,i])),xs=[...G.units].sort((x,y)=>x.o-y.o||place.get(x.f)-place.get(y.f)).map(u=>({s:'',g:u.r,b:facs.get(u.f).n,f:u.f,t:u.n,q:norm([u.n,u.en,facs.get(u.f).n].join(' ')),x:u}))
  return {k:'all',unitHue:f=>f?hue(f):'var(--accent)',word:'个单位',hint:'查找单位，中英文均可',filters:[byFaction],groups:groupsOf(xs),items:xs,draw:ys=>rows(ys.map(y=>unitRow(y.x,true)))}
 },
 weapons(){
  const xs=wlist.map(w=>{
   const p=[...w.p.values()][0],melee=p.h==='近战武器'||p.r[2]==='近战'
   return {s:melee?'近战武器':'远程武器',g:family(w.en,w.n,melee),f:[...new Set([...w.u].map(k=>units.get(k).f))],t:w.n,q:norm(w.n+' '+w.en),x:p}
  })
  return {k:'weapons',word:'种武器',hint:'查找武器，中英文均可',filters:[byFaction],groups:familyGroups(xs),items:xs,draw:ys=>[...new Set(ys.map(y=>JSON.stringify(y.x.c)))].map(c=>grid({h:'武器',c:JSON.parse(c),r:ys.filter(y=>JSON.stringify(y.x.c)===c).map(y=>y.x.r)},true)).join('')}
 },
 rules(){
  const xs=G.rules.map((r,i)=>({s:'',g:r.c,t:r.n,q:norm(r.n+' '+r.en),x:[r,i]}))
  return {k:'rules',word:'条规则',hint:'按名称查找规则',groups:groupsOf(xs),items:xs,draw:ys=>rows(ys.map(({x:[r,i]})=>linkRow('r/'+i,r.n,r.en)))}
 }
}
function rule(i){const r=G.rules[i];return crumbs(['核心规则','rules'],[r.n])+`<div class="inside paper"><div class="readtools"><a href="#rules">${icon('back',15)}核心规则</a>${link(r.url,'原文')}${star('r/'+i,true)}</div><div class="kicker">${esc(r.c)}</div><h1>${esc(r.n)}</h1><div class="enname">${esc(r.en)}</div><div class="summary ruletext">${text(r.t)}</div>${sourceText(r.original)}</div>`}
function about(){return crumbs(['版本与来源'])+`<div class="inside paper"><h1>版本与来源</h1><p class="enname">${esc(G.title)} · ${esc(G.edition)}</p><div class="ruletext">${text(G.note)}</div><p class="hint6">${G.fac.length} 个${G.facWord||'派系'}　·　${G.units.length} 张单位卡　·　${wlist.length} 种武器　·　数据更新于 ${esc(G.updated)}</p><div class="sources">${G.source.map(([t,u])=>link(u,esc(t))).join('')}</div></div>`}
function drawNav(){
 document.documentElement.classList.toggle('day',!!prefs.light)
 $('nav').innerHTML=`<a href="index.html" class="navlink">${icon('back')}全部游戏</a>`+nav.map(([k,i,n])=>`${k==='all'?'<div class="navcap">资料索引</div>':''}<a href="#${k}" class="navlink ${page===k||k==='home'&&['f','u'].includes(page)||k==='weapons'&&page==='w'||k==='rules'&&page==='r'||k==='lists'&&['army','build','opts'].includes(page)?'on':''}">${icon(i)}${n}${k==='stars'?`<span class="badge">${prefs.stars.length}</span>`:G.army&&k==='owned'?`<span class="badge">${ownSum(owned).models}</span>`:G.army&&k==='lists'?`<span class="badge">${armies.lists.filter(a=>a.rows.length).length}</span>`:''}</a>`).join('')
 $('tools').innerHTML=`<div class="flex"><a href="#about" class="navlink ${page==='about'?'on':''}">${icon('info')}版本与来源</a><button class="iconbtn" data-do="theme" aria-label="切换深浅色" title="切换深浅色">${icon(prefs.light?'moon':'sun',19)}</button></div>`
 $('mobile').innerHTML=`<button class="iconbtn" data-do="menu" aria-label="切换目录">${icon('menu',19)}</button><a href="#home">${esc(G.title)}</a><button class="iconbtn" data-do="find" aria-label="搜索">${icon('search',19)}</button>`
}
function render(){
 if($('find').open)$('find').close()
 document.body.classList.remove('navopen')
 const raw=decodeURIComponent(location.hash.slice(1))||'home';[page,...args]=raw.split('/')
 let body='',title=''
 if(page==='u'&&units.has(args[0])){const u=units.get(args[0]);body=unit(u);title=u.n}
 else if(page==='f'&&facs.has(args[0])){const f=facs.get(args[0]);body=faction(f,args[1],args[2]);title=f.n}
 else if(page==='w'&&wlist[args[0]]){body=weapon(+args[0]);title=wlist[args[0]].n}
 else if(page==='r'&&G.rules[args[0]]){body=rule(+args[0]);title=G.rules[args[0]].n}
 else if(page==='tactics'||G.army&&page==='impact')body=crumbs([names[page]])+'<div class="inside catalog analysis" id="analysis"></div>'
 else if(page==='about')body=about()
 else if(G.army&&Object.hasOwn(musterPages,page))body=musterPages[page]()
 else if(names[page]&&page!=='home')body=listPage(page)
 else{page='home';body=home()}
 if(['u','r','w'].includes(page)){prefs.history=[raw,...prefs.history.filter(x=>x!==raw)].slice(0,50);persist()}
 drawNav();$('main').innerHTML=body
 if(page==='tactics')tacticalLab.mount($('analysis'),false,args[0],G.army?armies.lists:[])
 if(page==='impact')ruleImpact.show($('analysis'),false)
 jumpBar()
 document.title=(title||names[page]||G.title)+' · '+G.title
 const at=page==='f'&&/^\d+-\d+$/.test(args.at(-1))&&$('i'+args.at(-1))
 if(at){at.scrollIntoView({block:'start'});at.classList.add('hitrule')}else window.scrollTo(0,0)
}
// Unit pages: one button per heading.
function jumpBar(){
 const hs=page==='u'?[...document.querySelectorAll('main article .shead h2')]:[];if(hs.length<3)return
 document.querySelector('main article').insertAdjacentHTML('beforebegin',`<div class="jump">${hs.map((h,i)=>`<button data-head="${i}">${esc(h.textContent)}</button>`).join('')}</div>`)
}
let scope='',pick=0,hits=[]
function results(){
 const ws=$('query').value.trim().split(/\s+/).map(norm).filter(Boolean)
 $('searchtabs').innerHTML=['','单位','规则','武器','派系'].map(s=>`<button data-scope="${s}" class="${s===scope?'active':''}">${s||'全部'}</button>`).join('')
 if(!ws.length){hits=[];$('resultlist').innerHTML='<p>输入中文或英文名称</p>';return}
 const one=ws.join(''),score=x=>{const [a,b]=x.q.split('|');return a===one||b===one?0:a.startsWith(one)||b.startsWith(one)?1:2}
 hits=index.filter(x=>(!scope||x.k===scope)&&ws.every(w=>x.q.includes(w))).map(x=>[score(x),x]).sort((a,b)=>a[0]-b[0]).slice(0,60).map(x=>x[1]);pick=0
 $('resultlist').innerHTML=hits.map((x,i)=>`<button data-go="${x.h}" class="${i?'':'chosen'}"><span>${esc(x.t)}<small>${esc(x.e)}</small></span><small>${esc(x.s)}</small></button>`).join('')||'<p>没有找到。换个译名或英文名试试。</p>'
 $('resultlist').scrollTop=0
}
function openFind(){$('find').showModal();results();$('query').focus();$('query').select()}
function go(h){$('find').close();if(location.hash==='#'+h)render();else location.hash=h}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button,a,[data-do]');if(!b){if(ev.target===$('find'))$('find').close();return}
 const d=b.dataset
 if(d.star){prefs.stars=prefs.stars.includes(d.star)?prefs.stars.filter(x=>x!==d.star):[d.star,...prefs.stars];persist();if(page==='stars')$('main').innerHTML=listPage('stars');else b.outerHTML=star(d.star,b.classList.contains('full'));drawNav()}
 if(d.go)go(d.go)
 if(d.scope!==undefined){scope=d.scope;results();$('query').focus()}
 if(d.head)document.querySelectorAll('main article .shead h2')[d.head].scrollIntoView({behavior:'smooth',block:'start'})
 if(d.part)$('part'+d.part).scrollIntoView({behavior:'smooth',block:'start'})
 if(d.do==='find')openFind()
 if(d.do==='closefind')$('find').close()
 if(d.do==='menu')document.body.classList.toggle('navopen')
 if(d.do==='theme'){prefs.light=!prefs.light;persist();drawNav()}
 if(d.do==='top')window.scrollTo(0,0)
})
document.addEventListener('input',ev=>{
 if(ev.target.id==='query')results()
})
document.addEventListener('keydown',ev=>{
 if(ev.isComposing)return
 if($('find').open){
  const bs=[...$('resultlist').querySelectorAll('button')];if(!bs.length)return
  if(['ArrowDown','ArrowUp'].includes(ev.key)){ev.preventDefault();bs[pick]?.classList.remove('chosen');pick=(pick+(ev.key==='ArrowDown'?1:-1)+bs.length)%bs.length;bs[pick].classList.add('chosen');bs[pick].scrollIntoView({block:'nearest'})}
  else if(ev.key==='Enter'&&ev.target===$('query')){ev.preventDefault();go(hits[pick].h)}
 }else if(!ev.target.matches('input,select,textarea')&&(ev.key==='/'||(ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='k')){ev.preventDefault();openFind()}
})
window.addEventListener('hashchange',render)
document.addEventListener('DOMContentLoaded',render) // muster.js, if bundled, has loaded by then
