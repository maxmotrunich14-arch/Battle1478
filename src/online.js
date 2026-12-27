import './online.css';
import {buildArena,drawGates,drawFires,worldScale} from './arena.js';
import {drawPlayer,player} from './player.js';
import {storage} from './settings.js';
import {advance,reconcile} from './networkMovement.js';

const $=id=>document.getElementById(id);
const canvas=$('field'),c=canvas.getContext('2d'),map=buildArena();
const keys=new Set(),actors=new Map(),colors=['#ffcf79','#84eaff','#a6ff9c','#ff9ac7'];
const pending=[],outgoing=[];
let ws,room,stick,sequence=0,lastSent=0,previous=0;
$('nick').value=storage.read('arena-nick','');
function send(data){
  if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify(data));
}
function menu(){
  room=null;
  pending.length=outgoing.length=sequence=lastSent=0;
  actors.clear();
  resetInput();
  $('hud').hidden=true;
  $('lobby').hidden=false;
}
function enter(type,code){
  const name=$('nick').value.trim();
  if(!name){
    $('error').textContent='Введите имя игрока';
    $('nick').focus();
    return;
  }
  storage.write('arena-nick',name);
  $('error').textContent='';
  send({type,name,code,title:$('title').value.trim()});
}
$('create').onsubmit=e=>{e.preventDefault();enter('create')};
$('join').onsubmit=e=>{e.preventDefault();enter('join',$('code').value.trim().toUpperCase())};
$('leave').onclick=()=>send({type:'leave'});
$('invite').onclick=async()=>{
  const code=room.code;
  try{
    await navigator.clipboard.writeText(code);
    $('invite').textContent='Скопировано';
    setTimeout(()=>{if(room?.code===code)$('invite').textContent=`Код: ${code}`},1300);
  }catch{prompt('Код комнаты',code)}
};
function showList({list,capacity}){
  $('count').textContent=list.length;
  $('list').replaceChildren(...list.map(r=>{
    const row=document.createElement('div');
    row.className='row';
    const title=document.createElement('strong'),count=document.createElement('span'),button=document.createElement('button');
    title.textContent=r.title;
    count.textContent=`${r.count}/${capacity}`;
    button.disabled=r.count>=capacity;
    button.textContent=button.disabled?'Занято':'Войти';
    button.onclick=()=>enter('join',r.code);
    row.append(title,count,button);
    return row;
  }));
}
function receive(m){
  if(m.type==='list')showList(m);
  if(m.type==='error')$('error').textContent=m.text;
  if(m.type==='left')menu();
  if(m.type==='joined'){
    room=m;
    document.activeElement?.blur();
    $('lobby').hidden=true;
    $('hud').hidden=false;
    $('room').textContent=m.title;
    $('invite').textContent=`Код: ${m.code}`;
    $('size').textContent='';
  }
  if(m.type==='state'&&room){
    const size=`${m.players.length}/${room.capacity}`;
    if($('size').textContent!==size)$('size').textContent=size;
    for(const id of actors.keys())if(!m.players.some(p=>p.id===id))actors.delete(id);
    for(const p of m.players){
      if(!actors.has(p.id)){
        const actor=p.id===room.id?player:{speed:186,hurtFlash:0};
        actors.set(p.id,Object.assign(actor,p,{walk:0,vx:0,vy:0}));
      }
      actors.get(p.id).target=p;
      if(p.id===room.id)reconcile(player,p,pending);
    }
  }
}
function connected(on){
  $('status').textContent=on?'● В сети':'Подключение…';
  $('status').classList.toggle('online',on);
  for(const b of document.querySelectorAll('form button'))b.disabled=!on;
}
async function connectionError(){
  try{
    const res=await fetch('/healthz',{cache:'no-store',signal:AbortSignal.timeout(5000)});
    if(res.ok&&res.headers.get('content-type')?.includes('application/json')&&
        (await res.json()).service==='arena-rooms')
      return 'Сервер отвечает, но WebSocket /rooms недоступен. Проверьте настройки хостинга.';
    if(res.ok||res.status===404)
      return 'Сервер комнат не найден. Для игры нужен Node.js Web Service с командой npm start.';
    return `Сервер временно недоступен (HTTP ${res.status}). Попробуйте позже.`;
  }catch{
    return 'Сервер не отвечает. Проверьте соединение и повторите попытку.';
  }
}
function connect(attempt=1){
  $('retry').hidden=true;
  $('error').textContent='';
  connected(false);
  if(!['http:','https:'].includes(location.protocol)){
    $('status').textContent='Нет связи';
    $('error').textContent='Откройте игру по адресу сервера, а не из файла.';
    return;
  }
  const socket=ws=new WebSocket(`${location.protocol==='https:'?'wss':'ws'}://${location.host}/rooms`);
  const timer=setTimeout(()=>socket.close(),20000);
  socket.onmessage=e=>{
    const m=JSON.parse(e.data);
    if(m.type==='list'){
      clearTimeout(timer);
      connected(true);
      attempt=0;
    }
    receive(m);
  };
  socket.onclose=async()=>{
    clearTimeout(timer);
    menu();
    connected(false);
    showList({list:[]});
    if(attempt<3){
      $('error').textContent=`Нет связи. Повторное подключение (${attempt+1}/3)…`;
      setTimeout(()=>connect(attempt+1),2500);
      return;
    }
    $('status').textContent='Нет связи';
    $('error').textContent=await connectionError();
    $('retry').hidden=false;
  };
}
$('retry').onclick=()=>connect();
connect();

function resetInput(){
  keys.clear();
  stick=null;
  if(room&&outgoing.length)flush(performance.now());
}
window.addEventListener('blur',resetInput);
window.addEventListener('keydown',e=>{
  if(!room)return;
  if(e.code==='Escape')send({type:'leave'});
  if(e.code.startsWith('Arrow'))e.preventDefault();
  keys.add(e.code);
});
window.addEventListener('keyup',e=>keys.delete(e.code));
canvas.onpointerdown=e=>{
  if(!room||stick)return;
  canvas.setPointerCapture(e.pointerId);
  stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};
};
canvas.onpointermove=e=>{
  if(stick?.id!==e.pointerId)return;
  const x=e.clientX-stick.x,y=e.clientY-stick.y,n=Math.max(42,Math.hypot(x,y));
  stick.dx=x/n;stick.dy=y/n;
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(stick?.id===e.pointerId)stick=null;
};
const pressed=(a,b)=>Number(keys.has(a)||keys.has(b));
function flush(now){
  send({type:'move',inputs:outgoing});
  outgoing.length=0;
  lastSent=now;
}
function input(now,dt){
  const x=stick?.dx??pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft');
  const y=stick?.dy??pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp');
  const oldX=player.x,oldY=player.y;
  if((x||y)&&dt>0&&pending.length<480){
    const ms=dt*1000;
    advance(player,x,y,ms);
    const last=outgoing.at(-1);
    if(last&&last.x===x&&last.y===y&&last.ms+ms<=100){
      last.ms+=ms;
    }else{
      const command={seq:++sequence,x,y,ms};
      pending.push(command);
      outgoing.push(command);
    }
  }
  if(outgoing.length&&(now-lastSent>=33||outgoing.length===8))flush(now);
  player.vx=(player.x-oldX)/(dt||1);
  player.vy=(player.y-oldY)/(dt||1);
  player.walk+=Math.hypot(player.x-oldX,player.y-oldY)*.085;
}
function resize(){
  const dpr=Math.min(2,devicePixelRatio);
  canvas.width=innerWidth*dpr;
  canvas.height=innerHeight*dpr;
  c.scale(dpr,dpr);
}
resize();
window.addEventListener('resize',resize);
function frame(now){
  const dt=Math.min(.1,(now-previous)/1000);
  previous=now;
  if(room&&actors.has(room.id))input(now,dt);
  for(const p of actors.values()){
    if(p===player)continue;
    const t=p.target,k=1-Math.exp(-22*dt),x=(t.x-p.x)*k,y=(t.y-p.y)*k;
    p.x+=x;p.y+=y;p.facing=t.facing;
    p.vx=x/(dt||1);p.vy=y/(dt||1);
    p.walk+=Math.hypot(x,y)*.085;
  }
  c.fillStyle='#090d16';c.fillRect(0,0,innerWidth,innerHeight);
  c.save();
  c.translate(innerWidth/2,innerHeight/2);
  const scale=room?Math.min(1.1,Math.max(.58,innerWidth/1350)):.64;
  c.scale(scale,scale);
  if(room)c.translate(-player.x,-player.y);
  c.save();
  c.scale(worldScale,worldScale);
  c.drawImage(map,-900,-900,1800,1800);
  drawGates(c);drawFires(c,now/1000);
  c.restore();
  for(const p of [...actors.values()].sort((a,b)=>a.y-b.y)){
    drawPlayer(c,p);
    c.save();
    c.translate(p.x,p.y-55);
    c.scale(1/scale,1/scale);
    c.textAlign='center';c.font='bold 14px system-ui';
    c.fillStyle=colors[p.id];c.strokeStyle='#080c15';c.lineWidth=4;
    const label=p.target.name+(p===player?' · Вы':'');
    c.strokeText(label,0,0);c.fillText(label,0,0);
    c.restore();
  }
  c.restore();
  if(stick){
    c.strokeStyle='#fff9';c.beginPath();c.arc(stick.x,stick.y,42,0,Math.PI*2);c.stroke();
    c.fillStyle='#fff9';c.beginPath();c.arc(stick.x+42*stick.dx,stick.y+42*stick.dy,14,0,Math.PI*2);c.fill();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
