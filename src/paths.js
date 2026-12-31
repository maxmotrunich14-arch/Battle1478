import {heroSchoolNames as schoolNames,tierTalents} from './heroTree.js';
import {portraits} from './art/levels.js';
import {icon} from './talentIcons.js';
import './paths.css';

const marks=[
  '<path d="M4 22h19a5 5 0 1 0-2-10 7 7 0 0 0-13 2H6a4 4 0 1 0 0 8M8 26h10M13 30h9"/>',
  '<path d="M16 28V3m-5 6 5-6 5 6M9 27 5 10l-3 6m3-6 6 4m12 13 4-17 3 6m-3-6-6 4"/>',
  '<path d="M1 16Q16-2 31 16 16 34 1 16ZM16 2v6m0 16v6"/><circle cx="16" cy="16" r="5"/>'
];
export function createPaths(panel,onBack=()=>{}){
  function render(state){
    const {branch:view}=state;
    const level=1;
    const hint='Только просмотр. Прокачка отключена.';
    panel.dataset.school=view;
    panel.innerHTML=`
      <header><h2>Путь героя</h2><span>Просмотр талантов</span><button data-close aria-label="Закрыть">×</button></header>
      <div class="chosen-path"><img src="${portraits[view][state.arenaMode?Math.max(0,level-1):1]}" alt="">${schoolNames[view]}</div>
      ${portraits[view].map((url,i)=>`<section class="tier">
        <div class="form">${state.arenaMode&&i>=level?'◇':`<img src="${url}" alt="${schoolNames[view]}, уровень ${i+1}">`}<strong>Ур. ${i+1}</strong></div>
        ${tierTalents(view,i,state.arenaMode).map((t,j)=>{
          if(state.arenaMode&&i)
            return `<div class="mystery" aria-label="Недоступно"><span>?</span></div>`;
          return `<button class="ability" data-learn="${t.id}" disabled aria-pressed="false">
            ${state.arenaMode?icon(t.id):`<svg viewBox="0 0 32 32" aria-hidden="true">${marks[j]}</svg>`}
            <strong>${t.name}</strong><em>${t.kind}</em><span>${t.text}</span>
            <b>Только просмотр</b>
          </button>`;
        }).join('')}
       </section>`).join('')}
      <footer><span>${hint}</span>
      ${state.arenaMode?'':'<button data-back>← Подклассы</button>'}
      <button data-close>Закрыть · E</button></footer>`;
  }
  panel.onclick=e=>{
    const b=e.target.closest('button');
    if(e.target===panel||b?.hasAttribute('data-close'))return panel.close();
    if(!b||b.disabled)return;
    if(b.hasAttribute('data-back')){panel.close();onBack();return}
  };
  return {
    get open(){return panel.open},
    reset(){panel.close()},
    close(){panel.close()},
    show(branch,arenaMode){
      render({branch,arenaMode});
      panel.showModal();
      panel.scrollTop=0;
    }
  };
}
