// Original short reading notes. The linked articles supply the setting, not the player prompts.
const chronicleWorlds=(()=>{
 const sources={
  '40k':[
   'https://warhammer40000.com/the-setting/',
   'https://www.warhammer-community.com/en-gb/articles/FgwXqRIK/warhammer-day-35-years-of-only-war/'
  ],
  'hh':[
   'https://www.warhammer-community.com/en-gb/articles/5b3wkzet/the-horus-heresy-the-tragic-tale-of-the-dropsite-massacre/',
   'https://www.warhammer-community.com/en-gb/articles/LgFEvwM2/the-horus-heresy-how-one-act-of-betrayal-shattered-three-legions-in-just-three-hours/'
  ],
  'kt':[
   'https://www.warhammer-community.com/en-gb/articles/l4Td1ZJ2/kill-team-hivestorm-lore-what-is-it-like-to-live-under-a-cannon-the-size-of-a-mountain/',
   'https://www.warhammer-community.com/en-gb/articles/K5O2aeXX/the-warhammer-preview-show-operation-hivestorm-descend-from-the-skies-into-the-next-great-leap-for-kill-team/'
  ],
  'aos':[
   'https://www.warhammer-community.com/en-gb/articles/fqn1aa5l/warhammer-age-of-sigmar-what-exactly-are-the-mortal-realms-and-who-lives-in-them/',
   'https://www.warhammer-community.com/en-gb/videos/9j2NYxSc/the-lore-of-the-mortal-realms-warhammer-age-of-sigmar/'
  ],
  'tow':[
   'https://www.warhammer-community.com/en-gb/articles/1iAtL8DL/old-world-almanack-discover-bretonnia-a-land-of-chivalry-and-honour/',
   'https://www.warhammer-community.com/en-gb/articles/FqUEcNcs/old-world-almanack-designer-round-table-on-how-the-new-old-lore-was-written/'
  ]
 }
 const chapters={
  hh:[
   ['黑暗纪年','伊斯特凡三号的清洗','Isstvan III · Horus','荷鲁斯把仍效忠帝皇的部队派到地表。他们和叛军穿着相同的军团配色，头顶却落下了自己舰队发射的毁灭性弹药。辨认幸存者的忠诚，成了比辨认肩甲更难的事。','为一名幸存者写下他如何辨认友军。',0],
   ['人物','从死亡守卫带出的警讯','Nathaniel Garro','死亡守卫连长加罗把背叛的消息带回帝国。泰拉必须在援军出发前判断这份报告的真伪。远征舰队里并非所有人都知道，叛变已经蔓延到多少个军团。','以一名接到警讯的军官为视角，记下他接到的第一道命令。',0],
   ['战场','伊斯特凡五号的着陆场','Isstvan V · Dropsite Massacre','钢铁之手、火蜥蜴和暗鸦守卫率先投入进攻。等到期盼的第二波援军抵达，第一波残部却陷入两面夹击。战后，许多幸存者只能与其他军团的散兵并肩作战。','让两支残部共用一个撤离点，分别记录他们带回的军旗。',1]
  ],
  '40k':[
   ['时代','第四十一个千年的帝国','Imperium · 41st Millennium','人类帝国横跨无数星系，信仰和恐惧同样深植于它的制度。异形的入侵和人类内部的叛乱同时发生。对一支前线部队来说，收到的命令可能远比他们掌握的战况陈旧。','写下你的部队最后一次联系上级时得到的命令。',0],
   ['事件','卡迪亚陷落与大裂隙','Cadia · Great Rift','阿巴顿的进攻摧毁了卡迪亚。横贯银河的大裂隙把帝国割裂，原本相邻的星区也可能失去联系。失联的守军不得不在兵力、物资和消息都不足的情况下自行决断。','挑选一个失去补给的哨站，确定它必须守住的东西。',1],
   ['战役','不屈远征','Roboute Guilliman · Indomitus Crusade','复归的罗伯特·基里曼发起远征，试图重新接通被裂隙隔绝的帝国疆域。随舰队而来的原铸星际战士和基因种子也为诸多遭受重创的战团带来补充。','记录援军与原守军第一次并肩作战时出现的分歧。',1]
  ],
  kt:[
   ['战区','沃尔库斯的兵工线','Volkus · Chalnath','沃尔库斯是查尔纳斯区域的重要制造中心。军需品和民用品从同一颗星球运往许多地方，工业区因此成为守军必须保护、入侵者希望瘫痪的目标。','给一处不起眼的仓库指定一种能改变战局的货物。',0],
   ['地点','环绕巨炮的巢都','Hive Fissilicus · Massif Ballistus','巢都围绕一座行星防御巨炮的底部修建。为巨炮装填、维护和开火是城市运转的核心。一个小组只要控制升降机或传令站，就可能影响整座防御系统。','给特工分配潜入路线，记下撤离时必须带走的情报。',0],
   ['交锋','从空中抵达的特工','Hivestorm · Tempestus Aquilons · Vespid Stingwings','在巨炮周围的争夺中，帝国的风暴兵空降小队和钛帝国的胡蜂族战士都能从空中接近目标。一方依靠空降装备，另一方依靠双翼。屋顶和断墙之间也成了战场。','让双方各自选一个登陆点，记录最先被发现的特工。',1]
  ],
  aos:[
   ['宇宙','八大凡世领域','Mortal Realms · Realmspheres','八种不同的魔法能量与宇宙尘埃结合，形成八个各有特性的领域。每个领域都处在自己的天穹之中。越靠近边缘，主导这里的魔法往往越强烈，日常生活也越难维持。','选一种主导魔法，写出它如何改变军队的营地和装备。',0],
   ['通道','界门争夺战','Realmgates · Realmgate Wars','界门把相隔遥远的地区和领域连接起来。西格玛的军队借着对界门的争夺重返许多沦陷地。一道门户的易手，足以改变一条商路乃至整座城的命运。','决定界门两端分别是什么地貌，哪一端先传来了求救声。',0],
   ['据点','西格玛之城','Cities of Sigmar · Greywater Fastness · Excelsis','界门战争过后，秩序势力在重新夺回的土地上建立据点。灰水要塞和卓越城是其中的例子。高墙能够提供庇护，但城外的道路和新的聚居地依然需要护卫。','为你的守军选择一条离城路线和一个护送对象。',0]
  ],
  tow:[
   ['王国','巴托尼亚的十二场战斗','Bretonnia · Gilles le Breton','在精灵离开这片土地后，巴托尼人的部族利用旧城遗址定居。开国君王吉勒与他的伙伴们经历十二场大战，对抗兽人、野兽人等威胁，把分散的领地聚合起来。','为一面家族盾徽设定来历，记下祖先曾守卫的土地。',0],
   ['信仰','湖中女士与圣杯','Lady of the Lake · Grail Knights','吉勒与湖中女士相遇并从圣杯中饮下圣水，成为最初的圣杯骑士。后世骑士把寻杯视作崇高的追求，骑士准则也在王国的世代传承中成形。','让一位骑士在完成誓言与拯救同伴之间作出选择。',0],
   ['对手','古墓王的未竟征服','Settra · Tomb Kings of Khemri','塞特拉在生前便不愿接受自己会在征服世界前死去。死亡也没能终止这份野心。即便古墓王与混沌为敌，旧世界的人们仍有理由畏惧这些复苏的军队。','指定一座被不同势力宣称拥有的古墓，分别写下双方的理由。',1]
  ]
 }
 return Object.entries(chapters).flatMap(([game,entries])=>entries.map(([kind,name,en,story,prompt,src],i)=>
  ({id:game+'-'+i,game,kind,name,en,story,prompt,url:sources[game][src]})))
})()
