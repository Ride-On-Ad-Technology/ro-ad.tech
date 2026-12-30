// Review utility: Node built-ins only, no site dependencies.
import fs from 'node:fs/promises';
import path from 'node:path';
const port=process.env.CHROME_PORT||'9337';
const base=process.env.SITE_URL||'http://127.0.0.1:8127/';
const out=process.env.SCREENSHOT_DIR||'screenshots/review';
await fs.mkdir(out,{recursive:true});
const target=await(await fetch('http://127.0.0.1:'+port+'/json/new?about:blank',{method:'PUT'})).json();
const ws=new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
let next=0,errors=[],requested=[];
const pending=new Map();
ws.onmessage=event=>{
 const data=JSON.parse(event.data);
 if(data.id){const p=pending.get(data.id);pending.delete(data.id);data.error?p.reject(data.error):p.resolve(data.result);}
 if(data.method==='Page.frameRequestedNavigation')requested.push(data.params.url);
 if(data.method==='Runtime.exceptionThrown')errors.push(data.params.exceptionDetails.text);
};
function send(method,params={}){return new Promise((resolve,reject)=>{const id=++next;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});}
async function evaluate(expression){const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function save(name,clip){const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:!!clip,...(clip?{clip}: {})});await fs.writeFile(path.join(out,name+'.png'),Buffer.from(shot.data,'base64'));}
await send('Page.enable');
await send('Network.enable');
await send('Network.setCacheDisabled',{cacheDisabled:true});
await send('Page.bringToFront');
await send('Runtime.enable');
const pages=(await fs.readdir('.')).filter(f=>f.endsWith('.html')&&(!process.env.PAGE_FILTER||process.env.PAGE_FILTER.split(',').includes(f))).sort(),results=[];
for(const width of [1280,375]){
 await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});
 for(const file of pages){
  errors=[];
  await send('Page.navigate',{url:new URL(file,base).href});
  await wait(350);
  await evaluate('document.fonts.ready');
  await evaluate('(async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=650){scrollTo({top:y,behavior:"instant"});await new Promise(r=>setTimeout(r,20));}scrollTo({top:0,behavior:"instant"});})()');
  await wait(1100);
  const info=await evaluate('({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,h1:document.querySelectorAll("h1").length,unlabelled:[...document.querySelectorAll("input,textarea")].filter(x=>!x.labels.length).length})');
  await save(file.replace('.html','')+'-'+width,{x:0,y:0,width,height:info.height,scale:1});
  results.push({file,width,...info,errors:[...errors]});
  if(info.scrollWidth>width||info.h1!==1||info.unlabelled||errors.length)throw Error(JSON.stringify(results.at(-1)));
  console.log(file,width,info.height);
 }
}
await send('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
await send('Page.navigate',{url:new URL('index.html',base).href});
await wait(700);
for(const [name,p] of [['car',.23],['statement',.45],['cng',.82]]){
 await evaluate('scrollTo({top:document.querySelector(".stage-wrap").offsetTop+(document.querySelector(".stage-wrap").offsetHeight-innerHeight)*'+p+',behavior:"instant"})');
 await wait(500);await save('film-'+name);
}
await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
await send('Page.navigate',{url:new URL('index.html',base).href});
await wait(700);
const reduced=await evaluate('({height:document.querySelector(".stage-wrap").offsetHeight,viewport:innerHeight,paused:[...document.querySelectorAll("video")].every(v=>v.paused),caps:[...document.querySelectorAll(".cap")].map(x=>getComputedStyle(x).opacity)})');
if(!reduced.paused||reduced.caps.some(x=>x!=='1')||reduced.height>reduced.viewport*2.5)throw Error('Reduced motion failed '+JSON.stringify(reduced));
await evaluate('scrollTo({top:document.querySelector(".stage-wrap").offsetTop,behavior:"instant"})');
await wait(100);await save('reduced-motion');
await send('Page.navigate',{url:new URL('contact.html',base).href});
await wait(500);
const form=await evaluate('(()=>{const f=document.getElementById("contactForm");document.getElementById("name").value="Review";document.getElementById("email").value="review@example.test";document.getElementById("message").value="Campaign enquiry";return {valid:f.checkValidity(),labels:[...f.querySelectorAll("input,textarea")].every(x=>x.labels.length),storage:localStorage.length+sessionStorage.length};})()');
if(!form.valid||!form.labels||form.storage)throw Error('Contact form failed '+JSON.stringify(form));
requested=[];
await evaluate('document.getElementById("contactForm").requestSubmit()');
await wait(300);
const emailDraft=requested.find(url=>url.startsWith('mailto:business@ro-ad.tech?'));
if(!emailDraft||!emailDraft.includes('review%40example.test'))throw Error('Missing email draft '+JSON.stringify(requested));
await fs.writeFile(path.join(out,'checks.json'),JSON.stringify({pages:results,reducedMotion:reduced,form,emailDraft},null,2));
await send('Page.close');ws.close();
console.log('Saved screenshots and checks to '+out);
