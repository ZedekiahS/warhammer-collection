'use strict'
const storagePrefix=isDemo?'demo.':''
const $=id=>document.getElementById(id), esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))
const paths={
 home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 star:'M12 2.8l2.8 5.7 6.4 1-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-1z',
 clock:'M3 10a9 9 0 1 1 1 7M3 4v6h5M12 7v5l3.4 2.2',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
 units:'M4 4l8-2 8 2v7c0 5.5-4 8.5-8 11-4-2.5-8-5.5-8-11ZM8 7l4-1 4 1m-4-1v10m-3-3 3 3 3-3',
 weapon:'M4 3l4 1 11 13-2 2L4 7zm10.8 17.3 6-6M18 18l3.4 3.4M14.3 8.2 17.5 4 21 3l-.5 4-3.5 4M9.8 15.6 7 19l-2-2 2.9-3.2M3 14l6 6m-3-2-3 3',
 other:'M12 2 2 7l10 5 10-5zM2 12l10 5 10-5M2 17l10 5 10-5',
 flag:'M5 22V3m0 1c6-5 8 5 15 0v11c-7 5-9-5-15 0',
 faq:'M21 11a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM9.7 8a2.4 2.4 0 1 1 3.4 2.2c-.9.5-1.1 1.1-1.1 2M12 15.6v.2',
 info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5M12 8v.1',
 file:'M5 2h9l5 5v15H5zM14 2v6h5M8 12h8m-8 4h6',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
 moon:'M21 14.2A9 9 0 0 1 9.8 3 9.1 9.1 0 1 0 21 14.2Z',
 search:'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM16 16l5 5',
 list:'M4 5h.1M4 12h.1M4 19h.1M9 5h12M9 12h12M9 19h12',
 menu:'M3 5h18M3 12h18M3 19h18',next:'M9 5l7 7-7 7',back:'M15 5l-7 7 7 7',close:'M5 5l14 14M5 19 19 5',
 arrow:'M5 12h14m-6-6 6 6-6 6',external:'M11 5H4v15h15v-7M13 3h8v8m0-8-11 11',
 plus:'M12 5v14M5 12h14',zoom:'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM16 16l5 5M10.5 7.5v6M7.5 10.5h6',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 copy:'M8 8h13v13H8zM16 8V3H3v13h5',
 crest:'M2 6h5l2 4 3-7 3 7 2-4h5l-3 10H5zM6 20h12',
 infantry:'M5 20V9c0-8 14-8 14 0v11l-4-2v-5l3-3-6 2-6-2 3 3v5zm7-5v6',
 track:'M4 10h16l2 4-3 5H5l-3-5zM7 10l2-5h6l2 5M6 14.5h12',
 elite:'M12 2l9 5v8l-9 7-9-7V7zm0 0v20M3 7l9 6 9-6',
 wing:'M2 4h20l-3 4H5zm4 7h12l-3 4H9zm4 7h4l-2 3z',
 heavy:'M4 21V8h3V3h10v5h3v13zm5-2v-6h6v6M7 8h10m-7-5v5m4-5v5',
 low:'M4 9l8-6 8 6v8l-4 1v3H8v-3l-4-1zM7 11l3 2H7zm10 0-3 2h3zM12 17v4',
 fort:'M3 3h4v4h3V3h4v4h3V3h4v7l-2 2v8H5v-8l-2-2zM10 20v-6h4v6'
}
const icon=(name,w=20)=>`<svg aria-hidden="true" width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
const cached={}
function source(k){
 if(!cached[k]){
  const b64=$('im'+k).textContent
  const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(b64):Uint8Array.from(atob(b64),s=>s.charCodeAt(0))
  cached[k]=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}))
 }
 return cached[k]
}

const root='https://wahapedia.ru/heresy3/factions/legiones-astartes/'
paths.lab='M3 12h5m8 0h5M12 3v5m0 8v5M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M11 12h2'
paths.delta='M5 5h14l-3-3m3 17H5l3 3M7 15l3-5 3 3 4-5'
const nav=[['home','home','阵营总览'],['owned','units','我的收藏'],['lists','flag','我的军表'],['tactics','lab','战术实验室'],['impact','delta','版本变化'],['stars','star','我的星标'],['history','clock','最近查看'],['all','units','全部单位'],['units','infantry','军团通用单位'],['weapons','weapon','武器库'],['gear','other','换装价目表'],['org','list','派系编制'],['rules','book','特规与能力'],['traits','flag','军团规则']]
const cats={...Object.fromEntries(nav.map(([k,,n])=>[k,n])),about:'版本与来源',others:'黑盾与游侠骑士',army:'我的军表',build:'我的军表',opts:'我的军表'}
const roles={'Warlord':'统帅','High Command':'最高指挥','Command':'指挥','Retinue':'侍从','Elites':'精英','Troops':'部队','Support':'支援','Heavy Assault':'重型突击','Heavy Transport':'重型运输','Transport':'运输','Recon':'侦察','Fast Attack':'快速攻击','Armour':'装甲','War Engine':'战争引擎','Lords of War':'战争之王','Fortification':'工事'}
const roleico=['low','crest','flag','units','elite','infantry','plus','heavy','track','track','search','wing','fort','heavy','low','fort']
const foes=['Emperor’s Children','Iron Warriors','Night Lords','World Eaters','Death Guard','Thousand Sons','Sons of Horus','Word Bearers','Alpha Legion']
let legionsIndex=0
const plates=[
 [1934,'III',166,'#653e79',413,147,168,258,'16 261 40 195 45 189 45 180 50 169 57 162 65 157 76 155 86 158 89 146 95 146 99 141 122 141 126 134 141 132 144 132 141 101 136 87 156 87 151 105 150 132 162 136 167 141 194 141 203 151 206 158 216 153 226 154 239 162 246 173 249 187 246 190 258 206 280 264 250 365 42 365'],
 [3975,'IV',267,'#70604a',418,147,168,252,'16 263 23 252 20 237 28 237 34 222 32 214 39 215 45 205 39 193 46 193 41 172 47 166 83 163 86 153 98 149 107 139 181 139 188 148 202 152 207 164 247 166 254 172 250 193 256 192 253 204 257 214 265 214 259 223 265 237 273 237 272 251 278 258 255 272 257 354 32 360'],
 [4448,'VIII',294,'#294577',417,141,156,260,'9 252 26 202 34 186 45 176 60 168 60 157 68 142 79 131 95 129 95 125 186 125 187 129 201 130 212 139 222 158 222 168 236 173 251 186 259 205 275 253 255 263 270 329 24 332'],
 [4240,'XII',283,'#7d4336',433,148,177,270,'19 273 38 216 50 201 69 190 71 175 80 161 98 151 103 138 116 124 144 109 136 133 120 139 116 156 125 154 128 148 170 148 181 155 178 138 161 132 153 109 179 120 196 139 200 149 214 157 224 172 228 188 244 196 258 214 278 274 258 280 255 363 44 363'],
 [3614,'XIV',251,'#626936',427,139,174,254,'9 267 31 205 39 191 34 173 52 170 77 170 80 157 93 155 100 146 131 146 140 122 149 146 179 146 184 155 200 157 201 169 236 171 247 176 242 191 252 207 271 268 249 273 251 365 26 370'],
 [3197,'XV',235,'#8a2623',422,151,162,253,'22 263 41 207 51 190 51 178 57 165 68 158 80 157 92 159 96 148 126 148 140 138 143 134 157 134 175 148 210 148 211 159 222 157 233 158 244 165 251 177 251 190 264 207 272 237 281 262 256 270 262 359 38 366'],
 [2478,'XVI',185,'#266058',409,144,167,256,'15 260 37 195 45 189 44 179 49 168 59 160 70 157 82 159 84 142 93 123 112 106 133 97 154 97 179 105 195 120 202 134 206 159 217 158 226 160 235 165 242 175 245 189 252 197 274 262 249 270 268 342 32 344'],
 [2901,'XVII',207,'#763438',425,148,168,260,'16 265 37 201 46 191 46 180 52 167 66 159 80 157 87 159 90 147 120 147 142 142 146 139 154 143 175 147 206 147 210 159 221 157 231 159 243 165 250 179 251 191 257 196 282 265 258 271 265 365 34 367'],
 [1692,'XX',143,'#255871',425,148,166,258,'16 262 39 196 48 188 47 174 55 162 70 154 85 155 92 142 116 142 127 144 140 138 156 138 173 144 202 142 210 155 224 154 238 161 249 174 252 190 264 201 285 262 257 271 257 350 38 349']
]
const legions=plates.map(([id,num,pic,color,w,x,y,size,shape])=>{
 const points=shape.split(' ').map(Number)
 if(pic===185)points.push(15,260,109,153,120,136,132,126,139,127,136,145,123,148,121,153,109,153,15,260,176,153,165,132,149,127,153,145,164,149,166,153,176,153,15,260)
 const polygon=points.map((v,i)=>i%2?'':((x+(v-x)*(pic===251||pic===267||pic===143||pic===185?0.975:0.986))/w*100).toFixed(2)+'% '+((points[i+1]+(pic===251||pic===267?2.5:1.4))/580*100).toFixed(2)+'%').filter(Boolean).join(',')
 cats[id]=factions[foes[legionsIndex++]]
 return {id:String(id),num,pic,color,style:`width:${100*w/size}%;left:${50-100*x/size}%;top:${41-100*y/size}%;clip-path:polygon(evenodd,${polygon})`}
})

const allies=['Dark Angels','White Scars','Space Wolves','Imperial Fists','Blood Angels','Iron Hands','Ultramarines','Salamanders','Raven Guard']
const colors=['#344d41','#817968','#4e687d','#8d6718','#932726','#484b51','#285188','#327247','#464158']
const friends=allies.map((fac,i)=>({id:'l'+i,num:['I','V','VI','VII','IX','X','XIII','XVIII','XIX'][i],color:colors[i],pic:901+i,style:'width:112%;left:-6%;top:0'}))
friends.forEach((l,i)=>cats[l.id]=factions[allies[i]])
const legion=k=>[...legions,...friends].find(l=>l.id===k)
const facid=fac=>fac==='Common'?'units':(legions[foes.indexOf(fac)]||friends[allies.indexOf(fac)])?.id||'others'
const make=(d,id,c,g,kind)=>({...d,id,c,g,kind,t:d.cn})
const auxFactions=Object.fromEntries(units3.filter(u=>u.aux).map(u=>[u.aux,u.fac]))
for(const [k,f]of Object.entries(auxFactions))cats[k]=factions[f]
const cards=units3.map((u,i)=>({...make(u,1000+i,u.aux||facid(u.fac),roles[u.role],'单位'),pt:u.cost,url:u.url||(u.key?root+u.key:'')}))
const wcards=weapons.map((w,i)=>make(w,2000+i,'weapons',w.group,'武器'))
const rcards=commonRules.map((v,i)=>make(v,3000+i,'rules',v.cat,'特规'))
const tcards=Object.entries(traits3).flatMap(([fac,rs])=>rs.map(r=>({...r,fac}))).map((r,i)=>make(r,4000+i,facid(r.fac),r.type,'军团规则'))
const acards=armours.map((v,i)=>make(v,5000+i,'gear','军团换装表','装备表'))
const db=[...cards,...wcards,...rcards,...tcards,...acards]
const byID=Object.fromEntries(db.map(e=>[e.id,e]))
const find=$('find'),preview=$('preview')
const link=(url,title='查看原文',cl='out')=>!url?'':`<a class="${cl}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)}${icon('external',14)}</a>`
const norm=t=>String(t).toLowerCase().replace(/[’'“”\s··\-\(\)（），,]/g,'')
const listName=e=>[e.kind==='单位'&&e.fac!=='Common'?factions[e.fac]:cats[e.c],e.g].filter((s,i,a)=>a.indexOf(s)===i).join(' / ')
const ruleKey=s=>s.split(' (')[0].toLowerCase().replace(/[^a-z0-9æ]/g,'')
const ruleMap=new Map(rcards.map(r=>[r.code,r]))
const findRule=name=>ruleMap.get(ruleKey(name))
const simpleText=s=>esc(s).replaceAll('\n','<br>')
const ruleLine=(cn,en,body,r)=>`<div class="urule"><div>${r?`<a href="#e/${r.id}">${esc(cn)}</a>`:`<strong>${esc(cn)}</strong>`} <span>${esc(en)}</span></div><p>${simpleText(body)}</p></div>`
const detailRules=ids=>ids.map(k=>ruleMap.get(k)).filter(Boolean).map(r=>ruleLine(r.t,r.en,r.summary,r)).join('')
const ruleCN=s=>lab[s]||s
const roleCount=r=>cards.filter(d=>d.role===r).length
function showNotice(t){$('notice').textContent=t; $('notice').classList.add('show');clearTimeout(showNotice.timer);showNotice.timer=setTimeout(()=>$('notice').classList.remove('show'),2800)}
let saved={}
try{saved=JSON.parse(localStorage.getItem(storagePrefix+'liber-cn-hh3.202612')||'{}')}catch{showNotice('此浏览器无法读取本地记录')}
const prefs={loyal:false,stars:[],history:[],light:false,list:false,...saved}
function persist(){
 try{localStorage.setItem(storagePrefix+'liber-cn-hh3.202612',JSON.stringify(prefs))}
 catch{showNotice('本地存储不可用，本次操作仅在当前页面生效')}
}
let current='home',entry=null,group='',lastQuery=''
function tip(action,name,svg,cls=''){
 return `<button type="button" class="iconbtn ${cls}" data-do="${action}" aria-label="${name}" title="${name}">${icon(svg,19)}</button>`
}
function drawNav(){
 document.documentElement.classList.toggle('day',!!prefs.light)
 const portal=document.body.dataset.portal
 $('nav').innerHTML=(portal?`<a href="${esc(portal)}" class="navlink">${icon('back')}全部游戏</a>`:'')+nav.map(([k,i,n])=>`${k==='all'?'<div class="navcap">资料索引</div>':''}<a href="#${k}" class="navlink ${current===k||k==='lists'&&['army','build','opts'].includes(current)||k==='home'&&legion(current)?'on':''}">${icon(i)}${n}${k==='lists'?'<span class="badge">'+armies.lists.filter(hasRows).length+'</span>':k==='owned'?'<span class="badge">'+ownSum(owned).squads+'</span>':k==='stars'?'<span class="badge">'+prefs.stars.length+'</span>':''}</a>`).join('')
 $('tools').innerHTML=`<button class="navlink" data-do="source">${icon('file')}三版原站 ${icon('external',14)}</button><div class="flex"><a href="#about" class="navlink ${current==='about'?'on':''}">${icon('info')}版本与来源</a>${tip('theme',prefs.light?'深色模式':'浅色模式',prefs.light?'moon':'sun')}</div>`
 $('mobile').innerHTML=tip('menu','切换目录','menu')+'<a href="#home">军团档案馆 · 三版</a>'+tip('find','搜索','search')
}

function searchBtn(compact=false){
 return `<button class="findbtn ${compact?'compact':''}" data-do="find">${icon('search',compact?18:22)}<span>${compact?'搜索三版':'搜索中英文单位、武器、特规…'}</span><kbd>/</kbd></button>`
}
const header=(name,right='')=>`<div class="shead"><h2>${esc(name)}</h2><span class="rule"></span>${right}</div>`
function bar(c,title=''){
 let names=`<a href="#home">总览</a>${icon('next',14)}<a href="#${c}">${cats[c]}</a>`
 if(title&&title!==cats[c])names+=icon('next',14)+`<span>${esc(title)}</span>`
 return `<div class="topline"><div class="crumb">${names}</div>${searchBtn(true)}</div>`
}
function bookmark(e,full=false){
 const f=prefs.stars.includes(e.id)
 return `<button class="bookmark ${f?'marked':''} ${full?'full':''}" aria-label="${f?'取消星标':'星标'}${esc(e.t)}" aria-pressed="${f}" title="${f?'取消星标':'星标'}" data-star="${e.id}">${icon('star',18)}${full?f?'已星标':'星标':''}</button>`
}
const titleOf=e=>e.alias||e.t
const point=e=>e.pt===undefined?'':`<span class="points">${e.pt}<small> 分</small></span>`
function pic(n,title,cls=''){
 return `<button class="photo ${cls}" data-image="${n}" title="放大查看"><img loading="lazy" src="${source(n)}" alt="${esc(title)}"><i>${icon('zoom',16)}</i></button>`
}
function photo(n){
 preview.className='photobox'
 preview.innerHTML=`<div class="viewbar"><strong>${esc(entry?titleOf(entry):'原书封面')}</strong>${tip('zoom','切换原图大小','zoom')}${tip('closeview','关闭','close')}</div><div class="canvas"><img data-do="zoom" alt="原书插图" src="${source(n)}"></div>`
 preview.showModal()
}
preview.addEventListener('close',()=>preview.replaceChildren())
for(const dialog of [find,preview])dialog.addEventListener('click',ev=>{
 if(ev.target===dialog){
  const r=dialog.getBoundingClientRect()
  if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)dialog.close()
 }
})
function highlight(val,words){
 const inner=esc(val)
 if(!words.length)return inner
 const re=words.slice(0,7).map(s=>esc(s).replace(/[.*+?^$`{}()|[\]\\]/g,'\\$&')).join('|')
 return inner.replace(new RegExp('('+re+')','gi'),'<mark>$1</mark>')
}

function plate(o,wide=false){
 if(isDemo)o={...o,pic:null}
 const tag=wide?'h1':'h3'
 return (o.pic?`<div class="bust"><img src="${source(o.pic)}" alt="" style="${o.style}"></div>`:`<div class="etched">${o.num}</div>`)+`<div class="capt"><span class="roman">${o.num}</span><${tag}>${cats[o.id]}</${tag}></div>`
}
// The list in work and the collection, on top of the home page.
function mineStrip(){
 const a=force(),s=ownSum(owned),n=allRows()
 return `<div class="minestrip"><a href="#${blank6(a)?'lists':'army'}">${icon('flag',24)}<b>我的军表</b><small>${n.length||a.fac?esc(a.name)+(a.fac?'　·　'+factions[a.fac]:''):'选好派系和单位，写一份能上桌的军表'}</small>${n.length?`<strong>${num6(sum6(n))} / ${num6(a.limit)}</strong>`:''}</a><a href="#owned">${icon('units',24)}<b>我的收藏</b><small>${s.models?'手里已有的模型':'登记手里已有的模型'}</small>${s.models?`<strong>${num6(s.models)}</strong>`:''}</a></div>`
}
function landing(){
 if(isDemo)return `<div class="banner"><div><div class="eyebrow">Warhammer Collection　·　开源演示</div><h1>军团档案馆</h1>${searchBtn()}</div></div>
 <div class="inside landing desk6">
 ${mineStrip()}<div class="tools6">${link6('org','编制示例','book')}</div>
 <p class="hint6">以下为虚构的演示单位与分值。选择一支小队，试试增编、换装和导出军表。</p>
 ${header('演示单位')}<div class="tiles6">${cards.map(unitCard).join('')}</div>
 ${header('速查')}<div class="quick">${link6('rules','特规与能力','book')}${link6('weapons','武器库','weapon')}${link6('gear','换装价目表','list')}</div></div>`
 const list=prefs.list
 const switches=`<div class="toggle">${tip('grid','图览','home',list?'':'sel')}${tip('list','列表','list',list?'sel':'')}</div>`
 const armies=(L)=>`<div class="armies ${list?'aslist':''}">${L.map(l=>`<a href="#${l.id}" class="army army-${l.id.startsWith('l')?'loyal':l.pic}" style="--hue:${l.color}">${plate(l)}${list?'<span class="rowcount">'+cards.filter(e=>e.c===l.id).length+' 个单位</span>'+icon('next',16):''}</a>`).join('')}</div>`
 const pos=['forces-of-the-emperor','solar-auxilia','the-imperialis-militia','forces-of-the-taghmata','skitarii-conclaves','questoris-familia','legio-titanicus','daemons-of-the-ruinstorm','cults-abominatio','battlefield-fortifications']
 const ficon=['crest','flag','infantry','track','weapon','elite','heavy','low','wing','fort']
 const facTile=(k,ic)=>`<a href="#${k}" title="${esc(auxFactions[k]||cats[k])}">${icon(ic,21)}<b>${cats[k]}</b><small>${cards.filter(d=>d.c===k).length}</small></a>`
 return `<div class="banner"><div><div class="eyebrow">黑暗纪年 <span>◆</span> 第三版　·　军团档案馆</div><h1>荷鲁斯之乱</h1>${searchBtn()}</div></div>
 <div class="inside landing">${mineStrip()}<div class="quick"><button data-part="legions">叛乱军团</button><button data-part="loyal">忠诚军团</button><a href="#units">军团通用</a><a href="#others">黑盾与游侠骑士</a></div>
 ${header('各方势力','<a class="more" href="#all">全部 '+cards.length+' 张单位卡 '+icon('next',14)+'</a>')}
 <div class="roles facgrid">${pos.map((f,i)=>facTile(f,ficon[i])).join('')}</div>
 <section id="partlegions">${header('叛乱军团',switches)}${armies(legions)}</section>
 <section id="partloyal">${header('忠诚军团')}${armies(friends)}</section>
 ${header('战场位置','<a class="more" href="#all">全部单位 '+icon('next',14)+'</a>')}
 <div class="roles">${Object.entries(roles).map(([r,label],i)=>`<a href="#all/${i}" title="${r}">${rolePicture(label)}${label}<small>${roleCount(r)}</small></a>`).join('')}</div>
 <footer>三版资料 · 2026 年 12 月 23 日　<a href="#about">来源及译名说明</a></footer></div>`
}
function row(e,mixed=false){
 const sub=mixed?listName(e):e.kind==='单位'&&e.fac!=='Common'?factions[e.fac]:''
 const unit=e.kind==='单位',l=unit&&legion(e.c)
 const scene=unit?`<span class="unit-scene">${modelsView.thumb(e)}${icon(roleico[Object.keys(roles).indexOf(e.role)],34)}</span>`:''
 return `<div class="entryrow${unit?' unitrow':''}"${l?' style="--hue:'+l.color+'"':''}><a href="#e/${e.id}">${scene}<div>${esc(e.t)}<small>${esc(e.en)}${sub?'　·　'+esc(sub):''}</small></div>${point(e)}</a>${bookmark(e)}</div>`
}
const asrows=(res,mix=false)=>`<div class="rows">${res.map(e=>row(e,mix)).join('')}</div>`
function groups(c){
 if(c==='org')return org.groups
 if(c==='rules')return [...new Set(rcards.map(r=>r.cat))]
 if(auxFactions[c])return Object.values(roles).filter(g=>cards.some(d=>d.c===c&&d.g===g))
 if(c==='units'||c==='all')return Object.values(roles)
 if(c==='weapons')return [...new Set(wcards.map(w=>w.group))]
 if(c==='traits')return [...foes,...allies].filter(f=>traits3[f]?.length).map(f=>factions[f])
 if(legion(c))return ['专属单位','军团规则']
 return []
}
const subtabs=(c,gs)=>gs.length?`<div class="tabs"><a class="${group===''?'active':''}" href="#${c}">全部</a>${gs.map((g,i)=>`<a href="#${c}/${i}" class="${group===g?'active':''}">${esc(g)}</a>`).join('')}</div>`:''
function ruleList(arr){
 return arr.map(e=>`<section class="law"><div><div class="kicker">${esc(e.type||e.cat||'通用特规')}</div><a href="#e/${e.id}"><b>${esc(e.t)}</b> <span>${esc(e.en)}</span></a>${bookmark(e)}</div><p>${esc(e.summary)}</p>${link(e.url)}</section>`).join('')
}
function groupUnits(arr){
 return Object.values(roles).map(g=>{
  const items=arr.filter(e=>e.g===g)
  return items.length?header(g,'<span class="subcount">'+items.length+'</span>')+asrows(items):''
 }).join('')
}
// Weapon traits decide the category; weapons without a telling trait go by their name.
const traitFamily=[['Bolt','爆弹'],['Missile','导弹与火箭'],['Plasma|Disintegrator','等离子'],['Melta','热熔与聚变'],['Volkite','爆燃'],['Flame|Phosphex','火焰与喷吐'],['Las','激光与光矛'],['Auto','自动与速射'],['Graviton|Conversion|Particle|Arc|Sonic|Stasis|Haywire','重力、转换与异种能量'],['Rad|Needle','辐射与针刺'],['Psychic|Immaterial','灵能与法术']]
const weaponFamily=w=>(w.group==='远程武器'&&traitFamily.find(([t])=>new RegExp('\\b('+t+')\\b').test(w.row[7]))?.[1])||{'电弧、高斯与离子':'重力、转换与异种能量','尖刺与碎片':'辐射与针刺'}[family(w.en,w.cn,w.group==='近战武器')]||family(w.en,w.cn,w.group==='近战武器')
const book=url=>url?.split('/factions/')[1]?.split(/[/#]/)[0]||''
// The long lists: what they contain and how it is sorted. See browse.js.
const bigLists={
 cards(c){
  const order=Object.keys(factions),place=e=>order.indexOf(e.fac),own=cards.filter(e=>c==='all'||e.c===c),names=c==='all'?Object.values(roles):Object.values(roles).filter(g=>own.some(e=>e.g===g))
  return {k:c,unitHue:f=>legion(f?facid(f):c)?.color||'#755538',word:'个单位',hint:'查找单位，中英文均可',filters:c==='all'?[{k:'f',n:'派系',all:'全部派系',opts:Object.entries(factions).filter(([f])=>own.some(e=>e.fac===f))}]:[],
   groups:names.map(g=>['',g]),items:own.sort((a,b)=>place(a)-place(b)).map(e=>({s:'',g:e.g,b:factions[e.fac],f:e.fac,t:e.t,q:norm([e.t,e.en,e.oldname,factions[e.fac]].join(' ')),x:e})),draw:ys=>asrows(ys.map(y=>y.x))}
 },
 weapons(){
  const items=wcards.map(w=>({s:w.group,g:weaponFamily(w),f:book(w.url),t:w.t,q:norm(w.t+' '+w.en+' '+weaponLabel(w.row[7])),x:w})),books=[...new Set(items.map(x=>x.f))].filter(Boolean)
  return {k:'weapons',word:'条属性',hint:'查找武器或特质，中英文均可',filters:isDemo?[]:[{k:'f',n:'军书',all:'全部军书',opts:books.map(b=>[b,cats[b]||'阿斯塔特军团'])}],groups:familyGroups(items),items,draw:ys=>wpGrid(ys.map(y=>y.x),true)}
 },
 rules:()=>({k:'rules',word:'条规则',hint:'按名称查找特规与能力',groups:groups('rules').map(g=>['',g]),items:rcards.map(r=>({s:'',g:r.cat,t:r.t,q:norm(r.t+' '+r.en),x:r})),draw:ys=>asrows(ys.map(y=>y.x))}),
 traits:()=>({k:'traits',word:'条规则',most:24,hint:'按名称查找军团规则',groups:groups('traits').map(g=>['',g]),items:tcards.map(r=>({s:'',g:factions[r.fac],t:r.t,q:norm(r.t+' '+r.en),x:r})),draw:ys=>ruleList(ys.map(y=>y.x))}),
 gear(){
  const from=[[31,'毁灭风暴恶魔'],[23,'机械教护军'],[18,'太阳辅助军'],[10,'帝国民兵'],[0,'阿斯塔特军团']],of=i=>isDemo?'':acards[i].add?acards[i].fac?'军团专属武备':'阿斯塔特军团':from.find(([n])=>i>=n)[1]
  return {k:'gear',word:'张价目表',hint:'按名称查找价目表',groups:[...new Set(acards.map((_,i)=>of(i)))].map(g=>['',g]),items:acards.map((e,i)=>({s:'',g:of(i),t:e.t,q:norm(e.t+' '+e.en),x:e})),draw:ys=>asrows(ys.map(y=>y.x))}
 }
}
function listing(c){
 const l=legion(c),gs=groups(c),at=location.hash.slice(1).split('/')[1]
 let head=l?`<div class="army wide army-${l.id.startsWith('l')?'loyal':l.pic}" style="--hue:${l.color}">${plate(l,true)}</div>`:`<h1>${cats[c]}</h1>`
 if(auxFactions[c])head+=`<div class="enname">${esc(auxFactions[c])} · ${cards.filter(d=>d.c===c).length} 张单位卡</div>`
 if(l||auxFactions[c]||c==='units')head+='<div class="bar6">'+link6('org/'+group6(cards.find(e=>e.c===c)),'派系编制','list')+link6('build','选单位写军表','plus')+'</div>'
 let body=''
 if(['stars','history'].includes(c)){
  const arr=prefs[c].map(i=>byID[i]).filter(Boolean)
  body=arr.length?asrows(arr,true):`<div class="empty">${icon(c==='history'?'clock':'star',36)}<strong>${c==='history'?'还没有查看记录':'还没有星标'}</strong>${c==='history'?'查看过的条目会出现在这里。':'点击条目旁的星标，就能在这里找到它。'}<a class="btn" href="#home">浏览档案</a></div>`
 }else if(l){
  const units=cards.filter(e=>e.c===c),laws=[...tcards.filter(e=>e.c===c),...rcards.filter(r=>r.prime?.fac&&facid(r.prime.fac)===c)]
  body=(group==='军团规则'?'':groupUnits(units))+(group==='专属单位'?'':header('军团规则')+ruleList(laws))
 }else body=browse(bigLists[c]?bigLists[c]():bigLists.cards(c),at)
 return bar(c)+`<div class="inside catalog">${head}${l?subtabs(c,gs):''}${body}</div>`
}


const weaponWords={
 Pistol:'手枪',Breaching:'破袭',Blast:'爆炸',Ordnance:'军械',Stun:'震晕',Barrage:'弹幕',Pinning:'压制',Poisoned:'剧毒',Panic:'恐慌',Heavy:'重型',Armourbane:'破甲',Suppressive:'压制射击','Rapid Tracking':'快速追踪',Skyfire:'对空',Overload:'过载',Precision:'精准','Shot Selector':'弹种切换',Combi:'复合',Template:'模板',Limited:'限用',Melta:'热熔',Deflagrate:'爆燃',Shock:'震荡','Macro-auspex':'宏型探测仪',Phage:'侵蚀',Shred:'撕碎',Rending:'撕裂',Force:'立场','Critical Hit':'致命命中','Duellist’s Edge':'决斗优势','Reaping Blow':'横扫',Detonation:'起爆',Impact:'冲击',Aflame:'燃烧',Thunderstrike:'雷击',Conduit:'导引',Pinned:'遭压制',Stunned:'震晕',Suppressed:'火力压制',
 Assault:'突击',Phosphex:'磷化',Auto:'自动',Bolt:'爆弹',Flame:'火焰',Plasma:'等离子',Volkite:'爆燃武器',Graviton:'重力',Conversion:'转换',Disintegrator:'粉碎',Las:'激光',Missile:'导弹',Guided:'制导','Guided Missile':'制导导弹',Particle:'粒子',Rad:'辐射',Sonic:'音波',Psychic:'灵能',Xenos:'异形',Needle:'针刺',Stasis:'静滞',Chain:'链锯',Bayonet:'刺刀',Charnabal:'剔骨',Power:'动力','Sword of the Order':'骑士团之剑',None:'无'
}
Object.assign(weaponWords,Object.fromEntries(rcards.map(r=>[r.en,r.t])),{'Macro-Auspex':'大型探测仪',"Duellist's Edge":'决斗优势',Hellstorm:'地狱风暴',Immaterial:'非实体',Strategic:'战略',Arc:'电弧',Shock:'震荡',Disruption:'干扰'})
const wpKeys=w=>[...new Set(w.row[6].replaceAll("'",'’').replace(/\([^)]*\)/g,'').split(',').map(t=>ruleKey(t.trim())).filter(k=>ruleMap.has(k)))]
const weaponHelp=ws=>{
 const codes=[...new Set(ws.flatMap(wpKeys))]
 return codes.length?`<div class="wphelp">${codes.map(k=>{
 const r=ruleMap.get(k);return `<details><summary>${esc(r.t)}<small>${esc(r.en)}</small></summary><p>${simpleText(r.summary)}</p></details>`
 }).join('')}</div>`:''
}
const weaponLabel=s=>s.replaceAll("'",'’').replace(/[A-Za-z][A-Za-z’\-]*(?: [A-Za-z’\-]+)*/g,m=>weaponWords[m]||m).replaceAll(', ','、')
const weaponMap=new Map()
for(const w of wcards){
 const k=norm(w.en.split(' - ')[0])
 if(!weaponMap.has(k))weaponMap.set(k,[])
 weaponMap.get(k).push(w)
}
function wpGrid(items,marks=false){
 return ['远程武器','近战武器'].map((g,i)=>{
  const data=items.filter(w=>w.group===g)
  if(!data.length)return ''
  const titles=i?['先攻修正','攻击修正','力量修正','穿甲','伤害']:['射程','火力','远程力量','穿甲','伤害']
  return `<div class="xscroll" tabindex="0"><table class="wp3"><thead><tr><th>${g}</th>${data[0].header.slice(1,6).map((s,k)=>`<th title="${titles[k]}">${esc(s)}</th>`).join('')}<th>特殊规则 / 特质</th>${marks?'<th></th>':''}</tr></thead><tbody>${data.map(w=>`<tr><td><a href="#e/${w.id}">${esc(w.t)}<small>${esc(w.en)}</small></a></td>${w.row.slice(1,6).map(n=>'<td>'+esc(n)+'</td>').join('')}<td title="${esc(w.row.slice(6).join(' / '))}">${esc(weaponLabel(w.row[6]))}<small>${esc(weaponLabel(w.row[7]))}</small></td>${marks?'<td>'+bookmark(w)+'</td>':''}</tr>`).join('')}</tbody></table></div>`
 }).join('')
}
function priceList(d){
 return `<div class="rows">${d.items.map(x=>{
  const item=weaponMap.get(norm(x.en))?.[0]||findRule(x.en)
  return `<div class="entryrow prices"><div>${item?`<a href="#e/${item.id}">${esc(x.cn)}</a>`:esc(x.cn)} <span>${esc(x.en)}</span>${x.note?'<small>'+esc(x.note)+'</small>':''}</div><b>${esc(x.cost)}${x.cost==='免费'?'':' 分'}</b></div>`
 }).join('')}</div>`
}
function stats(e){
 const vehicle=e.models[0].length===8
 const heads=vehicle?['型号','M','BS','前','侧','后','HP','运力']:['型号','M','WS','BS','S','T','W','I','A','LD','CL','WP','IN','SAV','INV']
 const desc=vehicle?['','移动','射击','正面装甲','侧面装甲','背面装甲','结构点','运输容量']:['','移动','近战','射击','力量','韧性','生命','先攻','攻击次数','领导力','冷静','意志','智力','护甲保护','无敌保护']
 const shaped={10:['型号','M','WS','BS','S','前','后','I','A','HP'],7:['部位','M','BS','主装甲','暴露','HP','运力'],5:['型号','装甲','HP','BS','运力'],4:['型号','装甲','HP','BS'],3:['型号','装甲','HP']}[e.models[0].length]
 if(shaped){heads.splice(0,heads.length,...shaped);desc.splice(0,desc.length,...shaped.map(k=>({M:'移动',WS:'近战',BS:'射击',I:'先攻',A:'攻击次数',S:'力量',HP:'结构点'})[k]||k))}
 const name=(m,i)=>`<span title="${esc(m[0])}">${esc(e.modelCn[i].split(' (⌀')[0])}</span>${m[0].includes('(⌀')?'<small>⌀'+esc(m[0].split('(⌀')[1].replace(')',''))+'</small>':''}`
 const main=`<div class="xscroll stats3" tabindex="0"><table class="stat"><tr>${heads.map((h,j)=>`<th title="${desc[j]}">${h}</th>`).join('')}</tr>${e.models.map((m,i)=>'<tr><td>'+name(m,i)+'</td>'+m.slice(1).map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')}</table></div>`
 const mini=`<div class="ministats">${e.models.map((m,i)=>`<div><b>${name(m,i)}</b><div class="statcells" style="--cells:${shaped?shaped.length===10?5:shaped.length-1:7}">${m.slice(1).map((v,k)=>`<div><small>${heads[k+1]}</small>${esc(v)}</div>`).join('')}</div></div>`).join('')}</div>`
 return main+mini
}
function blockTitle(text,id){return `<h2 class="subhead" id="part${id}">${esc(text)}</h2>`}
function unitSection(e){
 const summary=e.cnType.map(esc).join('　/　')
 const pics=e.pics.map(n=>pic(n,e.t,'model')).join('')
 const weps=[...new Set(e.gear.flatMap(([,g])=>g.flatMap(w=>w[2])))].map(i=>wcards[i])
 const jumps=[['组成与装备','gear'],['特殊规则','rule'],...(e.effects.length||e.related.length?[['装备与反应','effect']]:[]),...(weps.length?[['武器属性','weapon']]:[]),...(e.opts.length?[['换装选项','option']]:[])]
 const gear=e.gear.map(([sub,items])=>(sub?'<h3>'+esc(sub)+'</h3>':'')+'<div class="equip">'+items.map(([en,cn,idx])=>{
  const inside=`${esc(cn)}${en!==cn?'<small>'+esc(en)+'</small>':''}`
  return idx.length?`<a href="#e/${wcards[idx[0]].id}">${inside}</a>`:`<span>${inside}</span>`
 }).join('')+'</div>').join('')
 const rules=e.rules.map(([sub,items])=>(sub?'<h3>'+esc(sub)+'</h3>':'')+items.map(en=>{
  const r=findRule(en)
  const variable=en.match(/\((\d+\+?|D[36](?:\+\d+)?|A|I|T|S)\)/)?.[1]
  const resolved=variable&&r?r.summary.replace(/X/g,variable):r?.summary
  return r?ruleLine(ruleCN(en),en,resolved,r):'<p class="note">无额外特殊规则</p>'
 }).join('')).join('')
 const factionRules=tcards.filter(r=>r.fac===e.fac&&r.type==='军团特规')
 const side=e.effects.map(([en,cn,s])=>ruleLine(cn,en,s)).join('')+detailRules(e.related)
 const opt=e.opts.map(o=>`<li>${o.map(([txt,cost],j)=>`<div class="${j?'optline':''}">${esc(txt)}${cost?'<b>'+esc(cost)+'</b>':''}</div>`).join('')}</li>`).join('')
 return `<div class="unithead heresy-head ${pics?'paired':''}"><div><p class="kicker">${esc(factions[e.fac])}　/　${esc(e.g)}　${esc(e.role)}</p><div class="utitle"><h1>${esc(e.t)}</h1>${point(e)}</div><div class="enname">${esc(e.en)}</div><p class="kind" title="${esc(e.types.join(' · '))}">${summary}</p><div class="tags">${e.cnTraits.filter(s=>s!=='无').map((s,i)=>`<span title="${esc(e.traits[i])}">${esc(s)}</span>`).join('')}</div></div>${modelsView.hero(e)}${pics?'<div class="models">'+pics+'</div>':''}</div>
 ${stats(e)}<div class="jump">${jumps.map(([s,j])=>`<button data-part="${j}">${s}</button>`).join('')}</div>
 <article>${blockTitle('组成与装备','gear')}<p title="${esc(e.composition)}">${esc(e.cnComp)}</p>${e.extra.map(s=>'<p class="moremodels">'+esc(s)+'</p>').join('')}${e.notes.map(s=>'<p class="fieldnote">'+esc(s)+'</p>').join('')}${gear}
 ${blockTitle('特殊规则','rule')}${rules}
 ${factionRules.length?`<div class="wphelp factionfold"><details><summary>同军团规则 <small>${esc(factions[e.fac])} · 按所属分队适用</small></summary>${factionRules.map(r=>ruleLine(r.cn,r.en,r.summary,r)).join('')}</details></div>`:''}
 ${side?blockTitle('装备与反应','effect')+side:''}
 ${weps.length?blockTitle('武器属性','weapon')+wpGrid(weps)+weaponHelp(weps):''}
 ${opt?blockTitle('换装选项','option')+'<ol class="opts">'+opt+'</ol>':''}
 ${e.arm.length?'<h3>相关价目表</h3>'+asrows(e.arm.map(i=>acards[i])):''}
 <p class="note">X 取条目括号内的数值、属性或对象。换装条件及例外按卡片简列。${link(e.url,'核对三版原卡')}</p></article>`
}
function readEntry(e){
 let body='',also=[]
 const unit=e.kind==='单位'
 if(unit)body=unitSection(e)
 else{
  body=`<div class="kicker">${esc(listName(e))}</div><h1>${esc(e.t)}</h1><div class="enname">${esc(e.en)}</div>`
  if(e.kind==='武器'){
   const similar=weaponMap.get(norm(e.en.split(' - ')[0])).filter(w=>w.url===e.url||w.id===e.id||!e.en.includes(' - ')&&e.en!==w.en)
   body+=wpGrid(similar)+weaponHelp(similar)
   body+='<p class="note">'+(e.group==='远程武器'?'R 射程　FP 火力　RS 远程力量':'IM 先攻修正　AM 攻击修正　SM 力量修正')+'　AP 穿甲　D 伤害</p>'
   also=cards.filter(c=>c.gear.some(([,g])=>g.some(w=>w[2].includes(e.id-2000))))
  }else if(e.kind==='装备表'){
   body+=priceList(e)
   also=cards.filter(c=>c.arm.includes(e.id-5000)||choices6.get(c.id).some(g=>g.arm===e))
  }else{
   body+=`<div class="summary">${simpleText(e.summary)}</div>`
   also=e.kind==='特规'?cards.filter(c=>c.related.includes(e.code)||c.rules.some(([,rs])=>rs.some(n=>findRule(n)?.id===e.id))):tcards.filter(c=>c.fac===e.fac&&c!==e)
  }
  if(e.kind==='特规'){
   const arsenal=wcards.filter(w=>wpKeys(w).includes(e.code))
   if(arsenal.length)body+=header('使用此特规的武器','<span class="subcount">'+arsenal.length+'</span>')+asrows(arsenal)
  }
  body+=moreRule(e)
  if(also.length)body+=header(({'武器':'已匹配的初始装备单位','装备表':'使用此表的单位','特规':'拥有此规则的单位','军团规则':'同军团规则'})[e.kind],'<span class="subcount">'+also.length+'</span>')+asrows(also,true)
 }
 return bar(e.c,e.t)+`<div class="inside paper"><div class="readtools"><a href="#${e.c}">${icon('back',15)}${cats[e.c]}</a>${link(e.url,'原文')}${bookmark(e,true)}</div>${unit?'<div class="bar6">'+btn6('add:'+e.id,'加入军表','plus','solid6')+ownBtn(e)+link6('tactics/'+e.id,'战术试算','lab')+journalLink('planning','加入愿望单','unit-'+e.fac+'/'+e.key)+link6('army','我的军表','flag')+link6('org/'+group6(e),'派系编制','list')+photoInput(e)+'</div>':''}${body}<footer><a href="#about">第三版 · 数据来源与说明</a><button data-do="top">回到顶部 ↑</button></footer></div>`
}
function about(){
 if(isDemo)return bar('about')+`<div class="inside paper"><h1>军团档案馆</h1>
 <p>开源演示版使用虚构示例数据，供测试操作。单位、武器与分值均非正式对战资料。</p>
 <p>数据保存在当前浏览器。导出的军表为纯文本，不包含照片。换装和编制有部分自动检查，军书例外需人工核对。</p>
 <p>${link('https://github.com/ZedekiahS/warhammer-collection','项目源码与说明')}</p></div>`
 const faq='https://assets.warhammer-community.com/eng_12_10_the_horus_heresy_faq_oct_26-hxv2ih4ies-cnazdtk3xf.pdf'
 return bar('about')+`<div class="inside paper"><h1>版本与来源</h1>
 ${header('荷鲁斯之乱 · 黑暗纪年第三版')}
 <p>本地版按 Wahapedia 三版资料整理，采集于 2026 年 12 月 23 日（UTC）。阿斯塔特军团 332 张单位卡，含 140 张通用卡、18 个军团的 189 张专属卡，以及黑盾和游侠骑士共 3 张。其余 10 个分类有 222 张单位卡。跨军表的同名卡分别保留。</p>
 <p>共 ${cards.length} 张单位卡，含 ${wcards.length} 条武器属性、${rcards.length} 条特规及能力解说、${acards.length} 张换装表、${org.tabs.length} 张分队编制表和 90 条军团规则摘要。武器的不同模式分行显示。单位卡中可直接阅读规则，武器表下方可展开各项特规。</p>
 <p>网页数据保存在本文件内。原文链接需要联网。可用 <kbd>/</kbd> 或 <kbd>Ctrl K</kbd> 搜索中英名称和规则，用星标保存常用条目，在「我的收藏」登记已有模型。收藏、星标、最近查看、军队和个人照片保存在当前浏览器，移动文件或清除浏览器数据可能导致记录不可用。</p>
 ${header('译名与适用范围')}
 <p>中文名参考「钻石」等 30K 玩家整理的旧版译稿。新名词采用暂译或保留英文，模型参考图和叛乱军团涂装图来自所提供的 Word 文档。忠诚军团立绘取自 Games Workshop 的《忠诚军团涂装指南》第 2 至 10 页。图中装备可能与三版不同。旧稿的分值和规则不参与三版数据计算。</p>
 <p>单位特殊规则按实战条件和结算步骤整理，未逐句翻译背景、完整核心流程或所有派系军书。卡内特规的 X 已尽量代入实际数值，索引页保留通式。本地可查各派系编制、核心灵能、千子秘法和机械神术。部分军书特例、学派、起源、教义与任务限制仍需核对。军表按卡面费用累计，手动调分用于例外，基础检查不能代替军表审核。分歧处请核对「原文」，正式对战以 GW 现行军书和勘误为准。本文件为玩家个人查阅整理，未接入自动更新。</p>
 ${header('查阅原始资料')}<div class="sources">${link("https://assets.warhammer-community.com/the_horus_heresy_loyalist_astartes_painting_guide_2025-ungpknlrf5-ef7nrgghdj.pdf","Games Workshop · 忠诚军团涂装指南")}${link(root+'datasheets.html','Wahapedia · 三版阿斯塔特军团单位合订页')}${link(root,'Wahapedia · 军团规则和武备库')}${link('https://wahapedia.ru/heresy3/the-rules/armoury-of-the-age-of-darkness/','Wahapedia · 三版特规与武备')}${Object.entries(auxFactions).map(([slug,en])=>link('https://wahapedia.ru/heresy3/factions/'+slug+'/','Wahapedia · '+factions[en])).join('')}${link('https://assets.warhammer-community.com/eng_04-08_warhammer_the_horus_heresy_legacies_of_the_age_of_darkness-kwblao0gdd-aidm8yitdu.pdf#page=84','官方《黑暗纪年遗产》· 火翼谜团结社')}${link('https://www.warhammer-community.com/en-gb/downloads/warhammer-the-horus-heresy/','Games Workshop · 官方下载中心')}${link(faq,'官方三版 FAQ 与勘误 · 2026 年 10 月')}${link('https://www.warhammer-community.com/en-gb/articles/3tbigtcq/new-core-mission-pack-for-warhammer-the-horus-heresy/','官方核心任务包与备选主分队 · 2026 年 11 月')}</div></div>`
}


const rosterKey=storagePrefix+'liber-cn-rosters-v1',charts=org.tabs
function readMission6(a){
 if(org.missions&&!a.mission&&['core','allowed'].includes(a.titanMission)){
  a.mission=a.titanMission==='allowed'?'explicitTitan':'core'
  delete a.titanMission
 }
}
const blankArmy=n=>({name:'第 '+n+' 战斗群',limit:3000,fac:'',side:'',dets:[{k:0,fac:'',rows:[]}],at:0})
let armies={active:0,lists:[blankArmy(1)]},saveError=false,lastBank6
try{
 lastBank6=localStorage.getItem(rosterKey)
 const raw=JSON.parse(lastBank6||'null')
 if(raw?.lists?.[raw.active]){raw.lists.forEach(readMission6);armies=raw}
}catch{saveError=true;showNotice('无法读取已存军队，本次编辑不落盘。')}
let draftView6
const force=()=>draftView6??armies.lists[armies.active],det=()=>force().dets[force().at]
const allRows=()=>force().dets.flatMap(d=>d.rows)
function keep(){
 if(saveError)return
 try{
  if(ruleImpact.changedBank(rosterKey,lastBank6)){saveError=true;showNotice('另一页面已更新军表，本次修改未保存。请刷新后核对。');return}
  const text=JSON.stringify(armies)
  localStorage.setItem(rosterKey,text);lastBank6=text
 }
 catch{saveError=true;showNotice('浏览器存储不可用，请导出当前军表。')}
 keepBrief()
}
const opt6=(v,n,b)=>`<option value="${esc(v)}" ${String(v)===String(b)?'selected':''}>${esc(n)}</option>`
const field=(s,x)=>`<label class="field6"><span>${esc(s)}</span>${x}</label>`
const btn6=(id,s,ic='',cls='')=>`<button class="act6 ${cls}" data-run="${esc(id)}">${ic?icon(ic,16):''}${esc(s)}</button>`
const link6=(id,s,ic='',cls='')=>`<a class="act6 ${cls}" href="#${id}">${ic?icon(ic,16):''}${esc(s)}</a>`
const commonFactions6=[...foes,...allies,'Blackshields'].filter(f=>factions[f])
const inArmy=(e,fac)=>!fac||e.fac===fac||e.fac==='Common'&&commonFactions6.includes(fac)
const facOpts=(selected,blank='全部派系')=>opt6('',blank,selected)+Object.entries(factions).map(([k,v])=>opt6(k,v,selected)).join('')
const policy=org.policy
const hasTag=(e,t)=>e.roster.tags.includes(t)
const group6=e=>e?.roster.book??0
const orgId=fac=>group6(cards.find(e=>e.fac===fac))
const armyChoices=a=>Object.entries(policy.choices||{}).filter(([k,s])=>
 (s.always|| (s.primary!=null?a.dets[0].k===s.primary:a.dets.some(d=>chartIndex(d).i===s.book||orgId(d.fac||a.fac)===s.book||d.rows.some(r=>group6(byID[r.id])===s.book))))&&
 (!s.requires||a.dets.some(d=>d.rows.some(r=>hasTag(byID[r.id],s.requires)))||a[k]))
const choiceSpec=s=>s.sameAs?policy.choices[s.sameAs]:s
const cultOf=r=>byID[r.id].roster.cult||r.cult
const heretic6=r=>hasTag(byID[r.id],'heterodox')||r.heterodox==='yes'
const reserved6=e=>Object.values(policy.bonuses).find(b=>b.reserved&&hasTag(e,b.reserved))?.reserved
const chartText=t=>`<div class="slots6">${Object.keys(t.slots).map(k=>`<span>${roles[k]} ×${t.slots[k]}${t.primes[k]?'<b> ◆'+t.primes[k]+'</b>':''}</span>`).join('')}</div>`
const further6={5:'骑士阶级',2:'民兵起源',3:'辅助军教义',7:'机械神术',9:'以太领域'}
function orgMore(i){
 const rs=rcards.filter(r=>r.cat===further6[i]||r.cat==='专属优选'&&r.url.startsWith(org.links[i]))
 if(!rs.length)return ''
 return header((i===7?'机械神术与专属优选':further6[i])||'专属优选','<span class="hint6">'+rs.length+' 条</span>')+'<div class="wphelp">'+rs.map(r=>`<details><summary>${esc(r.t)}<small>${esc(r.en)}</small></summary><p>${simpleText(r.summary)} <a class="more" href="#e/${r.id}">查看条目</a></p></details>`).join('')+'</div>'
}
function orgPage(){
 const i=Math.max(0,org.groups.indexOf(group)),ts=charts.filter(t=>t.i===i)
 return bar('org')+`<div class="inside catalog desk6"><div class="kicker">远征编制　/　${charts.length} 张编制表</div><h1>派系编制</h1><div class="tools6">${field('查看军书',`<select id="orgIndex">${org.groups.map((s,k)=>opt6(k,s,i)).join('')}</select>`)}${link6('army','我的军表','flag')}</div>
 ${header(org.groups[i],link(org.links[i],'原文'))}<div class="guide6">${org.guides[i].split('\n').map(l=>'<p>'+esc(l)+'</p>').join('')}</div>
 ${i?link6('org/0','通用编制及优选增益','book'):''}${i===1?link6('traits','军团规则','flag'):''}
 ${orgMore(i)}${ts.length?header('分队位置')+'<p class="hint6">◆ 显示该位置中可获优选增益的格数，已包含在总数内。</p>':''}
 ${ts.map(t=>`<section class="chart6"><div class="kicker">${t.fac?factions[t.fac]+'　/　':''}${t.typ}分队</div><h3>${esc(t.cn)} <small>${esc(t.en)}</small></h3>${chartText(t)}${t.note?'<p>'+esc(t.note)+'</p>':''}</section>`).join('')}</div>`
}
const psyMap={fateweaving:'Metamorphise|Phasewarp|Warpshield',enraptura:'Beguile|Malignity',biomancy:'Biomantic Rage|Biomantic Slam',pyromancy:'Wildfire|Conflagration',telekinesis:'Force Barrier|Immovable Force',divination:'Every Strike Foreseen|Foresight’s Blessing',telepathy:'Mind-burst|Cursed Whispers',thaumaturgy:'Resurrection|Tranquillity',stormcalling:'Call of the Wind|Unseen Bolt',runecasting:'Stormwrought|Wrath of the Death Wolf',anathematadiscipline:'Void Darts',diabolismdiscipline:'Hellfire',raptora:'Crushing Force',pyrae:'Burning Grasp',pavoni:'Bloodboil',athanaean:'Emanation of Dread',theprosperinearcana:'Raptora|Pyrae|Pavoni|Corvidae|Athanaean|Osiraean'}
function schoolDetail(r){
 if(!psyMap[r.code])return ''
 const ks=psyMap[r.code].split('|').map(ruleKey),ws=wcards.filter(w=>ks.includes(ruleKey(w.en)))
 return detailRules(ks.filter(k=>k!=='malignity'))+wpGrid(ws)+weaponHelp(ws)
}
function moreRule(e){
 if(e.kind==='特规')return schoolDetail(e)
 if(e.kind==='装备表')return detailRules(e.items.map(it=>ruleKey(it.en)).filter(k=>ruleMap.has(k)))
 return ''
}
modelsView.start(storagePrefix+'liber-cn-models',e=>e.id,showNotice,e=>e.pics.length?
 `<img loading="lazy" src="${source(e.pics[0])}" alt="${esc(e.t)}">`:icon(roleico[Object.keys(roles).indexOf(e.role)],34))
const thumb=e=>modelsView.thumb(e,'hh')
const rosterThumb=e=>e.pics.length?thumb(e):modelsView.thumb(e)
const photoInput=e=>modelsView.input(e)
const sum6=rows=>rows.reduce((a,r)=>a+price6(r),0)
const sign6=n=>n===0?'免费':(n>0?'+':'')+n+' 分'
function meter(){
 const a=force(),rows=allRows(),sum=sum6(rows),left=a.limit-sum
 return `<div class="meter6"><div><strong>${sum.toLocaleString('zh-CN')}</strong> / ${a.limit.toLocaleString('zh-CN')} 分</div><span class="${left<0?'warn6':''}">${rows.length} 个单位　·　${left<0?'超出 '+(-left):'剩余 '+left} 分</span><div class="track6"><i style="width:${Math.min(100,100*sum/a.limit)}%"></i></div></div>`
}
// opened: '0:2' the third unit of the first detachment, 'd1' the settings of a detachment, '+' the detachments to add, '' the settings of the roster
let opened='',recentRemove=null
const tag6=d=>charts[d.k].cn+(d.fac?' · '+factions[d.fac]:'')
const detOpts=selected=>force().dets.map((d,i)=>opt6(i,(i+1)+'  '+tag6(d),selected)).join('')
function unitCard(e){
 const num=allRows().filter(r=>r.id===e.id).length
 return `<section class="tile6"><a class="view6" href="#e/${e.id}">${thumb(e)}<div><small>${factions[e.fac]} · ${e.g}</small><h3>${esc(e.t)}</h3><small>${esc(e.en)}</small>${ownOf(e.id).length?`<small class="have6">已拥有 ${ownSum(ownOf(e.id)).models} 个模型</small>`:''}</div></a><div class="actions6">${point(e)}${bookmark(e)}${btn6('add:'+e.id,num?'已选 '+num:'加入','plus')}</div></section>`
}
function favorites(){
 const arr=prefs.stars.map(i=>byID[i]).filter(Boolean),units=arr.filter(e=>e.kind==='单位'),rest=arr.filter(e=>e.kind!=='单位')
 return bar('stars')+`<div class="inside catalog desk6"><h1>我的星标</h1><div class="tools6">${link6('army','我的军表','flag')}${field('加入当前军表 · '+force().name,`<select id="at6">${detOpts(force().at)}</select>`)}</div>${units.length?header('星标单位')+'<div class="tiles6">'+units.map(unitCard).join('')+'</div>':''}${rest.length?header('武器与规则')+asrows(rest,true):''}${!arr.length?`<div class="empty">${icon('star',36)}<strong>还没有星标</strong>点击单位或规则旁的星标，即可在这里快速查阅。${link6('all','浏览全部单位','units')}</div>`:''}</div>`
}
// Group and item indices are also the persisted keys of a collection or roster.
function groups6(e){
 return e.roster.groups.map(g=>g.table==null?g:{...g,arm:acards[g.table]})
}
const choices6=new Map(cards.map(e=>[e.id,groups6(e)]))
const groupsFor=r=>choices6.get(r.id)
function lines6(r){
 const ls=[]
 groupsFor(r).forEach((g,i)=>g.items.forEach((v,j)=>{
  const n=r.count[i+'-'+j]||0
  if(n)ls.push({i,j,code:i+'-'+j,g,n,v,sub:v.v*n})
 }))
 return ls
}
// One count per model type, including growth and replacements in the chosen loadout.
function bodies(r){
 const n=[...byID[r.id].roster.base]
 for(const {v,n:qty} of lines6(r))v.delta?.forEach((delta,i)=>n[i]+=delta*qty)
 return n
}
const nModels=r=>bodies(r).reduce((a,b)=>a+b,0)
function held(r,ok,from){
 const n=bodies(r),stock=byID[r.id].roster.stock,all=n.every((_,i)=>ok(i))
 const sum=items=>from.reduce((s,k)=>s+(items?.[k]||0),0)
 let have=n.reduce((s,m,i)=>s+(ok(i)?m*sum(stock[i]):0),0)
 for(const {v,n:qty} of lines6(r))have+=qty*(sum(v.gives)-(all?sum(v.takes):0))
 return Math.max(0,have)
}
// Why the armoury choice `l` does not suit the unit or the army
function misfit(l,r,d){
 const e=byID[r.id],x=l.v.arm,leg=legOf(r,d),rows=allRows(),mine=lines6(r).filter(o=>o.v.arm),named=ids=>ids.some(k=>r.count[k]),ok=o=>i=>o.v.arm.models.includes(i),sum=xs=>xs.reduce((s,o)=>s+o.n*(o.v.arm.uses||1),0)
 const models=bodies(r).reduce((s,k,i)=>s+(ok(l)(i)?k:0),0),out=[]
 if(l.v.leg&&leg&&leg!==l.v.leg)out.push('限'+factions[l.v.leg])
 if(x.side&&(force().side&&force().side!==x.side||e.roster.side&&e.roster.side!==x.side))out.push('限'+x.side)
 if(x.main&&chartIndex(d).typ!=='主力')out.push('只能用在主力分队')
 if(x.army&&!rows.some(o=>x.army[0].includes(o.id)))out.push('须军中有'+x.army[1])
 if(x.with&&!named(x.with)||x.without&&named(x.without))out.push(x.say)
 if(!x.from){if(l.n>models)out.push('选了 '+l.n+' 份，合适的模型只有 '+models+' 个');return out}
 const src=x.from,pack=x.pack,label=keys=>keys.map(k=>e.roster.weapons[k]).join('、'),have=Math.min(held(r,ok(l),src),models*pack)
 if(sum([l])>have)return [...out,'选了 '+sum([l])+' 件，可换下的'+label(src)+'只有 '+have+' 件']
 // Several choices may draw on the same weapons
 const near=mine.filter(o=>o.i===l.i&&o.j===l.j),from=new Set(src)
 for(const m of near)for(const o of mine)if(!near.includes(o)&&o.v.arm.from?.some(s=>from.has(s))){near.push(o);o.v.arm.from.forEach(s=>from.add(s))}
 const total=held(r,i=>near.some(o=>ok(o)(i)),[...from])
 if(sum(near)>total&&near.every(o=>o.i>l.i||o.i===l.i&&o.j>=l.j))out.push('与'+near.slice(1).map(o=>o.v.name).join('、')+'共换 '+sum(near)+' 件，可换下的'+label([...from])+'只有 '+total+' 件')
 return out
}
// Standard advantages and those from the books share the same rule format.
const boons=new Map(),ranks6=new Map()
for(const {prime} of rcards)if(prime)(prime.rank?ranks6:boons).set(prime.key,prime)
const bonus6=p=>boons.get(p)||ranks6.get(p)||(Object.hasOwn(policy.bonuses,p)?policy.bonuses[p]:{})
const boonOf=r=>bonus6(r.prime)
// Positions an advantage may add to this detachment, of which one is chosen
const adds6=p=>bonus6(p).add||[]
const open6=(p,t)=>adds6(p).filter(k=>t.fixed==null||k===t.fixed)
const pickOf=r=>boonOf(r).pick?.find(x=>x[0]===r.extra)
const prime6=r=>r.prime+(pickOf(r)?' · '+r.extra+(pickOf(r)[1]?' '+sign6(pickOf(r)[1]):''):roles[r.extra]?' · '+roles[r.extra]:'')
const price6=r=>byID[r.id].pt+lines6(r).reduce((x,l)=>x+l.sub,0)+(pickOf(r)?.[1]||0)+r.adj
const describe6=r=>[...lines6(r).map(l=>l.v.name+(l.n>1?' ×'+l.n:'')+(l.v.unknown?'（待核价）':'')),prime6(r),r.adj?'手调 '+sign6(r.adj):'',r.note].filter(Boolean).join('　·　')
const factionOf=d=>d.fac||force().fac
const chartIndex=d=>missionLayout6(charts[d.k])
// The legion whose trait a unit has. Rows of the collection have no detachment and name it themselves.
const legOf=(r,d)=>{const e=byID[r.id];return e.fac!=='Common'&&!(d&&lures(d,e.role)>0&&lured(e,d))?e.fac:d?factionOf(d):r.fac||''}
// Charts with `seat` let tank commanders take other positions: the row's own `seat`, as long as a fitting upgrade is chosen
const fitsSeat=(v,ids)=>!!v.arm&&ids.includes(v.arm.en)
const seated=(r,d)=>{const ids=d&&r.seat&&chartIndex(d).seat?.[r.seat];return ids&&lines6(r).some(l=>fitsSeat(l.v,ids))?r.seat:''}
// The upgrade a unit would take for such a position, first one that asks for nothing else: [group, item]
function seatFor(e,d,k){
 const ids=chartIndex(d).seat?.[k],all=ids?choices6.get(e.id).flatMap((g,i)=>g.items.map((v,j)=>({i,j,v}))).filter(({v})=>fitsSeat(v,ids)&&(!v.leg||v.leg===factionOf(d))):[]
 return all.find(({v})=>!v.arm.with)||all[0]
}
function sit(r,d,k){
 delete r.seat
 const to=seatFor(byID[r.id],d,k)
 if(!to)return
 r.seat=k
 if(seated(r,d))return
 for(const l of lines6(r))if(l.i===to.i)delete r.count[l.i+'-'+l.j]
 r.count[to.i+'-'+to.j]=1
}
const roleOf=(r,d)=>{const k=byID[r.id].role,b=boonOf(r);return seated(r,d)||(b.as&&b.role===k?b.as:k)}
// A primarch's rule may turn every troop position of the primary detachment into a prime one, or let positions change role (`sire` of the rule: see README).
const sires=new Map(rcards.filter(x=>x.sire).map(x=>[x.en,x]))
const sireOf=d=>chartIndex(d).typ==='主力'?allRows().flatMap(rulesOf).map(n=>sires.get(n)).find(x=>x?.sire.fac===factionOf(d)):null
function sired(d){
 const s=sireOf(d)?.sire,rows=d.rows.filter(r=>roleOf(r,d)==='Troops'),count=en=>rows.filter(r=>byID[r.id].en===en).length
 if(!s)return null
 // Only an equipped option or an intrinsic rule counts. Notes never grant an upgrade.
 const fits=r=>{
  if(s.en)return s.en.includes(byID[r.id].en)
  if(!s.gear)return true
  const {tag,rules}=s.gear
  return rulesOf(r).some(id=>rules?.includes(id))||!!tag&&lines6(r).some(l=>l.g.tag===tag||l.v.arm?.tag===tag)
 }
 const n=rows.filter(fits).length
 return n>=policy.sireMinimum&&(!s.every||n===rows.length)&&Object.entries(s.min||{}).every(([en,m])=>count(en)>=m)?s:null
}
// What the rule still asks for: where prime positions are short, or (`over`) the role it may change others into
function sireHint(d,k,over){
 const x=sireOf(d),{swap,say}=x?.sire||{}
 if(!x||sired(d)||(over?swap?.[1]!==k:swap||k!=='Troops'))return ''
 return '「'+x.t+'」'+say+(swap?'，才可把'+roles[swap[0]]+'位换成只收'+onlyNames(swap[2])+'的'+roles[k]+'位。':'，才会把部队位全部算作优选位。')
}
const onlyNames=ens=>cards.filter(e=>ens.includes(e.en)).map(e=>e.t).join('、')
// Positions of a detachment: what the chart and the chosen advantages allow, and what is taken
function slotsOf(d){
 const slots={...chartIndex(d).slots},used={},primes={},more=(k,n)=>{slots[k]=(slots[k]||0)+n}
 for(const r of d.rows){
  const k=roleOf(r,d);used[k]=(used[k]||0)+1
  if(r.prime)primes[k]=(primes[k]||0)+1
  if(adds6(r.prime).includes(r.extra))more(r.extra,1)
  for(const [role,n] of Object.entries(boonOf(r).grantSlots||{}))more(role,n)
 }
 // `n` positions that several roles share, besides those a role has of its `own`: what is taken counts first, the rest is open to each of them
 const t=chartIndex(d),share=(ks,n,own={})=>{const take=k=>Math.max(0,(used[k]||0)-(own[k]||0)),free=Math.max(0,n-ks.reduce((s,k)=>s+take(k),0));for(const k of ks){const m=Math.min(take(k),n);n-=m;if(m+free||used[k]||slots[k])slots[k]=(own[k]||0)+m+free}}
 if(t.plus)share(t.plus.to,t.plus.per.length?d.rows.filter(r=>t.plus.per.includes(roleOf(r,d))).length:allRows().filter(r=>!hasTag(byID[r.id],'vehicle')).length)
 for(const [k,from] of Object.entries(t.swap?.[factionOf(d)]||{}))share([from,k],slots[from])
 const best={...t.primes},kept={},s=sired(d)
 if(t.typ==='战争之王'&&policy.freeRankHouse&&force().house===policy.freeRankHouse&&orgId(factionOf(d))===policy.books.knights)best['Lords of War']=slots['Lords of War']
 if(s?.swap){
  // Changed positions take only the units named; `left` counts the role's own positions still open to others
  const [from,k,ens]=s.swap,own=slots[k]||0
  kept[k]={ens,left:own-d.rows.filter(r=>roleOf(r,d)===k&&!ens.includes(byID[r.id].en)).length};share([from,k],slots[from]||0,{[k]:own})
 }else if(s)best.Troops=slots.Troops
 return {slots,used,primes,best,kept}
}
// What a commander unlocks: `n` auxiliary detachments, or one apex detachment, or `tank` auxiliary detachments of vehicles
const rulesOf=r=>byID[r.id].rules.flatMap(x=>x[1])
function leadOf(r,d,ally){
 const k=roleOf(r,d),hc=k==='High Command',b=boonOf(r),e=byID[r.id]
 if(b.noUnlock||!hc&&k!=='Command'||hc&&ally)return null
 const n=hc?1:Math.max(1,e.roster.officer||0,b.officer||0,...lines6(r).map(l=>l.v.officer||0))
 return {r,hc,n,apex:hc||envoy6(e),tank:e.roster.tank||0}
}
// Gives every detachment that names its officer (`by`) one of its own. Returns the officers used and the detachments left without.
function officers(dets,leads){
 // Only an officer assigned to the matching doctrine's first detachment unlocks a second.
 const first=[],repeated=[],seen=new Map()
 for(const d of dets){
  const t=chartIndex(d),key=d.k+'|'+factionOf(d)
  if(t.repeatDoctrine&&force().doctrine===t.repeatDoctrine&&seen.has(key)){
   repeated.push([d,seen.get(key)]);seen.delete(key)
  }else{first.push(d);seen.set(key,d)}
 }
 const by=new Map(),fits=(d,l)=>!l.hc&&chartIndex(d).by[0].includes(l.r.id),give=(d,seen)=>leads.some(l=>{
  if(seen.has(l)||!fits(d,l))return false
  seen.add(l)
  if(by.has(l)&&!give(by.get(l),seen))return false
  by.set(l,d);return true
 })
 const lone=first.filter(d=>!give(d,new Set()))
 const extra=repeated.filter(([,base])=>!lone.includes(base)).length
 for(const [d,base] of repeated)if(lone.includes(base))lone.push(d)
 return {lone,extra,used:[...by.keys()],any:d=>leads.some(l=>fits(d,l))}
}
// Further detachments and how many the commanders allow, first for the main force and then for every ally: those an ally unlocks are of its own faction.
function unlocks(){
 const a=force(),typ=d=>chartIndex(d).typ,allies=[...new Set(a.dets.filter(d=>typ(d)==='盟军').map(factionOf))].filter(f=>f&&f!==a.fac)
 const primaryRules=new Set(a.dets[0].rows.flatMap(rulesOf))
 return ['',...allies].map(f=>{
  const mine=a.dets.filter(d=>(allies.includes(factionOf(d))?factionOf(d):'')===f)
  const leads=mine.filter(d=>(f?['盟军']:['主力','顶级']).includes(typ(d))).flatMap(d=>d.rows.map(r=>leadOf(r,d,!!f))).filter(Boolean)
  const aux=mine.filter(d=>typ(d)==='辅助'&&chartIndex(d).from==null&&!primaryRules.has(chartIndex(d).freeRule)),apex=mine.filter(d=>typ(d)==='顶级').length
  const {lone,used,any,extra}=officers(aux.filter(d=>chartIndex(d).by),leads),free=leads.filter(l=>!used.includes(l)).sort((x,y)=>x.tank-y.tank||x.n-y.n)
  // Those who may take an apex detachment do so first, a tank commander last. Then tank commanders take detachments of vehicles.
  for(let n=apex;n>0;n--){const i=free.findIndex(l=>l.apex);if(i>=0)free.splice(i,1)}
  let tanks=aux.filter(d=>!chartIndex(d).by&&chartIndex(d).tank).length,cap=used.length+extra
  for(const l of free){const n=Math.min(l.tank,tanks);tanks-=n;cap+=Math.max(l.n,n)}
  return {f,aux:aux.length,cap,apex,top:leads.filter(l=>l.apex&&!used.includes(l)).length,lone,any,at:t=>a.dets.indexOf(mine.findLast(d=>typ(d)===t))}
 })
}
// Which units a detachment takes. Some charts take units of other books: group numbers of org.groups. A chart may also name the units of a position: `only`.
const inDet=(e,d)=>{
 const t=chartIndex(d),reserved=reserved6(e)
 if(reserved)return d.rows.some(r=>boonOf(r).reserved===reserved)
 if(t.onlyBook)return group6(e)===t.onlyBook
 return t.guests?t.guests.includes(group6(e)):inArmy(e,factionOf(d))||lures(d,e.role)>0&&lured(e,d)
}
// Positions for units of other legions (`lure`), and the units that may take them
const lures=(d,k)=>d.rows.filter(r=>boonOf(r).lure&&r.extra===k).length
const lured=(e,d)=>isLegion(e.fac)&&e.fac!==factionOf(d)&&!hasTag(e,'unique')
const named6=(e,d,k)=>{const x=chartIndex(d).only?.[k];return !x||x.includes(e.id)}
const single6=e=>hasTag(e,'single')
const envoy6=e=>hasTag(e,'envoy')
// Limits a special primary detachment puts on the whole army: which detachments may join it (`also`), and why it keeps a unit out, '' when it does not
const mayJoin=t=>{const {also}=chartIndex(force().dets[0]);return !also||also.includes(t.typ==='统帅'?'Warlord':t.en)}
const joinText=p=>p.cn+'只可另选'+p.also.map(en=>charts.find(t=>t.en===en).cn+(p.most?.[en]?'（至多 '+p.most[en]+' 支）':'')).join('、')
function barred(e,d){
 const p=chartIndex(force().dets[0])
 if(p.lords&&chartIndex(d).typ==='战争之王'&&!p.lords.includes(e.id))return p.cn+'的战争之王分队只收运输载具'
 if(p.smith&&p.smith[0].includes(e.id))return p.cn+'的'+p.smith[1]+'须有战争铁匠（X）'
 return p.still&&hasTag(e,'still')?p.cn+'不收移动值为 0 或横线的单位':''
}
// Why a unit may not take a prime advantage in this detachment, '' when it may
function noPrime(r,d,p=r.prime){
 if(!p)return ''
 const missionError=missionPrime6(r,d,p)
 if(missionError)return missionError
 const e=byID[r.id],t=chartIndex(d),side=force().side,b=bonus6(p)
 if(rulesOf(r).includes('Inductii'))return '新征者不能领取优选增益'
 if(hasTag(e,'unique')&&!b.unique)return '独一无二单位只能选特别委任或后勤优势'
 if(t.rankOnly&&!b.rank)return '仅可选家族阶级'
 if(b.exclude?.includes(e.role))return '此位置不能领取该优选增益'
 if(b.cult&&cultOf(r)!==b.cult)return b.who
 if(t.prime&&p!==t.prime)return t.cn+'只能选'+t.prime
 if(t.fixed!=null&&(b.grantSlots||adds6(p).length&&!open6(p,t).length))return t.cn+'不能用优选增益添加位置'
 if(b.main&&t.typ!=='主力')return '只能用在主力分队'
 if(b.fac&&factionOf(d)!==b.fac)return '限'+factions[b.fac]
 if(b.side&&(side&&side!==b.side||e.roster.side&&e.roster.side!==b.side))return '限'+b.side
 if(b.role&&e.role!==b.role)return b.as?b.who:'限'+roles[b.role]+'单位'
 if(b.chart&&t.en!==b.chart[0])return b.chart[1]
 if(b.units&&!b.units.includes(e.id)||b.en&&!b.en.includes(e.en)||b.tag&&!hasTag(e,b.tag)||b.size&&nModels(r)!==b.size)return b.who
 return ''
}
// Prerequisite and conflicting choices refer to the same coordinates as r.count.
function amiss(r,d){
 const b=boonOf(r),ls=lines6(r),q=b.checks?.[r.id]||{},named=keys=>keys?.some(k=>r.count[k])
 const both=q.both&&ls.some(l=>q.both.includes(l.code)&&ls.filter(x=>x.i===l.i).reduce((s,x)=>s+x.n,0)>1)
 return [
  q.with&&!named(q.with)||named(q.without)?b.who:'',
  b.bare&&ls.length?'不能再选其他换装':'',
  named(q.taken)||both?'须用原有的'+q.exchange+'交换，不能另选改动它的换装':'',
  b.must&&!pickOf(r)?'须从'+b.pick.map(x=>x[0]).join('、')+'中选一件':'',
  q.have&&pickOf(r)&&!named(q.have)?'换'+r.extra+'须先选'+q.label:'',
  b.mate&&force().dets.filter(x=>factionOf(x)===b.fac).flatMap(x=>x.rows).filter(x=>byID[x.id].role==='Command').length<2?'军中须另有一支'+factions[b.fac]+'的指挥单位':''
 ].filter(Boolean)
}
function checkOptions(r,d,at){
 const e=byID[r.id],side=force().side,f=factionOf(d),ls=lines6(r),counts=bodies(r),models=counts.reduce((s,n)=>s+n,0)
 const total=keys=>keys.reduce((s,k)=>s+(r.count[k]||0),0)
 const supreme=ls.some(l=>l.v.supreme),cult=cultOf(r)
 if(heretic6(r)&&(side==='忠诚派'||cult==='Malagra'))at('异端资格限叛乱派，执法派不可选。')
 for(const lim of e.roster.limits||[])if(total(lim.choices)>(lim.max??models))at(lim.label+'超过可用数量。')
 if(counts.some(n=>n<0))at('换出的模型超过现有人数。')
 if(r.seat&&chartIndex(d).seat?.[r.seat]&&!seated(r,d))at('占用'+roles[r.seat]+'位须选择相应的车长升级。')
 for(const l of ls){
  const v=l.v
  if(v.unknown)at('存在未列价的换装，按 0 分暂计，请核对。')
  if(v.heretic&&(!heretic6(r)||side==='忠诚派'||cult==='Malagra'))at('异端神术限叛乱异端，执法派不可选。')
  if(v.factions&&f&&!v.factions.includes(f))at(v.name+' 限定其他军团。')
  if(v.denied)at(v.denied)
  if(v.cult&&cult!==v.cult&&(v.supreme||!supreme))at(v.name+' 须选择'+policy.cultures[v.cult]+'。')
  if(v.needs&&total(v.needs)<l.n)at(v.explain+'。')
  if(v.arm)for(const reason of misfit(l,r,d))at(v.name+' '+reason+'。')
 }
 groupsFor(r).forEach((g,i)=>{
  const chosen=ls.filter(l=>l.i===i),qty=chosen.reduce((s,l)=>s+l.n*(l.v.weight||1),0)
  if(!qty&&!g.must&&!g.perModel)return
  const pool=g.pool?g.pool.reduce((s,k)=>s+counts[k],0):models
  if(g.when&&!g.when.every(k=>ls.some(l=>l.i===k))||g.unless?.some(k=>ls.some(l=>l.i===k))){
   if(qty)at(g.explain+'。')
   return
  }
  if(g.withoutUnit&&allRows().some(o=>g.withoutUnit.includes(o.id)))at('与军中其他单位冲突 · '+g.h)
  if(g.allyUnit&&!force().dets.some(other=>factionOf(other)===f&&other.rows.some(o=>g.allyUnit.includes(o.id))))at('须有同派系单位 · '+g.h)
  if(g.ts&&e.fac!=='Thousand Sons'&&f!=='Thousand Sons')at('普罗斯佩罗秘法限千子。')
  if(g.role&&roleOf(r,d)!==g.role||g.side&&(side&&side!==g.side||e.roster.side&&e.roster.side!==g.side))at('不符合选用条件 · '+g.h)
  if(g.size&&models!==g.size||g.minSize&&models<g.minSize)at('人数不符合条件 · '+g.h)
  if(g.needs&&total(g.needs)<qty||g.excludes&&total(g.excludes)||g.remaining&&total(g.remaining)+qty>pool)at(g.explain+'。')
  if(g.per&&qty>Math.floor(pool/g.per[0])*g.per[1]||g.pool&&!g.each&&qty>pool)at('超过当前人数可选数量 · '+g.h)
  if(g.perModel&&qty!==pool)at('现有 '+pool+' 个模型，须逐人选武器。')
  else if(g.must&&!g.perModel&&qty<(g.cap||1))at('需要选择 · '+g.h)
  if(g.allOrNone&&qty&&qty!==pool)at('须为全部 '+pool+' 个适用模型换装 · '+g.h)
  if(g.same&&chosen.length>1)at('全队须选同一项 · '+g.h)
  if(g.each&&chosen.some(l=>l.n>(g.each==='models'?pool-(g.availableAfter?total(g.availableAfter):0):g.each)))at('超过单项可选数量 · '+g.h)
  if(g.bayonet&&qty>pool)at('刺刀数量超过模型数。')
  if(g.cap&&qty>g.cap)at('选择数量超过限制 · '+g.h)
 })
}
const matchesArmy=t=>force().dets.some(d=>d.rows.some(r=>t.army[0].includes(r.id)&&(!t.leaderCult||(!cultOf(r)||cultOf(r)===t.leaderCult)&&roleOf(r,d)==='High Command')))
const chartAllowance=t=>{
 if(t.from!=null)return force().dets.filter(d=>d.k===t.from).length
 if(!t.rank)return Infinity
 const free=t.freeHouse&&force().house===t.freeHouse&&force().dets.some(d=>['主力','战争之王'].includes(chartIndex(d).typ)&&orgId(factionOf(d))===policy.books.knights)
 return allRows().filter(r=>r.prime===t.rank).length+(free?1:0)
}
function warnings(){
 const a=force(),w=[],rows=allRows(),primary=chartIndex(a.dets[0]),knight=primary.i===policy.books.knights,titan=primary.i===policy.books.titans
 const conf=(k,t)=>w.push(spot('conf:'+k,t))
 for(const [k,s] of armyChoices(a)){
  const spec=choiceSpec(s),v=a[k],side=spec.sides?.[v]
  if(side&&a.side&&side!==a.side)conf(k,spec.values[v]+'只限'+side+'。')
  if(v&&s.requires&&!rows.some(r=>hasTag(byID[r.id],s.requires)))conf(k,s.label+'须有行星霸主。')
  if(v&&s.sameAs&&v===a[s.sameAs])conf(k,s.label+'不能重复。')
 }
 if(!a.fac)conf('fac','还没有选择主力派系。')
 if(sum6(rows)>a.limit)conf('limit','全军超出 '+(sum6(rows)-a.limit)+' 分。')
 const count=typ=>a.dets.filter(d=>chartIndex(d).typ===typ)
 const block=(d,t)=>w.push(spot('block:'+a.dets.indexOf(d),t)),last=ok=>{const i=a.dets.findLastIndex(d=>d.rows.some(ok));return 'open:'+i+':'+a.dets[i]?.rows.findLastIndex(ok)}
 missionWarnings6(a,conf,block,(i,j,msg)=>w.push(spot('open:'+i+':'+j,msg)))
 if(sum6(count('盟军').flatMap(d=>d.rows))>Math.ceil(a.limit/policy.points.alliedDivisor))block(count('盟军').at(-1),'盟军分队超过总上限的一半。')
 if(!knight&&!titan&&sum6(rows.filter(missionCountsLord6))>Math.ceil(a.limit/policy.points.lordDivisor))w.push(spot(last(missionCountsLord6),'统帅和战争之王合计超过 '+Math.ceil(a.limit/policy.points.lordDivisor)+' 分。'))
 if(a.limit<policy.points.warlordMinimum&&(rows.some(r=>byID[r.id].role==='Warlord')||count('统帅').length))conf('limit','统帅要求军队上限至少为 '+policy.points.warlordMinimum+' 分。')
 if(knight&&(count('盟军').length+count('战争之王').length+count('统帅').length))block([...count('盟军'),...count('战争之王'),...count('统帅')][0],'骑士家族主力禁止另设盟军、统帅及战争之王分队。')
 for(const [typ,limit] of Object.entries(policy.charts))if(!(titan&&typ==='战争之王')&&count(typ).length>limit)block(count(typ)[limit],typ+'分队至多 '+limit+' 个。')
 for(const d of a.dets.slice(1))if(!mayJoin(chartIndex(d)))block(d,chartIndex(d).cn+' · '+joinText(primary)+'。')
 for(const en in primary.most){const ds=a.dets.filter(d=>chartIndex(d).en===en);if(ds.length>primary.most[en])block(ds.at(-1),chartIndex(ds[0]).cn+' · '+primary.cn+'至多带 '+primary.most[en]+' 支，现有 '+ds.length+' 支。')}
 for(const {r,text} of transportWarnings6())w.push(spot(last(o=>o===r),text))
 if(!org.transport&&primary.ride){
  const fits=r=>primary.ride[0].includes(r.id)||primary.rideGrant&&boonOf(r).grants===primary.rideGrant,left=rows.filter(r=>!fits(r))
  if(left.length&&!rows.some(r=>fits(r)&&hasTag(byID[r.id],'transport')))w.push(spot(last(r=>!fits(r)),primary.cn+' · '+[...new Set(left.map(r=>byID[r.id].t))].join('、')+'不是'+primary.ride[1]+'，须搭乘这类运输载具，军中还没有。'))
 }
 const envoys=rows.filter(r=>envoy6(byID[r.id])).length
 if(envoys>1)w.push(spot(last(r=>envoy6(byID[r.id])),'军团代表全军至多一名，现有 '+envoys+' 名。'))
 for(const [i,d] of a.dets.entries()){
  const t=chartIndex(d),f=factionOf(d),tag=t.cn+' · ',{slots,used,primes,best,kept}=slotsOf(d),det=t=>w.push(spot('detset:'+i,t))
  if(!d.rows.length)block(d,tag+'还未加入单位。')
  if(t.typ==='统帅'&&f!==a.fac)det(tag+'须与主力派系相同。')
  if(titan&&t.typ==='战争之王'&&d.rows.some(r=>group6(byID[r.id])===policy.books.titans))block(d,tag+'泰坦序列另设的战争之王分队不得选泰坦军团。')
  if(t.doctrine&&t.doctrine!==a.doctrine)conf('doctrine',tag+'须采用'+policy.choices.doctrine.values[t.doctrine]+'。')
  if(t.samePattern){
   const chosen=d.rows.filter(r=>t.only[roleOf(r,d)])
   if(!t.samePattern.some(ids=>chosen.every(r=>ids.includes(r.id))))block(d,tag+'侍从和重型突击须选同一种终结者甲型。')
  }
  if(['顶级','辅助'].includes(t.typ)){
   const members=d.rows.filter(r=>group6(byID[r.id])===policy.books.mechanicum)
   const kinds=new Set(members.map(cultOf).filter(Boolean))
   const exception=r=>d.rows.some(o=>boonOf(o).logistics&&o.extra===roleOf(r,d))
   if(kinds.size>1&&![...kinds].some(c=>members.every(r=>!cultOf(r)||cultOf(r)===c||exception(r))))block(d,tag+'机械教特质须统一，后勤优势新增位置可例外。')
   if(members.some(r=>hasTag(byID[r.id],'daemonEngine'))&&!a.dets.some(o=>['主力','盟军'].includes(chartIndex(o).typ)&&factionOf(o)===f&&o.rows.some(heretic6)))block(d,tag+'纳入邪械须在所属主力或盟军分队内有异端模型。')
  }
  for(const b of Object.values(policy.bonuses).filter(b=>b.reserved)){
   const n=d.rows.filter(r=>boonOf(r)===b).length*b.grantSlots.Support
   if(d.rows.filter(r=>hasTag(byID[r.id],b.reserved)).length>n)block(d,tag+'专属特工超过获准的 '+n+' 个支援位。')
  }
  const reserved=d.rows.reduce((n,r)=>n+(boonOf(r).reserved?boonOf(r).grantSlots.Support:0),0)
  if(reserved&&d.rows.filter(r=>roleOf(r,d)==='Support'&&!reserved6(byID[r.id])).length>slots.Support-reserved)block(d,tag+'特工专属支援位不能放普通单位。')
  if(t.typ==='统帅'&&!d.rows.some(r=>hasTag(byID[r.id],'paragon')))block(d,tag+'须包括至少一个典范模型。')
  if(t.typ==='盟军'&&a.fac&&f===a.fac)det(tag+'请指定与主力不同的盟军派系。')
  if(t.fac&&f&&t.fac!==f)det(tag+'专属分队须核对所属军团。')
  if(t.i>0&&f&&orgId(f)!==t.i&&t.i!==policy.books.fortifications&&t.i!==policy.books.daemons&&t.typ!=='附加')det(tag+'请核对军书是否允许此分队。')
  if(t.side&&a.side&&a.side!==t.side)block(d,tag+'只限'+t.side+'。')
  if(t.army&&!matchesArmy(t))block(d,tag+'军中须有'+t.army[1]+'。')
  for(const [j,r] of d.rows.entries()){
   const e=byID[r.id],k=roleOf(r,d),name=e.t+' · ',at=t=>w.push(spot('open:'+i+':'+j,t))
   if(['主力','顶级','辅助','盟军','统帅'].includes(t.typ)&&f&&!inDet(e,d)&&t.i!==policy.books.knights)at(name+'派系与分队不同，核对跨军书例外。')
   if(t.typ==='战争之王'&&f&&!inDet(e,d))at(name+'与分队派系不同，战争之王分队须全部选自同一派系。')
   if(t.requiredTag&&!hasTag(e,t.requiredTag))at(name+t.note)
   if(t.requiredUpgrade&&!lines6(r).some(l=>l.g.tag===t.requiredUpgrade))at(name+t.note)
   if(t.requiredPrime?.[k]&&r.prime!==t.requiredPrime[k])at(name+'须选择'+t.requiredPrime[k]+'。')
   if(hasTag(e,'selectCult')&&!cultOf(r))at(name+'请选择机械教特质。')
   if(t.typ==='盟军'&&orgId(a.fac)===policy.books.emperor&&a.dets[0].rows.some(o=>hasTag(byID[o.id],'custodes'))&&!hasTag(e,'talon'))at(name+'禁军主力的盟军须有帝皇之爪特质。')
   if(e.roster.domain&&a.domain&&a.domain!==e.roster.domain&&orgId(a.fac)===policy.books.daemons)at(name+'固定以太领域与主力不同。')
   if(barred(e,d))at(name+barred(e,d)+'。')
   if(!named6(e,d,k))at(name+'不在本分队'+roles[k]+'位的允许范围内。'+t.note)
   if(a.side&&e.roster.side&&e.roster.side!==a.side)at(name+'固定阵营不符。')
   if(rows.filter(o=>o.id===r.id).length>1){
    if(hasTag(e,'unique'))at(name+'独一无二模型重复。')
    else if(single6(e))at(name+'0–1 单位，全军至多一支。')
   }
   const no=noPrime(r,d)
   if(no)at(name+'优选增益「'+r.prime+'」不可用，'+no+'。')
   else for(const s of amiss(r,d))at(name+'优选增益「'+r.prime+'」'+s+'。')
   if(t.fixed&&!no&&adds6(r.prime).length&&r.extra!==t.fixed)at(name+t.cn+'的'+r.prime+'只能添加'+roles[t.fixed]+'位。')
   const issues=[]
   checkOptions(r,d,s=>issues.push(s))
   // The aggregate check can give an exact shortfall. Avoid a second generic
   // allocation warning for the same quantities. Pinned conflicts stay visible.
   if(!issues.length||r.pins){
    const allocation=modelPlan6(r)
    if(allocation.issue)issues.push(allocation.issue)
   }
   for(const issue of issues)at(name+issue)
  }
  for(const k in used)if(used[k]>(slots[k]||0))w.push(spot('slot:'+i+'|'+k,tag+roles[k]+' 超出基础编制 '+(used[k]-(slots[k]||0))+' 位，请核对额外位置或调整分队。'+sireHint(d,k,true)))
  else if(kept[k]?.left<0)w.push(spot('slot:'+i+'|'+k,tag+roles[k]+' 由其他位置换来的只能填入'+onlyNames(kept[k].ens)+'，现有 '+-kept[k].left+' 支不符。'))
  for(const k in used){
   const n=lures(d,k),es=d.rows.filter(r=>roleOf(r,d)===k).map(r=>byID[r.id]),guests=es.filter(e=>lured(e,d)).length
   if(n&&guests>n)w.push(spot('slot:'+i+'|'+k,tag+roles[k]+' 只有 '+n+' 个位置可收其他军团的单位，现有 '+guests+' 支。'))
   if(n&&es.filter(e=>e.fac===f||hasTag(e,'unique')).length>(slots[k]||0)-n)w.push(spot('slot:'+i+'|'+k,tag+roles[k]+' 有 '+n+' 个增加的位置不能放'+factions[f]+'专属或独一无二单位。'))
  }
  for(const k in primes)if(primes[k]>(best[k]||0))w.push(spot('slot:'+i+'|'+k,tag+roles[k]+' 优选位不足。'+sireHint(d,k)))
  for(const [s,b] of Object.entries(policy.bonuses))if(b.perDet&&d.rows.filter(r=>r.prime===s).length>b.perDet)block(d,tag+s+' 每分队限一次。')
 }
 const us=unlocks()
 for(const u of us){
  const who=u.f?'盟军（'+factions[u.f]+'）':'主力',n=u.aux-u.lone.length
  for(const d of u.lone){
   const t=chartIndex(d),twin=a.dets.filter(x=>x.k===d.k&&factionOf(x)===factionOf(d)).length-u.lone.filter(x=>x.k===d.k).length
   block(d,t.cn+' · '+(t.again&&twin>=u.lone.filter(x=>x.k===d.k).length?'只有采用'+t.again+'教义时才能多带这一支，否则':'')+'须有'+(u.any(d)?'另一个':'')+t.by[1]+'占用'+(u.f?'该盟军的':us.length>1?'主力的':'')+'指挥位，每个只解锁一支。')
  }
  if(!u.f&&(knight||titan))continue
  if(u.apex>u.top)block(a.dets[u.at('顶级')],who+'有 '+u.apex+' 个顶级分队，现有指挥只能解锁 '+u.top+' 个。')
  else if(n>u.cap){
   const other=us.filter(x=>x!==u&&x.cap>x.aux)
   block(a.dets[u.at('辅助')],who+'有 '+u.aux+' 个辅助分队，现有指挥只能解锁 '+u.cap+' 个。'+(other.length?other.map(x=>(x.f?factions[x.f]:'主力')+'的指挥位还可解锁 '+(x.cap-x.aux)+' 个，但只能由'+(x.f?'该盟军':'主力')+'使用，请在分队设置里改所属派系').join('，')+'。':''))
  }
 }
 for(const [k,t] of charts.entries()){
  const ds=a.dets.filter(d=>d.k===k),n=chartAllowance(t)
  if(ds.length>n)block(ds.at(-1),t.cn+' · '+(t.rank?(ds.length===n+1&&t.way?'只有'+t.way+'可免条件增设一支，否则':'')+'须有'+(n?'另一支':'')+'单位选择家族阶级「'+t.rank+'」。':'每支'+charts[t.from].cn+'只能带一支，现有 '+n+' 支。'))
 }
 for(const p of new Set(rows.map(r=>r.prime))){
  const b=bonus6(p),lim=b.once&&!(b.unlimitedHouse&&b.unlimitedHouse===a.house)?1:b.limitBonus?1+rows.filter(r=>hasTag(byID[r.id],b.limitBonus)).length:Infinity
  if(rows.filter(r=>r.prime===p).length>lim)w.push(spot(last(r=>r.prime===p),'优选增益「'+p+'」全军至多 '+lim+' 次。'))
 }
 return [...new Set(w)]
}
function selectChart(selected,primary){
 return org.groups.map((s,i)=>{
  const options=charts.map((t,k)=>t.i===i&&(k===selected||missionChart6(t))&&primary===(t.typ==='主力')?opt6(k,t.typ+' · '+(t.fac?factions[t.fac]+' / ':'')+t.cn,selected):'').join('')
  return options?`<optgroup label="${s}">${options}</optgroup>`:''
 }).join('')
}
const priceMap6=new Map(acards.flatMap(a=>a.items).map(it=>[it.cn,it]))
const tally6=(g,i,r)=>{const n=g.items.reduce((s,x,j)=>s+(r.count[i+'-'+j]||0)*(x.weight||1),0);return `<small data-tally="${i}" class="${g.cap&&n>g.cap?'warn6':''}">${g.cap?n+' / '+g.cap:n?'已选 '+n:g.items.length+' 个选项'}</small>`}
const optionSource6=e=>e.roster.optionSource?'<p class="hint6">标有“不另计分”的选项按 +0 计。'+link(e.roster.optionSource,'核对三版单位卡')+'</p>':''
function option6(g,i,r,d){
 // What belongs to another legion shows only while something of it is chosen
 const leg=legOf(r,d),off=(s,j)=>s&&s!==leg&&!Object.keys(r.count).some(k=>j==null?k.startsWith(i+'-'):k===i+'-'+j)
 if(off(g.leg)||g.arm&&g.items.every((x,j)=>off(x.leg,j)))return ''
 const one=(g.cap===1||g.solo)&&!g.paired
 const ref=g.ts?ruleMap.get('theprosperinearcana'):null
 const title=esc(g.h.replace(/\s*(?:（免费）|[+−-]\d+ 分)(?=($| \/))/,'').replace(/ \/ (模型|件)$/,'（每$1）'))+(ref?` <a class="more" href="#e/${ref.id}">学派效果</a>`:'')
 const rows=g.items.map((x,j)=>{
  if(off(x.leg,j))return ''
  const code=i+'-'+j,n=r.count[code]||0
  const original=priceMap6.get(x.name)
  const lookup=rcards.find(v=>v.t===x.name)||wcards.find(v=>v.t===x.name)||(original&&(findRule(original.en)||weaponMap.get(norm(original.en))?.[0]))
  const label=lookup?`<a href="#e/${lookup.id}">${esc(x.name)} ↗</a>`:esc(x.name)
  const inp=one?`<input type="checkbox" data-cnt="${code}" ${n?'checked':''} aria-label="${esc(g.items.length===1&&!g.arm?g.h:x.name)}">`:`<input aria-label="${esc(x.name)}数量" type="number" min="0" max="${x.weight>1?1:g.cap||999}" step="1" data-cnt="${code}" value="${n}">`
  return `<div class="opt6">${inp}<div>${g.items.length===1&&!g.arm?title:label}${x.note?'<small>'+esc(x.note)+'</small>':''}</div><b>${x.unknown?'待核价':x.included?'不另计分':sign6(x.v)}</b></div>`
 }).join('')
 if(g.items.length===1&&!g.arm)return rows
 return `<details class="bundle6" ${g.items.some((x,j)=>r.count[i+'-'+j])?'open':''}><summary>${title} ${tally6(g,i,r)}</summary>${rows}</details>`
}
function editor6(r,di,ri){
 const code=di+':'+ri,e=byID[r.id],d=force().dets[di],more=open6(r.prime,chartIndex(d)),{pick,must}=boonOf(r),seats=Object.keys(chartIndex(d).seat||{}).filter(k=>seatFor(e,d,k));let pr=['',...Object.keys(policy.bonuses)]
 const available=rcards.filter(x=>x.prime?.rank||x.prime?.books?.includes(group6(e)))
 if(chartIndex(d).rankOnly)pr.splice(1)
 pr.push(...available.map(x=>x.prime.key));pr=pr.filter(p=>!noPrime(r,d,p))
 if(!pr.includes(r.prime))pr.push(r.prime)
 const bonus=available.find(x=>x.prime.key===r.prime)
 return `<div class="edit6" data-code="${code}"><div class="opthead6"><div><small>${e.g}　/　${factions[e.fac]}</small><h2>${esc(e.t)}</h2></div><b data-cost>${price6(r)} 分</b></div>${stats(e)}<div class="hint6">基础 ${e.pt} 分　·　${esc(e.cnComp)}</div>
 <div class="tools6">${btn6('edit:'+code,'完成','','solid6')}${btn6('copy:'+code,'复制','copy')}${link6('e/'+e.id,'单位卡','book')}${btn6('remove:'+code,'移出','close')}</div>
 <div class="tools6">${field('分队',`<select data-move6>${detOpts(di)}</select>`)}${seats.length?field('占用位置',`<select data-prop="seat">${opt6('',roles[e.role],r.seat)+seats.map(k=>opt6(k,roles[k],r.seat)).join('')}</select>`):''}${field('优选增益',`<select data-prop="prime">${pr.map(n=>opt6(n,n||'未使用',r.prime)).join('')}</select>`)}
 ${more.length?field('额外位置',`<select data-prop="extra">${more.map(k=>opt6(k,roles[k],r.extra)).join('')}</select>`):''}${pick?field('增益换装',`<select data-prop="extra">${must?'':opt6('','不换',r.extra)}${pick.map(([n,v])=>opt6(n,n+'　'+sign6(v),r.extra)).join('')}</select>`):''}
 ${hasTag(e,'selectCult')?field('机械教特质',`<select data-prop="cult">${opt6('','未选',r.cult)}${Object.entries(policy.cultures).map(([k,n])=>opt6(k,n,r.cult)).join('')}</select>`):''}
 ${hasTag(e,'theurgist')&&!hasTag(e,'heterodox')?field('异端资格',`<select data-prop="heterodox">${opt6('','无',r.heterodox)+opt6('yes','异端',r.heterodox)}</select>`):''}
 ${missionRowField6(r)}${photoInput(e)}</div>
 <div class="tools6" data-transport6>${transportEditor6(r,d)}</div>
 ${bonus?ruleLine(bonus.t,bonus.en,bonus.summary,bonus):''}${optionSource6(e)}${modelEditor6(r)}${groupsFor(r).map((g,i)=>option6(g,i,r,d)).join('')}
 <div class="tools6">${field('手动调分（可负）',`<input type="number" data-prop="adj" min="-9999" max="9999" value="${r.adj}">`)}
 ${field('备注',`<input data-prop="note" placeholder="装备归属、特殊增益等" value="${esc(r.note)}" maxlength="420">`)}</div></div>`
}
// What roster.js shows: detachments, each with the positions of its chart
function offer6(e,d,k=e.role){
 const up=k!==e.role&&seatFor(e,d,k)?.v
 const n=allRows().filter(r=>r.id===e.id||envoy6(e)&&envoy6(byID[r.id])).length
 return {k:e.id,n:e.t,sub:[up?'带'+up.name:'',e.en,e.fac===factionOf(d)||e.fac==='Common'?'':factions[e.fac]].filter(Boolean).join('　·　'),pts:e.pt+(up?up.v:0)+' 分',have:n,max:hasTag(e,'unique')||single6(e)||envoy6(e)?1:null,view:'e/'+e.id,img:rosterThumb(e),star:prefs.stars.includes(e.id),own:ownOf(e.id).some(r=>!r.loose&&!heldStock(r)),hay:()=>norm([e.t,e.en,e.oldname,factions[e.fac]].join(' '))}
}
const entry6=(r,i,j)=>{const e=byID[r.id];return entryView({id:i+':'+j,on:opened===i+':'+j,n:e.t,sub:[nModels(r)+' 个模型',transportInfo6(r),describe6(r)||e.cnComp].filter(Boolean).join('　·　'),pts:price6(r)+' 分',img:rosterThumb(e)})}
function plan(){
 const a=force(),off=a.side&&(a.side==='忠诚派'?'叛乱派':'忠诚派'),[i,j]=opened.split(':').map(Number),r=a.dets[i]?.rows[j];spots.clear()
 const issues=warnings()
 const block=(d,i)=>{
  // Its own units first, then those of every legion, then those on loan
  const rank=e=>lured(e,d)?2:+(e.fac==='Common')
  const t=chartIndex(d),{slots,used,primes,best,kept}=slotsOf(d),mine=cards.filter(e=>inDet(e,d)&&!(off&&e.roster.side===off)).sort((x,y)=>rank(x)-rank(y))
  return {id:String(i),t:t.typ+' · '+t.cn,sub:d.rows.length+' 个单位',sum:sum6(d.rows)+' 分',place:1,head:1,note:t.note,
   tools:(i?'':draftTools6(a))+`<button class="conf6 ${opened==='d'+i?'on':''} ${badAt('detset:'+i)?'bad6':''}" data-run="detset:${i}"><small>分队设置</small><span>${esc([factions[factionOf(d)]||'未限定派系',i&&!d.fac?'沿用主力':''].filter(Boolean).join('　·　'))}</span>${icon('next',13)}</button>`,
   parts:Object.keys({...slots,...used}).map(k=>({id:k,t:roles[k],lim:`${used[k]||0} / ${slots[k]||0}${best[k]?`　◆ ${primes[k]||0} / ${best[k]}`:''}`,bad:(used[k]||0)>(slots[k]||0),
    rows:d.rows.map((r,j)=>roleOf(r,d)===k?entry6(r,i,j):'').filter(Boolean),units:mine.filter(e=>(e.role===k||seatFor(e,d,k))&&named6(e,d,k)&&!barred(e,d)&&!(kept[k]?.left<=0&&!kept[k].ens.includes(e.en))).map(e=>offer6(e,d,k))}))}
 }
 return {word:'军表',name:a.name,count:allRows().length,meter:meter(),issues,hint:'<p class="hint6">◆ 为优选位。自动检查分数、编制、换装数量和前置条件。自动分配的装备可逐件指定。部署及临场选择请核对任务原文。</p>',
  top:saveError?'<p class="warn6">本地保存不可用，离开前请导出军表。</p>':'',undo:undo6(),tools:btn6('export','导出','download')+(saveError||!allRows().length?'':link6('tactics/list-'+armies.active,'战术试算','lab')+journalLink('planning','备战清单',armies.active)+journalLink('battles','开始对战',armies.active)),
  conf:[{at:'fac',t:'主力派系',v:factions[a.fac]||'未选择'},{at:'side',t:'阵营',v:a.side||'未选'},{at:'limit',t:'分数上限',v:num6(a.limit)+' 分'},...armyChoices(a).map(([k,s])=>({at:k,t:s.label,v:choiceSpec(s).values[a[k]]||'未选'}))],
  blocks:a.dets.map(block),tail:`<div class="tools6">${btn6('adddet','增设分队','plus')}</div>${lack()}`,
  opts:()=>r?editor6(r,i,j):opened==='+'?addPanel():opened[0]==='d'&&a.dets[opened.slice(1)]?detPanel(+opened.slice(1)):confPanel()}
}
const undo6=()=>recentRemove?btn6('undo','撤销 · '+recentRemove.t,'back'):''
const select=v=>{opened=v;if(+v.split(':')[0]>=0&&v)force().at=+v.split(':')[0];redraw6()}
const showCard=k=>unitSection(byID[k])
const nameField=a=>field('军表名称',`<input id="name6" value="${esc(a.name)}" maxlength="54">`)
const limitField=a=>`<div data-at="limit">${field('分数上限',`<input type="number" min="1" max="999999" id="limit6" value="${a.limit}">`)}</div>`
const sideField=a=>`<div data-at="side">${field('阵营',`<select id="side6">${['','忠诚派','叛乱派'].map(v=>opt6(v,v||'未选',a.side)).join('')}</select>`)}</div>`
function rulesPanel(a){
 return armyChoices(a).map(([k,s])=>{
  const options=Object.entries(choiceSpec(s).values).map(([id,name])=>opt6(id,name,a[k])).join('')
  return `<div data-at="${k}">${field(s.label,`<select data-rule6="${k}">${opt6('','未选',a[k])}${options}</select>`)}</div>`
 }).join('')
}
function confPanel(){
 const a=force()
 return `<div class="opthead6"><h2>军表设置</h2></div><div class="sets6">${nameField(a)}<div data-at="fac">${field('主力派系',`<select id="armyFac6">${facOpts(a.fac,'暂不限定')}</select>`)}</div>${sideField(a)}${limitField(a)}${rulesPanel(a)}</div>${missionHint6(a)}<div class="tools6">${link6('org/'+orgId(a.fac),'编制规则','book')}</div>`
}
function detPanel(i){
 const d=force().dets[i],t=chartIndex(d)
 return `<div class="opthead6"><div><small>${t.typ}分队</small><h2>${esc(t.cn)}</h2></div><b>${sum6(d.rows)} 分</b></div><div class="sets6">${field('编制',`<select data-chart6="${i}">${selectChart(d.k,i===0)}</select>`)}
 ${i?field('所属派系',`<select data-dfac="${i}">${facOpts(d.fac,'沿用主力')}</select>`):''}</div>${chartText(t)}${t.note?`<p class="hint6">${esc(t.note)}</p>`:''}
 <div class="tools6">${link6('org/'+(t.i||orgId(factionOf(d))),'规则','book')}${i?btn6('undet:'+i,'移除分队','close'):''}</div>`
}
// What the army has yet to include before this detachment can be added
function lacking(t,k){
 const a=force(),rows=allRows(),mine=a.dets.filter(d=>d.k===k).length,p=chartIndex(a.dets[0]),most=p.most?.[t.en]
 if(mine>=most)return p.cn+'至多带 '+most+' 支'
 if(t.army&&!matchesArmy(t))return '军中还没有'+t.army[1]
 if(t.doctrine&&t.doctrine!==a.doctrine)return '需要'+policy.choices.doctrine.values[t.doctrine]
 if(t.rank&&chartAllowance(t)<=mine)return '还没有单位选择家族阶级「'+t.rank+'」'
 if(t.from!=null&&chartAllowance(t)<=mine)return '还没有可以带它的'+charts[t.from].cn
 if(!t.by)return ''
 const leads=a.dets.flatMap(d=>['主力','顶级','盟军'].includes(chartIndex(d).typ)?d.rows.map(r=>leadOf(r,d,chartIndex(d).typ==='盟军')):[]).filter(Boolean),named=a.dets.filter(d=>chartIndex(d).by)
 return officers([...named,{k}],leads).lone.length>officers(named,leads).lone.length?'指挥位上还没有可用的'+t.by[1]:''
}
// Detachments to add: those of the books in the army, with what the commanders unlock
function addPanel(){
 const a=force(),facs=[...new Set(a.dets.map(factionOf).filter(Boolean))],us=unlocks(),n=typ=>a.dets.filter(d=>chartIndex(d).typ===typ).length
 const side=(x,y)=>us.filter(u=>!u.f||u[y]).map(u=>(u.f?'盟军（'+factions[u.f]+'）':'')+u[x]+' / '+u[y]).join('　')
 const lim={辅助:side('aux','cap'),顶级:side('apex','top'),统帅:n('统帅')+' / '+policy.charts.统帅,战争之王:n('战争之王')+' / '+policy.charts.战争之王}
 const why={辅助:'每个指挥位或最高指挥位解锁一个，阵线军官（X）解锁 X 个。盟军的指挥位只给该盟军解锁。',顶级:'主力和顶级分队的每个最高指挥位解锁一个，会占去一个辅助分队的名额。',盟军:'合计不超过分数上限的一半，派系须与主力不同。',统帅:'分数上限至少 3000 分。'}
 const main=chartIndex(a.dets[0]),list=charts.map((t,k)=>({t,k})).filter(({t})=>t.typ!=='主力'&&missionChart6(t)&&mayJoin(t)&&!(t.side&&a.side&&t.side!==a.side)&&(!facs.length||(!t.fac||facs.includes(t.fac))&&([0,policy.books.fortifications].includes(t.i)||t.i===policy.books.daemons&&a.side!=='忠诚派'||facs.some(f=>orgId(f)===t.i))))
 return `<div class="opthead6"><h2>增设分队</h2></div>${main.also?`<p class="hint6">${esc(joinText(main))}。</p>`:''}`+['辅助','顶级','盟军','战争之王','统帅','附加'].map(typ=>{
  const xs=list.filter(x=>x.t.typ===typ);return xs.length?`<h3>${typ}分队 <small>${lim[typ]||n(typ)||''}</small></h3>${why[typ]?`<p class="hint6">${why[typ]}</p>`:''}${xs.map(({t,k})=>`<div class="take6"><span>${esc(t.cn)}<small>${Object.entries(t.slots).map(([r,n])=>roles[r]+' ×'+n).join('、')}</small>${t.note?`<small>${esc(t.note)}</small>`:''}${lacking(t,k)?`<small class="warn6">${esc(lacking(t,k))}</small>`:''}</span><span></span><b></b>${small('det:'+k,'增设'+t.cn,'plus')}</div>`).join('')}`:''
 }).join('')
}
const blank6=a=>!a.fac&&!hasRows(a)
const armyPage=()=>blank6(force())?startPage():bar('lists',force().name)+deskPage()
// A new roster: name, limit, allegiance and faction, as in BattleScribe's dialog. The faction opens it.
function startPage(){
 const a=force(),legionOf=(xs,ls)=>`<div class="armies">${xs.map((f,i)=>factions[f]?`<button class="army army-${ls===friends?'loyal':ls[i].pic}" style="--hue:${ls[i].color}" data-run="fac:${esc(f)}">${plate(ls[i])}</button>`:'').join('')}</div>`
 const rest=Object.keys(factions).filter(f=>f!=='Common'&&![...foes,...allies].includes(f)&&!policy.books.nonPrimary.includes(orgId(f)))
 return bar('lists','新建军表')+`<div class="inside catalog desk6 start6"><h1>新建军表</h1><p class="hint6">黑暗纪年 · 第三版　仅用收藏补齐时跳过「仅收藏」和散模。</p>${saveError?'<p class="warn6">本地保存不可用，离开前请导出军表。</p>':''}<span id="undo6">${undo6()}</span><div class="settings6">${nameField(a)}${limitField(a)}${sideField(a)}</div>
 <div class="startfac6"><h2>选择主力派系</h2><input type="search" id="start6" placeholder="查找派系" aria-label="查找派系"></div><section>${header('叛乱军团')}${legionOf(foes,legions)}</section><section>${header('忠诚军团')}${legionOf(allies,friends)}</section>
 ${rest.length?`<section>${header('其他势力')}<div class="cats">${rest.map(f=>`<button data-run="fac:${esc(f)}">${icon('flag',22)}<b>${factions[f]}</b><small>${cards.filter(e=>e.fac===f).length}</small><span>${esc(f)}</span></button>`).join('')}</div></section>`:''}${current==='lists'?backupBox():''}</div>`
}
function listsPage(){
 const xs=briefOf().lists.filter(l=>!l.none);if(!xs.length)return startPage()
 const hue=f=>[...legions,...friends][[...foes,...allies].indexOf(f)]?.color
 return bar('lists')+`<div class="inside catalog desk6"><div class="head6"><h1>我的军表</h1>${btn6('new','新建军表','plus','solid6')}</div>${saveError?'<p class="warn6">本地保存不可用，离开前请导出军表。</p>':''}<span id="undo6">${undo6()}</span>
 ${ruleImpact.links(true)}${listsView(xs.map(l=>({...l,hue:hue(armies.lists[l.i].fac)})),'军表')}${backupBox()}</div>`
}
// Models the player owns. Each entry is one unit configuration (same shape as a roster row) held n times.
// Kits without a playable profile stay outside byID, the unit picker and all draft pools.
const shelf6=new Map(Object.entries(typeof shelfGoods6==='undefined'?{}:shelfGoods6)
 .map(([id,x])=>[id,{id,t:x.n,en:x.en,fac:'@',s:x.kind}]))
const ownUnit6=r=>shelf6.get(r.id)||byID[r.id]
const ownFactions6={...factions,'@':'其他收藏'}
const ownKey=storagePrefix+'liber-cn-owned-v1'
let owned=[],ownError=false,ownOpen=-1,ownRemoved=null,lastStock6
const ownFind={q:'',fac:Object.hasOwn(factions,prefs.ownFac)?prefs.ownFac:''}
function loadStock6(text){
 const raw=JSON.parse(text||'[]')
 if(!Array.isArray(raw)||raw.some(r=>!r||!(r.n>0)||!r.count||!(byID[r.id]?.kind==='单位'||r.loose&&r.fac==='@'&&shelf6.get(r.id)?.s===r.s&&shelf6.has(r.id))))throw Error()
 for(const r of raw)bench.fields(r)
 owned=raw;lastStock6=text
}
try{loadStock6(localStorage.getItem(ownKey))}
catch{ownError=true;showNotice('无法读取已存收藏，本次编辑不落盘。')}
function keepOwn(){
 if(ownError)return
 try{
  if(ruleImpact.changedBank(rosterKey,lastBank6)){ownError=true;showNotice('另一页面已更新军表，本次修改未保存。请刷新后核对。');return}
  if(lastStock6!==localStorage.getItem(ownKey)){ownError=true;showNotice('另一页面已更新收藏，本次修改未保存。请刷新后核对。');return}
  bench.sync(owned)
  const text=JSON.stringify(owned)
  localStorage.setItem(ownKey,text);lastStock6=text
 }
 catch{ownError=true;showNotice('浏览器存储不可用，收藏未能保存。')}
 keepBrief()
}
const isLegion=f=>[...foes,...allies].includes(f)
const ownOf=id=>owned.filter(r=>r.id===id)
const ownModels6=r=>r.s==='part'?0:r.loose?r.n:nModels(r)*r.n
const ownSum=rows=>rows.reduce((s,r)=>{
 s.models+=ownModels6(r)
 if(r.s==='part')s.part=(s.part||0)+r.n
 if(r.s==='display'||!shelf6.has(r.id)&&heldStock(r))s.held=(s.held||0)+ownModels6(r)
 else if(!r.loose){s.pts+=price6(r)*r.n;s.squads+=r.n}
 return s
},{pts:0,squads:0,models:0})
const num6=n=>n.toLocaleString('zh-CN')
function addOwn(id){
 const e=byID[id],fac=e.fac!=='Common'?e.fac:[ownFind.fac,force().fac].find(f=>commonFactions6.includes(f))||''
 const same=owned.find(r=>!r.loose&&!r.lot40&&!r.stockMode&&!r.craft&&r.id===id&&r.fac===fac&&!r.note&&!Object.keys(r.count).length)
 if(same)same.n++
 else owned.push({id,fac,n:1,adj:0,count:{},note:'',prime:'',extra:''})
 keepOwn()
}
function ownBtn(e){
 const n=ownOf(e.id).filter(r=>!r.loose).reduce((n,r)=>n+r.n,0)
 return btn6('own:'+e.id,n?'已拥有 '+n+' 队，再加':'加入收藏','units')
}
function ownHits(){
 const q=ownFind.q.trim(),words=q.split(/\s+/).map(norm)
 if(!q&&!ownFind.fac)return '<p class="hint6">输入单位名或选择派系，把已有的模型加进来。</p>'
 const hit=cards.filter(e=>inArmy(e,ownFind.fac)&&words.every(w=>norm([e.t,e.en,e.oldname,factions[e.fac],e.g].join(' ')).includes(w)))
 return `<p class="hint6">${hit.length} 个单位${hit.length>30?'，显示前 30 个，可输入名称缩小范围':''}</p>`+hit.slice(0,30).map(e=>`<div class="ownhit6"><a href="#e/${e.id}">${esc(e.t)}<small>${esc(e.en)}　·　${factions[e.fac]}　·　${e.g}</small></a>${point(e)}${ownBtn(e)}</div>`).join('')
}
const ownParts6=s=>(s.held?'　·　仅收藏 '+num6(s.held)+' 个':'')+(s.part?'　·　'+num6(s.part)+' 件配件':'')
const ownMeter=()=>{const s=ownSum(owned);return `<div class="meter6"><div><strong>${num6(s.pts)}</strong> 分</div><span>${num6(s.squads)} 队　·　${num6(s.models)} 个模型${ownParts6(s)}　·　${new Set(owned.filter(r=>!shelf6.has(r.id)).map(r=>r.id)).size} 种单位</span></div>`}
const ownDesc6=r=>shelf6.has(r.id)?(r.s==='part'?'配件':'展示模型')+' × '+r.n:r.loose?r.n+' 个散模 · 不计分，不参与自动建军':nModels(r)*r.n+' 个模型　·　'+(describe6(r)||byID[r.id].cnComp)
const ownInfo=r=>[shelf6.has(r.id)?(r.stockMode==='old'?'旧盒':''):useNote(r),ownDesc6(r)].filter(Boolean).join(' · ')
const ownCost6=r=>heldStock(r)?'仅收藏':num6(price6(r)*r.n)+' 分'
const ownGroupText=fac=>{const s=ownSum(owned.filter(r=>r.fac===fac));return num6(s.pts)+' 分　·　'+s.squads+' 队　·　'+s.models+' 个模型'+ownParts6(s)}
// The personal page (me.js) has no unit data, so every save leaves it a summary: names, points and counts.
// When it cannot be made or stored it is removed, so that the page never shows an outdated one.
function keepBrief(){
 if(saveError||ownError)return
 const key=storagePrefix+'liber-cn-mine-v1'
 try{localStorage.setItem(key,JSON.stringify(briefOf()))}catch{localStorage.removeItem(key)}
 ruleImpact.capture(true)
}
const stockCard6=e=>e.fac==='@'?e.id:JSON.stringify([e.fac,e.en])
function listSnapshot6(a){
 const previous=draftView6
 try{draftView6=a;return armyText6(false)}finally{draftView6=previous}
}
function fieldList6(a,rows){
 const list=fieldGuide.make('hh')
 for(const r of rows){
  const u=byID[r.id],i=list.units.length,q=nModels(r)
  if(!q)continue
  const lifeAt={10:9,8:6,7:5,5:2,4:2,3:2}
  const hp=fieldGuide.life(u.models.map(m=>m[lifeAt[m.length]??6]))
  const carrier=r.ride&&rows.find(x=>x.transportId===r.ride)
  list.units.push({k:u.fac+'/'+u.key,id:u.id,n:u.t,q,hp,gear:fieldGuide.clean(describe6(r)),
   ...(carrier&&{relation:'搭乘 '+byID[carrier.id].t})})
  for(const en of rulesOf(r)){
   const rule=findRule(en)
   if(rule)list.rule(rule.t,rule.summary,'','单位特规',i)
  }
  for(const [en,cn,body] of u.effects||[])list.rule(cn||en,body,'','专属能力',i)
  for(const key of u.related||[]){
   const rule=ruleMap.get(key)
   if(rule)list.rule(rule.t,rule.summary,'','相关规则',i)
  }
 }
 for(const t of tcards)if(t.fac===a.fac&&t.type==='军团特规')list.rule(t.t,t.summary||t.text,'',t.type)
 return list.result()
}
function briefOf(){
 const text=rows=>{const s=ownSum(rows);return num6(s.pts)+' 分　·　'+num6(s.squads)+' 队　·　'+num6(s.models)+' 个模型'+ownParts6(s)}
 return {list:'军表',
  lists:armies.lists.map((a,i)=>{const rows=a.dets.flatMap(d=>d.rows);return {i,n:a.name,trialId:a.trialId,f:factions[a.fac]||'',u:rows.length+' 支单位',p:[sum6(rows),a.limit],field:rows.length?fieldList6(a,rows):undefined,text:rows.length?listSnapshot6(a):'',none:!a.fac&&!rows.length}}),
  own:{items:owned.map(r=>{const e=ownUnit6(r);return {card:stockCard6(e),name:e.t,fac:ownFactions6[e.fac]||'军团通用',models:ownModels6(r),pts:r.loose||heldStock(r)?0:price6(r)*r.n,detail:[ownFactions6[r.fac],ownInfo(r)].filter(Boolean).join(' · ')}}),t:text(owned),n:ownSum(owned).models,f:[...Object.keys(ownFactions6),''].map(f=>[ownFactions6[f]||'军团通用',owned.filter(r=>r.fac===f)]).filter(x=>x[1].length).map(([n,rows])=>[n,text(rows)])}}
}
function looseBatch6(r){
 const rows=ownOf(r.id).filter(x=>x.loose&&!heldStock(x)&&!bench.blocked(x)&&!bench.held(x)&&x.fac===r.fac)
 return {rows,total:rows.reduce((n,x)=>n+x.n,0),need:byID[r.id].roster.base.reduce((a,b)=>a+b,0)}
}
function ownRow(r,i){
 const e=ownUnit6(r),openNow=ownOpen===i
 if(shelf6.has(r.id))return `<section class="line6" id="own-${i}"><div class="linehead6">${icon('other',28)}<div><small>${esc(ownInfo(r))}</small>
  <h3>${esc(e.t)}</h3><small>${esc(e.en)}</small></div>${btn6('owndrop:'+i,'移出收藏','close')}</div>${bench.row(r,i)}</section>`
 if(r.loose){
  const {total,need}=looseBatch6(r)
  return `<section class="line6" id="own-${i}"><div class="linehead6"><a href="#e/${r.id}">${thumb(e)}</a><div><small>散模</small><h3><a href="#e/${r.id}">${esc(e.t)}</a></h3><small>${esc(ownInfo(r))}</small></div>
  ${stockControl(r,i,btn6)}${!heldStock(r)&&total>=need?btn6('ownpack:'+i,'凑成 '+need+' 人队','plus'):''}${btn6('owndrop:'+i,'移出收藏','close')}</div>${bench.row(r,i)}</section>`
 }
 return `<section class="line6" id="own-${i}"><div class="linehead6"><a href="#e/${r.id}">${thumb(e)}</a><div><small>${e.g}</small><h3><a href="#e/${r.id}">${esc(e.t)}</a></h3><small data-owninfo>${esc(ownInfo(r))}</small><div class="qty6"><button class="act6" data-run="ownless:${i}" aria-label="减少一队" ${r.n<2?'disabled':''}>−</button><b>${r.n} 队</b><button class="act6" data-run="ownmore:${i}" aria-label="增加一队">＋</button></div></div><b data-ownprice>${ownCost6(r)}</b>${btn6('ownedit:'+i,openNow?'收起':'编辑')}</div>${bench.row(r,i)}${openNow?ownEditor(r,i):''}</section>`
}
function ownEditor(r,i){
 const e=byID[r.id]
 return `<div class="edit6" data-own="${i}"><div class="hint6">以下为每队的配置。基础 ${e.pt} 分　·　${esc(e.cnComp)}</div>
 <div class="tools6">${e.fac==='Common'?field('所属军团',`<select data-ownset="fac">${opt6('','未指定',r.fac)+commonFactions6.map(f=>opt6(f,factions[f],r.fac)).join('')}</select>`):''}${field('备注',`<input data-ownset="note" placeholder="涂装进度、存放位置等" value="${esc(r.note)}" maxlength="420">`)}</div>
 ${optionSource6(e)}${modelEditor6(r)}${groupsFor(r).map((g,k)=>option6(g,k,r)).join('')}
 <div class="tools6">${stockControl(r,i,btn6)}${heldStock(r)||!bench.local([r]).length?'':btn6('deploy:'+i,'加入当前军表','plus','solid6')}${r.n>1?btn6('ownsplit:'+i,'分出一队另行配置','list'):''}${photoInput(e)}${ownError?'':journalLink('purchases','登记购买',stockCard6(e))}${btn6('owndrop:'+i,'移出收藏','close')}</div></div>`
}
function ownList(){
 const facs=[...Object.keys(ownFactions6),''].filter(f=>owned.some(r=>r.fac===f))
 return (ownRemoved?btn6('ownundo','撤销移出 · '+ownUnit6(ownRemoved.r).t,'back'):'')+(facs.map(f=>header(f?ownFactions6[f]:'军团通用（未指定军团）',`<span class="hint6" data-owngroup="${f}">${ownGroupText(f)}</span>`)+owned.map((r,i)=>r.fac===f?ownRow(r,i):'').join('')).join('')||`<div class="empty">${icon('units',34)}<strong>还没有登记模型</strong>在上方查找单位，或在单位卡上点「加入收藏」。</div>`)
}
function ownedPage(){
 return bar('owned')+`<div class="inside catalog desk6"><div class="head6"><div><div class="kicker">黑暗纪年第三版 · 实物全计，仅收藏的模型不计建军分数或可用库存</div><h1>我的收藏</h1></div><div id="ownsum">${ownMeter()}</div></div>
 ${ownError?'<p class="warn6">本地保存不可用，本次修改在关闭页面后会丢失。</p>':''}
 <div class="tools6"><input id="ownq" type="search" placeholder="查找要添加的单位，中英文均可" aria-label="查找要添加的单位" value="${esc(ownFind.q)}">${field('派系',`<select id="ownfac">${facOpts(ownFind.fac,'选择派系')}</select>`)}${document.body.hasAttribute('data-boxes')&&!ownError?journalLink('purchases','购入盒装','new-box'):''}${journalLink('purchases','购买记录')}</div>
 <div id="ownhit">${ownHits()}</div>${bench.totals()}<div id="ownlist">${ownList()}</div>
 <p class="hint6">在「编辑」里切换建军用途。旧盒请先核对现版单位、武器与底座。仅收藏的模型不参加补齐、散模编队或缺口计算。分数不含优选增益等军表调整。收藏保存在此浏览器本机。</p>${backupBox()}</div>`
}
function redrawOwn(){
 keepOwn();drawNav()
 $('ownsum').innerHTML=ownMeter();$('ownhit').innerHTML=ownHits();$('ownlist').innerHTML=ownList();bench.refresh()
 if(incoming)$('backup6').outerHTML=backupBox()
}
function ownAction(act,i,b){
 const r=owned[i]
 if(act==='own'){
  addOwn(i);showNotice('已加入收藏 · '+byID[i].t)
  if(current==='owned')redrawOwn()
  else{b.outerHTML=ownBtn(byID[i]);drawNav()}
  return
 }
 if(bench.held(r)&&['ownmode','ownpack','ownmore','ownless','ownsplit','owndrop'].includes(act))return showNotice(bench.holdTip)
 if(act==='ownmode')switchStock(r)
 if(act==='ownpack'&&r.loose&&!heldStock(r)){
  const {rows,total,need}=looseBatch6(r)
  if(total<need)return
  const row=bench.pack(rows,need,{id:r.id,fac:r.fac,n:1,adj:0,count:{},note:'',prime:'',extra:''})
  owned=owned.filter(x=>x.n)
  owned.push(row)
  ownRemoved=null;ownOpen=owned.length-1
 }
 if(act==='ownmore')r.n++
 if(act==='ownless'&&r.n>1)r.n--
 if(act==='ownedit')ownOpen=ownOpen===i?-1:i
 if(act==='ownsplit'&&r.n>1){owned.splice(i+1,0,bench.split(r,1));ownOpen=i+1}
 if(act==='owndrop'){ownRemoved={r:owned.splice(i,1)[0],i};ownOpen=-1}
 if(act==='ownundo'&&ownRemoved){owned.splice(ownRemoved.i,0,ownRemoved.r);ownRemoved=null;ownOpen=-1}
 redrawOwn()
}
function ownEdit(el,box,isChange){
 const r=owned[box.dataset.own],set=el.dataset.ownset
 if(bench.held(r)&&set!=='note'){showNotice(bench.holdTip);redrawOwn();return}
 if(set==='fac'){r.fac=el.value;redrawOwn();return}
 if(set==='note')r.note=el.value
 if(el.dataset.cnt)setCount(el,r,box,isChange)
 if(el.dataset.cnt||el.dataset.pin6)updateModels6(r,box,el)
 keepOwn()
 const line=box.closest('.line6')
 line.querySelector('[data-owninfo]').textContent=ownInfo(r)
 line.querySelector('[data-ownprice]').textContent=ownCost6(r)
 bench.update(line,r,+box.dataset.own)
 document.querySelectorAll('[data-owngroup]').forEach(n=>n.textContent=ownGroupText(n.dataset.owngroup))
 $('ownsum').innerHTML=ownMeter()
}
// Compare the active roster with the collection by model count; wargear is left to the player.
function lack(){
 const rows=allRows(),stock=bench.supply(owned)
 if(!owned.length&&!stock.length||!rows.length)return ''
 const miss=[...new Set(rows.map(r=>r.id))].map(id=>({e:byID[id],need:rows.filter(r=>r.id===id).reduce((s,r)=>s+nModels(r),0),have:ownSum(stock.filter(r=>r.id===id&&!r.loose&&!heldStock(r))).models})).filter(x=>x.need>x.have)
 return `<details class="check6" id="lack6"><summary>${miss.length?'收藏缺口 · '+miss.length+' 种单位':'收藏中的模型数量足够'}</summary>${miss.map(x=>`<p>${esc(x.e.t)} · 军表需要 ${x.need} 个模型，已有 ${x.have} 个，还差 ${x.need-x.have} 个</p>`).join('')}<p>只比较模型数量，不核对武器装备。按可用整队计算，含已核对的跨游戏借用，跳过仅收藏、暂不可用和未拼齐的批次。</p></details>`
}
function go6(where){
 if(location.hash==='#'+where)render()
 else location.hash=where
}
function redraw6(){keep();drawNav();inPlace(()=>{$('main').innerHTML=extraPage(current)})}
// Refresh figures in place so that the field being edited keeps its focus.
function update6(r){
 keep();if($('rows6'))drawDesk();if(!r)return
 const box=document.querySelector('#opts6 [data-code]');box.querySelector('[data-cost]').textContent=price6(r)+' 分'
 box.querySelectorAll('[data-tally]').forEach(n=>n.outerHTML=tally6(groupsFor(r)[n.dataset.tally],+n.dataset.tally,r))
}
function armyText6(review){
 const a=force(),parts=[a.name+'　|　'+sum6(allRows())+' / '+a.limit+' 分',[a.side,factions[a.fac]].filter(Boolean).join('　'),'荷鲁斯之乱 · 黑暗纪年第三版']
 for(const [k,s] of armyChoices(a))if(a[k])parts.push(s.label+'　'+choiceSpec(s).values[a[k]])
 for(const d of a.dets){
  parts.push('','【'+chartIndex(d).typ+' · '+tag6(d)+'】 '+sum6(d.rows)+' 分')
  for(const r of d.rows){
   const e=byID[r.id]
   parts.push(roles[roleOf(r,d)]+'　'+e.t+'（'+e.en+'）　'+price6(r)+' 分','  '+e.cnComp+'　基础 '+e.pt+' 分')
   if(missionRowText6(r))parts.push('  '+missionRowText6(r))
   const ride=transportInfo6(r)
   if(ride)parts.push('  '+ride)
   parts.push(...modelText6(r))
   if(cultOf(r))parts.push('  机械教特质　'+policy.cultures[cultOf(r)])
   if(heretic6(r))parts.push('  异端')
   for(const l of lines6(r))parts.push('  '+l.v.name+' ×'+l.n+'　'+(l.v.unknown?'待核价':l.v.included?'卡面未另计分':sign6(l.sub)))
   if(r.prime)parts.push('  优选　'+prime6(r))
   if(r.adj||r.note)parts.push('  '+(r.adj?'手调 '+sign6(r.adj)+'　':'')+r.note)
  }
 }
 if(review)parts.push('','核对提示',...warnings(),'请另核对换装互斥、分队资格和军书例外。')
 return parts.join('\r\n')
}
function download6(){
 const a=force()
 saveFile((a.name.replace(/[\\/:*?"<>|]/g,'_')||'我的军队')+'.txt','\uFEFF'+armyText6(true),'text/plain')
}
function saveFile(name,text,type){
 const link=document.createElement('a')
 link.download=name
 link.href=URL.createObjectURL(new Blob([text],{type:type+';charset=utf-8'}))
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),6000)
}
// Backup of the collection and every army list. Saved rows only hold positions in the current data, so the file
// also names each unit, chart and wargear choice. Import matches by name and reports whatever it cannot place.
const backupApp='liber-cn-hh3-backup'
let incoming=null,beforeImport=null
const unitName=e=>[e.en,e.fac,e.t],sameUnit=(e,n)=>e?.kind==='单位'&&e.fac===n[1]&&(e.en===n[0]||e.t===n[2])
const chartName=t=>[t.en,t.i,t.typ,t.fac||'',t.cn],sameChart=(t,n)=>!!t&&chartName(t).slice(0,4).every((v,i)=>v===n[i])
const gearText=r=>lines6(r).map(l=>l.v.name+'×'+l.n).join('、')
const hasRows=a=>a.dets.some(d=>d.rows.length)
const rowKey=r=>JSON.stringify([r.id,r.fac,r.adj,r.note,r.prime,r.extra,r.seat,r.cult||'',r.heterodox||'',r.ride||'',r.joinRide||'',r.transportId||'',r.missionGroup||'',Object.entries(modelPins6(r)).sort(),Object.entries(r.count).sort()])
const armyKey=a=>JSON.stringify([a.name.replace(/（导入）$/,''),a.limit,a.fac,a.side,Object.keys(policy.choices||{}).map(k=>a[k]||''),a.dets.map(d=>[d.k,d.fac,d.rows.map(rowKey)])])
function exportBackup(){
 const dets=armies.lists.flatMap(a=>a.dets),withGear=r=>shelf6.has(r.id)?r:({...r,gear:gearText(r)}),now=new Date()
 const day=[now.getFullYear(),now.getMonth()+1,now.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
 saveFile('军团档案馆备份-'+day+'.json',JSON.stringify({
  app:backupApp,version:1,at:now.toISOString(),
  units:Object.fromEntries([...owned,...dets.flatMap(d=>d.rows)].map(r=>[r.id,unitName(ownUnit6(r))])),
  charts:Object.fromEntries(dets.map(d=>[d.k,chartName(charts[d.k])])),
  owned:owned.map(withGear),
  armies:{active:armies.active,lists:armies.lists.map(a=>({...a,dets:a.dets.map(d=>({...d,rows:d.rows.map(withGear)}))}))}
 },null,1),'application/json')
}
function parseBackup(data){
 const lost=new Set(),lostCharts=new Set(),changed=new Set()
 const int=(v,min,max)=>Math.min(max,Math.max(min,Math.trunc(+v||0))),facOf=f=>Object.hasOwn(factions,f)?f:''
 const row=r=>{
  const n=data.units[r.id],e=sameUnit(byID[r.id],n)?byID[r.id]:cards.find(c=>sameUnit(c,n))
  if(!e){lost.add(String(n[2]));return null}
  const count={},groups=choices6.get(e.id)
  for(const [k,v] of Object.entries(r.count)){
   const [i,j]=k.split('-').map(Number)
   if(groups[i]?.items[j]&&v>0)count[i+'-'+j]=int(v,1,999)
  }
  const out={id:e.id,adj:int(r.adj,-9999,9999),count,note:String(r.note||'').slice(0,420),prime:String(r.prime||''),extra:Object.hasOwn(roles,r.extra)||pickOf(r)?r.extra:'',...Object.hasOwn(roles,r.seat)&&{seat:r.seat}}
  if(hasTag(e,'selectCult')&&Object.hasOwn(policy.cultures,r.cult))out.cult=r.cult
  if(hasTag(e,'theurgist')&&r.heterodox==='yes')out.heterodox='yes'
  for(const key of ['ride','transportId'])if(typeof r[key]==='string'&&/^[a-zA-Z0-9_-]{1,48}$/.test(r[key]))out[key]=r[key]
  if(['patrol','reaction'].includes(r.missionGroup))out.missionGroup=r.missionGroup
  if(out.ride&&r.joinRide==='yes')out.joinRide='yes'
  const pins=modelPins6({count,pins:r.pins})
  if(Object.keys(pins).length)out.pins=pins
  if(gearText(out)!==r.gear)changed.add(e.t)
  return out
 }
 const ownRows=data.owned.map(r=>{
  if(typeof r.id==='string'&&r.id.startsWith('@')){
   const good=shelf6.get(r.id),n=data.units[r.id]
   if(!good||good.en!==n?.[0]||good.s!==r.s){lost.add(n?.[2]||r.id);return null}
   return {...stockFlags(r),id:r.id,fac:'@',s:r.s,loose:true,n:int(r.n,1,9999),count:{},adj:0,prime:'',extra:'',note:'',
    ...typeof r.lot40==='string'&&r.lot40.length<=100&&{lot40:r.lot40}}
  }
  const out=row(r)
  if(!out)return null
  const fac=byID[out.id].fac
  return {...out,...stockFlags(r),fac:fac!=='Common'?fac:commonFactions6.includes(r.fac)?facOf(r.fac):'',n:int(r.n,1,9999),
    ...typeof r.lot40==='string'&&r.lot40.length<=100&&{lot40:r.lot40},...r.loose===true&&{loose:true}}
 }).filter(Boolean)
 const lists=data.armies.lists.map(a=>{
  const dets=a.dets.map(d=>{
   const n=data.charts[d.k]
   let k=sameChart(charts[d.k],n)?Number(d.k):charts.findIndex(t=>sameChart(t,n))
   if(k<0){lostCharts.add(String(n[4]));k=0}
   return {k,fac:facOf(d.fac),rows:d.rows.map(row).filter(Boolean)}
  })
  if(!dets.length)throw Error('empty army')
  readMission6(a)
  const settings=Object.fromEntries(Object.entries(policy.choices||{}).filter(([k,s])=>Object.hasOwn(choiceSpec(s).values,a[k])).map(([k])=>[k,a[k]]))
  return {...settings,...typeof a.trialId==='string'&&/^[a-z0-9-]{1,90}$/.test(a.trialId)&&{trialId:a.trialId},name:String(a.name||'未命名军队').slice(0,54),limit:int(a.limit,1,999999),fac:facOf(a.fac),side:['忠诚派','叛乱派'].includes(a.side)?a.side:'',dets,at:int(a.at,0,dets.length-1)}
 })
 if(!lists.length)throw Error('no army')
 const at=new Date(data.at)
 return {owned:ownRows,armies:{active:int(data.armies.active,0,lists.length-1),lists},at:isNaN(at)?'时间未知':at.toLocaleString('zh-CN'),lost:[...lost],lostCharts:[...lostCharts],changed:[...changed]}
}
async function readBackup(f){
 if(!f)return
 incoming=null
 try{
  const data=JSON.parse(await f.text())
  if(data?.app!==backupApp)showNotice('这不是军团档案馆的备份文件')
  else if(data.version!==1)showNotice('备份来自更新的版本，请先更新网页')
  else incoming={...parseBackup(data),file:f.name}
 }catch{showNotice('备份文件无法读取或内容不完整，没有导入任何内容')}
 if($('backup6'))$('backup6').outerHTML=backupBox()
}
function backupBox(){
 const about=(rows,lists)=>{const s=ownSum(rows);return `收藏 ${num6(s.squads)} 队、${num6(s.models)} 个模型，军表 ${lists.length} 份`}
 const b=incoming,blank=!owned.length&&!armies.lists.some(hasRows)&&!ownError&&!saveError
 const warn=(list,s)=>list.length?`<p class="warn6">${s}${esc(list.join('、'))}</p>`:''
 return `<section id="backup6">${header('备份')}`+(b?`<p>${esc(b.file)}　·　${esc(b.at)}</p>
 <p>备份内容：${about(b.owned,b.armies.lists)}<br>现有内容：${about(owned,armies.lists)}</p>
 ${warn(b.lost,'当前资料里没有这些单位，将跳过：')}${warn(b.lostCharts,'当前资料里没有这些编制，将改为「'+esc(charts[0].cn)+'」：')}${warn(b.changed,'这些单位的换装选项与备份时不同，导入后请核对：')}
 <div class="tools6">${blank?btn6('importall','导入','download','solid6'):btn6('importall','替换现有内容','download')+btn6('importadd','合并到现有内容','plus')}${btn6('importcancel','取消','close')}</div>
 ${blank?'':'<p class="hint6">替换会清空现有的收藏和军表。合并会保留现有内容，配置相同的收藏取较多的队数，相同的军表和空军表不重复添加。</p>'}`
 :`<div class="tools6">${btn6('backup','导出备份','download')}${journalLink('backup','完整档案与照片')}${btn6('restore','导入备份','file')}${beforeImport?btn6('importundo','撤销导入','back'):''}<input hidden type="file" id="backupFile" accept=".json,application/json"></div>
 <p class="hint6">备份包含全部收藏和全部军表，不含星标和照片。${beforeImport?'撤销会回到导入前的状态，导入后所做的修改也会一并撤销。':'清除浏览器数据或更换设备前，请先导出一份。'}</p>`)+'</section>'
}
function applyBackup(merge){
 if(owned.some(bench.held)||incoming.owned.some(bench.held))return showNotice('有未完成的借还或维修。请用完整档案一起恢复实物和记录。')
 const {owned:rows,armies:next}=incoming
 beforeImport=structuredClone({owned,armies})
 if(merge){
  mergeStock6(owned,rows,rowKey)
  const have=new Set(armies.lists.map(armyKey)),add=next.lists.filter(a=>hasRows(a)&&!have.has(armyKey(a)))
  if(add.length&&armies.lists.length===1&&armyKey(armies.lists[0])===armyKey(blankArmy(1)))armies={active:0,lists:[]}
  for(const a of add){
   if(armies.lists.some(o=>o.name===a.name))a.name+='（导入）'
   armies.lists.push(a)
  }
 }else{owned=rows;armies=next;ownError=saveError=false}
 afterImport(merge?'已合并备份内容':'已导入备份')
}
function afterImport(done){
 incoming=null;opened='';recentRemove=null;ownOpen=-1;ownRemoved=null;freshOffer()
 keepOwn();redraw6()
 showNotice(ownError||saveError?done+'，但无法保存到浏览器，关闭页面后会丢失':done)
}
function backupAction(act){
 if(act==='backup')return exportBackup()
 if(act==='restore')return $('backupFile').click()
 if(act==='importcancel'){incoming=null;$('backup6').outerHTML=backupBox();return}
 if(act==='importundo'){({owned,armies}=beforeImport);beforeImport=null;return afterImport('已恢复到导入前')}
 applyBackup(act==='importadd')
}
// A card opened from the shop may quote a different price for each position.
// Remember the actual detachment for both the side preview and the narrow screen card.
let previewOffer=null
document.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-run]')
 if(!b)return
 const k=b.dataset.run,c=k.indexOf(':'),act=c<0?k:k.slice(0,c),v=c<0?'':k.slice(c+1),[i,j]=v.split(':').map(Number),a=force(),d=a.dets[i]
 if(act.startsWith('own'))return ownAction(act,i,b)
 if(act==='backup'||act==='restore'||act.startsWith('import'))return backupAction(act)
 if(act==='peek'){
  const [at,part]=b.closest('[data-part]').dataset.part.split('|')
  previewOffer={id:i,det:a.dets[at],part}
 }
 if(deskRun(act,v,ev))return
 if(act==='export')return download6()
 if(act==='draft6'||act==='stock6')return startDraft6(act==='stock6')
 if(act==='detset'||act==='adddet'){select(act==='adddet'?'+':'d'+i);return showIn('opts',{})}
 if(act==='undo'){if(recentRemove){armies=recentRemove.armies;recentRemove=null;opened=''}return redraw6()}
 const gone=t=>{recentRemove={t,armies:structuredClone(armies)}}
 recentRemove=null
 if(act==='add'||act==='deploy'){
  const src=act==='deploy'?owned[i]:null,e=byID[src?src.id:i],fac=src?.fac||e.fac
  if(src&&!bench.local([src]).length)return showNotice('这批实物暂时不能凑成可用整队。')
  if(src&&heldStock(src))return showNotice('这批模型仅作收藏，不参与建军。')
  const preview=!src&&previewOffer?.id===i&&(b.closest('.peek6')||entry?.id===i)?previewOffer:null
  const to=preview?a.dets.indexOf(preview.det):b.closest('[data-to]')?.dataset.to,part=preview?.part||b.closest('[data-part]')?.dataset.part.split('|')[1]
  if(to!=null&&a.dets[to])a.at=+to
  if((a.fac||fac)==='Questoris Familia'&&a.at===0&&!a.dets[0].rows.length&&a.dets[0].k===0)a.dets[0].k=charts.findIndex(t=>t.i===policy.books.knights&&t.typ==='主力')
  if(!a.fac&&fac!=='Common'&&!a.dets[0].rows.length&&a.at===0&&!policy.books.nonPrimary.includes(group6(e)))a.fac=fac
  det().rows.push({id:e.id,adj:0,count:{...src?.count},...src?.pins&&{pins:structuredClone(src.pins)},note:src?.note||'',prime:'',extra:''})
  if(part&&part!==e.role)sit(det().rows.at(-1),det(),part)
  const at=a.at+':'+(det().rows.length-1)
  // On a wide page the new unit is chosen at once and its options open; on narrow ones the units stay, so that several can be added.
  if(wide.matches||!$('shop6'))opened=at
  if($('shop6')){offer.to=String(a.at);redraw6();showNotice('已加入 · '+e.t);const el=$('row-'+at);el?.classList.add('new6');if(wide.matches)el?.scrollIntoView({block:'nearest'})}
  else{keep();waiting={slot:'row-'+at};go6('army')}
  return
 }
 if(act==='fac'){setFac(v);freshOffer();keep();return current==='army'?redraw6():go6('army')}
 if(act==='new'){let n=armies.lists.findIndex(blank6);if(n<0)n=armies.lists.push(blankArmy(armies.lists.length+1))-1;armies.active=n;opened='';freshOffer();keep();return go6('army')}
 if(act==='dup'){const l=structuredClone(armies.lists[i]);delete l.trialId;l.name=(l.name+'（副本）').slice(0,54);armies.lists.splice(i+1,0,l);if(armies.active>i)armies.active++}
 if(act==='drop'){gone('删除 '+armies.lists[i].name);armies.lists.splice(i,1);if(!armies.lists.length)armies.lists.push(blankArmy(1));if(armies.active>=i)armies.active=Math.max(0,armies.active-1);opened='';freshOffer()}
 if(act==='det'){
  // A detachment of an ally's book is the ally's.
  const t=charts[i],own=t.fac||t.i&&![policy.books.daemons,policy.books.fortifications].includes(t.i)&&orgId(a.fac)!==t.i&&a.dets.map(factionOf).find(f=>f&&orgId(f)===t.i)||''
  a.dets.push({k:i,fac:own===a.fac?'':own,rows:[]});a.at=a.dets.length-1;offer.to=String(a.at);offer.only='';offer.fold.clear();opened='d'+a.at;redraw6()
  // Allies and lords of war choose their own faction; the others go on with the list.
  return ['盟军','战争之王'].includes(t.typ)?showIn('opts',{}):showIn('army',{slot:'block-'+a.at})
 }
 if(act==='undet'&&i&&d){gone('移除 '+chartIndex(d).cn);a.dets.splice(i,1);a.at=0;opened='';offer.to='';if(!wide.matches&&viewOf()==='opts'){keep();return go6('army')}}
 if(act==='edit'){a.at=i;opened=opened===v&&wide.matches?'':v;if(!wide.matches){keep();return go6(viewOf()==='opts'?'army':'opts')}}
 if(act==='copy'){const copy=structuredClone(d.rows[j]);delete copy.transportId;d.rows.push(copy);if(opened)opened=i+':'+(d.rows.length-1)}
 if(act==='remove'){gone('移出 '+byID[d.rows[j].id].t);d.rows.splice(j,1);opened='';if(!wide.matches&&viewOf()==='opts'){keep();return go6('army')}}
 redraw6()
})
function setFac(f){const a=force();a.fac=f;if(f==='Questoris Familia'&&a.dets[0].k===0)a.dets[0].k=charts.findIndex(t=>t.i===policy.books.knights&&t.typ==='主力')}
function setCount(el,r,edit,isChange){
 const ds=el.dataset,v=el.value,g=groupsFor(r)[ds.cnt.split('-')[0]]
 let n=el.type==='checkbox'?Number(el.checked):Math.max(0,Math.min(+el.max||999,Math.trunc(+v||0)))
 if(el.type==='number'&&(isChange||+v!==n))el.value=n
 if((g.cap===1||g.paired)&&n)for(const alt of edit.querySelectorAll('[data-cnt^="'+ds.cnt.split('-')[0]+'-"]'))if(alt!==el&&(!g.paired||+el.max===1||+alt.max===1)){if(alt.type==='checkbox')alt.checked=false;else alt.value=0;delete r.count[alt.dataset.cnt]}
 if(n)r.count[ds.cnt]=n
 else delete r.count[ds.cnt]
}
function handle6(ev){
 const el=ev.target,ds=el.dataset,k=el.id,v=el.value,a=force(),isChange=ev.type==='change'
 if(k==='backupFile'){if(isChange)readBackup(el.files[0]);return}
 if(el.tagName==='SELECT'&&!isChange||isChange&&(k==='ownq'||k==='start6'||ds.find==='q'))return
 if(ds.find)return deskFind(el)
 if(k==='start6'){const q=norm(v);document.querySelectorAll('.start6 [data-run^="fac:"]').forEach(x=>{x.hidden=!norm(x.textContent+x.dataset.run).includes(q)});document.querySelectorAll('.start6 section:has([data-run^="fac:"])').forEach(x=>{x.hidden=!x.querySelector('[data-run]:not([hidden])')});return}
 if(k==='orgIndex'){location.hash='org/'+v;return}
 if(k==='at6'){a.at=+v;keep();return}
 if(k!=='ownfac'&&!el.closest('[data-own]'))recentRemove=null
 if(k==='name6'){a.name=v.trim()||'未命名军队';update6();return}
 if(k==='limit6'){a.limit=Math.max(1,Math.min(999999,Math.trunc(+v||0)));if(isChange)el.value=a.limit;update6();return}
 if(ds.rule6){a[ds.rule6]=v;redraw6();return}
 if(k==='armyFac6'||k==='side6'){
  if(k==='armyFac6')setFac(v);else a.side=v
  redraw6();return
 }
 if(ds.chart6!==undefined||ds.dfac!==undefined){
  if(ds.chart6!==undefined)a.dets[ds.chart6].k=+v
  else a.dets[ds.dfac].fac=v
  redraw6();return
 }
 if(k==='ownq'||k==='ownfac'){ownFind[k==='ownq'?'q':'fac']=v;if(k==='ownfac'){prefs.ownFac=v;persist()}$('ownhit').innerHTML=ownHits();return}
 const box=el.closest('[data-own]')
 if(box)return ownEdit(el,box,isChange)
 const edit=el.closest('[data-code]')
 if(!edit)return
 const [i,j]=edit.dataset.code.split(':').map(Number),d=a.dets[i],r=d.rows[j]
 if(ds.move6!==undefined&&i!==+v){
  d.rows.splice(j,1);a.at=+v;det().rows.push(r);opened=v+':'+(det().rows.length-1);redraw6();return
 }
 if(ds.prop==='ride'){setRide6(r,v);redraw6();return}
 if(ds.prop==='seat'){sit(r,d,v);redraw6();return}
 if(ds.prop){
  r[ds.prop]=ds.prop==='adj'?Math.min(9999,Math.max(-9999,Math.trunc(+v||0))):v
  if(ds.prop==='cult'||ds.prop==='heterodox'||ds.prop==='joinRide'){redraw6();return}
  if(ds.prop==='adj'&&isChange)el.value=r.adj
  if(['prime','extra'].includes(ds.prop)){if(ds.prop==='prime')r.extra=open6(v,chartIndex(d))[0]||(boonOf(r).must?boonOf(r).pick[0][0]:'');redraw6();return}
  update6(r)
 }
 if(ds.cnt||ds.pin6){
  if(ds.cnt)setCount(el,r,edit,isChange)
  updateModels6(r,edit,el)
  if(ds.cnt)edit.querySelector('[data-transport6]').innerHTML=transportEditor6(r,d)
  update6(r)
 }
}
document.addEventListener('input',handle6)
document.addEventListener('change',handle6)
function extraPage(c){
 if(c==='tactics'||c==='impact')return bar(c)+'<div class="inside catalog analysis" id="analysis"></div>'
 if(c==='org')return orgPage()
 if(c==='army'||c==='build'||c==='opts')return armyPage()
 if(c==='lists')return listsPage()
 if(c==='stars')return favorites()
 if(c==='owned')return ownedPage()
 return listing(c)
}


const index=db.map(e=>{
 const fields=e.kind==='单位'?[e.oldname,e.role,e.fac,e.pt+'分',...e.cnType,...e.types,...e.traits,...e.gear.flat(4).filter(x=>typeof x==='string'),...e.rules.flatMap(([,rs])=>rs.flatMap(r=>[r,ruleCN(r)])),e.cnComp,e.composition,...e.cnTraits,...e.opts.flat(3),...e.notes,...e.effects.flat(),...e.modelCn]:e.kind==='武器'?[...e.row.slice(6),...e.row.slice(6).map(weaponLabel)]:e.kind==='装备表'?e.items.flatMap(v=>[v.en,v.cn,v.note]):[e.summary,e.fac]
 return {e,names:[e.t,e.en,e.oldname,e.t.replace(/^军团/,'')].filter(Boolean).map(norm),hay:norm([e.t,e.en,listName(e),...fields].join('|')),fields}
})
let selected=-1,scope=''
$('searchrow').innerHTML=icon('search',23)+'<input id="query" type="text" placeholder="搜索中英文名称、武器或规则…" aria-label="输入关键词" autocomplete="off" maxlength="90">'+tip('closefind','关闭搜索','close')
const query=$('query')
function results(){
 const words=query.value.trim().split(/\s+/).filter(Boolean),q=words.map(norm).filter(Boolean)
 const hits=q.length?index.filter(o=>q.every(w=>o.hay.includes(w))).map(o=>{
  const n=o.names.includes(q.join(''))?1000:q.reduce((s,w)=>s+(o.names.some(n=>n.startsWith(w))?60:o.names.some(n=>n.includes(w))?45:0),0)
  return {...o,n}
 }).sort((a,b)=>b.n-a.n||a.e.t.length-b.e.t.length):[]
 const filters=['','单位','武器','特规','军团规则','装备表']
 const rows=$('resultlist')
 $('searchtabs').innerHTML=q.length?filters.map(s=>`<button class="${s===scope?'active':''}" data-scope="${s}">${s||'全部'} ${hits.filter(o=>!s||s===o.e.kind).length}</button>`).join(''):''
 if(!q.length){
  const ids=prefs.history.length?prefs.history.slice(0,7):cards.slice(0,6).map(e=>e.id)
  rows.innerHTML='<p>'+(prefs.history.length?'最近查看':'常用条目')+'</p>'+ids.map(k=>byID[k]).filter(Boolean).map(e=>`<button data-result="${e.id}">${esc(e.t)}<small>${esc(listName(e))}</small></button>`).join('')
 }else{
  rows.innerHTML=hits.filter(o=>!scope||o.e.kind===scope).map(({e,fields,n})=>{
   const f=n<45?fields.find(v=>v&&q.some(w=>norm(v).includes(w))):''
   return `<button data-result="${e.id}"><div>${highlight(e.t,words)}<small>${highlight(e.en,words)}　·　${esc(listName(e))}</small>${f?'<small>'+highlight(String(f).slice(0,75),words)+'</small>':''}</div>${point(e)}</button>`
  }).join('')||'<p>没有找到匹配条目。试试更短的名称，或切换至「全部」。</p>'
 }
 selected=-1;rows.scrollTop=0
}
function search(){
 scope='';query.value=lastQuery;results();find.showModal();query.focus();query.select()
}
query.addEventListener('input',()=>{scope='';results()})
function render(){
 if(find.open)find.close()
 if(preview.open)preview.close()
 document.body.classList.remove('navopen')
 const [a,b]=location.hash.slice(1).split('/')
 // #army/2 opens the third list, from the overview or the personal page. The number is dropped, so that a reload keeps what is chosen later.
 if(a==='army'&&b!==undefined){if(armies.lists[b]){armies.active=+b;opened='';freshOffer();keep()}history.replaceState(null,'','#army')}
 entry=a==='e'?byID[Number(b)]:null
 if(!entry||entry.id!==previewOffer?.id)previewOffer=null
 current=entry?entry.c:Object.hasOwn(cats,a)?a:'home'
 group=groups(current)[Number(b)]||''
 if(entry){
  prefs.history=[entry.id,...prefs.history.filter(k=>k!==entry.id)].slice(0,50);persist()
 }
 drawNav()
 document.title=(entry?entry.t:current==='home'?'荷鲁斯之乱':cats[current])+' · 军团档案馆 · 第三版'
 $('main').innerHTML=entry?readEntry(entry):current==='home'?landing():current==='about'?about():extraPage(current)
 if(current==='tactics')tacticalLab.mount($('analysis'),true,b,armies.lists)
 if(current==='impact')ruleImpact.show($('analysis'),true)
 window.scrollTo(0,0)
}
document.addEventListener('click',ev=>{
 const btn=ev.target.closest('button,[data-do],a')
 if(!btn)return
 const {do:act,star,part,result,image,scope:filter}=btn.dataset
 if(btn.tagName==='A'&&btn.getAttribute('href')?.startsWith('#')){
  document.body.classList.remove('navopen')
  if(btn.hash===location.hash){ev.preventDefault();window.scrollTo(0,0)}
 }
 if(image)photo(Number(image))
 if(result){
  lastQuery=query.value;find.close()
  if(location.hash==='#e/'+result)render()
  else location.hash='e/'+result
 }
 if(filter!==undefined){scope=filter;results();query.focus()}
 if(part)$('part'+part)?.scrollIntoView({block:'start'})
 if(star){
  const id=Number(star),on=prefs.stars.includes(id)
  prefs.stars=on?prefs.stars.filter(x=>x!==id):[id,...prefs.stars]
  persist()
  if(current==='home'&&isDemo)$('main').innerHTML=landing()
  else if(current==='stars')$('main').innerHTML=favorites()
  else btn.outerHTML=bookmark(byID[id],btn.classList.contains('full'))
  drawNav()
 }
 if(act==='menu')document.body.classList.toggle('navopen')
 if(act==='theme'){prefs.light=!prefs.light;persist();drawNav()}
 if(act==='grid'||act==='list'){prefs.list=act==='list';persist();$('main').innerHTML=landing()}

 if(act==='source')window.open(root,'_blank','noopener,noreferrer')
 if(act==='top')window.scrollTo(0,0)
 if(act==='find')search()
 if(act==='closefind')find.close()
 if(act==='closeview')preview.close()
 if(act==='zoom')preview.classList.toggle('zoomed')
})
document.addEventListener('keydown',ev=>{
 if(preview.open||ev.isComposing||(!find.open&&ev.target.matches('input,select,textarea')))return
 if(ev.key==='Escape'&&!find.open)document.body.classList.remove('navopen')
 if(find.open){
  if(ev.target!==query)return
  const options=$('resultlist').querySelectorAll('button')
  if(!options.length)return
  if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){
   ev.preventDefault()
   options[selected]?.classList.remove('chosen')
   selected=(selected+(ev.key==='ArrowDown'?1:-1)+options.length)%options.length
   options[selected].classList.add('chosen')
   options[selected].scrollIntoView({block:'nearest'})
  }else if(ev.key==='Enter'){ev.preventDefault();options[Math.max(0,selected)].click()}
 }else if(ev.key==='/'||((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='k')){
  ev.preventDefault();search()
 }
})
if(!isDemo)document.documentElement.style.setProperty('--battle','url("'+source(264)+'")')
if(!isDemo)document.documentElement.style.setProperty('--smoke','url("'+source(277)+'")')
bench.setup({game:isDemo?'demo':'hh',edition:0,rows:()=>owned,count:ownModels6,unit:ownUnit6,
 save:()=>{ownRemoved=null;redrawOwn();return !ownError},
 profile:l=>{
  const e=cards.find(e=>e.fac+'/'+e.key===l.unit)
  if(!e)return
  const row={id:e.id,fac:e.fac==='Common'?'':e.fac,adj:0,count:{},note:'',prime:'',extra:''}
  return {row,each:nModels(row),href:'#e/'+e.id}
 }})
if(!ownError)bench.sync(owned)
function syncStock6(){
 if(ownError)return
 try{
  const raw=localStorage.getItem(ownKey)
  if(raw===lastStock6)return
  loadStock6(raw);bench.sync(owned)
  ownRemoved=beforeImport=null;ownOpen=-1
 }catch{ownError=true;showNotice('无法读取另一页面的收藏更改，请刷新后核对。');return}
 render()
}
window.addEventListener('storage',ev=>{if(ev.key===ownKey)syncStock6()})
window.addEventListener('pageshow',ev=>{if(ev.persisted)syncStock6()})
window.addEventListener('hashchange',render)
if(localStorage.getItem(rosterKey)||localStorage.getItem(ownKey))keepBrief()
render()
