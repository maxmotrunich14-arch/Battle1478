import {schoolNames,tierTalents,canLearn,tierLearned} from './darkTalents.js';
import {portraits} from './art/levels.js';
import {subArt} from './upgradeArt.js';
import {icon} from './talentBar.js';
import './paths.css';

const marks=[
  '<path d="M4 22h19a5 5 0 1 0-2-10 7 7 0 0 0-13 2H6a4 4 0 1 0 0 8M8 26h10M13 30h9"/>',
  '<path d="M16 28V3m-5 6 5-6 5 6M9 27 5 10l-3 6m3-6 6 4m12 13 4-17 3 6m-3-6-6 4"/>',
  '<path d="M1 16Q16-2 31 16 16 34 1 16ZM16 2v6m0 16v6"/><circle cx="16" cy="16" r="5"/>'
];
export function createPaths(panel,choose,onBack=()=>{}){
  let state,last='',sealTimer;
  function render(){
    if(!state)return;
    const {xp,level,branch:view,talents:learned}=state;
    const hint='Для следующего уровня изучи один талант предыдущего.';
    panel.dataset.school=view;
    panel.innerHTML=`
      <header><h2>Путь героя</h2><span>Уровень ${level}　◆　Очки талантов: ${state.infiniteTalents?'∞':xp}</span><button data-close aria-label="Закрыть">×</button></header>
      <div class="chosen-path"><img src="${portraits[view][state.arenaMode?Math.max(0,level-1):1]}" alt="">${schoolNames[view]} · до конца матча</div>
      ${portraits[view].map((url,i)=>`<section class="tier">
        <div class="form">${state.arenaMode&&i>=level?'◇':`<img src="${url}" alt="${schoolNames[view]}, уровень ${i+1}">`}<strong>Ур. ${i+1}</strong></div>
        ${tierTalents(view,i,state.arenaMode).map((t,j)=>{
          if(state.arenaMode&&i&&!tierLearned(state,view,i-1))
            return `<div class="mystery" aria-label="Изучи талант уровня ${i}"><span>?</span></div>`;
          const known=learned.includes(t.id),locked=!canLearn(state,view,t.id);
          return `<button class="ability" data-learn="${t.id}" ${locked?'disabled':''} aria-pressed="${known}">
            ${state.arenaMode?icon(t.id):`<svg viewBox="0 0 32 32" aria-hidden="true">${marks[j]}</svg>`}
            <strong>${t.name}</strong><em>${t.kind}</em><span>${t.text}</span>
            <b>${known?'✓ Изучено':i&&!tierLearned(state,view,i-1)?`Нужен ур. ${i}`:`◆ ${t.cost??1} очко таланта`}</b>
          </button>`;
        }).join('')}
       </section>`).join('')}
      <footer><span>${hint}</span>
      ${state.arenaMode?'':'<button data-back>← Подклассы</button>'}
      <button data-close>Закрыть · E</button></footer>`;
  }
  function animateSeal(branch){
    if(state.arenaMode){
      const badge=panel.querySelector('.chosen-path');
      badge.insertAdjacentHTML('afterbegin',`<svg width="36" viewBox="0 0 120 120" aria-hidden="true">${subArt[state.subclass]}</svg>`);
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        badge.animate([{background:'#daba692b'},{background:'transparent'}],450);
      return;
    }
    clearTimeout(sealTimer);
    panel.querySelector('.class-seal')?.remove();
    const seal=document.createElement('div');
    seal.className='class-seal';
    const icon=state.arenaMode?`<svg width="100" viewBox="0 0 120 120">${subArt[state.subclass]}</svg>`:`<img src="${portraits[branch][2]}" alt="">`;
    seal.innerHTML=`<span class="seal-rays"></span><span class="seal-mark">${icon}</span>
      <strong>${schoolNames[branch]}</strong><small>ПОДКЛАСС ЗАКРЕПЛЁН ДО КОНЦА МАТЧА</small>`;
    panel.inert=true;
    panel.append(seal);
    sealTimer=setTimeout(()=>{seal.remove();panel.inert=false;panel.querySelector('button')?.focus()},matchMedia('(prefers-reduced-motion: reduce)').matches?0:1750);
  }
  panel.onclick=e=>{
    const b=e.target.closest('button');
    if(e.target===panel||b?.hasAttribute('data-close')){
      if(state?.arenaMode&&panel.open)return;
      return panel.close();
    }
    if(!b||b.disabled)return;
    if(b.hasAttribute('data-back')){panel.close();onBack();return}
    choose(state.branch,b.dataset.learn);
  };
  return {
    get open(){return panel.open},
    reset(){panel.close();state=null;last='';panel.inert=false;clearTimeout(sealTimer)},
    sync(p){
      const key=[p.branch,p.level,p.xp,p.infiniteTalents,(p.talents??[]).join(',')].join('/');
      const up=p.arenaMode&&state&&p.level>state.level;
      state=p;
      if(key!==last&&panel.open)render();
      if(up&&panel.open&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        panel.querySelector('.chosen-path img')?.animate([
          {filter:'brightness(1.35)'},{filter:'none'}
        ],320);
      }
      last=key;
    },
    close(){panel.close()},
    show(animate=false){
      if(!state?.subclass)return;
      clearTimeout(sealTimer);panel.inert=false;
      render();panel.showModal();panel.scrollTop=0;
      if(animate)animateSeal(state.branch);
    }
  };
}
