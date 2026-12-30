import swingUrl from './assets/sounds/punch-swing.wav';
import heroHurtUrl from './assets/sounds/hero-hurt.wav';
import dummyHitUrl from './assets/sounds/dummy-hit.wav';
import snowStep1Url from './assets/sounds/hero-step-snow-1.wav';
import snowStep2Url from './assets/sounds/hero-step-snow-2.wav';
import snowStep3Url from './assets/sounds/hero-step-snow-3.wav';
import snowStep4Url from './assets/sounds/hero-step-snow-4.wav';
import stoneStep1Url from './assets/sounds/hero-step-stone-1.wav';
import stoneStep2Url from './assets/sounds/hero-step-stone-2.wav';
import stoneStep3Url from './assets/sounds/hero-step-stone-3.wav';
import defeatUrl from './assets/sounds/defeat-sting.wav';
import arenaStartUrl from './assets/sounds/arena-start.wav';
import musicUrl from './assets/sounds/arena-theme.mp3';
// Free Fantasy SFX Pack by TomMusic — https://tommusic.itch.io/
import sword1 from './assets/sounds/sword-attack-1.wav';
import sword2 from './assets/sounds/sword-attack-2.wav';
import bow1 from './assets/sounds/bow-attack-1.wav';
import bow2 from './assets/sounds/bow-attack-2.wav';
import whip from './assets/sounds/torch-attack-strike-1.wav';
import dodge from './assets/sounds/dirt-jump.wav';
import skeletonStep1 from './assets/sounds/skeleton-step-1.wav';
import skeletonStep2 from './assets/sounds/skeleton-step-2.wav';
import skeletonHit1 from './assets/sounds/skeleton-hit-1.wav';
import skeletonHit2 from './assets/sounds/skeleton-hit-2.wav';
import skeletonHit3 from './assets/sounds/skeleton-hit-3.wav';
import skeletonDeath from './assets/sounds/skeleton-death.wav';
import bonePickupUrl from './assets/sounds/blood-pickup.wav';
import splat1 from './assets/sounds/blood-splat-1.wav';
import splat2 from './assets/sounds/blood-splat-2.wav';
import unlockUrl from './assets/sounds/lock-unlock.wav';
import gateUrl from './assets/sounds/gate-creak.wav';

export const sfx=(()=>{
  const clips={
    swing:[swingUrl],
    sword:[sword1,sword2],bow:[bow1,bow2],whip:[whip],
    dodge:[dodge],
    skeletonStep:[skeletonStep1,skeletonStep2],
    skeletonHit:[skeletonHit1,skeletonHit2,skeletonHit3],
    skeletonDeath:[skeletonDeath],
    bonePickup:[bonePickupUrl],
    splat:[splat1,splat2],
    unlock:[unlockUrl],
    gate:[gateUrl],
    heroHurt:[heroHurtUrl],
    dummyHit:[dummyHitUrl],
    snowStep:[snowStep1Url,snowStep2Url,snowStep3Url,snowStep4Url],
    stoneStep:[stoneStep1Url,stoneStep2Url,stoneStep3Url],
    defeat:[defeatUrl],
    arenaStart:[arenaStartUrl]
  };
  const pools=new Map(),warming=new WeakSet();
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  let enabled=true,unlocked=false;
  let heroStepTimer=0;
  let skeletonStepTimer=0,hitReady=0,deathReady=0,lastBoneSound=-Infinity;
  let context,musicBuffer,musicSource,musicOn=false;

  function poolFor(url,size=2){
    let pool=pools.get(url);
    if(!pool){
      pool=[];
      for(let i=0;i<size;i++){
        const voice=new Audio(url);
        voice.preload='auto';
        pool.push(voice);
      }
      pool.next=0;
      pools.set(url,pool);
    }
    return pool;
  }
  for(const [name,list] of Object.entries(clips)){
    const size=['snowStep','stoneStep','skeletonStep','skeletonHit','splat'].includes(name)?3:2;
    for(const url of list)poolFor(url,size);
  }

  function play(list,volume,rate=1){
    if(!enabled||volume<=.001)return;
    const pool=poolFor(list[Math.floor(Math.random()*list.length)]);
    // Prefer voices that are not busy warming up inside unlock().
    let voice=pool.find(v=>!warming.has(v)&&(v.paused||v.ended));
    if(!voice){
      for(let i=0;i<pool.length;i++){
        const candidate=pool[(pool.next+i)%pool.length];
        if(warming.has(candidate))continue;
        voice=candidate;pool.next=(pool.next+i+1)%pool.length;break;
      }
    }
    if(!voice){
      voice=pool[pool.next++%pool.length];
      try{voice.pause()}catch(_){}
    }
    warming.delete(voice);
    try{
      voice.pause();
      voice.currentTime=0;
      voice.volume=clamp(volume,0,1);
      voice.playbackRate=clamp(rate,.75,1.35);
      const started=voice.play();
      if(started?.catch)started.catch(()=>{});
    }catch(_){}
  }

  function falloff(x,y,hero){
    const distance=Math.hypot(x-hero.x,y-hero.y);
    return clamp(1-(distance-220)/650,0,1);
  }

  function release(voice){
    if(!warming.has(voice))return;
    warming.delete(voice);
    try{voice.pause();voice.currentTime=0;voice.volume=1}catch(_){}
  }
  // Browsers only allow sound after the first click; wake the pools inside that click.
  function unlock(){
    if(unlocked)return;
    unlocked=true;
    for(const pool of pools.values())for(const voice of pool){
      try{
        warming.add(voice);
        voice.volume=0;
        const started=voice.play();
        // A voice reused by play() before this settles is no longer warming.
        if(started?.then)started.then(()=>release(voice),()=>release(voice));
        else release(voice);
      }catch(_){warming.delete(voice)}
    }
  }

  function stopPools(){
    for(const pool of pools.values())for(const voice of pool){
      warming.delete(voice);
      try{voice.pause();voice.currentTime=0;voice.volume=1}catch(_){}
    }
  }
  function stopAll(){
    stopPools();
    stopMusic();
  }

  function reset(){
    heroStepTimer=0;
    skeletonStepTimer=0;hitReady=0;deathReady=0;lastBoneSound=-Infinity;
    stopPools();
  }

  function stopMusic(){
    musicSource?.stop();
    musicSource?.disconnect();
    musicSource=null;
  }
  async function loadMusic(){
    const response=await fetch(musicUrl);
    if(!response.ok)throw Error(`Music: ${response.status}`);
    const buffer=await context.decodeAudioData(await response.arrayBuffer());
    // Skip encoder silence and blend the tail into the opening on a sample boundary.
    const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i));
    const silent=i=>channels.every(data=>Math.abs(data[i])<.001);
    let start=0,end=buffer.length;
    while(start<end&&silent(start))start++;
    while(end>start&&silent(end-1))end--;
    const blend=Math.min(buffer.sampleRate*2,Math.floor((end-start)/4));
    if(!blend)throw Error('Empty soundtrack');
    for(const data of channels){
      for(let i=0;i<blend;i++){
        const angle=i/(blend-1)*Math.PI/2;
        data[end-blend+i]=data[end-blend+i]*Math.cos(angle)+data[start+i]*Math.sin(angle);
      }
    }
    return {buffer,start,blend,end};
  }
  async function playMusic(){
    if(!enabled||!musicOn||musicSource)return;
    try{
      context??=new AudioContext();
      await context.resume();
      const {buffer,start,blend,end}=await (musicBuffer??=loadMusic());
      if(!enabled||!musicOn||musicSource)return;
      const gain=context.createGain();
      gain.gain.value=.12;
      gain.connect(context.destination);
      musicSource=context.createBufferSource();
      musicSource.buffer=buffer;
      musicSource.loop=true;
      musicSource.loopStart=(start+blend)/buffer.sampleRate;
      musicSource.loopEnd=end/buffer.sampleRate;
      musicSource.connect(gain);
      musicSource.start(0,start/buffer.sampleRate);
    }catch(error){musicBuffer=null;console.warn('Ошибка фонового звука',error)}
  }
  function startAmbience(){
    musicOn=true;
    playMusic();
  }
  function stopAmbience(){
    musicOn=false;
    stopMusic();
  }
  // Called right after unlock() inside the mode button click.
  function startRound(mode,{jingle=true}={}){
    startAmbience();
    if(mode==='arena'&&jingle)play(clips.arenaStart,.5,1);
  }

  function swing(visual){
    const sounds=visual==='sword'?clips.sword:visual==='whip'?clips.whip:clips.swing;
    play(sounds,.32,.94+Math.random()*.12);
  }

  function heroHurt(){
    play(clips.heroHurt,.46,.96+Math.random()*.08);
  }

  function defeat(){
    play(clips.defeat,.62,1);
  }

  function dummyHit(x,y,hero){
    const volume=falloff(x,y,hero);
    if(volume<=.03)return;
    play(clips.dummyHit,.58*volume,.94+Math.random()*.12);
  }

  function skeletonHit(x,y,hero){
    const now=performance.now(),volume=falloff(x,y,hero);
    if(now<hitReady||volume<=.03)return;
    hitReady=now+70;
    play(clips.skeletonHit,.48*volume,.9+Math.random()*.18);
  }

  function skeletonDies(x,y,hero){
    const now=performance.now(),volume=falloff(x,y,hero);
    if(now<deathReady||volume<=.03)return;
    deathReady=now+100;
    play(clips.skeletonDeath,.5*volume,.94+Math.random()*.12);
  }

  function updateSkeleton(dt,skeleton,hero){
    if(!enabled||!skeleton?.hp)return;
    const moving=Math.hypot(skeleton.vx||0,skeleton.vy||0)>35;
    if(!moving){skeletonStepTimer=Math.min(skeletonStepTimer,.1);return}
    skeletonStepTimer-=dt;
    if(skeletonStepTimer>0)return;
    skeletonStepTimer=.34+Math.random()*.1;
    const volume=falloff(skeleton.x,skeleton.y,hero);
    if(volume>.03)play(clips.skeletonStep,.34*volume,.9+Math.random()*.18);
  }

  function updateHeroFootsteps(dt,hero,snow){
    if(!enabled)return;
    const moving=Math.hypot(hero.vx,hero.vy)>35;
    if(!moving){heroStepTimer=Math.min(heroStepTimer,.1);return;}
    heroStepTimer-=dt;
    if(heroStepTimer>0)return;
    heroStepTimer=.29+Math.random()*.07;
    play(snow?clips.snowStep:clips.stoneStep,snow?.24:.42,.94+Math.random()*.12);
  }

  return {
    unlock,reset,swing,heroHurt,defeat,
    dummyHit,updateHeroFootsteps,startRound,stopAmbience,stopAll,
    skeletonHit,skeletonDies,updateSkeleton,
    bonePickup:()=>{
      const now=performance.now();
      if(now-lastBoneSound<85)return;
      lastBoneSound=now;
      play(clips.bonePickup,.42,1.02);
    },
    splat:(x,y,hero,big=false)=>play(clips.splat,(big?.4:.27)*falloff(x,y,hero),.92+Math.random()*.16),
    unlockSound:()=>play(clips.unlock,.32,1.05),
    gate:()=>play(clips.gate,.25,.98),
    shoot:()=>play(clips.bow,.34),
    dodge:()=>play(clips.dodge,.29,1.2),
    get enabled(){return enabled},
    set enabled(value){
      enabled=!!value;
      if(!enabled)stopAll();
      else if(musicOn)playMusic();
    }
  };
})();
