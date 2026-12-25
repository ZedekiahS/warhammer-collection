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
const nav=[['home','home','阵营总览'],['owned','units','我的收藏'],['army','flag','我的军表'],['stars','star','我的星标'],['history','clock','最近查看'],['all','units','全部单位'],['units','infantry','军团通用单位'],['weapons','weapon','武器库'],['gear','other','换装价目表'],['org','list','派系编制'],['rules','book','特规与能力'],['traits','flag','军团规则']]
const cats={...Object.fromEntries(nav.map(([k,,n])=>[k,n])),about:'版本与来源',others:'黑盾与游侠骑士',build:'我的军表'}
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
 $('nav').innerHTML=(portal?`<a href="${esc(portal)}" class="navlink">${icon('back')}全部游戏</a>`:'')+nav.map(([k,i,n])=>`${k==='all'?'<div class="navcap">资料索引</div>':''}<a href="#${k}" class="navlink ${current===k||k==='army'&&current==='build'||k==='home'&&legion(current)?'on':''}">${icon(i)}${n}${k==='army'?'<span class="badge">'+armies.lists.filter(hasRows).length+'</span>':k==='owned'?'<span class="badge">'+ownSum(owned).squads+'</span>':k==='stars'?'<span class="badge">'+prefs.stars.length+'</span>':''}</a>`).join('')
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
 return `<div class="minestrip"><a href="#army">${icon('flag',24)}<b>我的军表</b><small>${n.length||a.fac?esc(a.name)+(a.fac?'　·　'+factions[a.fac]:''):'选好派系和单位，写一份能上桌的军表'}</small>${n.length?`<strong>${num6(sum6(n))} / ${num6(a.limit)}</strong>`:''}</a><a href="#owned">${icon('units',24)}<b>我的收藏</b><small>${s.models?'手里已有的模型':'登记手里已有的模型'}</small>${s.models?`<strong>${num6(s.models)}</strong>`:''}</a></div>`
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
 <div class="roles">${Object.entries(roles).map(([r,label],i)=>`<a href="#all/${i}" title="${r}">${icon(roleico[i],22)}${label}<small>${roleCount(r)}</small></a>`).join('')}</div>
 <footer>三版资料 · 2026 年 12 月 23 日　<a href="#about">来源及译名说明</a></footer></div>`
}
function row(e,mixed=false){
 const sub=mixed?listName(e):e.kind==='单位'&&e.fac!=='Common'?factions[e.fac]:''
 return `<div class="entryrow"><a href="#e/${e.id}"><div>${esc(e.t)}<small>${esc(e.en)}${sub?'　·　'+esc(sub):''}</small></div>${point(e)}</a>${bookmark(e)}</div>`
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
 return arr.map(e=>`<section class="law"><div><div class="kicker">${esc(e.type||'通用特规')}</div><a href="#e/${e.id}"><b>${esc(e.t)}</b> <span>${esc(e.en)}</span></a>${bookmark(e)}</div><p>${esc(e.summary)}</p>${link(e.url)}</section>`).join('')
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
  return {k:c,word:'个单位',hint:'查找单位，中英文均可',filters:c==='all'?[{k:'f',n:'派系',all:'全部派系',opts:Object.entries(factions).filter(([f])=>own.some(e=>e.fac===f))}]:[],
   groups:names.map(g=>['',g]),items:own.sort((a,b)=>place(a)-place(b)).map(e=>({s:'',g:e.g,b:factions[e.fac],f:e.fac,t:e.t,q:norm([e.t,e.en,e.oldname,factions[e.fac]].join(' ')),x:e})),draw:ys=>asrows(ys.map(y=>y.x))}
 },
 weapons(){
  const items=wcards.map(w=>({s:w.group,g:weaponFamily(w),f:book(w.url),t:w.t,q:norm(w.t+' '+w.en+' '+weaponLabel(w.row[7])),x:w})),books=[...new Set(items.map(x=>x.f))].filter(Boolean)
  return {k:'weapons',word:'条属性',hint:'查找武器或特质，中英文均可',filters:isDemo?[]:[{k:'f',n:'军书',all:'全部军书',opts:books.map(b=>[b,cats[b]||'阿斯塔特军团'])}],groups:familyGroups(items),items,draw:ys=>wpGrid(ys.map(y=>y.x),true)}
 },
 rules:()=>({k:'rules',word:'条规则',hint:'按名称查找特规与能力',groups:groups('rules').map(g=>['',g]),items:rcards.map(r=>({s:'',g:r.cat,t:r.t,q:norm(r.t+' '+r.en),x:r})),draw:ys=>asrows(ys.map(y=>y.x))}),
 traits:()=>({k:'traits',word:'条规则',most:24,hint:'按名称查找军团规则',groups:groups('traits').map(g=>['',g]),items:tcards.map(r=>({s:'',g:factions[r.fac],t:r.t,q:norm(r.t+' '+r.en),x:r})),draw:ys=>ruleList(ys.map(y=>y.x))}),
 gear(){
  const from=[[31,'毁灭风暴恶魔'],[23,'机械教护军'],[18,'太阳辅助军'],[10,'帝国民兵'],[0,'阿斯塔特军团']],of=i=>isDemo?'':from.find(([n])=>i>=n)[1]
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
  body=arr.length?asrows(arr,true):`<div class="empty">${icon(c==='history'?'clock':'star',38)}${c==='history'?'查看过的条目会出现在这里。':'点击条目旁的星标，就能在这里找到它。'}<a class="btn" href="#home">浏览档案</a></div>`
 }else if(l){
  const units=cards.filter(e=>e.c===c),laws=tcards.filter(e=>e.c===c)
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
 return `<div class="unithead ${pics?'paired':''}"><div><p class="kicker">${esc(factions[e.fac])}　/　${esc(e.g)}　${esc(e.role)}</p><div class="utitle"><h1>${esc(e.t)}</h1>${point(e)}</div><div class="enname">${esc(e.en)}</div><p class="kind" title="${esc(e.types.join(' · '))}">${summary}</p><div class="tags">${e.cnTraits.filter(s=>s!=='无').map((s,i)=>`<span title="${esc(e.traits[i])}">${esc(s)}</span>`).join('')}</div></div>${pics?'<div class="models">'+pics+'</div>':''}</div>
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
   also=cards.filter(c=>c.arm.includes(e.id-5000))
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
 return bar(e.c,e.t)+`<div class="inside paper"><div class="readtools"><a href="#${e.c}">${icon('back',15)}${cats[e.c]}</a>${link(e.url,'原文')}${bookmark(e,true)}</div>${unit?'<div class="bar6">'+thumb(e)+btn6('add:'+e.id,'加入军表','plus','solid6')+ownBtn(e)+link6('army','我的军表','flag')+link6('org/'+group6(e),'派系编制','list')+photoInput(e)+'</div>':''}${body}<footer><a href="#about">第三版 · 数据来源与说明</a><button data-do="top">回到顶部 ↑</button></footer></div>`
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
const blankArmy=n=>({name:'第 '+n+' 战斗群',limit:3000,fac:'',side:'',dets:[{k:0,fac:'',rows:[]}],at:0})
let armies={active:0,lists:[blankArmy(1)]},saveError=false
try{
 const raw=JSON.parse(localStorage.getItem(rosterKey)||'null')
 if(raw?.lists?.[raw.active])armies=raw
}catch{saveError=true;showNotice('无法读取已存军队，本次编辑不落盘。')}
const force=()=>armies.lists[armies.active],det=()=>force().dets[force().at]
const allRows=()=>force().dets.flatMap(d=>d.rows)
function keep(){
 if(saveError)return
 try{localStorage.setItem(rosterKey,JSON.stringify(armies))}
 catch{saveError=true;showNotice('浏览器存储不可用，请导出当前军表。')}
 keepBrief()
}
const opt6=(v,n,b)=>`<option value="${esc(v)}" ${String(v)===String(b)?'selected':''}>${esc(n)}</option>`
const field=(s,x)=>`<label class="field6"><span>${esc(s)}</span>${x}</label>`
const btn6=(id,s,ic='',cls='')=>`<button class="act6 ${cls}" data-run="${esc(id)}">${ic?icon(ic,16):''}${esc(s)}</button>`
const link6=(id,s,ic='',cls='')=>`<a class="act6 ${cls}" href="#${id}">${ic?icon(ic,16):''}${esc(s)}</a>`
const inArmy=(e,fac)=>!fac||e.fac===fac||e.fac==='Common'&&[...foes,...allies].includes(fac)
const facOpts=(selected,blank='全部派系')=>opt6('',blank,selected)+Object.entries(factions).map(([k,v])=>opt6(k,v,selected)).join('')
const group6=e=>!e?0:e.aux?org.groups.indexOf(factions[e.fac]):1
const orgId=fac=>group6(cards.find(e=>e.fac===fac))
function chartText(t,rows=[],prime=false){
 const used={}
 for(const r of rows){const role=r.prime==='特别委任'?'Command':byID[r.id].role;used[role]=(used[role]||0)+1}
 const slots={...t.slots}
 for(const r of rows)if(r.prime==='后勤优势'&&r.extra)slots[r.extra]=(slots[r.extra]||0)+1
 if(rows.some(r=>r.prime==='教团特工'))slots.Support=(slots.Support||0)+1
 if(rows.some(r=>r.prime==='刺客特工'))slots.Support=(slots.Support||0)+3
 return `<div class="slots6">${Object.keys({...slots,...used}).map(k=>`<span class="${(used[k]||0)>(slots[k]||0)?'warn6':used[k]?'used6':''}">${roles[k]} ${prime?(used[k]||0)+'/':'×'}${slots[k]||0}${t.primes[k]?'<b> ◆'+t.primes[k]+'</b>':''}</span>`).join('')}</div>`
}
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
let pictureStore=null
const shots=new Map()
function thumb(e){
 const p=shots.get(e.id)||(e.pics.length?source(e.pics[0]):'')
 return `<span class="thumb6" data-shot="${e.id}">${p?`<img loading="lazy" src="${p}" alt="${esc(e.t)}">`:icon(roleico[Object.keys(roles).indexOf(e.role)],34)}</span>`
}
function refreshShot(id){document.querySelectorAll('[data-shot="'+id+'"]').forEach(el=>el.outerHTML=thumb(byID[id]))}
try{
 const open=indexedDB.open(storagePrefix+'liber-cn-models',1)
 open.onupgradeneeded=()=>open.result.createObjectStore('photos')
 open.onerror=()=>showNotice('本机照片库不可用')
 open.onsuccess=()=>{
  pictureStore=open.result
  const cur=pictureStore.transaction('photos').objectStore('photos').openCursor()
  cur.onsuccess=()=>{const c=cur.result;if(c){shots.set(c.key,URL.createObjectURL(c.value));refreshShot(c.key);c.continue()}}
 }
}catch{showNotice('本机照片库不可用')}
function photoInput(e){
 return `<label class="act6 photo6">${icon('zoom',15)}选用照片<input hidden type="file" accept="image/jpeg,image/webp,image/png" data-photo6="${e.id}"></label>`
}
async function addPicture(f,id){
 if(!f)return
 if(!pictureStore)return showNotice('本机照片库不可用，请检查浏览器权限')
 try{
  const im=await createImageBitmap(f),canvas=document.createElement('canvas'),s=Math.min(1,800/Math.max(im.width,im.height))
  canvas.width=Math.max(1,Math.round(im.width*s));canvas.height=Math.max(1,Math.round(im.height*s))
  canvas.getContext('2d').drawImage(im,0,0,canvas.width,canvas.height);im.close()
  const data=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.88))
  if(!data)throw Error()
  const tx=pictureStore.transaction('photos','readwrite')
  tx.objectStore('photos').put(data,id)
  tx.oncomplete=()=>{
   if(shots.has(id))URL.revokeObjectURL(shots.get(id))
   shots.set(id,URL.createObjectURL(data));refreshShot(id);showNotice('模型照片已保存在本机')
  }
  tx.onabort=()=>showNotice('照片保存失败，请检查可用空间')
 }catch{showNotice('无法载入，请使用 JPG、PNG 或 WebP 照片')}
}
const sum6=rows=>rows.reduce((a,r)=>a+price6(r),0)
const sign6=n=>n===0?'免费':(n>0?'+':'')+n+' 分'
function meter(){
 const a=force(),rows=allRows(),sum=sum6(rows),left=a.limit-sum
 return `<div class="meter6"><div><strong>${sum.toLocaleString('zh-CN')}</strong> / ${a.limit.toLocaleString('zh-CN')} 分</div><span class="${left<0?'warn6':''}">${rows.length} 个单位　·　${left<0?'超出 '+(-left):'剩余 '+left} 分</span><div class="track6"><i style="width:${Math.min(100,100*sum/a.limit)}%"></i></div></div>`
}
let filter6={q:'',fac:'',role:'',stars:false,pics:false,own:false},opened='',recentRemove=null
let shown6=60
const tag6=d=>charts[d.k].cn+(d.fac?' · '+factions[d.fac]:'')
const detOpts=selected=>force().dets.map((d,i)=>opt6(i,(i+1)+'  '+tag6(d),selected)).join('')
// One page to write a roster: units to choose from on the left, the roster on the right, points and problems above both.
// Narrow screens show one side at a time: #build the units, #army the roster.
const wide6=matchMedia('(min-width:1100px)')
// The number of problems is read from the check box below it, so that both always say the same.
const flag6=c=>{const [,cls,t]=/<summary class="(.*?)">(.*?)<\/summary>/.exec(c);return `<button id="flag6" class="${cls}" data-run="tocheck">${t.trim()}</button>`}
function showShop(){
 if(!wide6.matches&&current!=='build')return go6('build')
 $('shop6').innerHTML=shop();$('shop6').scrollTop=0;if(!wide6.matches)window.scrollTo(0,0)
}
function unitCard(e){
 const num=allRows().filter(r=>r.id===e.id).length
 return `<section class="tile6"><a class="view6" href="#e/${e.id}">${thumb(e)}<div><small>${factions[e.fac]} · ${e.g}</small><h3>${esc(e.t)}</h3><small>${esc(e.en)}</small>${ownOf(e.id).length?`<small class="have6">已拥有 ${ownSum(ownOf(e.id)).squads} 队</small>`:''}</div></a><div class="actions6">${point(e)}${bookmark(e)}${btn6('add:'+e.id,num?'已选 '+num:'加入','plus')}</div></section>`
}
function pickList(){
 const f=filter6,q=f.q.trim().split(/\s+/).map(norm)
 const hit=cards.filter(e=>inArmy(e,f.fac)&&(!f.role||f.role===e.role)&&(!f.stars||prefs.stars.includes(e.id))&&(!f.pics||e.pics.length||shots.has(e.id))&&(!f.own||ownOf(e.id).length)&&q.every(w=>norm([e.t,e.en,e.oldname,factions[e.fac],e.g].join(' ')).includes(w)))
 const order=['Troops','High Command','Command','Retinue','Elites',...Object.keys(roles)]
 hit.sort((u,v)=>Number(prefs.stars.includes(v.id))-Number(prefs.stars.includes(u.id))||order.indexOf(u.role)-order.indexOf(v.role)||Number(!!v.pics.length)-Number(!!u.pics.length))
 // Too many to look through: offer the battlefield roles first, and show long results in steps.
 if(hit.length>60&&!f.role&&!f.q.trim())return `<div class="hint6">${hit.length} 个单位。先选战场位置，或在上方输入名称、选择派系。</div><div class="cats">${Object.entries(roles).map(([k,n])=>[k,n,hit.filter(e=>e.role===k)]).filter(([,,es])=>es.length).map(([k,n,es])=>`<button data-run="role:${k}">${picture(n)}<b>${n}</b><small>${es.length}</small><span>${es.slice(0,3).map(e=>esc(e.t)).join('、')}</span></button>`).join('')}</div>`
 const more=hit.length-shown6
 return `<div class="hint6">${hit.length} 个单位　·　星标优先　·　选择后可调整人数与装备</div><div class="tiles6">${hit.slice(0,shown6).map(unitCard).join('')||'<p>没有符合条件的单位。</p>'}</div>${more>0?`<div class="tools6">${btn6('more',`再显示 ${Math.min(60,more)} 个，还有 ${more} 个`,'plus')}</div>`:''}`
}
function shop(){
 const f=filter6
 return `<h2>添加单位</h2><input id="q6" type="search" placeholder="查找中文或英文单位名" aria-label="查找单位" value="${esc(f.q)}"><div class="picks6">
 ${field('加入分队',`<select id="at6">${detOpts(force().at)}</select>`)}
 ${field('派系',`<select id="fac6">${facOpts(f.fac)}</select>`)}
 ${field('战场位置',`<select id="role6">${opt6('','所有位置',f.role)+Object.entries(roles).map(([k,s])=>opt6(k,s,f.role)).join('')}</select>`)}
 </div><div class="tools6 ticks6"><label><input type="checkbox" id="stars6" ${f.stars?'checked':''}> 只看星标</label><label><input type="checkbox" id="own6" ${f.own?'checked':''}> 只看已拥有</label><label><input type="checkbox" id="pics6" ${f.pics?'checked':''}> 有照片</label>${btn6('reset','重置')}</div>
 <div id="hit6">${pickList()}</div>`
}
function favorites(){
 const arr=prefs.stars.map(i=>byID[i]).filter(Boolean),units=arr.filter(e=>e.kind==='单位'),rest=arr.filter(e=>e.kind!=='单位')
 return bar('stars')+`<div class="inside catalog desk6"><h1>我的星标</h1><div class="tools6">${link6('army','我的军表','flag')}${field('加入当前军表 · '+force().name,`<select id="at6">${detOpts(force().at)}</select>`)}</div>${units.length?header('星标单位')+'<div class="tiles6">'+units.map(unitCard).join('')+'</div>':''}${rest.length?header('武器与规则')+asrows(rest,true):''}${!arr.length?`<div class="empty">${icon('star',32)}点击单位或规则旁的星标，即可在这里快速查阅。${link6('all','浏览全部单位','units')}</div>`:''}</div>`
}
function groups6(e){
 const out=[]
 const item=(name,s,note='')=>({name,v:Number(s?.match(/[+-]?\d+/)?.[0]||0),unknown:!s,note})
 for(const h of e.extra){
  let m=h.match(/最多增编 (\d+) × (.+?)（每个 \+(\d+) 分）/)
  if(m)out.push({h:'增编 · '+m[2]+'（最多 '+m[1]+'）',cap:+m[1],grow:true,items:[item(m[2],m[3])]})
  else if(h.includes('驯兽师可带'))out.push({h,items:['獒犬','猫科兽','凯门鳄','猛禽'].map((n,j)=>item(n,['10','10','15','8'][j]))})
  else if(/免费|[+]?\d+ 分/.test(h))out.push({h,cap:/\/ 模型/.test(h)?0:1,items:[item(h,h.match(/\+?(\d+) 分/)?.[1]||'免费')]})
 }
 e.opts.forEach(o=>{
  const h=o[0][0]
  if(h==='无')return
  const items=o.slice(1).flatMap(([n,c])=>{
   const t=acards.find(a=>n.includes('「'+a.cn+'表」'))
   return t?t.items.map(x=>item(x.cn,x.cost,x.note)):[item(n,c||(/免费/.test(h)?'免费':''))]
  })
  if(!items.length){
   const tables=e.arm.map(i=>acards[i]).filter(a=>h.includes('「'+a.cn+'表」'))
   if(h.includes('「机械神术仪式表」')&&acards[30])tables.push(acards[30])
   if(tables.length){
    for(const m of h.matchAll(/([\u4e00-\u9fff]+)[ （]*(免费|\+\d+ 分)/g)){
     const name=m[1].split(/换为|换成|、|或从/).at(-1)
     if(name&&!name.endsWith('项'))items.push(item(name,m[2]))
    }
    for(const a of tables)for(const x of a.items)items.push(item(x.cn,h.includes('免表列费用')?'免费':x.cost,x.note))
   }else items.push(item(h,h.match(/[+-]\d+ 分|免费/)?.[0]))
  }
  let cap=+(h.match(/(?:至多|最多|须选|选)\s*(\d+)/)?.[1]||0)
  if(!cap&&!/任意|每|所有|全队|均可|各可|分别|和.或|任何|全部|至多|多名|每件|不限|两件/.test(h))cap=1
  if(/(?:每|任意|所有|各可|全部|全队|每名|每个|任何|均可)/.test(h)&&!/^至多/.test(h))cap=0
  if(/和.或|分别换/.test(h))cap=0
  if(/至多选 2|须从下列选 2|必须选 2/.test(h))cap=2
  if(/已把.*的模型可选/.test(h))cap=0
  if(/每件|每名|每个模型|每 \d+ 个模型|任意|各可/.test(h))cap=0
  if(/^至多 \d+ 名/.test(h))cap=+h.match(/\d+/)[0]
  if(h.includes('任意数量'))cap=0
  if(/任选一项|选一项/.test(h)&&!h.includes('任意模型'))cap=1
  out.push({h,items,cap,paired:h.includes('套成对武器'),must:h.includes('须')&&!/若|如果/.test(h)})
 })
 if(!isDemo&&(e.fac==='Thousand Sons'||e.fac==='Common')&&!/独一无二|载具|自动机/.test(e.cnType.join(' '))){
  out.push({h:'千子专用 · 普罗斯佩罗秘法（已有者不能再选）',ts:true,cap:1,items:psyMap.theprosperinearcana.split('|').map(x=>item(findRule(x).cn,'10'))})
 }
 return out
}
const choices6=new Map(cards.map(e=>[e.id,groups6(e)]))
const groupsFor=r=>choices6.get(r.id)
function lines6(r){
 const ls=[]
 groupsFor(r).forEach((g,i)=>g.items.forEach((v,j)=>{
  const n=r.count[i+'-'+j]||0
  if(n)ls.push({i,j,g,n,v,sub:v.v*n})
 }))
 return ls
}
const nModels=r=>[...byID[r.id].cnComp.matchAll(/(?:^|[,，、]\s*)(\d+) /g)].reduce((s,m)=>s+Number(m[1]),0)+lines6(r).filter(l=>l.g.grow).reduce((s,l)=>s+l.n,0)
const price6=r=>byID[r.id].pt+lines6(r).reduce((x,l)=>x+l.sub,0)+r.adj
const describe6=r=>[...lines6(r).map(l=>l.v.name+(l.n>1?' ×'+l.n:'')+(l.v.unknown?'（待核价）':'')),r.prime+(r.extra?' · '+roles[r.extra]:''),r.adj?'手调 '+sign6(r.adj):'',r.note].filter(Boolean).join('　·　')
const factionOf=d=>d.fac||force().fac
const chartIndex=d=>charts[d.k]
const roleOf=r=>r.prime==='特别委任'?'Command':byID[r.id].role
function warnings(){
 const a=force(),w=[],rows=allRows(),primary=chartIndex(a.dets[0]),knight=primary.i===5,titan=primary.i===6
 let aux=0,apex=0,cc=0,hc=0
 if(sum6(rows)>a.limit)w.push('全军超出 '+(sum6(rows)-a.limit)+' 分。')
 const count=typ=>a.dets.filter(d=>chartIndex(d).typ===typ)
 if(sum6(count('盟军').flatMap(d=>d.rows))>Math.ceil(a.limit/2))w.push('盟军分队超过总上限的一半。')
 if(!knight&&!titan&&sum6(rows.filter(r=>['Warlord','Lords of War'].includes(byID[r.id].role)))>Math.ceil(a.limit/4))w.push('统帅和战争之王合计超过 '+Math.ceil(a.limit/4)+' 分。')
 if(a.limit<3000&&(rows.some(r=>byID[r.id].role==='Warlord')||count('统帅').length))w.push('统帅要求军队上限至少为 3000 分。')
 if(knight&&(count('盟军').length+count('战争之王').length+count('统帅').length))w.push('骑士家族主力禁止另设盟军、统帅及战争之王分队。')
 if(count('统帅').length>1||count('战争之王').length>1)w.push('统帅、战争之王分队各限一个。')
 for(const d of a.dets){
  const t=chartIndex(d),f=factionOf(d),tag=t.cn+' · ',used={},primes={},slots={...t.slots}
  if(t.typ==='辅助')aux++
  if(t.typ==='顶级')apex++
  if(!d.rows.length)w.push(tag+'还未加入单位。')
  if(t.typ==='统帅'&&!d.rows.some(r=>byID[r.id].cnType.join('').includes('典范')))w.push(tag+'须包括至少一个典范模型。')
  if(t.typ==='盟军'&&a.fac&&f===a.fac)w.push(tag+'请指定与主力不同的盟军派系。')
  if(t.fac&&f&&t.fac!==f)w.push(tag+'专属分队须核对所属军团。')
  if(t.i>0&&f&&orgId(f)!==t.i&&t.i!==11&&t.i!==9)w.push(tag+'请核对军书是否允许此分队。')
  for(const r of d.rows){
   const e=byID[r.id],k=roleOf(r),name=e.t+' · '
   used[k]=(used[k]||0)+1
   if(r.prime)primes[k]=(primes[k]||0)+1
   if(r.prime==='后勤优势'&&r.extra)slots[r.extra]=(slots[r.extra]||0)+1
   if(r.prime==='教团特工')slots.Support=(slots.Support||0)+1
   if(r.prime==='刺客特工')slots.Support=(slots.Support||0)+3
   if(['主力','顶级','盟军'].includes(t.typ)&&r.prime!=='特别委任'){
    if(k==='Command')cc++
    if(k==='High Command'&&t.typ!=='盟军')hc++
   }
   if(['主力','顶级','辅助','盟军','统帅'].includes(t.typ)&&f&&!inArmy(e,f)&&![5,9].includes(t.i))w.push(name+'派系与分队不同，核对跨军书例外。')
   if(a.side&&e.cnTraits.includes(a.side==='忠诚派'?'叛乱派':'忠诚派'))w.push(name+'固定阵营不符。')
   if(e.cnType.join('').includes('独一无二')){
    if(rows.filter(o=>o.id===r.id).length>1)w.push(name+'独一无二模型重复。')
    if(r.prime&&!['后勤优势','特别委任'].includes(r.prime))w.push(name+'独一无二模型的优选增益受限。')
   }
   const ls=lines6(r)
   if(ls.some(l=>l.v.note.includes('异端仪式'))&&(a.side==='忠诚派'||e.cnTraits.includes('执法派')))w.push(name+'异端神术限叛乱异端，执法派不可选。')
   if(ls.some(l=>l.v.unknown))w.push(name+'存在未列价的换装，按 0 分暂计，请核对。')
   if(ls.some(l=>l.g.ts)&&e.fac!=='Thousand Sons'&&f!=='Thousand Sons')w.push(name+'普罗斯佩罗秘法限千子。')
   for(const l of ls)if(f&&l.v.note.startsWith('仅限具有')&&!l.v.note.includes('「'+factions[f]+'」'))w.push(name+l.v.name+' 限定其他军团。')
   groupsFor(r).forEach((g,i)=>{
    const qty=ls.filter(l=>l.i===i).reduce((s,l)=>s+l.n*(g.paired&&l.v.name.startsWith('成对')?2:1),0)
    const ratio=g.h.match(/每 (\d+) 个模型中，1 /)
    if(ratio&&qty>Math.floor(nModels(r)/Number(ratio[1])))w.push(name+'超过当前人数可选数量 · '+g.h)
    if(g.h==='全队每个模型须从下列选 1'&&qty!==nModels(r))w.push(name+'现有 '+nModels(r)+' 个模型，须逐人选武器。')
    if(g.h.includes('灵能学派')&&ls.some(l=>l.i===i&&l.n>1))w.push(name+'请核对重复选择的灵能学派。')
    if(/任意配备爆弹枪的模型/.test(g.h)&&qty>nModels(r))w.push(name+'刺刀数量超过模型数。')
    if(g.cap&&qty>g.cap)w.push(name+'选择数量超过限制 · '+g.h)
    if(g.must&&qty<(g.cap||1))w.push(name+'需要选择 · '+g.h)
   })
  }
  for(const k in used)if(used[k]>(slots[k]||0))w.push(tag+roles[k]+' 超出基础编制 '+(used[k]-(slots[k]||0))+' 位，请核对额外位置或调整分队。')
  for(const k in primes)if(primes[k]>(t.primes[k]||0))w.push(tag+roles[k]+' 优选位不足。')
  for(const s of ['后勤优势','资深士官'])if(d.rows.filter(r=>r.prime===s).length>1)w.push(tag+s+' 每分队限一次。')
 }
 if(!knight&&!titan&&(apex>hc||aux+apex>cc+hc))w.push('现有指挥可解锁 '+cc+' 个辅助、'+hc+' 个顶级或辅助分队，请核对解锁来源。')
 return [...new Set(w)]
}
function checks(){
 const w=warnings()
 return `<details class="check6" ${w.length&&allRows().length?'open':''}><summary class="${w.length?'warn6':''}">${w.length?'待核对 · '+w.length+' 项':'基础检查未发现冲突'}　</summary>${w.map(v=>'<p>'+esc(v)+'</p>').join('')}</details><p class="hint6">自动检查分数、基础位置和部分资格。兵种比例、换装互斥、分队来源与军书例外仍需按条文核对。</p>${lack()}`
}
function selectChart(selected,primary){
 return org.groups.map((s,i)=>{
  const options=charts.map((t,k)=>t.i===i&&primary===(t.typ==='主力')?opt6(k,t.typ+' · '+(t.fac?factions[t.fac]+' / ':'')+t.cn,selected):'').join('')
  return options?`<optgroup label="${s}">${options}</optgroup>`:''
 }).join('')
}
const priceMap6=new Map(acards.flatMap(a=>a.items).map(it=>[it.cn,it]))
function option6(g,i,r){
 const flag=g.ts&&byID[r.id].fac==='Common'&&('n' in r?r.fac:factionOf(force().dets[+opened.split(':')[0]]||det()))!=='Thousand Sons'&&!lines6(r).some(l=>l.i===i)
 if(flag)return ''
 const one=g.cap===1&&g.items.length===1
 const ref=g.ts?ruleMap.get('theprosperinearcana'):null
 const title=esc(g.h.replace(/\s*(?:（免费）|[+−-]\d+ 分)(?=($| \/))/,'').replace(/ \/ (模型|件)$/,'（每$1）'))+(ref?` <a class="more" href="#e/${ref.id}">学派效果</a>`:'')
 const rows=g.items.map((x,j)=>{
  const code=i+'-'+j,n=r.count[code]||0
  const original=priceMap6.get(x.name)
  const lookup=rcards.find(v=>v.t===x.name)||wcards.find(v=>v.t===x.name)||(original&&(findRule(original.en)||weaponMap.get(norm(original.en))?.[0]))
  const label=lookup?`<a href="#e/${lookup.id}">${esc(x.name)} ↗</a>`:esc(x.name)
  const inp=one?`<input type="checkbox" data-cnt="${code}" ${n?'checked':''} aria-label="${esc(g.h)}">`:`<input aria-label="${esc(x.name)}数量" type="number" min="0" max="${g.paired&&x.name.startsWith('成对')?1:g.cap||999}" step="1" data-cnt="${code}" value="${n}">`
  return `<div class="opt6">${inp}<div>${g.items.length===1?title:label}${x.note?'<small>'+esc(x.note)+'</small>':''}</div><b>${x.unknown?'待核价':sign6(x.v)}</b></div>`
 }).join('')
 if(g.items.length===1)return rows
 return `<details class="bundle6" ${g.items.some((x,j)=>r.count[i+'-'+j])?'open':''}><summary>${title} <small>　·　${g.items.length} 个选项</small></summary>${rows}</details>`
}
function editor6(r,di,ri){
 const code=di+':'+ri,e=byID[r.id],pr=['','资深士官','战斗老兵','战斗典范','特别委任','后勤优势','刺客特工','教团特工']
 const available=rcards.filter(x=>x.cat==='专属优选'&&x.url.startsWith(org.links[group6(e)])||x.cat==='骑士阶级'&&e.cnType.join('').includes('骑士'))
 if(chartIndex(force().dets[di]).i===5&&e.cnType.join('').includes('骑士'))pr.splice(1)
 pr.push(...available.map(x=>x.t))
 if(!pr.includes(r.prime))pr.push(r.prime)
 const bonus=available.find(x=>x.t===r.prime)
 return `<div class="edit6" data-code="${code}"><div class="hint6">基础 ${e.pt} 分　·　${esc(e.cnComp)}</div>
 <div class="tools6">${field('分队',`<select data-move6>${detOpts(di)}</select>`)}${field('优选增益',`<select data-prop="prime">${pr.map(n=>opt6(n,n||'未使用',r.prime)).join('')}</select>`)}
 ${r.prime==='后勤优势'?field('额外位置',`<select data-prop="extra">${Object.keys(roles).filter(k=>!['High Command','Command','Warlord','Lords of War','Fortification'].includes(k)).map(k=>opt6(k,roles[k],r.extra)).join('')}</select>`):''}
 ${photoInput(e)}${link6('e/'+e.id,'完整单位卡','book')}</div>
 ${bonus?ruleLine(bonus.t,bonus.en,bonus.summary,bonus):''}${groupsFor(r).map((g,i)=>option6(g,i,r)).join('')}
 <div class="tools6">${field('手动调分（可负）',`<input type="number" data-prop="adj" min="-9999" max="9999" value="${r.adj}">`)}
 ${field('备注',`<input data-prop="note" placeholder="装备归属、特殊增益等" value="${esc(r.note)}" maxlength="420">`)}</div>
 <div class="tools6">${btn6('edit:'+code,'完成','', 'solid6')}${btn6('copy:'+code,'复制一队','plus')}${btn6('remove:'+code,'移出军表','close')}</div></div>`
}
function rosterRow(r,di,i){
 const e=byID[r.id],code=di+':'+i
 return `<section class="line6" id="unit6-${di}-${i}"><div class="linehead6"><a href="#e/${r.id}">${thumb(e)}</a><div><small>${e.g}　/　${factions[e.fac]}</small><h3><a href="#e/${r.id}">${esc(e.t)}</a></h3><small data-summary6>${nModels(r)} 个模型　·　${esc(describe6(r)||e.cnComp)}</small></div><b data-price6>${price6(r)} 分</b>${btn6('edit:'+code,opened===code?'收起':'换装')}</div>${opened===code?editor6(r,di,i):''}</section>`
}
function armyPage(){
 const a=force(),c=checks(),n=allRows().length
 return bar('army')+`<div class="inside catalog desk6 bench6 ${current==='build'?'adding':''}"><div class="benchtop"><h1>我的军表</h1>
 ${saveError?'<p class="warn6">本地保存不可用，离开前请导出军表。</p>':''}<div class="tools6">${field('当前军表',`<select id="army6">${armies.lists.map((o,i)=>opt6(i,o.name,armies.active)).join('')}</select>`)}${btn6('new','新建军表','plus')}
 ${btn6('settings','军表设置','list')}${btn6('export','导出军表','download')}${link6('org/'+orgId(a.fac),'编制规则','book')}</div>
 <div id="settings6" class="settings6" ${allRows().length?'hidden':''}>${field('军表名称',`<input id="name6" value="${esc(a.name)}" maxlength="54">`)}
 ${field('分数上限',`<input type="number" min="1" max="999999" id="limit6" value="${a.limit}">`)}
 ${field('主力派系',`<select id="armyFac6">${facOpts(a.fac,'暂不限定')}</select>`)}
 ${field('阵营',`<select id="side6">${['','忠诚派','叛乱派'].map(v=>opt6(v,v||'未选',a.side)).join('')}</select>`)}</div></div>
 <div class="tally6"><div id="meter6">${meter()}</div>${flag6(c)}<span id="undo6">${recentRemove?btn6('undo','撤销移出 · '+byID[recentRemove.r.id].t,'back'):''}</span><nav>${link6('army','已选 '+n,'list',current==='build'?'':'on')}${link6('build','添加单位','plus',current==='build'?'on':'')}</nav></div>
 <div class="bench"><section id="shop6">${shop()}</section><section id="roster6"><div id="check6">${c}</div>
 ${a.dets.map((d,i)=>{
  const t=chartIndex(d)
  return `<section class="det6"><div class="dethead6"><div class="kicker">${i+1}　/　${t.typ}分队</div><b data-detsum="${i}">${sum6(d.rows)} 分</b></div>
  <div class="tools6">${field('编制',`<select data-chart6="${i}">${selectChart(d.k,i===0)}</select>`)}${i?field('所属派系',`<select data-dfac="${i}">${facOpts(d.fac,'沿用主力')}</select>`):''}
  ${btn6('pick:'+i,'选兵','plus')}${link6('org/'+(t.i||orgId(factionOf(d))),'规则','book')}${i&&!d.rows.length?btn6('drop:'+i,'撤下空分队','close'):''}</div>
  ${chartText(t,d.rows,true)}${t.note?'<p class="hint6">'+esc(t.note)+'</p>':''}
  ${d.rows.map((r,j)=>rosterRow(r,i,j)).join('')||`<div class="empty6">${btn6('pick:'+i,'选择第一个单位','plus','solid6')} ${btn6('ownpick:'+i,'从收藏挑选','units')} ${btn6('favpick:'+i,'从星标挑选','star')}</div>`}</section>`
 }).join('')}
 <div class="tools6">${field('增设分队',`<select id="newDet6">${selectChart(7,false)}</select>`)}${btn6('det','加入分队','plus')}</div>
 <p class="hint6">◆ 为优选位数。军表、收藏、星标及个人照片保存在此浏览器本机。「导出军表」生成当前军表的中文文本，不包含照片。</p></section></div>${backupBox()}</div>`
}
// Models the player owns. Each entry is one unit configuration (same shape as a roster row) held n times.
const ownKey=storagePrefix+'liber-cn-owned-v1'
let owned=[],ownError=false,ownOpen=-1,ownRemoved=null
const ownFind={q:'',fac:Object.hasOwn(factions,prefs.ownFac)?prefs.ownFac:''}
try{
 const raw=JSON.parse(localStorage.getItem(ownKey)||'[]')
 if(!Array.isArray(raw)||raw.some(r=>byID[r?.id]?.kind!=='单位'||!(r.n>0)||!r.count))throw Error()
 owned=raw
}catch{ownError=true;showNotice('无法读取已存收藏，本次编辑不落盘。')}
function keepOwn(){
 if(ownError)return
 try{localStorage.setItem(ownKey,JSON.stringify(owned))}
 catch{ownError=true;showNotice('浏览器存储不可用，收藏未能保存。')}
 keepBrief()
}
const isLegion=f=>[...foes,...allies].includes(f)
const ownOf=id=>owned.filter(r=>r.id===id)
const ownSum=rows=>rows.reduce((s,r)=>({pts:s.pts+price6(r)*r.n,squads:s.squads+r.n,models:s.models+nModels(r)*r.n}),{pts:0,squads:0,models:0})
const num6=n=>n.toLocaleString('zh-CN')
function addOwn(id){
 const e=byID[id],fac=e.fac!=='Common'?e.fac:[ownFind.fac,force().fac].find(isLegion)||''
 const same=owned.find(r=>r.id===id&&r.fac===fac&&!r.note&&!Object.keys(r.count).length)
 if(same)same.n++
 else owned.push({id,fac,n:1,adj:0,count:{},note:'',prime:'',extra:''})
 keepOwn()
}
function ownBtn(e){
 const n=ownSum(ownOf(e.id)).squads
 return btn6('own:'+e.id,n?'已拥有 '+n+' 队，再加':'加入收藏','units')
}
function ownHits(){
 const q=ownFind.q.trim(),words=q.split(/\s+/).map(norm)
 if(!q&&!ownFind.fac)return '<p class="hint6">输入单位名或选择派系，把已有的模型加进来。</p>'
 const hit=cards.filter(e=>inArmy(e,ownFind.fac)&&words.every(w=>norm([e.t,e.en,e.oldname,factions[e.fac],e.g].join(' ')).includes(w)))
 return `<p class="hint6">${hit.length} 个单位${hit.length>30?'，显示前 30 个，可输入名称缩小范围':''}</p>`+hit.slice(0,30).map(e=>`<div class="ownhit6"><a href="#e/${e.id}">${esc(e.t)}<small>${esc(e.en)}　·　${factions[e.fac]}　·　${e.g}</small></a>${point(e)}${ownBtn(e)}</div>`).join('')
}
const ownMeter=()=>{const s=ownSum(owned);return `<div class="meter6"><div><strong>${num6(s.pts)}</strong> 分</div><span>${num6(s.squads)} 队　·　${num6(s.models)} 个模型　·　${new Set(owned.map(r=>r.id)).size} 种单位</span></div>`}
const ownInfo=r=>nModels(r)*r.n+' 个模型　·　'+(describe6(r)||byID[r.id].cnComp)
const ownGroupText=fac=>{const s=ownSum(owned.filter(r=>r.fac===fac));return num6(s.pts)+' 分　·　'+s.squads+' 队　·　'+s.models+' 个模型'}
// The personal page (me.js) has no unit data, so every save leaves it a summary: names, points and counts.
// When it cannot be made or stored it is removed, so that the page never shows an outdated one.
function keepBrief(){
 if(saveError||ownError)return
 const key=storagePrefix+'liber-cn-mine-v1'
 try{localStorage.setItem(key,JSON.stringify(briefOf()))}catch{localStorage.removeItem(key)}
}
function briefOf(){
 const text=rows=>{const s=ownSum(rows);return num6(s.pts)+' 分　·　'+num6(s.squads)+' 队　·　'+num6(s.models)+' 个模型'}
 return {list:'军表',
  lists:armies.lists.map((a,i)=>{const rows=a.dets.flatMap(d=>d.rows);return {i,n:a.name,f:factions[a.fac]||'',u:rows.length+' 支单位',p:[sum6(rows),a.limit],none:!a.fac&&!rows.length}}),
  own:{t:text(owned),n:ownSum(owned).models,f:[...Object.keys(factions),''].map(f=>[factions[f]||'军团通用',owned.filter(r=>r.fac===f)]).filter(x=>x[1].length).map(([n,rows])=>[n,text(rows)])}}
}
function ownRow(r,i){
 const e=byID[r.id],openNow=ownOpen===i
 return `<section class="line6" id="own-${i}"><div class="linehead6"><a href="#e/${r.id}">${thumb(e)}</a><div><small>${e.g}</small><h3><a href="#e/${r.id}">${esc(e.t)}</a></h3><small data-owninfo>${esc(ownInfo(r))}</small><div class="qty6"><button class="act6" data-run="ownless:${i}" aria-label="减少一队" ${r.n<2?'disabled':''}>−</button><b>${r.n} 队</b><button class="act6" data-run="ownmore:${i}" aria-label="增加一队">＋</button></div></div><b data-ownprice>${num6(price6(r)*r.n)} 分</b>${btn6('ownedit:'+i,openNow?'收起':'编辑')}</div>${openNow?ownEditor(r,i):''}</section>`
}
function ownEditor(r,i){
 const e=byID[r.id]
 return `<div class="edit6" data-own="${i}"><div class="hint6">以下为每队的配置。基础 ${e.pt} 分　·　${esc(e.cnComp)}</div>
 <div class="tools6">${e.fac==='Common'?field('所属军团',`<select data-ownset="fac">${opt6('','未指定',r.fac)+[...foes,...allies].filter(f=>factions[f]).map(f=>opt6(f,factions[f],r.fac)).join('')}</select>`):''}${field('备注',`<input data-ownset="note" placeholder="涂装进度、存放位置等" value="${esc(r.note)}" maxlength="420">`)}</div>
 ${groupsFor(r).map((g,k)=>option6(g,k,r)).join('')}
 <div class="tools6">${btn6('deploy:'+i,'加入当前军表','plus','solid6')}${r.n>1?btn6('ownsplit:'+i,'分出一队另行配置','list'):''}${photoInput(e)}${btn6('owndrop:'+i,'移出收藏','close')}</div></div>`
}
function ownList(){
 const facs=[...Object.keys(factions),''].filter(f=>owned.some(r=>r.fac===f))
 return (ownRemoved?btn6('ownundo','撤销移出 · '+byID[ownRemoved.r.id].t,'back'):'')+(facs.map(f=>header(f?factions[f]:'军团通用（未指定军团）',`<span class="hint6" data-owngroup="${f}">${ownGroupText(f)}</span>`)+owned.map((r,i)=>r.fac===f?ownRow(r,i):'').join('')).join('')||`<div class="empty">${icon('units',32)}还没有登记模型。在上方查找单位，或在单位卡上点「加入收藏」。</div>`)
}
function ownedPage(){
 return bar('owned')+`<div class="inside catalog desk6"><div class="head6"><div><div class="kicker">登记你手里有的模型，算出数量和分数</div><h1>我的收藏</h1></div><div id="ownsum">${ownMeter()}</div></div>
 ${ownError?'<p class="warn6">本地保存不可用，本次修改在关闭页面后会丢失。</p>':''}
 <div class="tools6"><input id="ownq" type="search" placeholder="查找要添加的单位，中英文均可" aria-label="查找要添加的单位" value="${esc(ownFind.q)}">${field('派系',`<select id="ownfac">${facOpts(ownFind.fac,'选择派系')}</select>`)}</div>
 <div id="ownhit">${ownHits()}</div><div id="ownlist">${ownList()}</div>
 <p class="hint6">分数按单位基础分与所选换装累计，不含优选增益等军表内的调整。收藏保存在此浏览器本机。</p>${backupBox()}</div>`
}
function redrawOwn(){
 keepOwn();drawNav()
 $('ownsum').innerHTML=ownMeter();$('ownhit').innerHTML=ownHits();$('ownlist').innerHTML=ownList()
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
 if(act==='ownmore')r.n++
 if(act==='ownless'&&r.n>1)r.n--
 if(act==='ownedit')ownOpen=ownOpen===i?-1:i
 if(act==='ownsplit'&&r.n>1){r.n--;owned.splice(i+1,0,{...structuredClone(r),n:1});ownOpen=i+1}
 if(act==='owndrop'){ownRemoved={r:owned.splice(i,1)[0],i};ownOpen=-1}
 if(act==='ownundo'&&ownRemoved){owned.splice(ownRemoved.i,0,ownRemoved.r);ownRemoved=null;ownOpen=-1}
 redrawOwn()
}
function ownEdit(el,box,isChange){
 const r=owned[box.dataset.own],set=el.dataset.ownset
 if(set==='fac'){r.fac=el.value;redrawOwn();return}
 if(set==='note')r.note=el.value
 if(el.dataset.cnt)setCount(el,r,box,isChange)
 keepOwn()
 const line=box.closest('.line6')
 line.querySelector('[data-owninfo]').textContent=ownInfo(r)
 line.querySelector('[data-ownprice]').textContent=num6(price6(r)*r.n)+' 分'
 document.querySelectorAll('[data-owngroup]').forEach(n=>n.textContent=ownGroupText(n.dataset.owngroup))
 $('ownsum').innerHTML=ownMeter()
}
// Compare the active roster with the collection by model count; wargear is left to the player.
function lack(){
 const rows=allRows()
 if(!owned.length||!rows.length)return ''
 const miss=[...new Set(rows.map(r=>r.id))].map(id=>({e:byID[id],need:rows.filter(r=>r.id===id).reduce((s,r)=>s+nModels(r),0),have:ownSum(ownOf(id)).models})).filter(x=>x.need>x.have)
 return `<details class="check6" id="lack6"><summary>${miss.length?'收藏缺口 · '+miss.length+' 种单位':'收藏中的模型数量足够'}</summary>${miss.map(x=>`<p>${esc(x.e.t)} · 军表需要 ${x.need} 个模型，已有 ${x.have} 个，还差 ${x.need-x.have} 个</p>`).join('')}<p>只比较模型数量，不核对武器装备。</p></details>`
}
function go6(where){
 if(location.hash==='#'+where)render()
 else location.hash=where
}
function redraw6(scroll=false){
 const down=$('shop6')?.scrollTop
 keep();drawNav()
 $('main').innerHTML=armyPage()
 if(down)$('shop6').scrollTop=down
 if(scroll&&opened)document.getElementById('unit6-'+opened.replace(':','-'))?.scrollIntoView({block:'start'})
}
function update6(el,r){
 keep()
 if($('meter6'))$('meter6').innerHTML=meter()
 if($('check6')){const c=checks();$('check6').innerHTML=c;$('flag6').outerHTML=flag6(c)}
 if(r){
  const p=el.closest('.line6')
  p.querySelector('[data-price6]').textContent=price6(r)+' 分'
  p.querySelector('[data-summary6]').textContent=nModels(r)+' 个模型　·　'+(describe6(r)||byID[r.id].cnComp)
  document.querySelectorAll('[data-detsum]').forEach(n=>n.textContent=sum6(force().dets[n.dataset.detsum].rows)+' 分')
 }
}
function download6(){
 const a=force(),parts=[a.name+'　|　'+sum6(allRows())+' / '+a.limit+' 分',[a.side,factions[a.fac]].filter(Boolean).join('　'),'荷鲁斯之乱 · 黑暗纪年第三版']
 for(const d of a.dets){
  parts.push('','【'+chartIndex(d).typ+' · '+tag6(d)+'】 '+sum6(d.rows)+' 分')
  for(const r of d.rows){
   const e=byID[r.id]
   parts.push(e.g+'　'+e.t+'（'+e.en+'）　'+price6(r)+' 分','  '+e.cnComp+'　基础 '+e.pt+' 分')
   for(const l of lines6(r))parts.push('  '+l.v.name+' ×'+l.n+'　'+(l.v.unknown?'待核价':sign6(l.sub)))
   if(r.prime)parts.push('  优选　'+r.prime+(r.extra?' · '+roles[r.extra]:''))
   if(r.adj||r.note)parts.push('  '+(r.adj?'手调 '+sign6(r.adj)+'　':'')+r.note)
  }
 }
 parts.push('','核对提示',...warnings(),'请另核对换装互斥、分队资格和军书例外。')
 saveFile((a.name.replace(/[\\/:*?"<>|]/g,'_')||'我的军队')+'.txt','\uFEFF'+parts.join('\r\n'),'text/plain')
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
const rowKey=r=>JSON.stringify([r.id,r.fac,r.adj,r.note,r.prime,r.extra,Object.entries(r.count).sort()])
const armyKey=a=>JSON.stringify([a.name.replace(/（导入）$/,''),a.limit,a.fac,a.side,a.dets.map(d=>[d.k,d.fac,d.rows.map(rowKey)])])
function exportBackup(){
 const dets=armies.lists.flatMap(a=>a.dets),withGear=r=>({...r,gear:gearText(r)}),now=new Date()
 const day=[now.getFullYear(),now.getMonth()+1,now.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
 saveFile('军团档案馆备份-'+day+'.json',JSON.stringify({
  app:backupApp,version:1,at:now.toISOString(),
  units:Object.fromEntries([...owned,...dets.flatMap(d=>d.rows)].map(r=>[r.id,unitName(byID[r.id])])),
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
  const out={id:e.id,adj:int(r.adj,-9999,9999),count,note:String(r.note||'').slice(0,420),prime:String(r.prime||''),extra:Object.hasOwn(roles,r.extra)?r.extra:''}
  if(gearText(out)!==r.gear)changed.add(e.t)
  return out
 }
 const ownRows=data.owned.map(r=>{
  const out=row(r)
  if(!out)return null
  const fac=byID[out.id].fac
  return {...out,fac:fac!=='Common'?fac:isLegion(r.fac)?facOf(r.fac):'',n:int(r.n,1,9999)}
 }).filter(Boolean)
 const lists=data.armies.lists.map(a=>{
  const dets=a.dets.map(d=>{
   const n=data.charts[d.k]
   let k=sameChart(charts[d.k],n)?Number(d.k):charts.findIndex(t=>sameChart(t,n))
   if(k<0){lostCharts.add(String(n[4]));k=0}
   return {k,fac:facOf(d.fac),rows:d.rows.map(row).filter(Boolean)}
  })
  if(!dets.length)throw Error('empty army')
  return {name:String(a.name||'未命名军队').slice(0,54),limit:int(a.limit,1,999999),fac:facOf(a.fac),side:['忠诚派','叛乱派'].includes(a.side)?a.side:'',dets,at:int(a.at,0,dets.length-1)}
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
 :`<div class="tools6">${btn6('backup','导出备份','download')}${btn6('restore','导入备份','file')}${beforeImport?btn6('importundo','撤销导入','back'):''}<input hidden type="file" id="backupFile" accept=".json,application/json"></div>
 <p class="hint6">备份包含全部收藏和全部军表，不含星标和照片。${beforeImport?'撤销会回到导入前的状态，导入后所做的修改也会一并撤销。':'清除浏览器数据或更换设备前，请先导出一份。'}</p>`)+'</section>'
}
function applyBackup(merge){
 const {owned:rows,armies:next}=incoming
 beforeImport=structuredClone({owned,armies})
 if(merge){
  for(const r of rows){
   const same=owned.find(o=>rowKey(o)===rowKey(r))
   if(same)same.n=Math.max(same.n,r.n)
   else owned.push(r)
  }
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
 incoming=null;opened='';recentRemove=null;ownOpen=-1;ownRemoved=null;filter6.fac=force().fac
 keep();keepOwn();drawNav()
 $('main').innerHTML=current==='owned'?ownedPage():armyPage()
 showNotice(ownError||saveError?done+'，但无法保存到浏览器，关闭页面后会丢失':done)
}
function backupAction(act){
 if(act==='backup')return exportBackup()
 if(act==='restore')return $('backupFile').click()
 if(act==='importcancel'){incoming=null;$('backup6').outerHTML=backupBox();return}
 if(act==='importundo'){({owned,armies}=beforeImport);beforeImport=null;return afterImport('已恢复到导入前')}
 applyBackup(act==='importadd')
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-run]')
 if(!b)return
 const [act,s,j]=b.dataset.run.split(':'),i=Number(s),a=force(),d=a.dets[i]
 if(act.startsWith('own')&&act!=='ownpick')return ownAction(act,i,b)
 if(act==='backup'||act==='restore'||act.startsWith('import'))return backupAction(act)
 if(act==='add'||act==='deploy'){
  const src=act==='deploy'?owned[i]:null,e=byID[src?src.id:i],fac=src?.fac||e.fac
  if(!a.fac&&$('shop6')&&filter6.fac&&inArmy(e,filter6.fac)&&a.at===0&&!a.dets[0].rows.length&&![10,11].includes(group6(e)))a.fac=filter6.fac
  if((a.fac||fac)==='Questoris Familia'&&a.at===0&&!a.dets[0].rows.length&&a.dets[0].k===0)a.dets[0].k=charts.findIndex(t=>t.i===5&&t.typ==='主力')
  if(!a.fac&&fac!=='Common'&&!a.dets[0].rows.length&&a.at===0&&![10,11].includes(group6(e)))a.fac=fac
  det().rows.push({id:e.id,adj:0,count:{...src?.count},note:src?.note||'',prime:'',extra:''});opened=a.at+':'+(det().rows.length-1)
  recentRemove=null
  // Next to the list the new unit opens at once; on narrow screens the units stay, so that several can be added.
  if($('shop6')){redraw6(wide6.matches);showNotice('已加入 · '+e.t)}
  else{keep();go6('army')}
  return
 }
 if(act==='role'){filter6.role=s;shown6=60;return showShop()}
 if(act==='tocheck'){
  if(!wide6.matches&&current==='build')return go6('army')
  $('check6').querySelector('details').open=true;$('check6').scrollIntoView({behavior:'smooth',block:'start'});return
 }
 if(act==='more'){shown6+=60;$('hit6').innerHTML=pickList();return}
 if(act==='reset'){shown6=60;filter6={q:'',fac:'',role:'',stars:false,pics:false,own:false};return showShop()}
 if(act==='export')return download6()
 if(act==='settings'){$('settings6').hidden=!$('settings6').hidden;return}
 if(act==='favpick'||act==='ownpick'){a.at=i;keep();go6(act==='ownpick'?'owned':'stars');return}
 if(act==='pick'){a.at=i;keep();filter6.fac=factionOf(d);filter6.role='';filter6.q='';shown6=60;return showShop()}
 if(act==='new'){filter6.fac='';armies.lists.push(blankArmy(armies.lists.length+1));armies.active=armies.lists.length-1;opened='';recentRemove=null}
 if(act==='det'){a.dets.push({k:+$('newDet6').value,fac:'',rows:[]});a.at=a.dets.length-1}
 if(act==='drop'&&i&&d&&!d.rows.length){a.dets.splice(i,1);a.at=0;opened='';recentRemove=null}
 if(act==='edit'){opened=opened===s+':'+j?'':s+':'+j;a.at=i}
 if(act==='copy'){d.rows.push(structuredClone(d.rows[j]));opened=i+':'+(d.rows.length-1)}
 if(act==='remove'){recentRemove={r:d.rows.splice(+j,1)[0],i,j:+j};opened=''}
 if(act==='undo'&&recentRemove){const {r,i,j}=recentRemove;a.dets[i].rows.splice(j,0,r);recentRemove=null}
 redraw6(['edit','copy'].includes(act))
 if(act==='det')document.querySelectorAll('.det6')[a.at].scrollIntoView({block:'start'})
 if(act==='new')$('name6').select()
})
function setCount(el,r,edit,isChange){
 const ds=el.dataset,v=el.value,g=groupsFor(r)[ds.cnt.split('-')[0]]
 let n=el.type==='checkbox'?Number(el.checked):Math.max(0,Math.min(+el.max||999,Math.trunc(+v||0)))
 if(el.type==='number'&&(isChange||+v!==n))el.value=n
 if((g.cap===1||g.paired)&&n)for(const alt of edit.querySelectorAll('[data-cnt^="'+ds.cnt.split('-')[0]+'-"]'))if(alt!==el&&(!g.paired||+el.max===1||+alt.max===1)){alt.value=0;delete r.count[alt.dataset.cnt]}
 if(n)r.count[ds.cnt]=n
 else delete r.count[ds.cnt]
}
function handle6(ev){
 const el=ev.target,ds=el.dataset,k=el.id,v=el.value,a=force(),isChange=ev.type==='change'
 if(k==='backupFile'){if(isChange)readBackup(el.files[0]);return}
 if(el.type==='file'&&ds.photo6){if(isChange)addPicture(el.files[0],+ds.photo6);return}
 if(el.tagName==='SELECT'&&!isChange||isChange&&['q6','ownq'].includes(k))return
 if(k==='orgIndex'){location.hash='org/'+v;return}
 if(k==='at6'){a.at=+v;keep();if($('shop6')){filter6.fac=factionOf(det());$('fac6').value=filter6.fac;$('hit6').innerHTML=pickList()}return}
 if(['q6','fac6','role6','stars6','pics6','own6'].includes(k)){
  shown6=60
  filter6[k.slice(0,-1)]=el.type==='checkbox'?el.checked:v
  $('hit6').innerHTML=pickList();return
 }
 if(k==='name6'){a.name=v.trim()||'未命名军队';$('army6').selectedOptions[0].textContent=a.name;keep();return}
 if(k==='limit6'){a.limit=Math.max(1,Math.min(999999,Math.trunc(+v||0)));if(isChange)el.value=a.limit;update6();return}
 if(k==='army6'){armies.active=+v;opened='';recentRemove=null;filter6.fac=force().fac;redraw6();return}
 if(k==='armyFac6'||k==='side6'){
  if(k==='armyFac6'){a.fac=v;filter6.fac=v;if(v==='Questoris Familia'&&a.dets[0].k===0)a.dets[0].k=charts.findIndex(t=>t.i===5&&t.typ==='主力')}
  else a.side=v
  redraw6();$('settings6').hidden=false;return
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
  d.rows.splice(j,1);a.at=+v;det().rows.push(r);opened=v+':'+(det().rows.length-1);recentRemove=null;redraw6(true);return
 }
 if(ds.prop){
  r[ds.prop]=ds.prop==='adj'?Math.min(9999,Math.max(-9999,Math.trunc(+v||0))):v
  if(ds.prop==='adj'&&isChange)el.value=r.adj
  if(['prime','extra'].includes(ds.prop)){if(ds.prop==='prime')r.extra=v==='后勤优势'?'Retinue':'';redraw6(true);return}
  update6(el,r)
 }
 if(ds.cnt){
  setCount(el,r,edit,isChange)
  update6(el,r)
 }
}
document.addEventListener('input',handle6)
document.addEventListener('change',handle6)
function extraPage(c){
 if(c==='org')return orgPage()
 if(c==='army'||c==='build')return armyPage()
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
 entry=a==='e'?byID[Number(b)]:null
 current=entry?entry.c:Object.hasOwn(cats,a)?a:'home'
 group=groups(current)[Number(b)]||''
 if(entry){
  prefs.history=[entry.id,...prefs.history.filter(k=>k!==entry.id)].slice(0,50);persist()
 }
 drawNav()
 document.title=(entry?entry.t:current==='home'?'荷鲁斯之乱':cats[current])+' · 军团档案馆 · 第三版'
 $('main').innerHTML=entry?readEntry(entry):current==='home'?landing():current==='about'?about():extraPage(current)
 window.scrollTo(0,0)
 if(current==='army'&&opened)document.getElementById('unit6-'+opened.replace(':','-'))?.scrollIntoView({block:'start'})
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
  else if(btn.closest('#hit6'))$('hit6').innerHTML=pickList()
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
window.addEventListener('hashchange',render)
// The personal page links to one roster: #army/2. The number is dropped, so that a reload keeps what is chosen later.
const wanted=/^#army\/(\d+)$/.exec(location.hash)
if(wanted){if(armies.lists[wanted[1]]){armies.active=+wanted[1];keep()}history.replaceState(null,'','#army')}
if(localStorage.getItem(rosterKey)||localStorage.getItem(ownKey))keepBrief()
render()
