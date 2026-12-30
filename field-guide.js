// The reader knows which models the list contains. Save a compact, portable
// manifest with the list text so planning and play never need to parse that text.
const fieldGuide=(()=>{
 const sequence={
  '40k':{setup:'部署',round:'战斗轮开始',command:'指挥阶段',move:'移动阶段',shoot:'射击阶段',charge:'冲锋阶段',fight:'近战阶段',end:'回合结束',close:'战斗轮结束'},
  hh:{setup:'部署',round:'战斗轮开始',start:'开始阶段',move:'移动阶段',shoot:'射击阶段',assault:'突击阶段',end:'结束阶段',close:'战斗轮结束'},
  aos:{setup:'部署',round:'战斗轮开始',start:'回合开始',hero:'英雄阶段',move:'移动阶段',shoot:'射击阶段',charge:'冲锋阶段',fight:'战斗阶段',end:'回合结束',close:'战斗轮结束'},
  kt:{setup:'部署',round:'转折点开始',strategy:'战略阶段',fire:'交火阶段',close:'转折点结束'},
  tow:{setup:'部署',round:'游戏回合开始',strategy:'战略阶段',move:'移动阶段',shoot:'射击阶段',fight:'近战阶段',end:'玩家回合结束',close:'游戏回合结束'}
 }
 const phases=game=>sequence[game]||sequence['40k']
 const clean=(s,n=240)=>String(s||'').replace(/\s+/g,' ').trim().slice(0,n)
 const life=a=>{
  const values=new Set(a.map(x=>Number(x)))
  return values.size===1&&Number.isInteger(+a[0])&&+a[0]>0&&+a[0]<1000?+a[0]:0
 }
 // Prefer an explicit timing tag (especially AoS), then the activation clause.
 // Do not mistake "until the next ... phase" for permission to use a rule.
 function timing(game,tag,body,section){
  const labels=phases(game)
  const head=body.match(/(?:时机|时点|何时|WHEN)[：:]\s*([^\n。]{1,100})/i)?.[1]
  const line=head||(/阶段|回合(?:开始|结束)|(?:战斗轮|转折点)(?:开始|结束)/.test(tag)?tag:body.split(/[。；\n]/)[0].slice(0,110))
  const t=line.replace(/(?:直到|持续至|直至|延续到|直到下|至下)[^，,；。]*/g,'')
  const found=new Set(Object.keys(labels).filter(k=>t.includes(labels[k])))
  const use=p=>{if(labels[p])found.add(p)}
  if(/(?:战斗|游戏)轮开始|(?:每个|本)转折点开始/.test(t))use('round')
  if(/(?:战斗|游戏)轮结束|转折点结束/.test(t))use('close')
  if(/回合开始|回合之初/.test(t)&&!found.size)use('start')
  if(/回合结束|回合末/.test(t)&&!found.size)use('end')
  if(game==='kt'){
   if(/战略计策|战略行动/.test(section)||/战略计策步骤|战略谋划步骤/.test(t))use('strategy')
   if(/交火计策|专属动作/.test(section)||/激活(?:此|该|本)特工|(?:此|该|本)特工激活|执行射击动作/.test(t))use('fire')
  }
  if(game==='tow'){
   if(/指挥子阶段|重整子阶段|集结子阶段|回合开始子阶段|策略阶段/.test(t))use('strategy')
   if(/宣告冲锋|冲锋反应|移动子阶段|冲锋子阶段/.test(t))use('move')
   if(/战斗子阶段|近战子阶段|交战子阶段/.test(t))use('fight')
  }
  if(game==='hh'){
   if(/战斗子阶段|冲锋子阶段|搏斗子阶段/.test(t))use('assault')
   if(/士气子阶段/.test(t))use('end')
  }
  if(/被选(?:中|为|择).{0,8}射击|被选(?:中|择)进行远程攻击/.test(t))use('shoot')
  if(/被选(?:中|择).{0,8}近战/.test(t))use('fight')
  if(/(?:任一|任意)(?:阶段|回合)/.test(t)&&!found.size)useAny()
  function useAny(){found.add('any')}
  const once=/(?:每场|整场|每局|整局|每次战斗)(?:战斗|对战|游戏)?(?:每单位|每军|全军|中|内|仅|限|可|只能|可以|使用|有|发动|施放|，|\s){0,8}一(?:次|回)|once per battle(?! round)/i.test(tag+' '+body.slice(0,90))
  if(!found.size&&once)useAny()
  if(!found.size)return
  // "在你的射击阶段，选择敌方单位" specifies the active player's phase.
  // The target, and phrases such as "若你的军队", say nothing about timing.
  const who=[...t.matchAll(/(对手|敌方|你|己方|我方)的?(?:下一个|下个)?(?:[\u4e00-\u9fff]{0,4}阶段|回合(?:开始|结束)?)/g)].map(m=>m[1])
  const side=!who.length?0:who.every(x=>/对手|敌方/.test(x))?2:who.every(x=>/你|己方|我方/.test(x))?1:0
  return {p:[...found],side,once}
 }
 function make(game){
  const units=[],rules=[],known=new Map()
  function rule(title,text,tag='',section='',i=-1){
   if(!title||!text||typeof text!=='string'||title==='说明')return
   const time=timing(game,tag,text,section)
   if(!time)return
   const name=clean(title,110),body=clean([tag,text].filter(Boolean).join(' · '),260)
   const key=JSON.stringify([name,body,time.p,time.side,i<0])
   let item=known.get(key)
   if(!item){
    item={...time,name,body,source:clean(section,70),members:[]}
    known.set(key,item);rules.push(item)
   }
   if(i>=0&&!item.members.includes(i))item.members.push(i)
  }
  function sections(list,i,allow=()=>true){
   for(const s of list||[])if(allow(s))for(const [n,en,t,tag] of s.items||[])rule(n||en,t,tag,s.h,i)
  }
  return {units,rules,rule,sections,result:()=>({units,rules})}
 }
 const valid=f=>!!f&&Array.isArray(f.units)&&Array.isArray(f.rules)&&
  f.units.every(u=>u&&typeof u.k==='string'&&typeof u.n==='string'&&Number.isSafeInteger(u.q)&&u.q>0&&
   Number.isSafeInteger(u.hp)&&u.hp>=0&&u.hp<=999&&typeof u.gear==='string'&&
   (u.baseSize===undefined||typeof u.baseSize==='string')&&(u.id===undefined||Number.isSafeInteger(u.id))&&(u.weapon===undefined||typeof u.weapon==='string')&&
   (u.relation===undefined||typeof u.relation==='string'))&&
  f.rules.every(t=>t&&typeof t.name==='string'&&typeof t.body==='string'&&typeof t.source==='string'&&
   Array.isArray(t.p)&&t.p.length&&t.p.every(x=>typeof x==='string')&&[0,1,2].includes(t.side)&&typeof t.once==='boolean'&&
   Array.isArray(t.members)&&t.members.every(i=>Number.isInteger(i)&&i>=0&&i<f.units.length))
 return {make,valid,clean,life,phases}
})()
