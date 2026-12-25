// Long lists, shared by app.js and codex.js: a search box and filters on top, categories as cards,
// then one category at a time. Short lists are shown at once.
// list: {k:route, word, hint, most, filters:[{k,n,all,opts:[[value,label]]}], groups:[[section,name]], items:[{s,g,b,q,x,...}], draw(xs)}
//   s section and g name of the category, b optional heading inside a category, q normalized search text, x what draw() gets
const seek={k:'',q:'',f:{}}
let list=null,listAt

const glyphs={
 bolt:'M3 9h11q5 0 7 3-2 3-7 3H3zM7 9v6M14 9v6',las:'M2 12h13M15 12l6-6M15 12h7M15 12l6 6M4 8h4M4 16h4',plasma:'M12 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM12 9.5a2.5 2.5 0 1 1 0 5M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5',
 melta:'M3 8h7l3 2v4l-3 2H3zM16 12h6M16 8l4-3M16 16l4 3',flame:'M12 22c-5 0-7-3-7-7 0-5 5-6 5-13 4 2 5 5 5 8 1-1 1.5-2 1.5-3 2 2 2.5 5 2.5 8 0 4-2 7-7 7zM12 22c-2 0-3-1.5-3-3.5 0-2 2-3 3-5 1 2 3 3 3 5S14 22 12 22z',
 missile:'M21 3c-5 0-9 2-12 6l-4 1-2 4 4-.5L10.5 17 10 21l4-2 1-4c4-3 6-7 6-12zM15 9h.1M3 21l4-4',shell:'M12 2c3 2 4 5 4 8v9H8v-9c0-3 1-6 4-8zM8 14h8M7 22h10',auto:'M2 7h20M2 12h20M2 17h20M6 4v16M10 4v16M22 7v10',
 arc:'M13 2 5 13h6l-2 9 9-12h-6z',shard:'M12 2l2.5 7.500L22 12l-7.5 2.500L12 22l-2.5-7.500L2 12l7.5-2.500zM12 9.500v5M9.5 12h5',mind:'M2 12q10-11 20 0-10 11-20 0zM12 8.500a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zM12 2v2M12 20v2',
 cannon:'M3 9l14-5 3 5-13 6zM8 14a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 19h9',gun:'M2 8h19v4h-9l-1 3H7l-2 5H2l2-8H2zM8 12v3',bow:'M6 2c12 4 12 16 0 20M6 2v20M2 12h19M17 8l4 4-4 4',
 hammer:'M4 3h13l3 4-3 4H4zM9 11h4v11H9z',axe:'M11 2h3v20h-3zM14 4c5-2 8 2 8 6-3-1-5 0-8 2M11 4C6 2 3 6 3 10c3-1 5 0 8 2',spear:'M12 2l4 7-4 4-4-4zM12 13v9M8 16h8',fist:'M5 10V6h3V4h4v1h4v2h3v8l-3 4v3H8v-4l-3-4zM8 6v5M12 5v6M16 7v4',
 sword:'M19 2l3 0 0 3L10 17l-3-3zM4 12l8 8M7 17l-4 4',staff:'M12 9v13M12 2a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zM6 3c-1 5 2 7 6 7s7-2 6-7',fang:'M3 4h18c0 4-1 5-2 6l-2 9-3-8h-4l-3 8-2-9C4 9 3 8 3 4z',whip:'M3 21c6-2 2-9 8-9s1 6 6 4 5-9-1-13M3 21l3-5',saw:'M2 9h15q5 0 5 3t-5 3H2zM5 9 6.5 6 8 9l1.5-3L11 9l1.5-3L14 9l1.5-3L17 9M5 15l1.5 3L8 15l1.5 3 1.5-3 1.5 3 1.5-3 1.5 3L17 15',
 crown:'M2 6h5l2 4 3-7 3 7 2-4h5l-3 10H5zM6 20h12',helm:'M5 20V9c0-8 14-8 14 0v11l-4-2v-5l3-3-6 2-6-2 3 3v5zM12 15v6',horse:'M6 22c0-6 3-7 3-10l-4 2-2-3 6-6V2l3 2c6 0 8 5 8 10v8zM11 8h.1',beast:'M4 3c0 4 2 5 4 6M20 3c0 4-2 5-4 6M8 9h8l2 5-4 7h-4l-4-7zM9.5 13h.1M14.5 13h.1',tank:'M4 11h16l2 4-3 5H5l-3-5zM8 11l2-4h6l1 4M16 8h6M6 15.500h12',walker:'M7 3h10v8H7zM4 5v7M20 5v7M9 11l-3 5 1 5M15 11l3 5-1 5M10 7h4',wing:'M12 2l2 8 8 5v2l-8-2-1 5 2 2h-6l2-2-1-5-8 2v-2l8-5z',box:'M2 8h13v9H2zM15 11h4l3 3v3h-7M6 17a2 2 0 1 0 .1 0M18 17a2 2 0 1 0 .1 0',tower:'M3 3h4v4h3V3h4v4h3V3h4v7l-2 2v9H5v-9l-2-2zM10 21v-6h4v6',swirl:'M12 12c0-3 5-3 5 1s-8 6-10 1 3-11 9-10 7 9 4 13',shield:'M4 4l8-2 8 2v7c0 5.5-4 8.5-8 11-4-2.5-8-5.5-8-11zM8 8h8M12 8v9',page:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14'
}
// First match wins: [category, picture, test on the English name]. Melee and ranged weapons have a table each.
const RANGED=[
 ['弓弩','bow',/\bbows?\b|crossbow|longbow|warbow|shortbow|greatbow|arrow|arbalest|ballista|bolt thrower|skyhook|bolts\b/],
 ['灵能与法术','mind',/witchfire|smite|psychic|mind|soul|curse|spell|hex|doom|warp(?!lock|-?fire|spider)|gaze|scream|wail|gift of|eldritch|infernal gaze/],
 ['榴弹与投掷','shell',/grenade|mortar|bomb|charge|catapult|trebuchet|stone thrower|lobba|howitzer|earthshaker|canister|squig|throw|javelin|harpoon|sling|boulder|debris|rocks?\b/],
 ['导弹与火箭','missile',/missile|rocket|rokkit|torpedo|krak|frag\b|launcher|warhead|seeker|vengor/],
 ['等离子','plasma',/plasma|disintegrat/],['热熔与聚变','melta',/melt|fusion|inferno pistol|firepike|thermal/],
 ['火焰与喷吐','flame',/flam|burna|skorcha|incinerat|breath|spew|spray|spit|vomit|bile|torrent|immolat|pyre|hellmaw|\bfire|fiery|ember|\bacid|venom/],
 ['爆弹','bolt',/bolt(er|gun|storm)?\b|boltgun|heavy bolter|bolter/],
 ['激光与光矛','las',/\blas|laser|lascannon|volley gun|hot-shot|long-las|prism|bright lance|dark lance|\blances?\b|helstrom|beam|solar/],
 ['电弧、高斯与离子','arc',/gauss|tesla|\bion|pulse|\brail|particle|neutron|\barc\b|volkite|grav|sonic|blast master|doomsday|death ray|tachyon|synaptic|conver|radi|\brad\b|lightning|electro|tempest|storm|aether|transuranic|doom siren|haywire/],
 ['尖刺与碎片','shard',/shuriken|splinter|needle|shard|spine|dart|spike|thorn|barb|devourer|fleshborer|knives|star|stinger|web|toxin|venom|bio|strangle|deathspitter/],
 ['自动与速射','auto',/auto|gatling|assault cannon|stubb|shoota|rotor|punisher|chaincannon|repeater|ratling|minigun|burst|snazz|dakka|cyclone/],
 ['火炮','cannon',/cannon|kannon|battle|demolisher|big gun|zzap|smasha|artillery|macro|volcano|\bgun(s)? ?(battery)?$/],
 ['手枪与步枪','gun',/rifle|pistol|gun|carbine|musket|blunderbuss|slugga|blasta|blaster|caliver|arquebus|jezzail/],
 ['专名与其他','swirl',/./]
]
const MELEE=[
 ['链锯','saw',/chain|eviscerat|\bsaw|buzz|drill/],['锤与钝器','hammer',/hammer|maul|mace|club|flail|cudgel|crozius|morning ?star|wrench|pick|\brod|gavel|crusha|smasha|bludgeon|anvil/],
 ['斧','axe',/axe|choppa|cleaver|hatchet|hacka/],['矛、戟与长柄','spear',/spear|lance|halberd|glaive|pike|trident|polearm|scythe|sickle|stikka|fork|harpoon|partisan|javelin|voulge|reaper/],
 ['拳套与利爪','fist',/fist|claw|talon|gauntlet|knuckle|klaw|pincer|grab|crushing/],['剑与刀刃','sword',/sword|blade|kni(f|v)e|dagger|sab(re|er)|razor|scimitar|rapier|falchion|dirk|kris|cutlass|edge|slicer/],
 ['法杖与灵能','staff',/staff|stave|wand|scept|psychic|force|censer|icon|tome|book/],['鞭与触须','whip',/whip|lash|tentac|tendril|coil|net\b/],
 ['獠牙与冲撞','fang',/maw|jaw|fang|teeth|tooth|bite|beak|horn|tusk|hoo[fv]|tail|feet|foot|limb|antler|sting|stomp|trampl|tracks|wheels|hull|body|bulk|mandible|ram\b|mount|steed/],
 ['通用近战武器','shield',/close combat|hand weapon|weapon|tools|armoured|implement/],['专名与其他','swirl',/./]
]
// Relics often tell their kind only in the translated name.
const NAMED=[['剑|刃|刀|匕','剑与刀刃'],['斧','斧'],['锤|棍|棒|槌','锤与钝器'],['矛|戟|镰|叉|长枪','矛、戟与长柄'],['爪|拳|手套','拳套与利爪'],['杖','法杖与灵能'],['鞭|触','鞭与触须'],['牙|咬|角|蹄|尾','獠牙与冲撞']]
const NAMED_FAR=[['弓|弩|箭','弓弩'],['喷|焰|火|吐|息','火焰与喷吐'],['炮','火炮'],['枪|铳','手枪与步枪'],['弹|雷|掷','榴弹与投掷'],['灵|魂|咒|法|怒|嚎|哮|啸','灵能与法术']]
const family=(en,cn,melee)=>{
 const f=(melee?MELEE:RANGED).find(f=>f[2].test(String(en).toLowerCase()))[0]
 return f!=='专名与其他'?f:(melee?NAMED:NAMED_FAR).find(([n])=>new RegExp(n).test(cn))?.[1]||f
}
// Categories of a weapon list, the common ones first and the named relics last.
const COMMON=['爆弹','激光与光矛','等离子','热熔与聚变','火焰与喷吐','自动与速射','导弹与火箭','榴弹与投掷','火炮','手枪与步枪','弓弩','剑与刀刃','斧','锤与钝器','矛、戟与长柄','拳套与利爪','链锯']
const familyGroups=xs=>['远程武器','近战武器'].flatMap(s=>{
 const rank=g=>g==='专名与其他'?99:COMMON.includes(g)?COMMON.indexOf(g):50
 return [...new Set(xs.filter(x=>x.s===s).map(x=>x.g))].sort((a,b)=>rank(a)-rank(b)).map(g=>[s,g])
})
const PICTURES=[...RANGED,...MELEE,['爆燃','flame'],['重力','arc'],['辐射','arc'],['音波','arc'],['动力','sword'],
 ['统帅|英雄|角色|指挥|队长|战争之王','crown'],['骑|快速攻击|侦察','horse'],['飞行','wing'],['运输','box'],['工事|地形|战场','tower'],['泰坦|机甲|步行','walker'],['载具|装甲|战争机器|重型','tank'],['火炮|支援|战争引擎|稀有','cannon'],['巨兽|怪兽|野兽|虫群|佣兵','beast'],['法术|魔法|显化|灵能|策略','mind'],['步兵|部队|战线|核心$|特工|精英|侍从|特殊$','helm'],['攻击|射击|武器','gun'],['近战|冲锋|挑战','sword'],['移动|运动','wing'],['装备|物品','box']]
const picture=g=>{const p=PICTURES.find(([n])=>n===g)||PICTURES.find(([n,,t])=>!t&&new RegExp(n).test(g));return `<svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[p?.[1]||'page']}"/></svg>`}

function browse(l,at){
 if(seek.k!==l.k)Object.assign(seek,{k:l.k,q:'',f:{}})
 list=l;listAt=l.groups[at]?+at:undefined
 if(l.items.length<13)return l.groups.map(([,g])=>[g,l.items.filter(x=>x.g===g)]).filter(([,xs])=>xs.length).map(([g,xs])=>(g?`<div class="shead"><h2>${esc(g)}</h2><span class="rule"></span><span class="subcount">${xs.length}</span></div>`:'')+l.draw(xs)).join('')
 return `<div class="browse"><div class="seek">${icon('search',21)}<input type="search" data-seek="" placeholder="${esc(l.hint)}" aria-label="${esc(l.hint)}" value="${esc(seek.q)}">${(l.filters||[]).map(f=>`<select data-seek="${f.k}" aria-label="${esc(f.n)}"><option value="">${esc(f.all)}</option>${f.opts.map(([v,n])=>`<option value="${esc(v)}" ${seek.f[f.k]===v?'selected':''}>${esc(n)}</option>`).join('')}</select>`).join('')}</div><div id="browsehit">${browseHits()}</div></div>`
}
function browseHits(){
 const l=list,ws=seek.q.trim().split(/\s+/).map(norm).filter(Boolean),most=l.most||60
 const hit=l.items.filter(x=>Object.entries(seek.f).every(([k,v])=>!v||[].concat(x[k]).includes(v))&&ws.every(w=>x.q.includes(w)))
 const of=l.groups.map(([s,g])=>hit.filter(x=>x.s===s&&x.g===g)),sections=[...new Set(l.groups.map(g=>g[0]))]
 const line=(t,right='')=>`<div class="shead"><h2>${esc(t)}</h2><span class="rule"></span>${right}</div>`,sub=n=>`<span class="subcount">${n}</span>`
 const narrowed=ws.length||Object.values(seek.f).some(Boolean),clear=narrowed?'<button class="act6" data-seekclear>清除条件</button>':''
 const count=n=>`<p class="hint6 seekline"><span>${n} ${l.word}</span>${clear}</p>`
 const none=`<div class="empty">没有符合条件的内容。换个译名或英文名，或者放宽筛选。${clear}</div>`
 const link=(i,on)=>`<a href="#${l.k}/${i}" class="${on?'active':''}">${esc(l.groups[i][1])}<small>${of[i].length}</small></a>`
 if(listAt!==undefined){
  const xs=of[listAt],[s,g]=l.groups[listAt],heads=[...new Set(xs.map(x=>x.b||''))],folded=xs.length>40&&heads.length>1
  const body=heads.length<2?l.draw(xs):heads.map(b=>{const ys=xs.filter(x=>(x.b||'')===b);return `<details class="fold" ${folded?'':'open'}><summary><b>${esc(b)}</b>${sub(ys.length)}</summary>${l.draw(ys)}</details>`}).join('')
  return `<div class="tabs pickcat"><a href="#${l.k}">全部分类</a>${l.groups.map((x,i)=>x[0]===s&&(of[i].length||i===listAt)?link(i,i===listAt):'').join('')}</div>`+line(g,sub(xs.length))+(clear?count(xs.length):'')+(xs.length?body:none)
 }
 if(!hit.length)return none
 if(!ws.length&&hit.length>most)return count(hit.length)+sections.map(s=>(s?line(s,sub(of.reduce((n,xs,i)=>n+(l.groups[i][0]===s?xs.length:0),0))):'')+`<div class="cats">${l.groups.map(([t,g],i)=>t===s&&of[i].length?`<a href="#${l.k}/${i}">${picture(g)}<b>${esc(g)}</b><small>${of[i].length}</small><span>${of[i].slice(0,3).map(x=>esc(x.t)).join('、')}</span></a>`:'').join('')}</div>`).join('')
 const long=hit.length>most
 return count(hit.length)+l.groups.map(([,g],i)=>of[i].length?(g?line(g,sub(of[i].length)):'')+l.draw(long?of[i].slice(0,8):of[i])+(long&&of[i].length>8?`<a class="more allof" href="#${l.k}/${i}">查看这一类的全部 ${of[i].length} ${l.word}</a>`:''):'').join('')
}
document.addEventListener('input',ev=>{
 const k=ev.target.dataset?.seek;if(k===undefined)return
 if(k)seek.f[k]=ev.target.value;else seek.q=ev.target.value
 $('browsehit').innerHTML=browseHits()
})
document.addEventListener('click',ev=>{
 if(!ev.target.closest('[data-seekclear]'))return
 seek.q='';seek.f={};document.querySelectorAll('[data-seek]').forEach(e=>e.value='')
 $('browsehit').innerHTML=browseHits();document.querySelector('input[data-seek]').focus()
})
