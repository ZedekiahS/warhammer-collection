// Long lists, shared by app.js and codex.js: a search box and filters on top, categories as cards,
// then one category at a time. Short lists are shown at once.
// list: {k:route, word, hint, most, filters:[{k,n,all,opts:[[value,label]]}], groups:[[section,name]], items:[{s,g,b,q,x,...}], draw(xs), unitHue?(x)}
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

// Solid silhouettes for battlefield roles. Keep weapon and rule glyphs independent.
const roleMarks={
 '史诗英雄':'M16 0l2 6 4-2-2 6h-8l-2-6 4 2zM0 8l8 3v4l-6-3zm3 6 5 3 2 5-5-4zm29-6-8 3v4l6-3zm-3 6-5 3-2 5 5-4zM10 14l3-2h6l3 2v7l-3 2v4h-2v-3h-2v3h-2v-4l-3-2zm2 2v3h3v-1zm8 0-3 2v1h3zM4 20l9 9h6l9-9-4 8-8 4-8-4z',
 '角色':'M16 1l4 7 9-4-5 12H8L3 4l9 4zM6 18h20v3H6zm2 5h16l-8 8zM16 8l-2 4 2 2 2-2z',
 '战线':'M16 1 31 16H21v10H11V16H1zM11 28h10v3H11Z',
 '步兵':'M15 2v11L5 10Q6 3 15 2zm2 0q9 1 10 8l-10 3zM4 12l12 4 12-4v12l-6 4V18l-4 2v10h-4V20l-4-2v10l-6-4z',
 '骑乘':'M11 1l5 4q12 0 13 14v8H10q0-5 6-12l-9 4-5-5 9-8zm0 9-3 4 5-2 1-3zm8-3q9 9-2 18h4q9-10-2-18zM7 29h23v2H7z',
 '野兽':'M2 2l10 6 4-2 4 2 10-6-3 12 3 8-7-3-4 11h-6L9 19l-7 3 3-8zm6 9 2 5 4 1-1-3zm16 0-5 3-1 3 4-1zm-11 11 3 5 3-5z',
 '虫群':'M10 1l6 5 6-5-2 7 2 4-6 3-6-3 2-4zM4 4l5 10-6-3zm24 0-5 10 6-3zM0 14l10 2-1 3-4-2-4 4zm32 0-10 2 1 3 4-2 4 4zM11 15l4 2v14l-5-8zm10 0-4 2v14l5-8zm-13 6 1 4-5 5 1-7zm16 0-1 4 5 5-1-7z',
 '巨兽':'M1 1l6 9 4-2 5 3 5-3 4 2 6-9-1 11-5 5-2 9-4 5v-8h-6v8l-4-5-2-9-5-5zm7 12 4 6h3l-1-3zm16 0-6 3-1 3h3zm-8 4-2 4h4zM13 0l3 7 3-7-3 2z',
 '步行机甲':'M10 2h12l2 4v10l-4 3h-8l-4-3V6zm1 5 1 4h8l1-4zm-9 0h4v11H1V9zm24 0h4l1 2v9h-5zM7 18l7 4-3 5H5zm18 0-7 4 3 5h6zM3 28h10v3H2zm16 0h10l1 3H19z',
 '工事':'M2 3h6v5h5V3h6v5h5V3h6v9l-4 4v11h3v3H3v-3h3V16l-4-4zm10 24h8v-7l-4-4-4 4z',
 '载具':'M10 4h10l2 4h9v3H17v2H6zm-6 11h24l4 5-5 8H5l-5-8zm1 3-2 2 4 5h18l4-5-2-2zm3 2h16v3H8z',
 '专属运输':'M2 6h19v15H2zm21 6h4l4 6v3h-8zM8 12v3h5v3l5-5-5-5v4zM2 23h27v3l-3 2H5l-3-2z',
 '运输载具':'M6 3h20l4 8v15h-6V12H8v14H2V11zm4 12h12v12H10zm2 5v2h4v3l5-4-5-4v3zM1 28h30v2H1Z',
 '泰坦级':'M9 5l7-4 7 4v10l-4 3h-6l-4-3zM2 6h5v13H0v-8zm23 0h5l2 5v8h-7zM11 8l5 5 5-5zM9 18l6 3v7H5zm14 0 4 10H17v-7zM3 29h12v2H3zm14 0h12v2H17z',
 '火炮':'M1 13 24 3l3 7-23 9zm24-11 4-1 3 8-3 1zM6 25a6 6 0 1 0 12 0 6 6 0 1 0-12 0zm3 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0zm10-7 12 9h-9z',
 '飞行器':'M16 0l3 11 12 8v3l-12-4-1 6 5 4v2l-7-2-7 2v-2l5-4-1-6-12 4v-3l12-8z',
 '精英':'M16 1l5 10 10 1-8 8 2 10-9-5-9 5 2-10-8-8 10-1zm0 8-4 8 4 4 4-4z',
 '最高指挥':'M4 2l24 4v6L4 8zm10 10 4 1v15l-2 3-2-3zm-3 1-9-2 2 6 7 2zm10 2 9 2-3 5-6-1zM6 20l5 2v5zm20 4-5 4v-5z',
 '侍从':'M3 5 16 1l13 4v12Q26 26 16 31 6 26 3 17zm3 2v9q2 7 10 11 8-4 10-11V7L16 4zm8 0h4v7h5v3h-5v4l-2 3-2-3v-4H9v-3h5z',
 '重型突击':'M1 13 16 1l15 12h-9v5l-6-5-6 5v-5zm2 12 13-10 13 10v6L16 21 3 31z',
 '稀有':'M1 12 8 4h16l7 8-15 18zm4 1 8 10-4-10zm22 0h-4l-4 10zM12 11h8L16 6z',
 '佣兵':'M2 1l5 2 16 17 4-4 2 2-4 4 6 6-3 3-6-6-4 4-2-2 4-4L3 7zm28 0-2 7-8 8-4-5 9-8zM11 17l4 4-3 3 4 4-2 2-4-4-6 5-3-3 6-6-5-4 2-2 5 4z',
 '侦察':'M0 16Q16-5 32 16 16 37 0 16zm5 0q11 12 22 0Q16 4 5 16zm6 0a5 5 0 1 0 10 0 5 5 0 1 0-10 0z',
 '快速攻击':'M17 1h12L18 13h8L5 31l7-14H4z'
}
const sharedMarks={'统帅':'史诗英雄','指挥':'角色','队长':'角色','部队':'战线','核心':'战线','特工':'步兵','骑兵':'骑乘','怪兽':'巨兽','战争引擎':'步行机甲','装甲':'载具','战争机器':'载具','派系地形':'工事','要塞':'工事','特殊':'精英','专属运输载具':'专属运输','运输':'专属运输','重型运输':'运输载具','支援':'火炮','战争之王':'泰坦级'}
function rolePicture(g){
 const role=g.replace(/^英雄 · /,''),d=roleMarks[sharedMarks[role]||role]
 if(!d)return picture(g)
 const crown=role!==g?'<path d="M6 1l6 3 4-4 4 4 6-3-3 8H9z"/>':''
 return `<svg aria-hidden="true" width="26" height="26" viewBox="0 0 32 32" fill="currentColor" fill-rule="evenodd">${crown}<path ${crown?'transform="translate(5 11) scale(.67)"':''} d="${d}"/></svg>`
}
// Put the pictured example first. Prefer individual portraits over entire squads,
// then a short caption from the first few matches. Never reorder the list itself.
function unitExample(xs){
 return xs.find(({x})=>x.figure?.member)||
  xs.filter(({x})=>x.figure?.kind===0).slice(0,3).sort((a,b)=>a.t.length-b.t.length)[0]||xs[0]
}
const categoryName=g=>g||'未分类'
function categoryCard(l,i,xs){
 const g=categoryName(l.groups[i][1])
 const first=l.unitHue?unitExample(xs):xs[0],unit=l.unitHue&&first.x
 const examples=[...new Set([first.t,...xs.map(x=>x.t)])].slice(0,3).map(esc).join('、')
 return `<a href="#${l.k}/${i}"${unit?` style="--hue:${esc(l.unitHue(unit))}"`:''}>
  <span class="cat-art" aria-hidden="true">${unit?modelsView.thumb(unit,'category'):''}<span class="cat-mark">${unit?rolePicture(g):picture(g)}</span></span>
  <span class="cat-count"><small>${xs.length}</small> ${esc(l.word)}</span><b>${esc(g)}</b><span class="cat-examples">${examples}</span></a>`
}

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
 const link=(i,on)=>`<a href="#${l.k}/${i}" class="${on?'active':''}">${esc(categoryName(l.groups[i][1]))}<small>${of[i].length}</small></a>`
 if(listAt!==undefined){
  const xs=of[listAt],[s,g]=l.groups[listAt],heads=[...new Set(xs.map(x=>x.b||''))],folded=xs.length>40&&heads.length>1
  const body=heads.length<2?l.draw(xs):heads.map(b=>{const ys=xs.filter(x=>(x.b||'')===b);return `<details class="fold" ${folded?'':'open'}><summary><b>${esc(b)}</b>${sub(ys.length)}</summary>${l.draw(ys)}</details>`}).join('')
  const title=(l.unitHue&&s?s+' · ':'')+categoryName(g)
  return `<div class="tabs pickcat"><a href="#${l.k}">全部分类</a>${l.groups.map((x,i)=>x[0]===s&&(of[i].length||i===listAt)?link(i,i===listAt):'').join('')}</div>`+line(title,sub(xs.length))+(clear?count(xs.length):'')+(xs.length?body:none)
 }
 if(!hit.length)return none
 if(!ws.length&&hit.length>most){
  const split=l.unitHue&&sections.length>1
  return (split&&!clear?'':count(hit.length))+sections.map(s=>{
   const groups=of.map((xs,i)=>l.groups[i][0]===s?xs:[])
   const n=groups.reduce((total,xs)=>total+xs.length,0)
   if(!n)return ''
   const heading=s||(split?'常规单位':'')
   return (heading?line(heading,sub(n)):'')+`<div class="cats${l.unitHue?' unit-cats':''}${split&&s?' legacy-cats':''}">${groups.map((xs,i)=>xs.length?categoryCard(l,i,xs):'').join('')}</div>`
  }).join('')
 }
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
