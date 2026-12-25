// Portal and personal page: shows what the game pages keep in this browser. GAMES comes from build_codex.py.
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),num=n=>Number(n).toLocaleString('zh-CN')
const read=k=>JSON.parse(localStorage.getItem(k)||'null')
const rowsOf=l=>l.rows||(l.dets||[]).flatMap(d=>d.rows||[])

// Points and faction names come from the summary that a game page writes with every save.
// Records from before there were summaries are only counted, until their page has been opened once.
function records(g){
 try{
  const army=read(g.army),own=read(g.own),m=read(g.mine)
  const all=(army?.lists||[]).filter(l=>l.fac||rowsOf(l).length).length,held=(own||[]).length
  if(!all&&!held)return {...g,none:true,lists:0,models:0}
  if(!m)return {...g,old:true,lists:all,held,models:0}
  const lists=m.lists.filter(l=>!l.none)
  return {...g,word:m.list,rows:lists,lists:lists.length,own:m.own,models:m.own.n}
 }catch{return {...g,broken:true,lists:0,models:0}}
}
const act=(h,t,main='')=>`<a class="act6 ${main}" href="${esc(h)}">${esc(t)}</a>`
function listRow(g,l){
 const [sum,max]=l.p||[]
 return `<a class="myrow ${sum>max?'over':''}" href="${esc(g.href)}#army/${Number(l.i)}"><div>${esc(l.n)}<small>${[l.f,l.u].filter(Boolean).map(esc).join('　·　')}</small></div><b>${l.p?num(sum)+' / '+num(max)+' 分':''}</b>${l.p?`<div class="track6"><i style="width:${Math.min(100,100*sum/max)||0}%"></i></div>`:''}</a>`
}
function gameBlock(g){
 const top=`<section class="mygame" style="--accent:${g.accent}"><header class="strip g-${g.k}"><i class="mark"></i><h2>${esc(g.n)}</h2><div>${act(g.href+'#lists','写'+(g.word||'军表'))}${act(g.href+'#owned','收藏')}${act(g.href,'查资料')}</div></header>`
 if(g.broken)return top+'<p class="warn6">这个游戏的记录无法读取。请打开它的页面查看，或导入之前的备份。</p></section>'
 if(g.old)return top+`<p>已有 ${g.lists} 份军表、${g.held} 条收藏。<a class="more" href="${esc(g.href)}#lists">打开一次</a>后，这里会显示名称和分数。</p></section>`
 return top+`<div class="mycols"><div><h3>${esc(g.word)}</h3>${g.rows.map(l=>listRow(g,l)).join('')||`<a class="myrow" href="${esc(g.href)}#lists"><div>还没有${esc(g.word)}<small>去建一份</small></div></a>`}</div>
 <div><h3>收藏</h3>${g.own.f.length?g.own.f.map(([n,t])=>`<a class="myrow" href="${esc(g.href)}#owned"><div>${esc(n)}<small>${esc(t)}</small></div></a>`).join('')+(g.own.f.length>1?`<p class="hint6">合计　${esc(g.own.t)}</p>`:''):`<a class="myrow" href="${esc(g.href)}#owned"><div>还没有登记收藏<small>去添加已有的模型</small></div></a>`}</div></div></section>`
}
function draw(){
 const all=GAMES.map(records),have=all.filter(g=>!g.none),none=all.filter(g=>g.none),lists=all.reduce((n,g)=>n+g.lists,0),models=all.reduce((n,g)=>n+g.models,0)
 const me=document.getElementById('me'),count=document.getElementById('mycount')
 // Unreadable records and collections without a summary have no number here, so a zero is left out.
 const sums=[[lists,'份军表'],[models,'个模型']].filter(([n])=>n)
 if(count)count.innerHTML=sums.map(([n,t])=>`<div><b>${num(n)}</b><small>${t}</small></div>`).join('')||`<small>${have.length?'已有记录':'还没有记录'}</small>`
 if(me)me.innerHTML=`<a href="index.html">‹ 首页</a><h1>我的</h1><p>${have.length?sums.map(([n,t])=>(t==='个模型'?'收藏 ':'')+num(n)+' '+t).join('　·　')||'已有记录':'还没有军表或收藏。选一个游戏开始。'}</p>${have.map(gameBlock).join('')}
 ${none.length?`<section class="mygame"><h2 class="gamesh">${have.length?'其他游戏':'开始记录'}</h2><div class="nones">${none.map(g=>`<div class="mynone strip g-${g.k}"><i class="mark"></i><h3>${esc(g.n)}</h3><div class="mytools">${act(g.href+'#lists','写军表')}${act(g.href+'#owned','收藏')}</div></div>`).join('')}</div></section>`:''}
 <p class="hint6">记录只保存在当前浏览器。请在各游戏的军表或收藏页导出备份。</p>`
}
// Also when the browser returns to this page with its back button.
window.addEventListener('pageshow',draw)
