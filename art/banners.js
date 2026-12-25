// Original banner pictures, painted with code. Runs in the page that art/render.cjs opens; paint(name) returns a canvas.
const W=1600,H=620
let seed=1
const rnd=(a=1,b)=>{seed=(seed*16807)%2147483647;const v=seed/2147483647;return b===undefined?v*a:a+v*(b-a)}
const grid=new Float32Array(65536)
const smooth=t=>t*t*(3-2*t)
function noise(x,y){const X=Math.floor(x),Y=Math.floor(y),u=smooth(x-X),v=smooth(y-Y),g=(i,j)=>grid[((i&255)<<8)|(j&255)];return (g(X,Y)*(1-u)+g(X+1,Y)*u)*(1-v)+(g(X,Y+1)*(1-u)+g(X+1,Y+1)*u)*v}
function fbm(x,y,n=5){let s=0,a=.5;for(let i=0;i<n;i++){s+=a*noise(x,y);x=x*2.03+17;y=y*2.03+9;a*=.5}return s}
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*Math.max(0,Math.min(1,t)))
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))
const css=(c,a=1)=>`rgba(${c.map(Math.round).join(',')},${a})`
// A sky: three tones by height, billowing clouds, and a glow at (gx, gy).
function sky(g,{top,mid,low,glow,gx,gy,gr,cloud,scale=.0042,power=1}){
 const im=g.createImageData(W,H),d=im.data;[top,mid,low,glow,cloud]=[top,mid,low,glow,cloud].map(hex)
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i+=4){
  const q=fbm(x*scale,y*scale*1.7),r=fbm(x*scale+3.1*q+5,y*scale*1.7+2.4*q+1),t=y/H
  let c=t<.5?mix(top,mid,t*2):mix(mid,low,t*2-1)
  c=mix(c,cloud,Math.max(0,(r-.42)*2.6)*power)
  const e=Math.exp(-(((x-gx)/gr)**2+((y-gy)/(gr*.62))**2));c=mix(c,glow,e*(.45+r*.9))
  c=mix(c,[0,0,0],Math.max(0,.46-r)*1.5)
  d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=255}
 g.putImageData(im,0,0)
}
// Drifting smoke or mist over a band of the picture.
function mist(g,color,y0,y1,a,scale=.006){
 const c=document.createElement('canvas');c.width=W;c.height=H;const k=c.getContext('2d'),im=k.createImageData(W,H),d=im.data,o=hex(color),s=rnd(50)
 for(let y=y0;y<y1;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4,t=(y-y0)/(y1-y0),f=Math.sin(Math.PI*t),n=fbm(x*scale+s,y*scale*2.4+s);d[i]=o[0];d[i+1]=o[1];d[i+2]=o[2];d[i+3]=255*a*f*Math.max(0,(n-.3)*2.3)}
 k.putImageData(im,0,0);g.drawImage(c,0,0)
}
const glowAt=(g,x,y,r,c,a=1)=>{const f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,css(hex(c),a));f.addColorStop(1,css(hex(c),0));g.save();g.globalCompositeOperation='lighter';g.fillStyle=f;g.fillRect(x-r,y-r,2*r,2*r);g.restore()}
const poly=(g,ps,fill)=>{g.beginPath();ps.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();if(fill)g.fillStyle=fill;g.fill()}
function sparks(g,n,color,x0,x1,y0,y1){g.save();g.globalCompositeOperation='lighter';for(let i=0;i<n;i++){const x=rnd(x0,x1),y=rnd(y0,y1),r=rnd(.5,2.3);g.fillStyle=css(hex(color),rnd(.25,.95));g.beginPath();g.ellipse(x,y,r*rnd(1,2.6),r,rnd(-1,.2),0,7);g.fill()}g.restore()}
// A ridge line filled down to the bottom.
function ridge(g,y,amp,scale,fill,jag=0){g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=3)g.lineTo(x,y-amp*(fbm(x*scale+y,y)-.5)*2-jag*Math.abs(noise(x*.05,y)-.5)*2);g.lineTo(W,H);g.fillStyle=fill;g.fill()}
function finish(g){
 const v=g.createRadialGradient(W*.62,H*.46,H*.35,W*.6,H*.5,W*.66);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(4,5,7,.72)');g.fillStyle=v;g.fillRect(0,0,W,H)
 const im=g.getImageData(0,0,W,H),d=im.data;for(let i=0;i<d.length;i+=4){const n=(rnd()-.5)*13;d[i]+=n;d[i+1]+=n;d[i+2]+=n}g.putImageData(im,0,0)
}
// A soldier against the light. h is the height, dir the side the gun points to, bulk the size of the armour (0 to 1).
function trooper(g,x,y,h,dir,color,rim,bulk=1,arms='gun'){
 const u=h/100,k=1+bulk*.32,f=(a,b)=>[x+dir*a*u*k,y-b*u],oval=(a,b,rx,ry,t=0)=>{g.beginPath();g.ellipse(...f(a,b),rx*u*k,ry*u,-dir*t,0,7);g.fill()}
 const curve=ps=>{g.beginPath();ps.forEach((q,i)=>{const n=ps[(i+1)%ps.length],a=f(...q),b=f(...n),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];i?g.quadraticCurveTo(...a,...m):(g.moveTo(...m))});const a=f(...ps[0]),b=f(...ps[1]);g.quadraticCurveTo(...a,(a[0]+b[0])/2,(a[1]+b[1])/2);g.fill()}
 const body=()=>{
  curve([[-8,50],[-13,36],[-13,24],[-17,8],[-20,0],[-8,0],[-8,10],[-5,26],[0,44]])      // back leg
  curve([[0,46],[7,34],[7,22],[9,8],[8,0],[21,0],[17,9],[15,26],[13,40],[9,52]])          // front leg
  curve([[-9,48],[-12,62],[-13,78],[-4,82],[6,82],[13,76],[11,60],[9,48]])               // trunk
  poly(g,[f(-10,58),f(10,58),f(12,46),f(8,40),f(1,43),f(-8,39),f(-12,46)])                 // hips
  poly(g,[f(-12,78),f(-20,76),f(-21,56),f(-12,54)])                                       // pack
  oval(-10,75,5+3*bulk,6+2*bulk,.3);oval(12,75,5+3*bulk,6+2*bulk,-.3)                     // shoulders
  oval(1.5,88,6,7.5);poly(g,[f(-3,79),f(6,79),f(5,85),f(-2,85)]);poly(g,[f(3,83),f(9,85),f(8.5,89),f(3,91)]) // head and visor
  if(arms==='gun'){curve([[10,74],[17,64],[22,60],[20,55],[12,57],[7,66]]);poly(g,[f(-6,64),f(-5,57),f(8,59),f(30,63),f(30,66),f(44,68),f(44,70),f(24,70),f(6,67)]);poly(g,[f(13,60),f(18,61),f(19,50),f(14,49)])}
  else{curve([[10,74],[18,68],[21,60],[17,57],[10,64]]);oval(-14,58,10,15);poly(g,[f(18.5,10),f(20.5,10),f(20.5,118),f(18.5,118)]);if(arms==='hammer')poly(g,[f(10,108),f(29,108),f(31,114),f(29,121),f(10,121)]);else poly(g,[f(16,116),f(19.5,134),f(23,116)])}
 }
 g.save();g.fillStyle=rim;g.translate(dir*1.3*u,-1.2*u);body();g.restore();g.fillStyle=color;body()
}
function spire(g,x,base,w,h,fill,lit,floor=H){
 g.fillStyle=fill;const top=base-h
 poly(g,[[x-w/2,floor],[x-w/2,top+h*.42],[x-w*.36,top+h*.36],[x-w*.36,top+h*.2],[x-w*.2,top+h*.15],[x-w*.07,top-h*.12],[x,top-h*.3],[x+w*.07,top-h*.12],[x+w*.2,top+h*.15],[x+w*.36,top+h*.2],[x+w*.36,top+h*.36],[x+w/2,top+h*.42],[x+w/2,floor]])
 for(const s of [-1,1])for(const [a,b,k] of [[.5,.42,.2],[.36,.2,.15]]){poly(g,[[x+s*w*a-w*.045,top+h*b+4],[x+s*w*a,top+h*(b-k)],[x+s*w*a+w*.045,top+h*b+4]])}
 if(lit){g.save();g.globalCompositeOperation='lighter';for(let i=0;i<w*h/520;i++){g.fillStyle=css(hex(lit),rnd(.15,.8));g.fillRect(x+rnd(-w*.42,w*.42),rnd(top+h*.45,base),rnd(1,2.4),rnd(1.5,5))}
  g.fillStyle=css(hex(lit),.5);for(let k=0;k<3;k++){const px=x+(k-1)*w*.17;g.beginPath();g.moveTo(px-w*.035,top+h*.42);g.lineTo(px-w*.035,top+h*.29);g.quadraticCurveTo(px,top+h*.22,px+w*.035,top+h*.29);g.lineTo(px+w*.035,top+h*.42);g.fill()}g.restore()}
}
function bolt(g,x,y,len,ang,w,c,deep=0){let px=x,py=y;const n=Math.ceil(len/16);g.save();g.globalCompositeOperation='lighter';g.strokeStyle=css(hex(c),.95-deep*.25);g.shadowColor=c;g.shadowBlur=22;g.lineCap='round';for(let i=0;i<n;i++){const a=ang+rnd(-.75,.75),qx=px+Math.sin(a)*16,qy=py+Math.cos(a)*16;g.lineWidth=Math.max(.6,w*(1-i/n));g.beginPath();g.moveTo(px,py);g.lineTo(qx,qy);g.stroke();px=qx;py=qy;if(deep<2&&rnd()<.09)bolt(g,px,py,len*rnd(.2,.45),ang+rnd(-1.1,1.1),w*.55,c,deep+1)}g.restore()}
const scenes={
 hh(g){
  sky(g,{top:'#0b0a10',mid:'#1d1418',low:'#3a2418',glow:'#c98f45',gx:1210,gy:330,gr:330,cloud:'#4a2f22',scale:.0038,power:.8})
  for(let i=0;i<260;i++){g.fillStyle=`rgba(255,240,214,${rnd(.15,.8)})`;const r=rnd(.4,1.4);g.fillRect(rnd(W),rnd(H*.7),r,r)}
  // A burning world in front of its sun
  const x=1240,y=760,R=520,f=g.createRadialGradient(x-90,y-R*.98,20,x,y,R);f.addColorStop(0,'#e8a452');f.addColorStop(.16,'#8a4a22');f.addColorStop(.5,'#2c1812');f.addColorStop(1,'#120b0b')
  glowAt(g,x,y-R+20,430,'#b8712c',.75);g.fillStyle=f;g.beginPath();g.arc(x,y,R,0,7);g.fill()
  g.save();g.beginPath();g.arc(x,y,R,0,7);g.clip();mist(g,'#d98a44',250,H,.5,.009);g.globalCompositeOperation='lighter';for(let i=0;i<80;i++){const a=rnd(-2.6,-.5),d=rnd(R*.45,R*.97),px=x+Math.cos(a)*d,py=y+Math.sin(a)*d;glowAt(g,px,py,rnd(5,24),i%4?'#ff7a26':'#ffd08a',rnd(.3,.85))}g.restore()
  g.save();g.strokeStyle='#ffdca0';g.lineWidth=2.4;g.shadowColor='#ffb45a';g.shadowBlur=26;g.beginPath();g.arc(x,y,R,-2.45,-.75);g.stroke();g.restore()
  for(let i=0;i<34;i++){const px=rnd(760,1580),py=rnd(20,300),l=rnd(60,190);g.save();g.globalCompositeOperation='lighter';const q=g.createLinearGradient(px+l*.28,py-l,px,py);q.addColorStop(0,'rgba(255,170,80,0)');q.addColorStop(1,`rgba(255,220,160,${rnd(.45,.95)})`);g.strokeStyle=q;g.lineWidth=rnd(1,3);g.beginPath();g.moveTo(px+l*.28,py-l);g.lineTo(px,py);g.stroke();g.restore();glowAt(g,px,py,9,'#ffd9a0',.9)}
  for(const [a,b,k] of [[930,250,1.9],[1370,120,1.05],[640,120,.75],[1130,70,.5],[520,330,.5]]){g.save();g.translate(a,b);g.scale(k,k);g.fillStyle='#0a0809';poly(g,[[-190,8],[-150,-6],[-112,-10],[-104,-26],[-84,-28],[-78,-12],[-40,-14],[-34,-40],[-24,-58],[-14,-60],[-6,-42],[2,-16],[44,-16],[50,-30],[60,-30],[66,-16],[120,-13],[166,-7],[206,3],[212,12],[176,20],[90,24],[84,34],[58,34],[52,25],[-60,25],[-68,36],[-92,36],[-98,24],[-170,20]])
   g.fillStyle='#e8b872';g.globalAlpha=.8;for(let i=0;i<34;i++)g.fillRect(-160+i*10,rnd(-2,14),2,1.6);g.globalAlpha=1;g.strokeStyle='rgba(255,196,120,.75)';g.lineWidth=1.4;g.beginPath();g.moveTo(-34,-41);g.lineTo(-24,-59);g.lineTo(-14,-61);g.moveTo(2,-17);g.lineTo(44,-17);g.moveTo(66,-17);g.lineTo(120,-14);g.lineTo(206,2);g.stroke();g.restore();glowAt(g,a-196*k,b+12*k,34*k,'#7fb8ff',.8)}
  for(const [a,b,c,d] of [[1010,262,1330,150],[760,250,560,150]]){g.save();g.globalCompositeOperation='lighter';g.strokeStyle='rgba(255,214,150,.85)';g.shadowColor='#ffb45a';g.shadowBlur=14;g.lineWidth=2;g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke();g.restore();glowAt(g,c,d,40,'#ffcf8a',.9)}
  sparks(g,140,'#ffb868',480,W,60,H)
 },
 '40k'(g){
  sky(g,{top:'#1a0d10',mid:'#4a1a16',low:'#b4531f',glow:'#ffc272',gx:1130,gy:440,gr:430,cloud:'#7a3220'})
  g.save();g.globalAlpha=.5;const m=g.createRadialGradient(1330,120,10,1370,150,150);m.addColorStop(0,'#d98a5a');m.addColorStop(1,'#43160f');g.fillStyle=m;g.beginPath();g.arc(1370,150,128,0,7);g.fill();g.restore();mist(g,'#3a1512',0,330,.75,.005)
  for(const [x,y,s] of [[820,118,1.25],[1130,70,.62],[600,190,.5]]){g.save();g.translate(x,y);g.scale(s,s);g.fillStyle='#1b0c0d';poly(g,[[-150,4],[-92,-9],[-70,-28],[-52,-28],[-48,-12],[-20,-12],[-14,-42],[0,-52],[12,-42],[16,-14],[66,-13],[72,-30],[80,-13],[128,-9],[190,6],[120,20],[-100,20]]);g.fillStyle='#ffb35e';for(let i=0;i<26;i++)g.fillRect(-120+i*10,rnd(-4,12),2,2);g.restore()}
  let layers=[['#8f3f1f','#ffcf8a',.55,460,11],['#54210f','#ffb860',.8,520,10],['#220d0b','#ff9d45',1.05,590,9]]
  for(const [c,l,s,b,n] of layers){for(let i=0;i<n;i++)spire(g,(i+rnd(.1,.9))*W/n,b,rnd(70,130)*s,rnd(130,330)*s*(i/n>.35?1.12:.8),c,l);mist(g,'#d0672c',b-190,b+60,.36)}
  for(const [x,a] of [[980,-.3],[1250,.24]]){g.save();g.globalCompositeOperation='lighter';g.translate(x,540);g.rotate(a);const f=g.createLinearGradient(0,0,0,-560);f.addColorStop(0,'rgba(255,220,160,.42)');f.addColorStop(1,'rgba(255,220,160,0)');poly(g,[[-5,0],[-46,-560],[46,-560],[5,0]],f);g.restore()}
  glowAt(g,1130,520,260,'#ff8b32',.5);ridge(g,575,26,.012,'#0d0708',12)
  for(const [x,h,d] of [[770,112,1],[880,132,1],[1010,168,1],[1165,142,-1],[1290,118,-1]])trooper(g,x,588,h,d,'#0b0708','#f29b4c')
  ridge(g,600,16,.02,'#070405',14);sparks(g,230,'#ffb050',500,W,60,600)
 },
 kt(g){
  g.fillStyle='#050a0c';g.fillRect(0,0,W,H);const vx=1050,vy=300
  glowAt(g,vx,vy,640,'#2f8f96',.75);glowAt(g,vx,vy,300,'#d9fff2',.75)
  for(let i=0;i<13;i++){const k=Math.pow(1.36,i)*.115,w=620*k,h=430*k,c=mix([88,152,152],[7,12,14],Math.min(1,.1+i/8.5));g.fillStyle=css(c);g.beginPath();g.rect(-2000,-2000,6000,6000)
   g.moveTo(vx-w,vy+h);g.lineTo(vx-w,vy-h*.35);g.lineTo(vx-w*.62,vy-h);g.lineTo(vx+w*.62,vy-h);g.lineTo(vx+w,vy-h*.35);g.lineTo(vx+w,vy+h);g.closePath();g.fill('evenodd')
   g.strokeStyle=css(mix([170,235,225],[24,52,54],i/9),.75);g.lineWidth=1+k*3;g.beginPath();g.moveTo(vx-w,vy+h);g.lineTo(vx-w,vy-h*.35);g.lineTo(vx-w*.62,vy-h);g.lineTo(vx+w*.62,vy-h);g.lineTo(vx+w,vy-h*.35);g.lineTo(vx+w,vy+h);g.stroke()
   if(i>3){for(const s of [-1,1]){g.fillStyle='#ff8a2b';g.fillRect(vx+s*w-(s>0?9*k:0),vy-h*.2,9*k,58*k);glowAt(g,vx+s*w,vy-h*.12,115*k,'#ff7a1c',.6)}}}
  for(let i=0;i<16;i++){const a=(i-7.5)*.17;g.save();g.globalCompositeOperation='lighter';g.strokeStyle='rgba(110,210,205,.13)';g.lineWidth=3;g.beginPath();g.moveTo(vx+a*60,vy+52);g.lineTo(vx+a*1700,H);g.stroke();g.restore()}
  mist(g,'#6fc4bd',150,H,.4,.005)
  for(const [x,h] of [[950,168],[1052,204],[1150,176],[850,238],[1262,252]]){g.save();g.globalAlpha=.55;poly(g,[[x-20,H-48-(262-h)*.7],[x+20,H-48-(262-h)*.7],[x+(x-vx)*.9+50,H+60],[x+(x-vx)*.9-60,H+60]],'#020506');g.restore();trooper(g,x,H-44-(262-h)*.7,h,x<1100?1:-1,'#04090b','#8fe6dc',.25)}
  for(const [x,y,a] of [[1000,418,.02]]){g.save();g.globalCompositeOperation='lighter';g.strokeStyle='rgba(255,60,40,.75)';g.shadowColor='#ff2a1a';g.shadowBlur=9;g.lineWidth=1.4;g.beginPath();g.moveTo(x,y);g.lineTo(x+620*Math.cos(a),y+620*Math.sin(a));g.stroke();g.restore()}
  sparks(g,90,'#ff9a45',560,1560,120,600)
 },
 aos(g){
  sky(g,{top:'#0c1330',mid:'#1c4b70',low:'#5aa7a6',glow:'#8fd8cf',gx:1150,gy:300,gr:360,cloud:'#5a5ba4',scale:.0036})
  const cx=1160,cy=250;g.save();g.translate(cx,cy);g.globalCompositeOperation='lighter';for(let i=0;i<6;i++){g.save();g.rotate(i*.52+.3);g.strokeStyle=css(hex(i%2?'#ffe3a0':'#bfe9ff'),.72-i*.06);g.lineWidth=i%2?3.4:1.6;g.beginPath();g.ellipse(0,0,92+i*34,(92+i*34)*(.36+.1*i),0,0,7);g.stroke();for(let k=0;k<5;k++){const t=rnd(6.28);g.fillStyle='#fff3c8';g.beginPath();g.arc((92+i*34)*Math.cos(t),(92+i*34)*(.36+.1*i)*Math.sin(t),3.2,0,7);g.fill()}g.restore()}g.restore()
  glowAt(g,cx,cy,150,'#c9a75a',.75);g.fillStyle='#fffbe8';g.beginPath();g.arc(cx,cy,34,0,7);g.fill()
  ridge(g,470,150,.0045,'#2e6a80',30);mist(g,'#9fe0dc',330,520,.65);ridge(g,520,120,.006,'#1b4259',34);mist(g,'#7cc8c8',400,580,.55)
  for(const [x,y,s] of [[690,250,1],[960,140,.5],[1430,300,1.2],[500,390,.55]]){g.save();g.translate(x,y);g.scale(s,s);const f=g.createLinearGradient(0,-20,0,150);f.addColorStop(0,'#2a5a5c');f.addColorStop(.2,'#173447');f.addColorStop(1,'#0a1624');const ps=[[-120,0]];for(let i=1;i<12;i++)ps.push([-120+i*20,rnd(-9,5)]);ps.push([120,0]);for(let i=1;i<12;i++)ps.push([120-i*20,(1-Math.abs(i-6)/6)*150*rnd(.65,1.1)+8]);poly(g,ps,f)
   spire(g,0,14,46,74,'#0f2438','#ffdf92',14);spire(g,-44,12,28,44,'#0f2438','#ffdf92',12);spire(g,46,12,30,52,'#0f2438','#ffdf92',12);const w=g.createLinearGradient(0,10,0,240);w.addColorStop(0,'rgba(220,255,250,.85)');w.addColorStop(1,'rgba(220,255,250,0)');g.fillStyle=w;g.fillRect(70,8,7,230);g.fillRect(82,8,3,190);g.restore()}
  bolt(g,1010,0,420,.05,5,'#dff6ff');bolt(g,1310,0,360,-.12,4,'#cfeaff');bolt(g,560,0,300,.2,3,'#cfeaff')
  ridge(g,585,46,.01,'#081320',20)
  for(let i=0;i<13;i++){const x=640+i*74+rnd(-14,14),h=rnd(92,122);if(i%4===1){g.fillStyle='#0a1522';g.fillRect(x-52,H-250,4,250);poly(g,[[x-48,H-248],[x+14,H-238],[x-2,H-206],[x+16,H-170],[x-48,H-178]],'#1f6187');poly(g,[[x-48,H-248],[x+14,H-238],[x+11,H-232],[x-48,H-241]],'#d8b663')}trooper(g,x,H-10+rnd(-6,6),h,1,'#060d17','#8fd6e6',.8,'hammer')}
  sparks(g,150,'#c8f4ff',420,W,40,560)
 },
 tow(g){
  sky(g,{top:'#28343a',mid:'#7c7a50',low:'#e0b063',glow:'#f2cf86',gx:1220,gy:390,gr:400,cloud:'#a5905a',scale:.0034})
  g.fillStyle='rgba(255,248,214,.9)';g.beginPath();g.arc(1240,372,40,0,7);g.fill();glowAt(g,1240,372,200,'#b98a3c',.6)
  ridge(g,430,150,.0042,'#8d8a5e',26);mist(g,'#f0d08c',300,480,.6);ridge(g,480,110,.006,'#5c6644',22);mist(g,'#e6c27a',380,540,.5)
  const crag=[[800,H],[850,470],[880,430],[900,350],[930,322],[1080,318],[1104,352],[1130,410],[1190,480],[1230,H]];poly(g,crag,'#333c2c')
  for(const [x,b,w,h] of [[925,330,34,88],[1085,330,36,100],[1005,326,56,168],[965,328,28,110],[1046,328,28,122]]){g.fillStyle='#2b3327';g.fillRect(x-w/2,b-h,w,h+14);for(let i=0;i<4;i++)g.fillRect(x-w/2-3+i*(w+6)/4,b-h-8,(w+6)/7,9);poly(g,[[x-w/2-4,b-h-6],[x,b-h-w*1.35],[x+w/2+4,b-h-6]],'#3a2a22');g.fillStyle='#ffdc8a';for(let i=0;i<5;i++)g.fillRect(x+rnd(-w*.3,w*.3),b-rnd(8,h-12),3,6);g.strokeStyle='#23291f';g.lineWidth=2;g.beginPath();g.moveTo(x,b-h-w*1.3);g.lineTo(x,b-h-w*1.35-30);g.stroke();poly(g,[[x,b-h-w*1.35-30],[x+28,b-h-w*1.35-23],[x,b-h-w*1.35-15]],'#9c3a26')}
  g.fillStyle='#2b3327';g.fillRect(900,292,210,44);for(let i=0;i<14;i++)g.fillRect(900+i*15.4,284,8,9);mist(g,'#d9bb74',360,520,.55)
  for(let i=0;i<150;i++){const x=rnd(W),y=rnd(500,535),h=rnd(34,78);if(x>830&&x<1190&&rnd()<.7)continue;g.fillStyle='#232c20';for(let k=0;k<4;k++)poly(g,[[x-h*(.13+k*.07),y-h*(.72-k*.22)],[x,y-h*(1.05-k*.2)],[x+h*(.13+k*.07),y-h*(.72-k*.22)]])}
  ridge(g,540,30,.007,'#1c2419');mist(g,'#c9a861',470,590,.4)
  for(let r=0;r<4;r++)for(let i=0;i<78;i++){const y=548+r*22,x=430+i*16+r*7+rnd(-3,3),c=['#4a4629','#33311f','#1f2016','#0d0e0a'][r];g.strokeStyle=c;g.lineWidth=1.7;g.beginPath();g.moveTo(x,y+6);g.lineTo(x+rnd(-4,5),y-rnd(92,116));g.stroke();g.fillStyle='#e8c57c';g.beginPath();g.ellipse(x+1,y-1.4,5.6,7,0,0,7);g.fill();g.fillStyle=c;g.beginPath();g.ellipse(x,y,5.8,7,0,0,7);g.fill();g.fillRect(x-7.5,y+6,15,44);g.fillRect(x-7.5,y-1,15,2)}
  for(const [x,c] of [[560,'#8e2f22'],[812,'#28507a'],[1080,'#8e2f22'],[1330,'#8a7326'],[1520,'#28507a']]){g.strokeStyle='#0d0e0a';g.lineWidth=4;g.beginPath();g.moveTo(x,H);g.lineTo(x,398);g.stroke();const f=g.createLinearGradient(x,0,x+86,0);f.addColorStop(0,c);f.addColorStop(.45,css(mix(hex(c),[255,225,160],.32)));f.addColorStop(1,css(mix(hex(c),[0,0,0],.45)));g.fillStyle=f;g.beginPath();g.moveTo(x,402);g.quadraticCurveTo(x+34,390,x+86,410);g.lineTo(x+70,440);g.lineTo(x+88,476);g.quadraticCurveTo(x+38,462,x,476);g.fill()}
  g.strokeStyle='#20261c';g.lineWidth=2;for(let i=0;i<13;i++){const x=rnd(640,1540),y=rnd(70,250),s=rnd(5,13);g.beginPath();g.moveTo(x-s,y-s*.4);g.quadraticCurveTo(x-s*.4,y-s*.6,x,y);g.quadraticCurveTo(x+s*.4,y-s*.6,x+s,y-s*.4);g.stroke()}
  sparks(g,70,'#ffe9a8',500,W,300,600)
 }
}
function paint(name){
 seed={hh:131,'40k':41,kt:97,aos:223,tow:59}[name]*7919;for(let i=0;i<grid.length;i++)grid[i]=rnd()
 const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});scenes[name](g);finish(g);return c
}
