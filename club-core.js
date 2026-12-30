// The public card format is deliberately separate from a full .whpack. Only
// the displayed fields, plus opaque IDs needed to route replies, can leave here.
const clubCards=(()=>{
 const a=chronicleData,app='warhammer.club.card.v1'
 const kinds={friend:'好友名片',invite:'约战邀请',rsvp:'约战回执',check:'对战确认单',post:'分享卡片'}
 const end=m=>new Date(Date.parse(m.start)+m.minutes*60000)
 const fmt=date=>new Intl.DateTimeFormat('zh-CN',{month:'numeric',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZoneName:'short'}).format(date)
 const period=m=>fmt(new Date(m.start))+' 至 '+end(m).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})+(new Date(m.start).toDateString()===end(m).toDateString()?'':'（次日）')
 const escapeICS=s=>s.replaceAll('\\','\\\\').replace(/([,;])/g,'\\$1').replace(/\r\n|\r|\n/g,'\\n')
 function calendar(m){
  const stamp=d=>new Date(d).toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z')
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Warhammer Archive//Game Night//ZH','CALSCALE:GREGORIAN',
   'BEGIN:VEVENT','UID:'+m.id+'@warhammer-archive.local','SEQUENCE:'+m.rev,'DTSTAMP:'+stamp(new Date()),
   'DTSTART:'+stamp(m.start),'DTEND:'+stamp(end(m)),'SUMMARY:'+escapeICS(m.name),'LOCATION:'+escapeICS(m.place),
   'DESCRIPTION:'+escapeICS([kitGame(m.game).n,m.edition?'第 '+m.edition+' 版':'',m.format,m.rules].filter(Boolean).join('\n')),
   'STATUS:'+({pending:'TENTATIVE',yes:'CONFIRMED',cancel:'CANCELLED',no:'CANCELLED'}[m.status]),'END:VEVENT','END:VCALENDAR']
  const enc=new TextEncoder()
  return lines.map(line=>{
   let out='',n=0
   for(const c of line){
    const size=enc.encode(c).length
    if(n+size>75){out+='\r\n ';n=1}
    out+=c;n+=size
   }
   return out
  }).join('\r\n')+'\r\n'
 }
 function valid(v){
  if(!v||v.app!==app||!a.id(v.id)||!a.time(v.sent)||!a.id(v.from?.id)||!a.name(v.from.name,80)||!v.item)return false
  const x=v.item
  const target=a.id(x.id)&&Number.isSafeInteger(x.rev)&&x.rev>=1&&x.rev<=999999
  if(v.kind==='check')return matchCheck.validItem(x)
  if(v.kind==='friend')return a.str(x.contact,200)&&a.gameList(x.games)
  if(v.kind==='invite')return target&&a.name(x.name)&&a.appointment(x)&&typeof x.cancel==='boolean'
  if(v.kind==='rsvp')return target&&a.id(x.host)&&['yes','no'].includes(x.status)&&a.str(x.reply,500)
  if(v.kind==='post')return a.game(x.game)&&a.str(x.kind)&&Object.hasOwn(a.publicTypes,x.kind)&&a.name(x.name)&&a.str(x.body,30000)&&
   (x.kind==='reply'?a.id(x.parent):x.parent==='')&&(x.image===null||a.str(x.image,5000000)&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(x.image))
  return false
 }
 function publicFields(kind,v){
  const pick=keys=>Object.fromEntries(keys.map(k=>[k,v[k]]))
  if(kind==='check')return matchCheck.publicItem(v)
  if(kind==='friend')return pick(['contact','games'])
  if(kind==='invite')return {...pick(['id','name','game','edition','rev','start','minutes','place','format','rules']),cancel:v.cancel??(v.status==='cancel')}
  if(kind==='rsvp')return pick(['id','host','rev','status','reply'])
  if(kind==='post')return pick(['kind','name','game','body','image','parent'])
  throw Error('无法识别的卡片。')
 }
 function pack(kind,person,item,key=supplyPlan.id(),sent=new Date().toISOString()){
  const card={app,kind,id:key,sent,from:{id:person.id,name:person.name},item:publicFields(kind,item)}
  if(!valid(card))throw Error('卡片未生成，请检查昵称、游戏、日期或正文长度。')
  return card
 }
 const blob=card=>new Blob([JSON.stringify(card)],{type:'application/json'})
 const encode=blob=>new Promise((ok,no)=>{
  const r=new FileReader()
  r.onload=()=>ok(r.result);r.onerror=()=>no(r.error);r.readAsDataURL(blob)
 })
 async function resize(blob){
  if(!blob||blob.size>32*1024*1024)throw Error('未找到可用的照片。')
  const img=await createImageBitmap(blob)
  try{
   const canvas=document.createElement('canvas'),scale=Math.min(1,1600/Math.max(img.width,img.height))
   canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale))
   const ctx=canvas.getContext('2d')
   ctx.fillStyle='#181716';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height)
   return await new Promise((ok,no)=>canvas.toBlob(data=>data?ok(data):no(Error('生成分享照片失败。')),'image/jpeg',.87))
  }finally{img.close()}
 }
 async function unpack(file){
  if(!file.size||file.size>6*1024*1024)throw Error('分享文件为空或超过 6 MB，请选择单张分享卡。')
  let card
  try{card=JSON.parse(await file.text())}catch{throw Error('无法识别这张分享卡，请选择 .whpost 文件。')}
  if(!valid(card))throw Error('分享卡格式不符。完整备份请到「档案备份」打开。')
  const value=pack(card.kind,card.from,card.item,card.id,card.sent)
  let image
  if(card.kind==='post'&&value.item.image){
   const data=atob(value.item.image.split(',')[1])
   const bytes=Uint8Array.from(data,c=>c.charCodeAt(0))
   if(bytes[0]!==255||bytes[1]!==216)throw Error('分享照片格式不正确。')
   image=await resize(new Blob([bytes],{type:'image/jpeg'}))
   value.item.image=await encode(image)
  }
  return {value,image}
 }
 function content(card){
  const v=card.item,who=card.from.name
  if(card.kind==='check')return who+'　'+kinds.check+'\n'+matchCheck.describe(v)
  const label=v.game?kitGame(v.game).n+(v.edition?' · 第 '+v.edition+' 版':''):''
  return [who+'　'+kinds[card.kind],...(card.kind==='friend'?[v.games.map(g=>kitGame(g).n).join('、'),v.contact]:
   card.kind==='invite'?[v.cancel?'约战已取消':'约战 · 第 '+v.rev+' 版邀请',v.name,label,period(v),v.place,v.format,v.rules]:
   card.kind==='rsvp'?[v.status==='yes'?'确认赴约':'这场无法参加',v.reply]:[v.name,label+'　'+a.publicTypes[v.kind],v.body])].filter(Boolean).join('\n')
 }
 // Incoming cards never replace a confirmed invitation with an older revision.
 // Player identities are self-declared. The recipient reviews every change.
 function inspect(d,card){
  const v=card.item,from=card.from
  if(from.id===d.profile?.id)throw Error('这是自己的卡片。')
  const friend=d.friends.find(x=>x.by===from.id)
  const meet=d.meets.find(x=>x.id===v.id)
  if(card.kind==='post'){
   if(d.posts.some(p=>p.id===card.id))throw Error('这条分享已收录。')
   if(v.parent&&!d.posts.some(p=>p.id===v.parent&&!p.parent&&p.game===v.game))throw Error('请先导入这条评论对应的原分享。')
  }
  if(card.kind==='invite'){
   if(meet&&meet.host!==from.id)throw Error('邀请编号与另一位发起人冲突。')
   if(meet&&meet.rev>=v.rev)throw Error('这份邀请已收到或有更新版本。')
   if(!meet&&v.cancel)throw Error('本机没有对应的约战。')
  }
  if(card.kind==='rsvp'){
   if(!meet||meet.host||d.profile?.id!==v.host)throw Error('此回执不属于本机发出的邀请。')
   if(meet.rev!==v.rev||meet.status==='cancel')throw Error('约战已改期或取消，请以最新邀请为准。')
   const saved=d.friends.find(f=>f.id===meet.friend)
   if(saved?.by&&saved.by!==from.id||meet.replyBy&&meet.replyBy!==from.id)throw Error('回执来自另一位玩家。请核对好友。')
   if(meet.replyAt&&meet.replyAt>=card.sent)throw Error('这份回执已收到或有更新答复。')
   if(meet.status===v.status&&meet.reply===v.reply&&meet.rival===from.name)throw Error('已记录这份回执。')
  }
  return {friend,meet}
 }
 function receive(d,card,image){
  const {friend,meet}=inspect(d,card),x=card.item,by=card.from.id,name=card.from.name
  if(card.kind==='friend'){
   const f=friend||{id:supplyPlan.id(),note:'',area:'',by}
   Object.assign(f,{name,contact:x.contact,games:x.games})
   if(!friend)d.friends.unshift(f)
  }
  if(card.kind==='invite'){
   const m=meet||{note:'',team:'',campaign:'',friend:friend?.id||''}
   const {cancel,...publicData}=x
   if(meet&&!a.same(m,x)){m.team='';m.campaign=''}
   Object.assign(m,publicData,{host:by,rival:name,status:cancel?'cancel':'pending',reply:''})
   if(!meet)d.meets.unshift(m)
  }
  if(card.kind==='rsvp'){
   Object.assign(meet,{status:x.status,reply:x.reply,replyAt:card.sent,replyBy:by,rival:name,friend:friend?.id||meet.friend})
  }
  if(card.kind==='post')d.posts.unshift({...x,id:card.id,by,author:name,at:card.sent,star:false,mine:false,image:image||null})
 }
 return {pack,unpack,valid,end,period,calendar,resize,encode,content,inspect,receive,kinds,blob}
})()
// Render only the reviewed public text and the selected, re-encoded photograph.
async function clubPoster(card){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 const wrap=(s,font,width)=>{
  ctx.font=font
  const out=[]
  for(const line of s.split('\n')){
   let t=''
   for(const ch of line){
    if(ctx.measureText(t+ch).width>width){out.push(t);t=''}
    t+=ch
   }
   out.push(t)
  }
  return out
 }
 const text=clubCards.content(card).split('\n')
 const heading='bold 48px "Microsoft YaHei",serif',normal='34px "Microsoft YaHei",sans-serif'
 const title=wrap(text.shift(),heading,940),lines=wrap(text.join('\n').slice(0,1400),normal,940)
 const short=lines.length>32||clubCards.content(card).length>1400
 if(short&&card.kind!=='post')throw Error('邀请较长，请使用分享文件或复制完整文字。')
 if(short)lines.splice(31,lines.length,'… 详见原分享')
 const img=card.item.image?await new Promise((ok,no)=>{
  const el=new Image();el.onload=()=>ok(el);el.onerror=()=>no(Error('无法生成图片。'));el.src=card.item.image
 }):null
 const scale=img?Math.min(940/img.width,1000/img.height):0,h=img?img.height*scale+40:0
 canvas.width=1080;canvas.height=Math.ceil(247+h+title.length*66+lines.length*52)
 ctx.fillStyle='#181716';ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.strokeStyle='#af8953';ctx.lineWidth=2;ctx.strokeRect(25,25,1030,canvas.height-50)
 ctx.fillStyle='#e4be7d';ctx.font='bold 32px serif';ctx.fillText('战锤档案馆',70,98)
 ctx.font=heading;ctx.fillStyle='#f5ebd9'
 let y=165
 for(const line of title){ctx.fillText(line,70,y);y+=66}
 if(img){ctx.drawImage(img,(1080-img.width*scale)/2,y-20,img.width*scale,img.height*scale);y+=h}
 ctx.font=normal;ctx.fillStyle='#ded6c8'
 for(const line of lines){ctx.fillText(line,70,y);y+=52}
 return new Promise((ok,no)=>canvas.toBlob(b=>b?ok(b):no(Error('图片生成失败。')),'image/png'))
}
