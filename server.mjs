import http from 'node:http';
import {readFileSync} from 'node:fs';
import {timingSafeEqual,createHash} from 'node:crypto';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=dirname(fileURLToPath(import.meta.url));
const password=process.env.ADMIN_PASSWORD;
if(!password||password.length<12){console.error('Set ADMIN_PASSWORD to a strong password of at least 12 characters.');process.exit(1);}
const supabaseUrl=(process.env.SUPABASE_URL||'').replace(/\/+$/,'');
const secret=process.env.SUPABASE_SECRET_KEY||'';
if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(supabaseUrl)||!secret.startsWith('sb_secret_')){console.error('Set SUPABASE_URL and SUPABASE_SECRET_KEY (sb_secret_...)');process.exit(1);}
async function database(query='',options={}){
 const response=await fetch(`${supabaseUrl}/rest/v1/messages${query}`,{...options,headers:{apikey:secret,'Content-Type':'application/json',...options.headers},signal:AbortSignal.timeout(15000)});
 if(!response.ok){console.error('Database request failed:',response.status);throw new Error('Database unavailable');}
 return response;
}
async function readMessages(){
 const rows=[];let before='';
 while(true){
  const response=await database(`?select=id,name,message,created_at&order=id.desc&limit=100${before?'&id=lt.'+encodeURIComponent(before):''}`);
  const batch=await response.json();rows.push(...batch);
  if(batch.length<100)return rows;
  before=String(batch[batch.length-1].id);
 }
}
const html=readFileSync(join(root,'index.html'));
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sha=s=>createHash('sha256').update(s).digest();
const authorized=req=>{const h=req.headers.authorization||'';if(!h.startsWith('Basic '))return false;return timingSafeEqual(sha(Buffer.from(h.slice(6),'base64').toString()),sha('admin:'+password));};
const limits=new Map();
const loginLimits=new Map();
function loginAllowed(req){const key=req.socket.remoteAddress||'unknown',now=Date.now();for(const [k,v] of loginLimits)if(now-v.start>60000)loginLimits.delete(k);const v=loginLimits.get(key)||{start:now,count:0};v.count++;loginLimits.set(key,v);return v.count<=15;}
function rate(req){const key=req.socket.remoteAddress||'unknown',now=Date.now();for(const [k,v] of limits)if(now-v.start>60000)limits.delete(k);const v=limits.get(key)||{start:now,count:0};v.count++;limits.set(key,v);return v.count<=15;}
function send(res,status,body,type='application/json; charset=utf-8'){res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'});res.end(body);}
const app=http.createServer(async(req,res)=>{const path=new URL(req.url,'http://localhost').pathname;
 if(req.method==='GET'&&path==='/')return send(res,200,html,'text/html; charset=utf-8');
 if(req.method==='GET'&&path==='/admin'){
  if(!authorized(req)){if(!loginAllowed(req))return send(res,429,'Too many attempts','text/plain; charset=utf-8');res.setHeader('WWW-Authenticate','Basic realm="Graduation Book"');return send(res,401,'Authentication required','text/plain; charset=utf-8');}
  let rows;try{rows=await readMessages();}catch{return send(res,503,'قاعدة البيانات غير متاحة الآن. حاول لاحقًا.','text/plain; charset=utf-8');}
  return send(res,200,`<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>رسائل دفتر التخرج</title><style>*{box-sizing:border-box}body{background:#f6f3eb;color:#203b32;font:16px/1.8 Tahoma,Arial;padding:24px;margin:auto;max-width:800px}article{background:#fffdf8;border:1px solid #e6dfce;border-radius:12px;padding:20px;margin:14px 0}p{white-space:pre-wrap;overflow-wrap:anywhere}small{color:#687368}h1{margin:0}a{color:#245345}</style><h1>رسائلك الخاصة 🎓</h1><p>عدد الرسائل: ${rows.length} · <a href="/">عرض الدفتر</a></p>${rows.map(r=>`<article><strong>${escape(r.name||'مجهول')}</strong><br><small>${escape(r.created_at)}</small><p>${escape(r.message)}</p></article>`).join('')||'<p>لا توجد رسائل بعد.</p>'}</html>`,'text/html; charset=utf-8');
 }
 if(req.method==='POST'&&path==='/api/messages'){
  if(!rate(req))return send(res,429,'{"error":"rate limit"}');
  if(!String(req.headers['content-type']).toLowerCase().startsWith('application/json'))return send(res,415,'{"error":"content type"}');
  let body='',size=0;try{for await(const chunk of req){size+=chunk.length;if(size>16000){send(res,413,'{"error":"too large"}');return;}body+=chunk.toString('utf8');}const {name='',message='',website=''}=JSON.parse(body);if(website)return send(res,400,'{"error":"invalid"}');if(typeof name!=='string'||typeof message!=='string'||name.length>80||message.length>1200||!message.trim())return send(res,400,'{"error":"invalid"}');try{await database('',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({name:name.trim(),message:message.trim()})});}catch{return send(res,503,'{"error":"database unavailable"}');}return send(res,201,'{"ok":true}');}catch(e){console.error(e.message);return send(res,400,'{"error":"request failed"}');}
 }
 return send(res,404,'{"error":"not found"}');
});
app.listen(Number(process.env.PORT)||3000,'0.0.0.0',()=>console.log('Graduation book is running.'));
