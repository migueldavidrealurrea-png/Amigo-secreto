const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PORT=process.env.PORT||3000, DATA=path.join(__dirname,'data.json');
const COUNTRIES=['Colombia','México','Brasil','Argentina','Francia','Italia','Japón','España','Estados Unidos'];
const ADMIN=process.env.ADMIN_PIN||'123456';
let db={participants:[],drawn:false};try{db=JSON.parse(fs.readFileSync(DATA,'utf8'))}catch{}
function save(){fs.writeFileSync(DATA,JSON.stringify(db,null,2))}
function send(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
function body(req){return new Promise((resolve,reject)=>{let s='';req.on('data',c=>{s+=c;if(s.length>15000){reject(Error('Solicitud demasiado grande'));req.destroy()}});req.on('end',()=>{try{resolve(JSON.parse(s))}catch{reject(Error('JSON inválido'))}})})}
function state(){return {countries:COUNTRIES.map(c=>({name:c,taken:db.participants.some(p=>p.country===c)})),count:db.participants.length,drawn:db.drawn,participants:db.participants.map(p=>({name:p.name,country:p.country,wishes:p.wishes}))}}
function clean(v,max){return typeof v==='string'?v.trim().slice(0,max):''}
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8'};
http.createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://localhost');
 if(req.method==='GET'&&u.pathname==='/api/state')return send(res,200,state());
 if(req.method==='POST'&&u.pathname==='/api/register'){
  if(db.drawn)return send(res,409,{error:'El sorteo ya se realizó.'});
  const x=await body(req),name=clean(x.name,60),country=clean(x.country,60),wishes=Array.isArray(x.wishes)?x.wishes.map(w=>clean(w,120)):[];
  if(!name||!COUNTRIES.includes(country)||wishes.length!==3||wishes.some(w=>!w))return send(res,400,{error:'Completa el nombre, país y los tres deseos.'});
  if(db.participants.some(p=>p.name.toLocaleLowerCase('es')===name.toLocaleLowerCase('es')))return send(res,409,{error:'Ese nombre ya está registrado.'});
  if(db.participants.some(p=>p.country===country))return send(res,409,{error:'Este país acaba de ser elegido. Selecciona otro.'});
  const token=crypto.randomBytes(24).toString('hex');db.participants.push({name,country,wishes,token,recipient:null});save();return send(res,201,{token,name,country});
 }
 if(req.method==='GET'&&u.pathname==='/api/my-result'){
  const p=db.participants.find(x=>x.token===u.searchParams.get('token'));if(!p)return send(res,404,{error:'No se encontró tu registro en este servidor.'});
  const r=db.participants.find(x=>x.token===p.recipient);return send(res,200,{name:p.name,country:p.country,wishes:p.wishes,drawn:db.drawn,recipient:r?{name:r.name,country:r.country,wishes:r.wishes}:null});
 }
 if(req.method==='POST'&&u.pathname==='/api/draw'){
  const x=await body(req);if(x.pin!==ADMIN)return send(res,403,{error:'PIN incorrecto.'});if(db.drawn)return send(res,409,{error:'El sorteo ya se realizó.'});if(db.participants.length!==9)return send(res,409,{error:'Deben registrarse las 9 personas antes del sorteo.'});
  const a=[...db.participants];for(let i=a.length-1;i>0;i--){const j=crypto.randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}for(let i=0;i<a.length;i++)a[i].recipient=a[(i+1)%a.length].token;db.drawn=true;save();return send(res,200,{message:'Sorteo realizado. Cada participante puede consultar su asignación privada.'});
 }
 if(req.method==='GET'){
  let file=u.pathname==='/'?'index.html':u.pathname.slice(1);if(!['index.html','style.css','app.js'].includes(file))return send(res,404,{error:'No encontrado'});
  res.writeHead(200,{'Content-Type':mime[path.extname(file)],'Cache-Control':'no-store'});return fs.createReadStream(path.join(__dirname,'public',file)).pipe(res);
 }
 send(res,405,{error:'Método no permitido'});
 }catch(e){send(res,400,{error:e.message||'Error de solicitud'})}
}).listen(PORT,()=>console.log('Amigo secreto disponible en http://localhost:'+PORT));
