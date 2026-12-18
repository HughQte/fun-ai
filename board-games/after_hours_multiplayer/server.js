'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const PORT = Number(process.env.PORT || 3000);
const rooms = new Map();
const assets = path.join(__dirname,'public');
const MAX_ROOM_AGE = 24*60*60*1000;
const TYPES = ['TRUTH','DARE','DRINK','CHALLENGE'];
const card = (type, prompt) => ({id:crypto.randomUUID(),type,prompt});
const baseCards = [
['TRUTH','What is the boldest romantic move you have ever made?'],
['TRUTH','What is a green flag that immediately attracts you?'],
['TRUTH','Have you ever flirted just to get something for free?'],
['TRUTH','What is your most awkward first-date memory?'],
['TRUTH','Would you rather make the first move or be pursued?'],
['TRUTH','Who here gives the best dating advice?'],
['TRUTH','Is kissing on the first date overrated?'],
['TRUTH','Can exes genuinely become close friends?'],
['TRUTH','Is chemistry more important than compatibility?'],
['TRUTH','Can a vacation romance become a serious relationship?'],
['TRUTH','Who here gives the strongest main-character energy?'],
['TRUTH','Name one thing from your partner makes you smile?'],
['TRUTH','Share your biggest goal for the next year.'],
['TRUTH','Recent song/movie makes you emotional.'],
['TRUTH','What is your love language.'],
['TRUTH','Describe your perfect date in three words.'],
['TRUTH','Random fact about you that you have not shared.'],
['TRUTH','Give the group a fully honest account of how your life is going right now.'],
['TRUTH','What is the worst advice you have ever given a friend?'],
['TRUTH','What is a friendship red flag to you?'],
['DARE','Show your signature dance move for 10 seconds.'],
['DARE','Hold an eye-contact contest with a willing player.'],
['DARE','Do a handstand for 10s! You can ask for help.'],
['DARE','Do a 10-second red-carpet walk.'],
['DARE','Invent a ridiculously romantic poem about a household object.'],
['DARE','Drink a mixed drink from the group providing.'],
['DARE','Act like an angry cat for 10 seconds.'],
['DARE','Exercise challenge - Group vote.'],
['DARE','Tell each person here one honest thing you have thought about them this month.'],
['DARE','Confess the most embarrassing thing you have done this year.'],
['DRINK','Take one sip.'],
['DRINK','Take up to two sips.'],
['DRINK','Everyone wearing black may take one sip.'],
['DRINK','Invite the player on your left to take one sip.'],
['DRINK','Anyone wearing paints drink.'],
['DRINK','Invite the player on your right to take up to two sips.'],
['DRINK','Players with the same first-name initial drink.'],
['DRINK','Everyone wearing glasses drink.'],
['DRINK','If anyone phone battery is below 50%.'],
['DRINK','State full name of people sit next to you.'],
['DRINK','All ladies drink!'],
['DRINK','All men drink!'],
['DRINK','All gym goers drink!'],
['CHALLENGE','No talking until the round finishes.'],
['CHALLENGE','Do no laughe for a round.'],
['CHALLENGE','Take turns naming car brands without repeating.'],
['CHALLENGE','Group chose a forbidden word for a round.'],
['CHALLENGE','Speak only in questions until the next round.'],
['CHALLENGE','Take turns naming countries, following alphabetical order.'],
['CHALLENGE','Take turns making animal sounds without repeating.'],
['CHALLENGE','Nobody can say "ok" for the next two rounds.']
].map(v=>card(...v));
const shuffle = (items) => {const arr=[...items];for(let i=arr.length-1;i>0;i--){let j=crypto.randomInt(i+1);[arr[i],arr[j]]=[arr[j],arr[i]]}return arr};
const newToken = () => crypto.randomBytes(24).toString('hex');
const codeGen = () => crypto.randomBytes(4).toString('hex').slice(0,6).toUpperCase();
function makeRoom(name){let code;do{code=codeGen()}while(rooms.has(code));const token=newToken();const r={code,host:token,players:[{token,name,connected:false}],started:false,deck:[],index:0,revealed:false,level:'both',extras:[],clients:new Map(),created:Date.now()};rooms.set(code,r);return {r,token}}
function err(status,message){const e=new Error(message);e.status=status;throw e}
function requireRoom(code){const r=rooms.get(String(code||'').trim().toUpperCase());if(!r)err(404,'Room not found. Check the code.');return r}
function authenticate(body){const r=requireRoom(body.room);const p=r.players.find(x=>x.token===body.token);if(!p)err(403,'Session not recognized. Rejoin using the invite link.');return {r,p}}
function lobbyPublic(r){return {room:r.code,started:r.started,hostPresent:r.players.some(p=>p.token===r.host),players:r.players.map((p,i)=>({name:p.name,order:i+1,online:p.connected})),level:r.level,custom:r.extras.map(x=>({...x})),currentIndex:r.index,total:r.deck.length,revealed:r.revealed,turnName:r.started?r.players[r.index%r.players.length]?.name:null,currentCard:r.started&&r.index<r.deck.length?{type:r.deck[r.index].type,level:r.deck[r.index].level,...(r.revealed?{prompt:r.deck[r.index].prompt}:{})}:null};}
function send(res,data,event='state'){res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)}
function notify(r){for(const [res,token] of r.clients){try{send(res,{...lobbyPublic(r),you:r.players.find(p=>p.token===token)?.name,isHost:token===r.host,yourTurn:r.started&&r.index<r.deck.length&&r.players[r.index%r.players.length]?.token===token})}catch{r.clients.delete(res)}}}
const json = (res,status,value) => {res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(value))};
function getBody(req){return new Promise((resolve,reject)=>{let s='';req.on('data',x=>{s+=x;if(s.length>25000){reject(Object.assign(new Error('Request too large'),{status:413}));req.destroy()}});req.on('end',()=>{try{resolve(JSON.parse(s||'{}'))}catch{reject(Object.assign(new Error('Invalid JSON'),{status:400}))}});req.on('error',reject)})}
function cleanName(x){const n=String(x||'').trim().replace(/\s+/g,' ');if(!n||n.length>30)err(400,'Enter a name (1–30 characters).');return n}
function hostOnly(r,p){if(p.token!==r.host)err(403,'Only the room host can do this.');}
async function api(req,res,url){const body=await getBody(req);let r,p;switch(url.pathname){
case '/api/create': {const name=cleanName(body.name);({r}=makeRoom(name));const token=r.host;return json(res,200,{room:r.code,token})}
case '/api/join': {r=requireRoom(body.room);if(r.started)err(409,'This round has started. Join the next room instead.');const name=cleanName(body.name);if(r.players.length>=20)err(409,'Room is full (20 players).');if(r.players.some(x=>x.name.toLowerCase()===name.toLowerCase()))err(409,'That name is already taken.');const token=newToken();r.players.push({token,name,connected:false});notify(r);return json(res,200,{room:r.code,token})}
case '/api/start': {({r,p}=authenticate(body));hostOnly(r,p);if(r.started)err(409,'Game already started.');if(r.players.length<2)err(409,'Invite at least one other player first.');r.level=['both','spicy','wild'].includes(body.level)?body.level:'both';r.deck=shuffle([...baseCards,...r.extras].filter(x=>r.level==='both'||r.level===x.level));r.index=0;r.revealed=false;r.started=true;notify(r);return json(res,200,{ok:true})}
case '/api/reveal': {({r,p}=authenticate(body));if(!r.started||r.index>=r.deck.length)err(409,'No current card.');if(r.players[r.index%r.players.length].token!==p.token)err(403,'Only the current player can reveal.');r.revealed=true;notify(r);return json(res,200,{ok:true})}
case '/api/next': {({r,p}=authenticate(body));if(!r.started||r.index>=r.deck.length)err(409,'Round is finished.');const active=r.players[r.index%r.players.length].token;if(p.token!==active&&p.token!==r.host)err(403,'Only the current player or host can advance.');if(!r.revealed&&p.token!==r.host)err(409,'Reveal before advancing, or ask the host to skip.');r.index+=1;r.revealed=false;notify(r);return json(res,200,{ok:true})}
case '/api/custom-add': {({r,p}=authenticate(body));hostOnly(r,p);if(r.started)err(409,'Customize between games.');if(r.extras.length>=100)err(400,'100 custom cards max.');const prompt=String(body.prompt||'').trim();if(prompt.length<3||prompt.length>350)err(400,'Card text must be 3–350 characters.');const type=String(body.type||'').toUpperCase(),level=String(body.level||'');if(!TYPES.includes(type)||!['spicy','wild'].includes(level))err(400,'Invalid card category or intensity.');r.extras.push(card(type,level,prompt));notify(r);return json(res,200,{ok:true})}
case '/api/custom-delete': {({r,p}=authenticate(body));hostOnly(r,p);if(r.started)err(409,'Customize between games.');r.extras=r.extras.filter(x=>x.id!==body.id);notify(r);return json(res,200,{ok:true})}
case '/api/rematch': {({r,p}=authenticate(body));hostOnly(r,p);if(!r.started)err(409,'Game has not started.');r.started=false;r.deck=[];r.index=0;r.revealed=false;notify(r);return json(res,200,{ok:true})}
default:err(404,'Endpoint not found.');
}}
const MIME={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.svg':'image/svg+xml'};
const server=http.createServer(async(req,res)=>{let url;try{url=new URL(req.url,'http://localhost');if(req.method==='GET'&&url.pathname==='/events'){const r=requireRoom(url.searchParams.get('room'));const token=url.searchParams.get('token');if(!r.players.some(p=>p.token===token))err(403,'Bad player session.');res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store, no-transform','Connection':'keep-alive','X-Accel-Buffering':'no'});r.clients.set(res,token);const p=r.players.find(x=>x.token===token);p.connected=true;notify(r);const heartbeat=setInterval(()=>{try{res.write(': ping\n\n')}catch{}},20000);req.on('close',()=>{clearInterval(heartbeat);r.clients.delete(res);p.connected=[...r.clients.values()].includes(token);notify(r)});return}
if(req.method==='POST'&&url.pathname.startsWith('/api/'))return await api(req,res,url);
if(req.method!=='GET')err(405,'Method not allowed.');let filename=url.pathname==='/'?'index.html':url.pathname.replace(/^\//,'');if(!['index.html','style.css','app.js'].includes(filename))err(404,'Not found.');const data=fs.readFileSync(path.join(assets,filename));res.writeHead(200,{'Content-Type':MIME[path.extname(filename)],'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});res.end(data);
}catch(e){if(!res.headersSent)json(res,e.status||500,{error:e.status?e.message:'Unexpected server error'});else res.end()}});
setInterval(()=>{for(const [code,r] of rooms)if(Date.now()-r.created>MAX_ROOM_AGE){for(const [res] of r.clients)res.end();rooms.delete(code)}},60*60*1000).unref();
server.listen(PORT,'0.0.0.0',()=>console.log(`After Hours running at http://localhost:${PORT}`));
