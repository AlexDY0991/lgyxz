const {chromium}=require('playwright');const fs=require('fs');
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
 await p.setContent('<html><body style="margin:0"></body></html>');
 await p.addScriptTag({content:fs.readFileSync('bundle.js','utf8')});
 for(let t=1;t<=7;t++){
  const urls=await p.evaluate(([t])=>window.renderRefs(t,0x00b140),[t]);
  urls.forEach((u,i)=>fs.writeFileSync(`h${t}_d${i}.png`,Buffer.from(u.split(',')[1],'base64')));
 }
 await b.close();
})();
