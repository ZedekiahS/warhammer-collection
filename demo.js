// Original test fixtures. No published profiles or third-party art are bundled.
const isDemo=true
const factions={Common:'军团通用','Iron Warriors':'钢铁勇士','Imperial Fists':'帝国之拳'}
const org={
 groups:['远征通用','军团示例'],
 guides:['先选主力分队。每支指挥小队允许增设一支支援分队。','示例中的两个军团都可以使用通用单位。军团专属单位只能加入对应的分队。'],
 links:['',''],
 tabs:[
  {cn:'先遣队',en:'Forward party',i:0,typ:'主力',slots:{Command:1,Troops:3},primes:{Troops:1}},
  {cn:'观测组',en:'Observation post',i:0,typ:'辅助',slots:{Support:2},primes:{},only:{Support:'观测员'},note:'支援位只收观测员。'},
  {cn:'守备队',en:'Watch detail',i:1,typ:'主力',slots:{Command:1,Troops:2,Support:1},primes:{Command:1}}
 ]
}
const commonRules=[
 {code:'wayfinder',cn:'引路',en:'Wayfinder',cat:'通用特规',summary:'示例效果。每轮可在地图上标记一处补给站。'},
 {code:'fieldnotes',cn:'野外记录',en:'Field notes',cat:'专属能力',summary:'示例效果。回合结束时若占据观测点，记录一条情报。'}
]
const lab=Object.fromEntries(commonRules.map(r=>[r.en,r.cn]))
const traits3={
 'Iron Warriors':[{type:'军团特规',cn:'修筑工事',en:'Field works',summary:'示例效果。部署时可指定一处沙袋掩体。'}],
 'Imperial Fists':[{type:'军团特规',cn:'边境守望',en:'Outpost watch',summary:'示例效果。首轮可以查看一个任务标记。'}]
}
const weapons=[{
 cn:'信号发射器',en:'Signal launcher',group:'远程武器',
 header:['Weapon','R','FP','RS','AP','D','Special Rules','Traits'],
 row:['Signal launcher','12','1','2','-','1','Wayfinder','-']
}]
const armours=[{cn:'观测装备',en:'Field supplies',items:[
 {cn:'测距仪',en:'Rangefinder',cost:'+5',note:''},
 {cn:'备用电源',en:'Power cell',cost:'免费',note:''}
]}]

function squad(cn,en,role,cost,fac='Common'){
 const crew=role==='Troops'
 const composition=crew?'4 队员':'1 队员'
 return {
  cn,en,role,cost,fac,modelCn:['队员'],cnComp:composition,composition,
  models:[['Operator','6','3','3','3','3','1','3','1','7','7','7','7','4+','-']],
  types:['Infantry'],cnType:['步兵'],traits:[],cnTraits:[],pics:[],notes:[],
  effects:[],related:[],rules:[['',[crew?'Wayfinder':'Field notes']]],
  gear:[['',[['Signal launcher','信号发射器',[0]]]]],
  extra:crew?['最多增编 4 × 队员（每个 +6 分）']:[],
  opts:[[['该模型可从「观测装备表」任选 1 项']],[['可选长距天线 +8 分']]],arm:[0]
 }
}
const units3=[
 squad('远灯巡逻队','Beacon Patrol','Troops',40),
 squad('哨站指挥员','Station Commander','Command',55),
 squad('高地观测员','Hill Observer','Support',35),
 squad('铸桥工兵','Bridge Engineers','Troops',52,'Iron Warriors'),
 squad('日冕守望队','Corona Watch','Troops',50,'Imperial Fists')
]
