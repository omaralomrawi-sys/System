// usage: node shot.js <html> <out.png> [w] [h] [theme] [lang]
const {chromium}=require('playwright');
(async()=>{
 const [,,file,out,w='1366',hh='768',theme='light',lang='ar']=process.argv;
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:+w,height:+hh},deviceScaleFactor:1});
 const errs=[];p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.type()+': '+m.text())});p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
 await p.addInitScript(([t,l])=>{try{localStorage.setItem('idp.theme',JSON.stringify(t));localStorage.setItem('idp.lang',JSON.stringify(l));}catch(e){}},[theme,lang]);
 await p.goto('file://'+require('path').resolve(file));
 await p.waitForFunction(()=>window.__ready,null,{timeout:15000}).catch(()=>errs.push('NOT READY'));
 await p.waitForTimeout(400);await p.screenshot({path:out});
 console.log(errs.join('\n')||'no errors');await b.close();
})();
