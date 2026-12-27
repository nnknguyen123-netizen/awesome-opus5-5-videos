// node xem.js <rộng> <cao> <tệp> <kịch bản js trả về> ...
const {chromium}=require('playwright'),http=require('http'),fs=require('fs');const W=__dirname+'/web';const [w,h,...J]=process.argv.slice(2);
const sv=http.createServer((q,r)=>{const f=W+q.url.split('?')[0];const t={html:'text/html',js:'text/javascript',json:'application/json',jpg:'image/jpeg'}[f.split('.').pop()]||'application/octet-stream';fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':t});r.end(b)})}).listen(0,async()=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:+w,height:+h}});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)));p.on('console',m=>m.type()=='error'&&console.log('C',m.text().slice(0,700)));
await p.goto('http://localhost:'+sv.address().port+'/thu.html');await p.waitForFunction(()=>window.Stage,null,{timeout:25000}).catch(e=>console.log('KHÔNG TẢI'));await p.evaluate(()=>{window.run=t=>{for(let i=0;i<Math.round(t*60);i++)Stage.update(1/60);Stage.render(1/60)}});
for(let i=0;i<J.length;i+=2){const r=await p.evaluate(async s=>{return await (new Function('return (async()=>{'+s+'})()'))()},J[i+1]);if(r!==undefined)console.log(r);await p.screenshot({path:__dirname+'/x_'+J[i]+'.png'})}
await b.close();sv.close()});
