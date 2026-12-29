import {TAU,worldScale} from './arena.js';

const ring=725*worldScale;
const polar=(a,r)=>({x:r*Math.cos(a),y:r*Math.sin(a)});
const calls=[
  'Подходите! Смотрите бой!',
  'Примите участие в мясорубке!',
  'Вход — всего пять костей!',
  'Кто одолеет слабака, получит приз!',
  'Не стойте у ворот! У стены лучше видно!',
  'Ставлю ребро на победу скелетов!'
];
const remarks=['Да!','Не очень интересно…','Я бы и лучше сражался!','Эх…','Слабо!','Вот это удар!','Давай ещё!'];
export function spectatorLine(random=Math.random){
  if(random()<.001)return 'Я жену и то сильнее бью!';
  return remarks[Math.floor(random()*remarks.length)];
}

// Join the circular street at the first intersection on each house route.
export function spectatorRoutes(houses,random=Math.random){
  const entries=houses.map(home=>{
    let last=home.route.findIndex(p=>Math.hypot(p.x,p.y)<=ring+14);
    if(last<0)last=home.route.length-2;
    const path=home.route.slice(0,Math.max(1,last+1));
    const p=path.at(-1);
    return {home,path,angle:Math.atan2(p.y,p.x)};
  });
  const byHouse=new Map(entries.map(e=>[e.home,e]));
  return function walk(home,busy){
    const start=byHouse.get(home),direction=random()<.5?-1:1;
    const desired=(busy ? .13 : .35)+random()*(busy ? .35 : 1.55);
    let exit=start,arc=0,best=Infinity;
    for(const e of entries){
      if(e===start)continue;
      const distance=((e.angle-start.angle)*direction+TAU)%TAU;
      if(distance<.08)continue;
      const error=Math.abs(distance-desired)+random()*.12;
      if(error<best){best=error;exit=e;arc=distance}
    }
    if(!arc)arc=TAU;
    const steps=Math.ceil(arc/.045),radius=ring-direction*(64+random()*28);
    const path=start.path.slice();
    const watchAt=.25+random()*.5;
    for(let i=0;i<=steps;i++){
      const angle=start.angle+direction*arc*i/steps;
      const watch=!busy&&Math.abs(i/steps-watchAt)<.5/steps&&Math.abs(Math.sin(2*angle))>.3;
      const bypass=Math.max(0,1-Math.abs(Math.sin(2*angle))/.6);
      const point=polar(angle,watch?ring-116:radius+bypass*bypass*145);
      if(watch)point.pause=2+random()*6;
      path.push(point);
    }
    path.push(...exit.path.slice().reverse());
    return {path,join:start.path.length};
  };
}

export function createCallers(make){
  const people=Array.from({length:4},(_,i)=>{
    const angle=.27+i*TAU/4;
    return Object.assign(make(polar(angle,ring)),{angle,dir:i%2?1:-1,pace:.9+i*.06});
  });
  let delay=1,turn=0,speaker=null,comment=false;
  function update(dt,spectators=[],fighting=false){
    delay-=dt;
    if(speaker?.home&&(!speaker.holding||!fighting)){
      speaker=null;delay=.5;
    }
    if(delay<=0){
      if(speaker){
        if(!speaker.home)speaker.holding=false;
        speaker=null;delay=fighting?1:3.5;
      }
      else{
        const watching=fighting&&comment?spectators.filter(u=>u.holding&&u.pause>1.8):[];
        if(watching.length){
          speaker=watching[Math.floor(Math.random()*watching.length)];
          speaker.call=spectatorLine();
          delay=Math.min(speaker.pause,2.6);
          comment=false;
        }else{
          speaker=people[turn%people.length];
          speaker.holding=true;
          speaker.call=calls[turn++%calls.length];
          delay=3.2;
          comment=true;
        }
      }
    }
    for(const p of people){
      if(!p.holding)p.angle+=p.dir*90*p.pace*dt/ring;
      Object.assign(p,polar(p.angle,ring-26));
      p.facing=Math.sign(p.holding?-p.x:-Math.sin(p.angle)*p.dir)||1;
    }
  }
  function drawCall(c,focus,halfWidth,halfHeight){
    if(!speaker)return;
    const {x,y,call}=speaker,scale=focus.scale;
    if(Math.abs(x-focus.x)>halfWidth||Math.abs(y-focus.y)>halfHeight)return;
    c.save();
    c.font='bold 13px Georgia';
    const w=Math.min(c.measureText(call).width+22,2*halfWidth*scale-14);
    const limit=halfWidth-(w/2+6)/scale;
    const cx=Math.max(focus.x-limit,Math.min(focus.x+limit,x));
    const below=y-100<focus.y-halfHeight+48/scale;
    c.translate(cx,below?y+42+22/scale:y-100-22/scale);
    c.scale(1/scale,1/scale);
    c.fillStyle='#161321f2';c.strokeStyle=speaker.home?'#a6dae0':'#edbb70';c.lineWidth=1.5;
    c.beginPath();c.roundRect(-w/2,-14,w,28,6);c.fill();c.stroke();
    const edge=below?-14:14,tail=(x-cx)*scale;
    c.beginPath();c.moveTo(tail-5,edge);c.lineTo(tail,edge*1.6);c.lineTo(tail+5,edge);c.fill();c.stroke();
    c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffe6af';
    c.fillText(call,0,0,w-12);
    c.restore();
  }
  return {people,update,drawCall};
}
