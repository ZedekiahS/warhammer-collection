// Renders the emblems as metal reliefs and the banners as pictures: node art/render.cjs [emblems|banners] [name ...]
// Needs Playwright and Chrome. The results are committed, so building the pages does not need this step.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{E}=require('./emblems.js')
const layer=l=>{
 const [op,d,...o]=l,w=o.find(x=>typeof x==='number'),t=o.find(x=>typeof x==='object')||{},c=op==='+'?'#fff':'#000'
 const p=`<path d="${d}" fill="${c}" ${w?`stroke="${c}" stroke-width="${w*2}" stroke-linejoin="round"`:''}/>`
 return `<g transform="translate(50 ${50+(t.y||0)}) rotate(${t.r||0}) scale(${t.s||1}) translate(-50 -50)">${p}${o.includes('m')?`<g transform="matrix(-1 0 0 1 100 0)">${p}</g>`:''}</g>`
}
const emblem=(name,size)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="-6 -6 112 112"><defs>
<mask id="m" maskUnits="userSpaceOnUse" x="-6" y="-6" width="112" height="112"><rect x="-6" y="-6" width="112" height="112" fill="#000"/>${E[name].map(layer).join('')}</mask>
<linearGradient id="g" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="#fff6df"/><stop offset=".38" stop-color="#d9c39a"/><stop offset=".62" stop-color="#a98d62"/><stop offset="1" stop-color="#5d4a33"/></linearGradient>
<filter id="f" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
 <feGaussianBlur in="SourceAlpha" stdDeviation="1.5" result="b"/>
 <feTurbulence type="fractalNoise" baseFrequency=".16 .3" numOctaves="4" seed="${name.length*7}" result="n"/>
 <feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .35 .35 0 0 -.05" result="na"/>
 <feComposite in="b" in2="na" operator="arithmetic" k1="0" k2="1" k3="-.16" k4="0" result="h"/>
 <feDiffuseLighting in="h" surfaceScale="7" diffuseConstant="1.05" lighting-color="#fff" result="d"><feDistantLight azimuth="235" elevation="50"/></feDiffuseLighting>
 <feSpecularLighting in="h" surfaceScale="6" specularConstant=".9" specularExponent="22" lighting-color="#fff3d2" result="s"><feDistantLight azimuth="235" elevation="42"/></feSpecularLighting>
 <feBlend in="SourceGraphic" in2="d" mode="multiply" result="lit"/>
 <feComposite in="s" in2="lit" operator="arithmetic" k1="0" k2=".75" k3="1.12" k4="0" result="c"/>
 <feComposite in="c" in2="SourceAlpha" operator="in" result="out"/>
 <feGaussianBlur in="SourceAlpha" stdDeviation="1.6" result="sh"/><feOffset in="sh" dx="1" dy="1.8" result="so"/><feColorMatrix in="so" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .75 0" result="shadow"/>
 <feMerge><feMergeNode in="shadow"/><feMergeNode in="out"/></feMerge></filter></defs>
<g filter="url(#f)"><rect x="-6" y="-6" width="112" height="112" fill="url(#g)" mask="url(#m)"/></g></svg>`
module.exports={emblem}
if(require.main===module)(async()=>{
 const [what,...only]=process.argv.slice(2),b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined})
 try{
  const p=await b.newPage({viewport:{width:1000,height:800}})
  if(what==='emblems')for(const n of only.length?only:Object.keys(E)){
   const data=await p.evaluate(async svg=>{const i=new Image();i.src='data:image/svg+xml;utf8,'+encodeURIComponent(svg);await i.decode();const c=document.createElement('canvas');c.width=c.height=260;c.getContext('2d').drawImage(i,0,0,260,260);return c.toDataURL('image/webp',.82).split(',')[1]},emblem(n,520))
   fs.writeFileSync(path.join(__dirname,`emblem-${n}.webp`),Buffer.from(data,'base64'))
  }
  if(what==='banners'){
   await p.addScriptTag({path:path.join(__dirname,'banners.js')})
   for(const n of only.length?only:['hh','40k','kt','aos','tow'])fs.writeFileSync(path.join(__dirname,`banner-${n}.webp`),Buffer.from(await p.evaluate(n=>paint(n).toDataURL('image/webp',.8).split(',')[1],n),'base64'))
  }
  if(what==='sheet'){
   await p.setContent(`<body style="margin:0;background:#241c1c;color:#ddd;font:12px sans-serif"><div style="display:grid;grid-template-columns:repeat(9,1fr);gap:6px;padding:8px">${Object.keys(E).map(n=>`<div style="text-align:center;background:linear-gradient(120deg,#15171a,#5a2a28)"><img width="98" src="data:image/webp;base64,${fs.readFileSync(path.join(__dirname,`emblem-${n}.webp`)).toString('base64')}"><br>${n}</div>`).join('')}</div>`)
   await p.screenshot({path:only[0],fullPage:true})
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
