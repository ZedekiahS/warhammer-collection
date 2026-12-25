// Original test fixtures for the generic reader. No published profiles are bundled.
// `army` (limits, allies) together with buy/opt/fl/fk on units and `m` on detachments switches on lists and collection:
//  buy.t  first copy of each price tier; buy.s [size key, label, models, prices per tier, prices as an ally]; buy.b default gear [flat, per model, names]
//  opt    [{l: line in 换装选项 or t: title, i: [[name, English, points]], m: ['n', max] | ['m', per model] | ['p', models, per block],
//         u:1 no duplicates, r:1 a choice is required, x:1 each item once per list}]
//  transport  {capacity, seats: {passenger key: spaces per model or {size key: total}}, bay?: {max, units, label}}
//             The bay has its own limit. A passenger may occupy both a bay and normal seats.
//  fl     C character, E epic hero, B battleline, D transport, L leader, S support, M must / N cannot be warlord, U one per army, T titanic
//  m      dp points, tag, e enhancements [name, English, points, 1 = upgrade, unit keys, extra units it may lead], bl units made battleline, n note
//  army.sizes  points, dp, enhancements, copies per datasheet (doubled for battleline and transports), solo = dp allowed for a single detachment
//  army.in     units of the same faction with keyword k: d needs / no forbids a detachment, c points cap per size, own = listed with the army
//  army.out    allies from faction s for a group or a list of factions: c caps, r retinue/character/requisitioned per size,
//              k:1 one titanic or three small knights, one:1 a single unit, bal:1 battleline balance; nw no warlord, ne no enhancements
//  army.chapters, ban, lend  sub-factions that cannot be mixed, units they exclude, and a detachment that borrows from one of them
const G={id:'demo',title:'演示战棋',edition:'虚构示例',updated:'2026-12-24',legWord:'旧版',detWord:'分队',note:'以下均为虚构数据，只用于测试页面。\n• 不含任何已出版的规则',source:[['项目源码','https://github.com/ZedekiahS/warhammer-collection']],
 army:{sizes:[{k:'s',n:'小战',pts:200,dp:1,enh:1,cap:1,solo:2},{k:'l',n:'大战',pts:400,dp:2,enh:2,cap:2}],group:{lamp:'岸',tide:'岸'},in:[],out:[{s:'tide',to:'岸',n:'潮汐援军',c:[50,100,150],nw:1,ne:1}]},
 fac:[{id:'lamp',n:'远灯会',en:'Lamp Keepers',sec:[{h:'派系规则',items:[['守夜','Night watch','每轮可点亮一处信标。']]}],dets:[
  {n:'巡灯队',en:'Lamp patrol',tag:'1 点',m:{dp:1,tag:'灯',e:[['长明','Everburning',15,0,['a1']],['备用灯油','Spare oil',5,1,['a1','a2']]]},sec:[{h:'强化',items:[['长明','Everburning','提灯人的照明距离翻倍。','15 分'],['备用灯油','Spare oil','每场一次，重新点亮一处信标。','5 分']]},{h:'战略',items:[['换灯','Swap lamps','时机：任意回合\n• 移动一处信标','1 CP']]}]},
  {n:'守塔队',en:'Tower guard',tag:'2 点',m:{dp:2,tag:'灯',bl:['a3']},sec:[{h:'分队规则',items:[['守塔','Hold the tower','靠近信标的单位更难撤退。','']]}]}]},{id:'tide',n:'潮汐盟',en:'Tide League'}],
 units:[{k:'a1',f:'lamp',n:'提灯人',en:'Lamplighter',r:'角色',o:0,leg:0,fl:'CL',fk:[],buy:{t:[1],s:[['1','1 个模型',1,[40]]]},pts:[['1 个模型','40']],stats:[{c:['M','T'],r:[['提灯人','6"','3']]}],wp:[{h:'远程武器',c:['射程','攻击','特性'],r:[['信号枪','Signal gun','12"','1','照明']]}],sec:[{h:'能力',items:[['引路','Wayfinder','指定一处目标点。\n• 每轮一次','每轮一次']]}],li:[{h:'单位组成',l:['1 名提灯人']}],kw:['步兵'],lead:['a2']},
  {k:'a2',f:'lamp',n:'巡灯小队',en:'Lamp Squad',r:'战线',o:1,leg:0,fl:'B',fk:[],buy:{t:[1,3],s:[['5','5 个模型',5,[60,70]],['10','10 个模型',10,[110,120]]],b:[0,1,'防风罩']},
   opt:[{l:0,i:[['强光灯','1 flood lamp',5],['雾号','1 fog horn']],m:['p',5,1]},{l:1,i:[['轻便灯','1 light lamp',-1]],m:['m',1]}],
   pts:[['第 1 至 2 支 · 5 个模型','60'],['第 1 至 2 支 · 10 个模型','110'],['第 3 支起 · 5 个模型','70'],['第 3 支起 · 10 个模型','120']],stats:[{c:['M','T'],r:[['队员','6"','3']]}],wp:[{h:'远程武器',c:['射程','攻击','特性'],r:[['信号枪','Signal gun','12"','2','照明']]}],sec:[],li:[{h:'换装选项',plain:1,l:['• 每 5 个模型中，1 个可将信号枪换为以下任一：\n• 1 盏强光灯\n• 1 个雾号','• 任意数量的模型可将防风罩换为 1 盏轻便灯。']}],kw:['步兵','战线']},
  {k:'a3',f:'lamp',n:'灯塔车',en:'Beacon Wagon',r:'载具',o:2,leg:0,fl:'',fk:[],buy:{t:[1],s:[['1','1 个模型',1,[90]]]},pts:[['1 个模型','90']],sec:[],li:[],kw:['载具']},
  {k:'b1',f:'tide',n:'领航员',en:'Pilot',r:'角色',o:0,leg:0,fl:'CS',fk:[],buy:{t:[1],s:[['1','1 个模型',1,[30],[45]]]},pts:[['1 个模型','30'],['援军 · 1 个模型','45']],sec:[],li:[],kw:['步兵'],lead:['a2']}],
 rules:[{c:'通用规则',n:'照明',en:'Illuminate',t:'命中后目标点亮至回合结束。'}]}
if(!location.search)G.units.find(u=>u.k==='a3').transport={capacity:7,seats:{a1:2,a2:1,b1:1}}
// demo.html?regiment shows them as a game whose heroes lead regiments: `army` has `regs`. See regiment.js.
if(location.search==='?regiment'){
 Object.assign(G,{id:'demo-regiment',title:'演示军团',detWord:'主题军队',army:{regs:2,aux:10,sizes:[{k:'l',n:'大战',pts:400}],
  sets:[['a3'],['a2'],['a1'],['b1'],['a1','a2','a3','b1'],['a2','a3']],lores:[['海雾','Sea mist',10,'包含：浓雾']],
  ror:[{k:'Harbour watch',n:'港口守望',f:['lamp'],p:60,u:[['b1',1,'领航员']],url:''}],single:[['由提灯人率领时才能带 2 支巡灯小队',1,2]],tac:{t:'潮汐卡',n:1,c:'潮汐卡',k:['Ebb','Flood']}}})
 G.rules.push(...[['退潮','Ebb'],['涨潮','Flood']].map(([n,en])=>({c:'潮汐卡',n,en,t:n+'的说明。'})))
 const [a1,a2,a3,b1]=G.units
 for(const u of G.units)Object.assign(u,{opt:undefined,lead:undefined,pts:u.pts.slice(0,1)})
 Object.assign(a1,{r:'英雄',fl:'C',ro:[[1,0,'0-1 辆灯塔车'],[0,1,'任意巡灯小队']]})
 Object.assign(a2,{r:'步兵',fl:'',buy:{t:[1],s:[['1','5 个模型',5,[60]],['2','10 个模型（增编）',10,[120]]]}})
 Object.assign(a3,{r:'战车'});Object.assign(b1,{r:'英雄',fl:'CUM',ro:[[-1,1,'巡灯小队（必选）']]})
 G.units.push({k:'a4',f:'lamp',n:'灯塔',en:'Lighthouse',r:'地形',o:9,leg:0,fl:'T',fk:[],buy:{t:[1],s:[['1','1 个模型',1,[20]]]},pts:[['1 个模型','20']],sec:[],li:[],kw:['地形']},
  {k:'a5',f:'lamp',n:'灯影',en:'Lamp shade',r:'显化',o:10,leg:0,fl:'',fk:[],buy:{t:[1],s:[['1','1 个模型',1,[0]]],own:1},pts:[],sec:[],li:[],kw:['显化']})
 G.fac[0].host=[{k:'',n:'常规军队',no:'',ch:[{t:'战斗阵型',q:'F',i:[['一字阵','Line',10,'rules/0-0'],['环形阵','Ring',0,'rules/0-0']]},{t:'显化学派',q:'M',i:[]}],
   e:[{t:'特质',h:'灯塔特质',k:'Traits/Lamp',a:0,n:1,u:2,i:[['长明','Everburning',15,'det/0/0-0'],['备用灯油','Spare oil',5,'det/0/0-1']]}]},
  {k:'Lamp patrol',n:'巡灯队',d:0,no:'RTM',u:4,ch:[],e:[],must:[3],gen:3,per:[[0,1,1,'每支巡灯小队可带 1 辆灯塔车']]}]
}
// demo.html?ranks shows them as a rank-and-file game: `army` has `cats`, units have a price per model and a `kit`. See ranks.js.
if(location.search==='?ranks'){
 Object.assign(G,{id:'demo-ranks',title:'演示战列',detWord:'主题军表',army:{cats:['角色','核心','特殊','稀有','佣兵','盟军'],size:'l',sizes:[{k:'s',n:'小战',pts:200},{k:'l',n:'大战',pts:400}],
  modes:[{k:'open',n:'常规赛',en:'Open'},{k:'small',n:'小型赛',en:'Small',pts:[100,200],one:[50,60,50,50,50],named:1,few:1,once:1}],
  types:{lamp:['灯具',0],flag:['旗帜',0],mark:['刻纹',1]},sets:[['a3'],['b1'],['b2']],
  pool:{all:[['长明灯','Ever lamp','lamp',20,{o:1}],['灯油','Lamp oil','lamp',5,{s:1,z:3}],['守夜旗','Night banner','flag',15,{o:1}],['潮纹','Tide mark','mark',10,{}],['岸纹','Shore mark','mark',5,{}]]}}})
 const [a1,a2,a3,b1]=G.units,lead=[{n:'主将',k:'General',x:'x'},{n:'军旗手',k:'Battle Standard Bearer',p:10,x:'x',mg:{t:['flag']}}]
 for(const u of G.units)Object.assign(u,{opt:undefined,lead:undefined,pts:[]})
 Object.assign(a1,{fl:'C',buy:{p:40,a:1,z:1,ld:8},kit:[{q:'c',t:'指挥',i:lead},
  {q:'o',t:'可选项',i:[{n:'学徒',k:'Apprentice',on:1,fx:1,sub:[{n:'初级学徒',k:'Junior',on:1,x:'x'},{n:'高级学徒',k:'Senior',p:10,x:'x'}]}]},
  {q:'m',t:'坐骑',i:[{n:'步行',k:'On foot',on:1,x:'_'},{n:'小艇',k:'Skiff',p:15,x:'_',sub:[{n:'船灯',k:'Bow lamp',p:5}]}]},
  {q:'i',t:'魔法物品',i:[{n:'随身灯具',k:'Lamps',fx:1,on:1,mg:{t:['lamp'],max:25}},{n:'刻纹',k:'Marks',fx:1,on:1,mg:{t:['mark'],per:2}}]}]})
 Object.assign(a2,{r:'核心',fl:'R',buy:{p:6,a:5,z:20,ld:6},kit:[{q:'c',t:'指挥组',i:[{n:'队长',k:'Sergeant',p:5},{n:'旗手',k:'Standard bearer',p:5,mg:{t:['flag'],max:15}}]},
  {q:'e',t:'武器',i:[{n:'灯杆',k:'Lamp poles',on:1,x:'_',m:1},{n:'长杆',k:'Long poles',p:1,m:1,x:'_'}]},
  {q:'o',t:'可选项',i:[{n:'防风罩',k:'Wind shields',p:1,m:1},{n:'训练有素',k:'Drilled',p:.5,m:1,cap:[1,400]}]}]})
 Object.assign(a3,{r:'特殊',buy:{p:90,a:1,z:1}});Object.assign(b1,{fl:'C',buy:{p:30,a:1,z:1,ld:9},kit:[{q:'c',t:'指挥',i:lead}]})
 G.units.push({k:'a4',f:'lamp',n:'守灯人',en:'Wardens',r:'核心',o:1,leg:0,fl:'',fk:[],buy:{p:5,a:5,z:0,dc:[]},pts:[],sec:[],li:[],kw:['步兵']},
  {k:'b2',f:'tide',n:'水手',en:'Sailors',r:'核心',o:1,leg:0,fl:'',fk:[],buy:{p:4,a:5,z:0},pts:[],sec:[],li:[],kw:['步兵']},
  {k:'b3',f:'tide',n:'大副',en:'First mate',r:'角色',o:0,leg:0,fl:'C',fk:[],buy:{p:10,a:1,z:1,ld:7},kit:[{q:'c',t:'指挥',i:lead}],pts:[],sec:[],li:[],kw:['步兵']})
 const pc=[[50,0],[0,25],[50,0],[25,0],[25,0],[25,0]],[lamp,tide]=G.fac;lamp.pool=tide.pool=['all']
 lamp.host=[{k:'',c:'lamp',n:'常规军表',d:-1,pc,u:{a1:0,a2:1,a4:1,a3:2},no:{a3:['每 400 分 0-1 辆']},me:1,al:['tide|'],r:[{q:2,u:0,hi:1,per:400}]},
  {k:'patrol',c:'patrol',n:'巡灯队',d:0,pc:[...pc.slice(0,4),0,0],u:{a1:0,a2:1,a4:2},no:{},r:[]}]
 tide.host=[{k:'',c:'tide',n:'常规军表',d:-1,pc,u:{b1:0,b2:1,b3:0},no:{},r:[{q:1,u:2,w:1,wq:'*',gen:1}]}]
}
// demo.html?squad shows the same units as a skirmish game: without `sizes`, lists fill the slots of faction.team. See squad.js.
if(location.search==='?squad'){
 Object.assign(G,{id:'demo-squad',title:'演示小队',facWord:'队伍',army:{kit:{max:2,uni:'通用装备',own:'派系装备',ploys:['战略计策']}}})
 for(const u of G.units)Object.assign(u,{r:u.fl.includes('C')?'队长':'特工',pts:[],opt:undefined,buy:{t:[1],s:[['','固定装备',1,[0]]]}})
 G.units[1].buy.s=[['horn','雾号',1,[0]],['lamp','强光灯',1,[0]]]
 G.units[2].opt=[{t:'灯色',i:[['红灯','Red'],['绿灯','Green']],m:['n',1],r:1,x:1}]
 G.rules.push(...[['绳梯','Ladder'],['沙袋','Sandbags'],['提灯','Lantern']].map(([n,en])=>({c:'通用装备',n,en,t:n+'的说明。'})))
 G.fac[0].sec.push({h:'派系装备',items:[['备用灯芯','Spare wick','重新点亮一盏灯。','']]},{h:'战略计策',items:[['守望','Long watch','本回合更警觉。','']]})
 const crew=[2,'特工',[['a2',['horn'],1,1],['a2',['lamp'],0,1]]],lamps={t:'强光灯最多 1 盏',n:1,s:[['a2','lamp',1]]}
 G.fac[0].team={ploy:[1,1],n:['出发前选定一处信标。'],v:[['','只用本队',[[1,'队长',[['a1',0,0,1]]],crew,[1,'特工',[['a2',0,0,1],['a3',0,1,.5]]]],[lamps]],
  ['ally','借调领航员',[[1,'队长',[['a1',0,0,1]]],crew,[1,'借调',[['b1',0,1,1]]]],[lamps,{t:'带领航员时必须同时带巡灯小队',if:['b1'],need:['a2']}]]]}
 G.fac[1].team={pick:{t:['晨间航线','夜间航线'],i:[['近岸','Inshore','沿岸航行。'],['外海','Offshore','驶向外海。']]},v:[['','',[[1,'队长',[['b1',0,0,1]]]],[]]]}
}
