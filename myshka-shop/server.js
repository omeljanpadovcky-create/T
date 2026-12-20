'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ROOT = __dirname, PUBLIC = path.join(ROOT,'public'), DATA = path.join(ROOT,'data');
const PORT = Number(process.env.PORT || 3000), ADMIN_PASSWORD = process.env.MYSHKA_ADMIN_PASSWORD;
if (!ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) { console.error('MYSHKA_ADMIN_PASSWORD must contain at least 12 characters.'); process.exit(1); }
fs.mkdirSync(DATA,{recursive:true});
const productsFile=path.join(DATA,'products.json'), ordersFile=path.join(DATA,'orders.json');
const seed=[
{id:'p1',name:'Неонова лампа MOON',category:'Гаджети',price:799,stock:12,emoji:'🌙',description:'Атмосферне світло для кімнати та робочого столу.',active:true},
{id:'p2',name:'Міні Bluetooth-колонка',category:'Гаджети',price:649,stock:8,emoji:'🔊',description:'Компактна колонка для музики вдома й у дорозі.',active:true},
{id:'p3',name:'Качка-антистрес',category:'Приколи',price:189,stock:25,emoji:'🦆',description:'Маленький подарунок, який викликає усмішку.',active:true},
{id:'p4',name:'Футболка NO BORING DAYS',category:'Стиль',price:599,stock:15,emoji:'👕',description:'Повсякденна футболка з характером.',active:true},
{id:'p5',name:'Проєктор зоряного неба',category:'Гаджети',price:1099,stock:6,emoji:'✨',description:'Перетвори кімнату на маленький космос.',active:true},
{id:'p6',name:'Килимок для миші XL',category:'Аксесуари',price:399,stock:20,emoji:'🖱️',description:'Великий килимок для сетапу та геймінгу.',active:true},
{id:'p7',name:'Набір стікерів MYSHKA',category:'Аксесуари',price:129,stock:40,emoji:'🎨',description:'Стікери для ноутбука, телефону й блокнота.',active:true},
{id:'p8',name:'Кубик-рішення',category:'Приколи',price:149,stock:18,emoji:'🎲',description:'Коли не можеш вирішити — довір це кубику.',active:true}];
if(!fs.existsSync(productsFile))fs.writeFileSync(productsFile,JSON.stringify(seed,null,2));
if(!fs.existsSync(ordersFile))fs.writeFileSync(ordersFile,'[]');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8')),write=(f,v)=>fs.writeFileSync(f,JSON.stringify(v,null,2));
const sessions=new Map(),mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8'};
function send(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));}
function readBody(req){return new Promise((resolve,reject)=>{let raw='';req.on('data',c=>{raw+=c;if(raw.length>100000){reject(new Error('Завеликий запит'));req.destroy();}});req.on('end',()=>{try{resolve(raw?JSON.parse(raw):{});}catch{reject(new Error('Некоректний JSON'));}});req.on('error',reject);});}
function isAdmin(req){const t=(req.headers.authorization||'').replace(/^Bearer\s+/i,'');return sessions.has(t);}
const server=http.createServer(async(req,res)=>{try{
const url=new URL(req.url,'http://localhost');
if(req.method==='GET'&&url.pathname==='/api/health')return send(res,200,{ok:true,app:'MYSHKA SHOP'});
if(req.method==='GET'&&url.pathname==='/api/products')return send(res,200,read(productsFile).filter(p=>p.active));
if(req.method==='POST'&&url.pathname==='/api/orders'){
const b=await readBody(req),items=Array.isArray(b.items)?b.items:[];
if(!b.name||!b.phone||!b.city||!b.delivery||!items.length)return send(res,400,{error:'Заповни всі поля та додай товари.'});
if(String(b.name).length>100||String(b.phone).length>50||String(b.city).length>120||String(b.address||'').length>250)return send(res,400,{error:'Перевір довжину полів.'});
const ps=read(productsFile),orderItems=[];let total=0;
for(const it of items){const p=ps.find(x=>x.id===it.id&&x.active),qty=Math.max(1,Math.min(20,Math.floor(Number(it.qty)||1)));if(!p)return send(res,400,{error:'Товар більше недоступний.'});if(p.stock<qty)return send(res,409,{error:'Недостатньо товару: '+p.name});orderItems.push({id:p.id,name:p.name,price:p.price,qty});total+=p.price*qty;}
for(const it of orderItems)ps.find(p=>p.id===it.id).stock-=it.qty;write(productsFile,ps);
const os=read(ordersFile),o={id:'MS-'+Date.now().toString(36).toUpperCase(),createdAt:new Date().toISOString(),status:'Нове',name:String(b.name),phone:String(b.phone),city:String(b.city),delivery:String(b.delivery),address:String(b.address||''),note:String(b.note||'').slice(0,500),items:orderItems,total};os.unshift(o);write(ordersFile,os);
return send(res,201,{ok:true,orderId:o.id,message:'Замовлення прийнято.'});}
if(req.method==='POST'&&url.pathname==='/api/admin/login'){const b=await readBody(req),a=Buffer.from(String(b.password||'')),e=Buffer.from(ADMIN_PASSWORD);if(a.length!==e.length||!crypto.timingSafeEqual(a,e))return send(res,401,{error:'Неправильний пароль'});const token=crypto.randomBytes(32).toString('hex');sessions.set(token,true);return send(res,200,{token});}
if(url.pathname.startsWith('/api/admin/')){if(!isAdmin(req))return send(res,401,{error:'Потрібен вхід адміністратора'});
if(req.method==='GET'&&url.pathname==='/api/admin/orders')return send(res,200,read(ordersFile));
if(req.method==='GET'&&url.pathname==='/api/admin/products')return send(res,200,read(productsFile));
if(req.method==='POST'&&url.pathname==='/api/admin/products'){const b=await readBody(req);if(!b.name||!Number.isFinite(Number(b.price))||Number(b.price)<1)return send(res,400,{error:'Назва й коректна ціна обов’язкові'});const ps=read(productsFile),p={id:'p'+crypto.randomBytes(5).toString('hex'),name:String(b.name).slice(0,100),category:String(b.category||'Інше').slice(0,40),price:Math.round(Number(b.price)),stock:Math.max(0,Math.floor(Number(b.stock)||0)),emoji:String(b.emoji||'📦').slice(0,8),description:String(b.description||'').slice(0,300),active:true};ps.unshift(p);write(productsFile,ps);return send(res,201,p);}
const m=url.pathname.match(/^\/api\/admin\/orders\/([^/]+)$/);if(req.method==='PATCH'&&m){const b=await readBody(req),os=read(ordersFile),o=os.find(x=>x.id===m[1]);if(!o)return send(res,404,{error:'Замовлення не знайдено'});o.status=String(b.status||'В обробці').slice(0,40);write(ordersFile,os);return send(res,200,o);}return send(res,404,{error:'Невідомий маршрут'});}
const rel=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname.slice(1)),file=path.resolve(PUBLIC,rel);
if(file!==path.join(PUBLIC,'index.html')&&!file.startsWith(PUBLIC+path.sep))return send(res,403,{error:'Forbidden'});
fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);return res.end('Not found');}res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});res.end(data);});
}catch(err){console.error(err);if(!res.headersSent)send(res,500,{error:'Помилка сервера'});}});
server.listen(PORT,'127.0.0.1',()=>console.log('MYSHKA SHOP running at http://127.0.0.1:'+PORT));
