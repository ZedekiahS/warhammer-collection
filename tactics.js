// Adapt the card columns by name. Unknown values stay blank for the player to supply.
const tacticalLab=(()=>{
 const columns=(keys,row)=>Object.fromEntries(keys.map((k,i)=>[k,row[i]]))
 const stat=x=>/^\d+\+?$/.test(x)?parseInt(x):''
 const signed=x=>['-','–','—',''].includes(x)?0:/^[−–+-]?\d+$/.test(x)?Number(String(x).replace(/^[−–+-]/,'')):''
 function adjust(raw,base){
  const s=String(raw||'').replace(/[ＡＳAS\s]/g,'').replace('×','x')
  if(!s)return base
  if(/^[+-]\d+$/.test(s))return base===''?'':Math.max(1,base+Number(s))
  if(/^x\d+$/.test(s))return base===''?'':base*Number(s.slice(1))
  return s
 }
 function models(u,hh){
  if(hh)return u.models.map((r,i)=>{
   const [bs,ws,s,t,hp,a,save,inv]=({
    15:[3,2,4,5,6,8,13,14],10:[3,2,4,5,9,8],8:[2,0,0,3,6],
    7:[2,0,0,3,5],5:[3,0,0,1,2],4:[3,0,0,1,2],3:[0,0,0,1,2]
   })[r.length]||[]
   const faces=r.length===8?['正面','侧面','背面']:r.length===10?['正面','背面']:r.length===7?['主装甲','暴露面']:['装甲']
   return {n:u.modelCn[i]||r[0],bs:stat(r[bs]),ws:stat(r[ws]),s:stat(r[s]),t:stat(r[t]),hp:stat(r[hp]),a:stat(r[a]),
    save:stat(r[save])||0,inv:stat(r[inv])||0,vehicle:r.length!==15,faces:faces.map((name,j)=>[name,stat(r[t+j])])}
  })
  const rows=(u.stats||[]).flatMap(g=>g.r.map(row=>{
   const m=columns(g.c,row.slice(1))
   return {n:row[0],ws:stat(m.武技),bs:stat(m.弹道),s:stat(m.力量),t:stat(m.韧性||m.T),hp:stat(m.生命),a:stat(m.攻击),
    save:stat(m.豁免)||0,inv:stat(m.特保)||0,ward:stat(m.护佑)||0}
  }))
  return rows.length?rows:[{n:u.n}]
 }
 function hhWeapon(w){
  const r=w.row,melee=w.header[0]==='Melee Weapon'
  return {n:w.cn||w.en,en:w.en,melee,a:r[2],s:r[3],ap:signed(r[4]),damage:r[5],traits:r[6],range:melee?'近战':r[1]+'"'}
 }
 function weaponsFor(u,hh){
  if(hh){
   const ids=new Set(u.gear.flatMap(([,g])=>g.flatMap(w=>w[2])))
   return [...ids].map(i=>hhWeapon(weapons[i]))
  }
  return (u.wp||[]).flatMap(g=>g.r.map(r=>{
   const m=columns(g.c,r.slice(2))
   return {n:r[0],en:r[1],melee:g.h.includes('近战')||m.射程==='近战',a:m.攻击,s:m.力量,
    hit:stat(m.命中||m.射击||m.近战),wound:stat(m.致伤),ap:signed(m.穿甲??m.破甲??'-'),
    damage:m.伤害,traits:m.特性||'',range:m.射程}
  }))
 }
 const name=u=>u.t||u.n
 const id=u=>String(u.k??u.id)
 const opts=(v,t,on=false)=>`<option value="${esc(v)}" ${on?'selected':''}>${esc(t)}</option>`
 const button=(k,t,strong='')=>`<button class="act6 ${strong}" type="button" data-lab="${k}">${t}</button>`
 function num(k,t,v,min=1,max=99){
  return `<label>${t}<input type="number" name="${k}" required min="${min}" max="${max}" step="1" value="${esc(v??'')}" placeholder="待填" inputmode="numeric"></label>`
 }
 const expr=(k,t,v)=>`<label>${t}<input name="${k}" maxlength="12" required value="${esc(v||'')}" placeholder="数值 / D6"></label>`
 const check=(k,t,on)=>`<label class="lab-toggle"><input type="checkbox" name="${k}" ${on?'checked':''}>${t}</label>`
 const select=(k,t,items)=>`<label>${t}<select name="${k}">${items}</select></label>`
 const rerolls=(k,t,on)=>select(k,t,opts('','不重掷')+opts('one','重掷 1')+opts('fail','重掷失败',on))
 const chance=x=>(Math.max(0,Math.min(1,x))*100).toFixed(1)+'%'
 const decimal=n=>n==null?'—':n.toFixed(2)
 const source={
  hh:['荷鲁斯之乱 · 第三版','https://wahapedia.ru/heresy3/the-rules/principles-of-combat/'],
  aos:['西格玛时代 · 第四版','https://wahapedia.ru/aos4/the-rules/the-core-rules/'],
  tow:['中古战锤 · 旧世界','https://tow.whfb.app/quick-reference'],
  kt:['杀戮小队 · 第三版','https://assets.warhammer-community.com/eng_jul25_kt_lite_rules-jmjv4hdamy-qlsqxdf83p.pdf#page=2']
 }
 function mount(root,hh,direct,lists){
  const game=hh?'hh':G.id==='demo'?'40k':G.id
  const kt=game==='kt',tow=game==='tow',aos=game==='aos',forty=game==='40k'
  const ref=source[game]||['战锤 40,000 · '+G.edition,`https://wahapedia.ru/wh40k${G.editionNo||11}ed/the-rules/core-rules/`]
  const book=hh?cards:G.units
  const sideName=u=>hh?factions[u.fac]:facs.get(u.f)?.n
  const link=u=>hh?'#e/'+u.id:'#u/'+encodeURIComponent(u.k)
  const rowKey=r=>hh?String(r.id):r.u
  const available=(lists||[]).flatMap((l,i)=>{
   const rows=hh?l.dets.flatMap(d=>d.rows):l.rows
   return rows.length?[{i,name:l.name,rows,units:new Set(rows.map(rowKey))}]:[]
  })
  let roster=available.find(l=>'list-'+l.i===direct)
  const directUnit=book.find(u=>id(u)===direct)
  const armed=u=>weaponsFor(u,hh).length&&models(u,hh).some(m=>m.hp)
  const start=directUnit||roster&&book.find(u=>roster.units.has(id(u)))||book.find(armed)||book[0]
  if(!start){root.innerHTML='<p>暂无单位可供试算。</p>';return}
  const primary=book.find(u=>u!==start&&models(u,hh)[0]?.hp&&(!kt||weaponsFor(u,hh).some(w=>w.melee))&&(!hh||!models(u,hh)[0].vehicle))
  const profileOf=(u,attacking)=>{
   const w=weaponsFor(u,hh)[0]
   const i=models(u,hh).findIndex(m=>attacking&&(hh||tow)&&w?(w.melee?m.ws&&m.a:m.bs):m.hp&&(kt||aos||m.t))
   return {u,m:Math.max(0,i),w:0}
  }
  const A=profileOf(start,true),B=profileOf(primary||start,false)
  let compare=[],baseHit='',counterWeapons=[],saved=null,squads=[],squad=0
  function configuration(r){
   const a=lists[roster.i]
   if(!hh)return {points:scored?costOf(a,r):0,detail:rowInfo(a,r)}
   const previous=draftView6
   try{
    draftView6=a
    return {points:price6(r),detail:[nModels(r)+' 个模型',describe6(r)].filter(Boolean).join(' · ')}
   }finally{draftView6=previous}
  }
  const el=s=>root.querySelector(s)
  const src=hh&&isDemo||!hh&&G.id==='demo'?'演示数据':`<a class="more" target="_blank" rel="noopener" href="${ref[1]}">${esc(ref[0])} · 计算依据 ↗</a>`
  function seat(k,title){
   return `<section class="lab-side"><div class="lab-sub"><h2>${title}</h2><a class="more" data-card="${k}"></a></div>
    <div class="lab-unit"><div data-figure="${k}"></div><div>
     <label>查找单位<input type="search" placeholder="名称、英文或派系" data-query="${k}"></label>
     <label>单位<select data-unit="${k}"></select></label>
    </div></div><div data-model="${k}"></div></section>`
  }
  root.innerHTML=`<div class="lab-title"><div><small>${src}</small><h1>战术实验室</h1></div><a class="act6" href="#impact">版本变化 ›</a></div>
   <div class="lab-row">${available.length?select('roster','攻击方范围',opts('','全部单位')+available.map(l=>opts(l.i,l.name,roster===l)).join('')):''}
   ${button('swap','交换攻防')}${button('reset','还原卡面')}</div>
   <div class="lab-sides">${seat('a','攻击方')}${seat('b','目标')}</div>
   <form class="lab-form" novalidate><div class="lab-sides"><section data-offence></section><section data-defence></section></div>
    <details class="lab-mod" open><summary>重掷、修正与特殊规则</summary><div data-bonus></div></details>
    <div class="lab-row">${button('pin','固定这组攻击作对比','solid6')}<a class="more" href="#tactics" data-jump>查看结果 ↓</a></div>
   </form><div data-output aria-live="polite"></div><div data-compare></div>`
  const f=el('form')
  f.onsubmit=e=>e.preventDefault()
  el('[data-jump]').onclick=e=>{e.preventDefault();el('[data-output]').scrollIntoView({block:'start'})}
  function picker(side,k){
   const input=el(`[data-query="${k}"]`),box=el(`[data-unit="${k}"]`)
   const update=()=>{
    const terms=input.value.trim().toLowerCase().split(/\s+/)
    const choices=book.filter(u=>(k==='b'||!roster||roster.units.has(id(u)))&&terms.every(w=>[name(u),u.en,sideName(u)].join(' ').toLowerCase().includes(w)))
    const present=choices.includes(side.u)
    box.innerHTML=(present?'':opts('',choices.length?'选择结果 · '+choices.length+' 项':'没有匹配的单位',true))+choices.map(u=>opts(id(u),name(u)+' · '+sideName(u),u===side.u)).join('')
    if(!present)box.options[0].disabled=true
   }
   input.oninput=update
   input.onkeydown=e=>{
    if(e.key==='Enter'&&box.options.length){
     e.preventDefault()
     const first=[...box.options].find(x=>!x.disabled)
     if(first){box.value=first.value;box.onchange()}
    }
   }
   box.onchange=()=>{
    const u=book.find(x=>id(x)===box.value)
    if(!u)return
    Object.assign(side,profileOf(u,k==='a'));selectModel(side,k);profile(k==='a'?'attack':'defence')
   }
   update();selectModel(side,k)
  }
  const weaponTitle=w=>[w.melee?'近战':'射击',w.n,w.range&&w.range!=='近战'?w.range:''].filter(Boolean).join(' · ')
  function selectModel(side,k){
   const ms=models(side.u,hh),ws=weaponsFor(side.u,hh)
   const box=el(`[data-model="${k}"]`)
   el(`[data-figure="${k}"]`).innerHTML=modelsView.thumb(side.u)
   const card=el(`[data-card="${k}"]`)
   card.href=link(side.u);card.textContent=name(side.u)+' ›'
   if(k==='a'){
    squads=roster?roster.rows.filter(r=>rowKey(r)===id(side.u)).map(configuration):[]
    squad=0
   }
   box.innerHTML=`${k==='a'&&squads.length>1?select('squad','同名单位',squads.map((v,i)=>opts(i,'第 '+(i+1)+' 支'+(kt?'':' · '+v.points+' 分'))).join('')):''}
    ${k==='a'&&squads.length?'<small data-config></small>':''}
    ${ms.length>1?select('model-'+k,'模型档案',ms.map((v,i)=>opts(i,v.n,i===side.m)).join('')):''}
    ${k==='a'?select('gun','武器档案',(ws.length?ws.map((w,i)=>opts(i,weaponTitle(w),i===side.w)).join(''):'')+
     (hh?`<optgroup label="全武器库 · 自行核对换装">${weapons.map((w,i)=>opts('w'+i,weaponTitle(hhWeapon(w)),side.w==='w'+i)).join('')}</optgroup>`:'')+
     opts('manual','自定义档案',side.w==='manual'||!ws.length&&!String(side.w).startsWith('w'))):''}
    <small data-note></small>`
   const entry=box.querySelector('[name=squad]')
   if(entry)entry.onchange=()=>{squad=+entry.value;profile('attack')}
   const menu=box.querySelector('[name=model-'+k+']')
   if(menu)menu.onchange=()=>{side.m=+menu.value;profile(k==='a'?'attack':'defence')}
   const gun=box.querySelector('[name=gun]')
   if(gun)gun.onchange=()=>{side.w=/^\d+$/.test(gun.value)?+gun.value:gun.value;profile('attack')}
  }
  function cost(u){
   if(hh)return [u.roster?.base?.reduce((a,b)=>a+b,0)||1,u.cost]
   if(tow)return [u.buy?.a||1,u.buy?u.buy.p*u.buy.a:0]
   const row=u.buy?.s?.[0]
   return [row?.[2]||1,row?.[3]?.[0]||0]
  }
  const spec=(v,exp)=>Number(v.match(exp)?.[1]||0)
  const aim=(m,b,melee)=>{
   if(melee)return m.ws&&b.ws?combatMath.skill(game,m.ws,b.ws):''
   return m.bs?Math.max(2,7-m.bs):''
  }
  const ktInfo=w=>{
   const [d,c]=String(w?.damage||'').split('/')
   return {d:stat(d),c:stat(c),critical:spec(w?.traits||'',/(?:^|、)致命 (\d)\+/)||6,rend:w?.traits?.split('、').includes('撕裂')}
  }
  function profile(change){
   const keep=new Map()
   if(change)for(const input of f.querySelectorAll(change==='attack'?'[data-defence] :is(input,select),[name=saveMod],[name=cover]':'[data-offence] input:not([name=hit]),[data-bonus] :is(input,select):not([name=saveMod],[name=cover])'))
    keep.set(input.name,input.type==='checkbox'?input.checked:input.value)
   if(change==='defence'&&String(baseHit??'')!==f.elements.hit.value)keep.set('hit',f.elements.hit.value)
   const a=models(A.u,hh)[A.m],b=models(B.u,hh)[B.m]
   const gun=String(A.w).startsWith('w')?hhWeapon(weapons[+A.w.slice(1)]):weaponsFor(A.u,hh)[A.w]
   const w=gun||{},s=w.traits||'',has=t=>s.split('、').includes(t)
   const [size,baseCost]=cost(A.u),[modelsB,costB]=cost(B.u)
   const cfg=squads[squad],points=cfg?.points??baseCost
   if(cfg)el('[data-config]').textContent='军表配置 · '+(cfg.detail||'默认')+(kt?'':' · '+points+' 分')
   const shots=hh&&w.melee?adjust(w.a,a.a):tow&&gun?w.melee?(a.a?+a.a+spec(s,/额外攻击（\+(\d+)）/):''):1:w.a
   const str=hh&&w.melee||tow&&gun?adjust(w.s,a.s):stat(w.s)
   const auto=forty&&has('喷流')||hh&&!w.melee&&a.bs>=10
   const hit=(hh||tow)&&gun?aim(a,b,w.melee):w.hit
   const lethal=has('致命命中')||has('暴击（自动致伤）')
   const crit=kt?ktInfo(w).critical:hh?Math.min(spec(s,/Critical Hit \((\d)\+\)/)||7,!w.melee&&a.bs>=6?Math.max(1,12-a.bs):7):6
   const pd=spec(s,/(?:^|、)(?:暴击)?穿甲 (\d+)/),dmg=ktInfo(w)
   const v=hh&&b.vehicle
   const label=k=>el(`[data-model="${k}"] [data-note]`)
   label('a').textContent=[gun?w.en:'手动输入武器数值',s&&s!=='-'?(hh?weaponLabel(s):s):'',!cfg&&!kt&&points?'基础编制 '+size+' 个模型 · '+points+' 分':''].filter(Boolean).join(' · ')
   label('b').textContent=[b.n,v?'载具 · 选择受击面':'',!kt&&costB?'基础编制 '+modelsB+' 个模型 · '+costB+' 分':''].filter(Boolean).join(' · ')
   baseHit=hit
   const multi=kt&&w.melee
   const context=v?select('face','受击面',b.faces.map(([label,n],i)=>opts(i,label+' · '+n)).join('')):''
   const save=(k,t,value)=>num(k,t,value??0,0,7)
   const point=(k,t,value)=>num(k,t,value||0,0,99999)
   const shooting=kt&&!w.melee
   const ktFields=kt?num('attacks','攻击骰',w.a,1,20)+num('damage','普通伤害',dmg.d)+num('critDamage','暴击伤害',dmg.c)+
    num('critical','暴击 ≥',dmg.critical,2,6)+(multi?num('ownHp','自身生命',a.hp,1,500):num('ap','穿甲减骰',pd,0,6)):''
   const realFields=kt?'':num('count','同武器模型数',1,1,150)+expr('attacks','每模型攻击',shots)+
    (aos?num('wound','致伤 ≥',w.wound,2,6):num('strength','力量',str,1,50))+
    num('ap',hh?'AP · 0 无':aos?'破甲':'穿甲绝对值',gun?w.ap:0,0,15)+expr('damage','每次伤害',tow&&gun?1:w.damage)+point('points','攻击方总分',points)
   el('[data-offence]').innerHTML=`<h3>进攻参数</h3><div class="lab-inputs">
    ${num('hit','命中 ≥',auto?hit||2:hit,2,6)}${ktFields||realFields}</div>
    ${cfg?'<small>'+(kt?'':'已带入这支单位的军表分值。请填写实际持械人数。')+'可选武器含其他配置，请按上方军表核对。</small>':!kt?'<small>分值默认整队基础分，只计所填持械人数的这项武器。可按实际配置改分值。</small>':''}
    ${tow?'<small>远程默认每人 1 发，基础伤害 1。多重射击、特殊弹药与装备修正请手动调整。</small>':''}
    ${(hh||tow)&&w.melee?`<small>武技 ${a.ws||'待确认'} 对 ${b.ws||'待确认'} · ${hit?hit+'+ 命中':'请填所需命中值'}</small>`:''}`
   counterWeapons=kt?weaponsFor(B.u,false).filter(x=>x.melee):[]
   const counter=multi?select('returnGun','反击武器',counterWeapons.map((x,i)=>opts(i,x.n)).join('')+opts('','自定反击')):''
   el('[data-defence]').innerHTML=`<h3>目标参数</h3>${context}${counter}<div class="lab-inputs">
    ${num('hp',v?'单体结构点':'单体生命',b.hp,1,500)}
    ${kt?'':num('targets','目标模型数',modelsB,1,200)+num('goal','期望击杀数',1,1,200)}
    ${kt||aos?'':num('tough',v?'装甲值':'韧性',b.t,1,50)}
    ${multi||v?'':num('save','豁免 ≥',tow?0:b.save,0,7)}
    ${kt||aos?'':save('inv',tow?'特殊豁免 ≥':v?'可用保护 ≥':'特保 ≥',b.inv)}
    ${kt?'':save('ward',hh?'减伤检定 ≥':tow?'再生 ≥':forty?'无视伤害 ≥':'护佑 ≥',b.ward)+point('cost','目标总分',costB)}
    ${shooting?num('defence','防御骰',3,0,10):''}</div>
    ${multi?'<div class="lab-inputs" data-counter></div>':''}
    <small>${multi?'按攻击方先手，双方交替结算，生命耗尽即停止。':tow?'默认不计护甲。请按实际装备填写豁免，没有保护填 0。':v?'擦伤状态另计，击穿才按武器伤害扣减结构点。':'保护值按骰面填写，没有填 0。'}</small>`
   const mod=(k,label)=>num(k,label,0,-1,1)
   el('[data-bonus]').innerHTML=`<div class="lab-inputs">${rerolls('reroll','命中重掷')}
    ${!kt&&!v?rerolls('rewound','造伤重掷',has('双联')):''}
    ${mod('hitMod','命中修正')+(!kt&&!v?mod('woundMod','造伤修正'):'')}
    ${forty||aos?mod('saveMod','豁免修正')+num('critical','暴击 ≥',6,2,6)+num('sustained','暴击额外命中',aos?Number(has('暴击（2 次命中）')):spec(s,/(?:^|、)持续命中 (\d+)(?:、|$)/),0,6):''}
    ${hh&&!v?num('critical','致命命中 ≥',crit===7?0:crit,0,6)+num('breach','破甲触发 ≥',spec(s,/Breaching \((\d)\+\)/),0,6):''}
    ${tow?num('bane','碎甲攻击',spec(s,/碎甲攻击[（(](\d+)/),0,6):''}
    </div><div class="lab-row">
    ${!kt?check('auto','自动命中',auto):check('rend','撕裂',dmg.rend)}
    ${forty||aos?check('lethal','暴击自动致伤',lethal):''}
    ${forty?check('devastate','造伤 6 无法豁免',has('毁灭性致伤')):''}
    ${aos?check('mortal','暴击致命伤害',has('暴击（致命）')):''}
    ${shooting?check('cover','掩体保留 1 个普通成功')+check('pierceCrit','仅暴击触发穿甲',s.includes('暴击穿甲')):''}
    ${multi?check('parry','防守方优先格挡',true):''}
    </div><small>只计算面板上已填入或勾选的效果。卡面其他特性、角色光环、距离、特殊任务和环境条件需另核对。${hh?'触发值 0 表示关闭。':aos?'暴击致命伤害在暴击时立即结算，即使修正后未命中。':''}</small>`
   for(const k of ['face','returnGun'])if(keep.has(k)&&f.elements[k])f.elements[k].value=keep.get(k)
   if(v)f.elements.face.onchange=()=>{f.elements.tough.value=b.faces[+f.elements.face.value][1];calculate()}
   if(multi){
    const refresh=()=>{
     const i=f.elements.returnGun.value,g=i===''?{}:counterWeapons[i],info=ktInfo(g)
     el('[data-counter]').innerHTML=num('counter','反击骰',g.a??0,0,20)+num('counterHit','反击命中 ≥',g.hit||4,2,6)+
      num('counterDamage','反击伤害',info.d||1)+num('counterCrit','反击暴伤',info.c||1)+num('counterLethal','反击暴击 ≥',info.critical,2,6)+
      check('counterRend','反击撕裂',info.rend)
    }
    f.elements.returnGun.onchange=()=>{refresh();calculate()}
    refresh()
   }
   for(const [key,value] of keep){
    const field=f.elements[key]
    if(!field)continue
    if(field.type==='checkbox')field.checked=value
    else field.value=value
   }
   calculate()
  }
  function parameters(){
   const w=String(A.w).startsWith('w')?hhWeapon(weapons[+A.w.slice(1)]):weaponsFor(A.u,hh)[A.w]
   const a=models(A.u,hh)[A.m],b=models(B.u,hh)[B.m]
   const x={game,melee:!!w?.melee,vehicle:!!b.vehicle,count:1,targets:1,goal:1,ap:0,ownHp:a.hp||1}
   for(const field of f.elements){
    if(!field.name)continue
    if(!field.validity.valid)throw Error('请核对「'+field.parentElement.firstChild.textContent+'」'+(field.min?'，范围 '+field.min+' 至 '+field.max:'')+'。')
    x[field.name]=field.type==='checkbox'?field.checked:field.type==='number'?field.valueAsNumber:field.value
   }
   if(x.goal>x.targets)throw Error('期望击杀数不能超过目标模型数。')
   if(x.targets*x.hp>2500)throw Error('目标总生命超过 2500，请缩小试算编制。')
   if(aos&&[x.mortal,x.lethal,!!x.sustained].filter(Boolean).length>1)throw Error('请选择一种暴击效果。')
   if(hh&&x.critical===1&&!x.auto)throw Error('致命命中请填写 2 至 6，填 0 表示关闭。')
   if(hh&&x.breach===1)throw Error('破甲触发请填写 2 至 6，填 0 表示关闭。')
   if(hh&&x.vehicle&&x.melee&&!x.hit)throw Error('请按目标状态填写命中值。')
   if(tow&&!x.auto&&x.hit-x.hitMod>6)throw Error('暂不处理需要 7+ 或更高的射击，请核对修正。')
   return {x,label:name(A.u)+' · '+(w?.n||'自定义武器'),skill:x.melee&&(hh||tow)&&x.hit===baseHit?a.ws:null}
  }
  function summary(x){
   const tags=[x.auto?'自动命中':x.hit+'+ 命中',x.hitMod?'命中修正 '+x.hitMod:'',x.woundMod?'造伤修正 '+x.woundMod:'',
    x.reroll?'命中重掷'+(x.reroll==='one'?' 1':'失败'):'',x.rewound?'造伤重掷'+(x.rewound==='one'?' 1':'失败'):'',
    x.lethal?'自动致伤':'',x.sustained?'额外命中 '+x.sustained:'',x.devastate?'毁灭性致伤':'',x.mortal?'致命伤害':'',
    x.critical?'暴击 '+x.critical+'+':'',x.breach?'破甲 '+x.breach+'+':'',x.bane?'碎甲 '+x.bane:'',x.rend?'撕裂':'',
    x.pierceCrit?'暴击穿甲':'',x.strength?'力量 '+x.strength:'',x.wound?'致伤 '+x.wound+'+':'',!kt||!x.melee?'穿甲 '+x.ap:'',
    '伤害 '+x.damage+(kt?'/'+x.critDamage:''),x.points?x.points+' 分':'']
   return esc([x.count+' × '+x.attacks+' 次攻击',...tags].filter(Boolean).join(' · '))
  }
  function renderCompare(now){
   const box=el('[data-compare]')
   if(!compare.length){box.innerHTML='';return}
   const names=['hp','targets','goal','save','tough','inv','ward','vehicle','cost','defence','cover','counter','counterHit','counterDamage','counterCrit','counterLethal','counterRend','parry','saveMod']
   const rows=[...compare,now].map((entry,i)=>{
    const x={...entry.x},b=models(B.u,hh)[B.m]
    const item=i===compare.length?'<b>当前</b>':button('drop-'+i,'移除')
    let note=''
    if(kt&&x.melee!==now.x.melee)note='射击与近战分开比较'
    else if(entry.skill&&!b.ws)note='目标没有武技，请手动设置命中'
    else if(hh&&x.vehicle!==now.x.vehicle)note='载具和非载具请分别试算'
    if(note)return `<div class="lab-row">${esc(entry.label)} · ${note} ${item}</div>`
    for(const key of names)x[key]=now.x[key]
    if(entry.skill)x.hit=combatMath.skill(game,entry.skill,b.ws)
    const r=combatMath.resolve(x)
    return `<article class="lab-vs"><div><b>${esc(entry.label)}</b><small>${summary(x)}</small></div>
     <span>损失 ${decimal(r.damage)}<br>击杀 ${chance(r.kill)}</span>${item}</article>`
   })
   box.innerHTML=`<h2>对照同一目标 · ${esc(name(B.u))}</h2><small>固定进攻参数，目标和防御修正随当前选择变化。切换页面后清空。</small>${rows.join('')}`
   compare.forEach((_,i)=>el(`[data-lab="drop-${i}"]`).onclick=()=>{compare.splice(i,1);calculate()})
  }
  function calculate(){
   const output=el('[data-output]'),pin=el('[data-lab=pin]')
   let now,r
   try{
    now=parameters()
    r=combatMath.resolve(now.x)
   }catch(e){
    if(e.name!=='Error')throw e
    output.innerHTML=`<p role="alert" class="warn6">${esc(e.message)}</p>`
    el('[data-compare]').innerHTML='';pin.disabled=true;saved=null;return
   }
   const x=now.x
   saved=now;pin.disabled=compare.length>=5
   pin.textContent=pin.disabled?'已固定 5 组 · 移除后可再添加':'固定这组攻击作对比'
   const cell=(key,t,v)=>`<div><small>${t}</small><strong data-metric="${key}">${v}</strong></div>`
   const meter=(t,p)=>`<div class="lab-prob"><span>${t}</span><i><em style="width:${chance(p)}"></em></i><b>${chance(p)}</b></div>`
   output.innerHTML=`<section class="lab-report"><h2>${esc(now.label)} → ${esc(name(B.u))}</h2>
    <small>${summary(x)}</small><div class="lab-metrics">
    ${cell('damage',x.vehicle?'平均损失结构点':'平均损失生命',decimal(r.damage))}
    ${cell('kill','击杀至少 '+x.goal+' 个',chance(r.kill))}
    ${cell('kills','平均击杀',decimal(r.kills))}
    ${cell('raw','未截断伤害',decimal(r.raw))}
    ${kt?x.melee?cell('back','自身平均失血',decimal(r.back))+cell('down','自身阵亡',chance(r.down)):'':cell('eff','每 100 分输出',decimal(r.efficiency))+cell('def','每 100 分剩余生命',decimal(r.resilience))}
    </div>
    ${meter('单骰命中',r.hit)}
    ${kt?meter('至少造成 1 伤',r.pass):meter((x.vehicle?'击穿':'普通命中造伤')+(r.threshold>0?' '+r.threshold+'+':''),r.wound)+
      (x.vehicle?meter('擦伤',r.glance):'')+meter('普通伤未豁免',r.pass)}
    <details><summary>击杀概率分布与计算条件</summary>
     ${r.distribution.map(([n,p])=>meter('恰好 '+n+' 个',p)).join('')}
     <p>一次武器档案，平均 ${decimal(r.attacks)} 个攻击骰。目标按 ${x.targets} 个同档案、每个 ${x.hp} 点满生命计算。</p>
     <p>${kt?x.melee?'攻击方优先打击且先用暴击。防守方按所选策略优先挡暴击或优先打击，生命耗尽后不再行动。未截断伤害保留最后一击溢出。':'防守方按普通及暴击防御骰的阻挡规则，选择使承受伤害最低的组合。未计入额外行动或反应。':
      (aos?'伤害汇入伤害池，可以跨模型分配。':'单次伤害超出模型剩余生命时丢弃溢出。')+
      (x.vehicle?'擦伤只列发生概率，不模拟载具损伤表和额外状态。':'')+
      '上方各阶段为条件概率。暴击、重掷和额外伤害减免按所选效果计入最终结果。未截断伤害指不扣除溢出和全灭后的浪费。每 100 分的数值按所填双方总分分别折算，填 0 时不折算。'}</p>
     <p>按公平六面骰枚举概率。仅供比较，不检查武器装备资格、攻击范围或混合编制。</p>
    </details></section>`
   renderCompare(now)
  }
  function refresh(){
   for(const k of ['a','b'])el(`[data-query="${k}"]`).value=''
   picker(A,'a');picker(B,'b');profile()
  }
  if(available.length)el('[name=roster]').onchange=e=>{
   roster=available.find(l=>String(l.i)===e.target.value)
   if(roster&&!roster.units.has(id(A.u)))Object.assign(A,profileOf(book.find(u=>roster.units.has(id(u)))||start,true))
   refresh()
  }
  el('[data-lab=swap]').onclick=()=>{
   const prior=A.u
   roster=null
   if(available.length)el('[name=roster]').value=''
   Object.assign(A,profileOf(B.u,true));Object.assign(B,profileOf(prior,false));refresh()
  }
  el('[data-lab=reset]').onclick=()=>profile()
  el('[data-lab=pin]').onclick=()=>{
   if(!saved||compare.length>=5)return
   compare.push(saved);calculate();el('[data-compare]').scrollIntoView({block:'nearest'})
  }
  f.oninput=calculate
  f.onchange=calculate
  refresh()
 }
 return {mount}
})()
