const countries=['Colombia','México','Brasil','Argentina','Francia','Italia','Japón','España','Estados Unidos'];
const flags={'Colombia':'🇨🇴','México':'🇲🇽','Brasil':'🇧🇷','Argentina':'🇦🇷','Francia':'🇫🇷','Italia':'🇮🇹','Japón':'🇯🇵','España':'🇪🇸','Estados Unidos':'🇺🇸'};
const $=id=>document.getElementById(id);
const tokenKey='amigo_secreto_token';
let selected='';

async function api(url,options){
 const r=await fetch(url,options);
 const d=await r.json();
 if(!r.ok) throw Error(d.error||'Error');
 return d;
}

function msg(id,text,ok){
 $(id).textContent=text;
 $(id).className=ok?'success':'error';
}

function staticDb(){
 try{return JSON.parse(localStorage.getItem('amigo_secreto_static'))||{participants:[],drawn:false}}
 catch{return {participants:[],drawn:false}}
}

function saveStaticDb(db){
 localStorage.setItem('amigo_secreto_static',JSON.stringify(db));
}

function token(){
 return [...crypto.getRandomValues(new Uint8Array(24))].map(v=>v.toString(16).padStart(2,'0')).join('');
}

async function refresh(){
 let s;
 try{s=await api('/api/state')}
 catch{
 const db=staticDb();
 s={count:db.participants.length,drawn:db.drawn,countries:countries.map(name=>({name,taken:db.participants.some(p=>p.country===name)}))};
 }
 $('counter').textContent=`${s.count} / 9 registrados`;
 if(s.drawn) $('submit').disabled=true;
 const box=$('countries');
 box.replaceChildren();
 for(const c of s.countries){
  const b=document.createElement('button');
  b.type='button';
  b.className='country'+(selected===c.name?' selected':'');
  b.disabled=c.taken||s.drawn;
  b.setAttribute('aria-pressed',String(selected===c.name));
  const f=document.createElement('span');
  f.className='flag';
  f.textContent=flags[c.name];
  b.append(f,document.createTextNode(c.name));
  if(c.taken){
   const t=document.createElement('span');
   t.className='taken';
   t.textContent='🔒 Ocupado';
   b.append(t);
  }
  b.addEventListener('click',()=>{selected=c.name;$('chosen').value=c.name;refresh()});
  box.append(b);
 }
 if(s.countries.find(c=>c.name===selected)?.taken){selected='';$('chosen').value=''}
}

$('register').addEventListener('submit',async e=>{
 e.preventDefault();
 const name=$('name').value.trim();
 const wishes=[...document.querySelectorAll('.wish')].map(x=>x.value.trim());
 if(!name||!selected||wishes.some(w=>!w)){msg('message','Completa el nombre, país y los tres deseos.',false);return}
 try{
  const x=await api('/api/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,country:selected,wishes})});
  localStorage.setItem(tokenKey,x.token);
  msg('message',`✅ ¡Inscripción confirmada, ${x.name}! País: ${x.country}.`,true);
 }catch(serverError){
  const db=staticDb();
  if(db.drawn){msg('message','El sorteo ya se realizó.',false);return}
  if(db.participants.some(p=>p.name.toLocaleLowerCase('es')===name.toLocaleLowerCase('es'))){msg('message','Ese nombre ya está registrado.',false);return}
  if(db.participants.some(p=>p.country===selected)){msg('message','Este país ya está ocupado.',false);return}
  const registrationToken=token();
  db.participants.push({name,country:selected,wishes,token:registrationToken,recipient:null});
  saveStaticDb(db);
  localStorage.setItem(tokenKey,registrationToken);
  msg('message',`✅ ¡Inscripción confirmada, ${name}! País: ${selected}.`,true);
 }
 $('register').reset();
 selected='';
 await refresh();
});

$('mine').addEventListener('click',async()=>{
 const registrationToken=localStorage.getItem(tokenKey);
 if(!registrationToken){$('result').textContent='No hay inscripción guardada en este navegador.';return}
 let r;
 try{r=await api('/api/my-result?token='+encodeURIComponent(registrationToken))}
 catch{
  const db=staticDb();
  const p=db.participants.find(x=>x.token===registrationToken);
  if(!p){$('result').textContent='No se encontró tu registro en este navegador.';return}
  const recipient=p.recipient?db.participants.find(x=>x.token===p.recipient):null;
  r={drawn:db.drawn,recipient};
 }
 const box=$('result');
 box.replaceChildren();
 const p=document.createElement('div');
 p.className='assignment';
 if(!r.drawn){p.textContent='⏳ Todavía no se ha realizado el sorteo.'}
 else{
  const h=document.createElement('h3');
  h.textContent='🎉 Le regalas a: '+r.recipient.name;
  const c=document.createElement('p');
  c.textContent='País: '+r.recipient.country;
  const ul=document.createElement('ol');
  r.recipient.wishes.forEach(w=>{const li=document.createElement('li');li.textContent=w;ul.append(li)});
  p.append(h,c,ul);
 }
 box.append(p);
});

$('draw').addEventListener('submit',async e=>{
 e.preventDefault();
 if(!confirm('¿Realizar el sorteo definitivo? No se puede repetir.'))return;
 try{
  const r=await api('/api/draw',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pin:$('pin').value})});
  msg('adminmsg',r.message,true);
 }catch(serverError){
  const db=staticDb();
  if($('pin').value!=='123456'){msg('adminmsg','PIN incorrecto.',false);return}
  if(db.drawn){msg('adminmsg','El sorteo ya se realizó.',false);return}
  if(db.participants.length!==9){msg('adminmsg','Deben registrarse las 9 personas antes del sorteo.',false);return}
  const a=[...db.participants];
  for(let i=a.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [a[i],a[j]]=[a[j],a[i]];
  }
  for(let i=0;i<a.length;i++)a[i].recipient=a[(i+1)%a.length].token;
  db.drawn=true;
  saveStaticDb(db);
  msg('adminmsg','Sorteo realizado. Cada participante puede consultar su asignación privada.',true);
 }
 $('pin').value='';
 refresh();
});

refresh();
setInterval(refresh,12000);
