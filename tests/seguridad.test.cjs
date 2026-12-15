const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const {limitarPeticiones, manejarError} = require('../dist/middlewares/seguridad.js');
async function servidor(t, limite=120, ventana=60000, reloj=Date.now) {
 const app=express(); app.use(limitarPeticiones(limite,ventana,reloj)); app.use(express.json({limit:'100kb'}));
 app.post('/',(req,res)=>res.json(req.body)); app.get('/fallo',()=>{throw new Error('credencial-super-secreta');}); app.use(manejarError);
 const s=app.listen(0,'127.0.0.1'); await new Promise(r=>s.once('listening',r)); t.after(()=>new Promise(r=>s.close(r))); return 'http://127.0.0.1:'+s.address().port;
}
test('429 bloquea ráfagas y vuelve a permitir tras vencer la ventana',async t=>{
 let tiempo=0; const url=await servidor(t,1,50,()=>tiempo); assert.equal((await fetch(url)).status,404);
 const r=await fetch(url,{headers:{'X-Forwarded-For':'8.8.8.8'}}); assert.equal(r.status,429); assert.ok(Number(r.headers.get('retry-after'))>=1);
 tiempo=50; assert.equal((await fetch(url)).status,404);
});
test('JSON inválido y demasiado grande tienen mensajes controlados',async t=>{
 const url=await servidor(t); for(const [body,status] of [['{',400],[JSON.stringify({texto:'x'.repeat(110000)}),413]]) {
 const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body}); assert.equal(r.status,status); const s=await r.text();assert.doesNotMatch(s,/SyntaxError|stack|node_modules/);assert.equal(JSON.parse(s).success,false);
 }
});
test('un error inesperado no expone su mensaje ni stack',async t=>{t.mock.method(console,'error',()=>{});const url=await servidor(t);const r=await fetch(url+'/fallo');assert.equal(r.status,500);assert.doesNotMatch(await r.text(),/credencial-super-secreta|stack|Error:/);});
