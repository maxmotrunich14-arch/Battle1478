import {subArt} from './upgradeArt.js';

import {branches} from './progression/schools.js';
export {branches};
const lockShape=`<path d="M7.6 10.2V7.6a4.4 4.4 0 0 1 8.8 0v2.6" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/><rect x="4.4" y="10" width="15.2" height="11" rx="2.8" fill="currentColor"/><path d="M12 14.2a1.6 1.6 0 0 0-.9 2.9v1.2h1.8v-1.2a1.6 1.6 0 0 0-.9-2.9Z" fill="#16110a"/>`;
const lockIcon=`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${lockShape}</svg>`;

const icons={
  archer:`<path d="M5 10 22 8 35 12 42 19 46 32 44 49" stroke="#aa622f" stroke-width="6" fill="none"/>
    <path d="M5 8 22 6 36 11 43 18 48 32 46 49" stroke="#ffdc88" stroke-width="3" fill="none"/>
    <path d="M5 8 10 44 46 49" stroke="#d9efe4" stroke-width="1.5" fill="none"/>
    <path d="M7 47 47 7" stroke="#fff1bc" stroke-width="3"/>
    <path d="M36 5 53 1 49 18 44 10Z M3 42V32L13 40 22 50H12L3 51Z" fill="currentColor"/>
    <path d="m53 1-9 9-8-5Z" fill="white"/>`,
  mage:`<path d="M11 50 34 19" stroke="#ad713c" stroke-width="7"/>
    <path d="M9 49 32 18" stroke="#ffe49e" stroke-width="2"/>
    <path d="M19 9 27 21 40 26 32 30 23 26 17 17Z" fill="#f7bd62"/>
    <path d="m28 8 15-6 5 15-12 6-9-7Z" fill="currentColor"/>
    <path d="m43 2-7 12-8-6Z" fill="white"/><path d="m36 14 12 3-12 6Z" fill="#3a77d4"/>
    <path d="m9 9 2 6 5 2-5 2-2 6-2-6-5-2 5-2ZM43 32l2 5 6 2-6 2-2 6-2-6-5-2 5-2Z" fill="currentColor"/>`,
  knight:`<path d="M5 10 27 3 49 10V26L43 39 27 52 11 39 5 26Z" fill="#9c5b2c" stroke="#ffe4a0" stroke-width="3"/>
    <path d="M10 14 27 8 44 14V26L39 36 27 46 15 36 10 26Z" fill="#b53238"/>
    <path d="M27 8 44 14V26L39 36 27 46Z" fill="#762333"/>
    <path d="M24 11H30V21H40V27H30V40L27 43 24 40V27H14V21H24Z" fill="#fff0b6"/>
    <path d="M27 20 32 25 27 30 22 25Z" fill="currentColor"/>`,
  darkMage:`<path d="M11 43Q-1 26 19 8L18 19Q28 15 26 0Q43 10 38 23L46 14Q56 37 39 46Z" fill="#8442d0"/>
    <path d="M9 30 16 20 26 16 39 20 45 30 42 39 36 40 35 49H19L18 40 12 39Z" fill="currentColor"/>
    <path d="M15 28 25 31 23 37H16ZM39 28 29 31 31 37H38ZM27 35 30 41H24ZM23 44H25V50H23ZM29 44H31V50H29Z" fill="#27153e"/>
    <path d="M18 24 26 19 34 22 27 22Z" fill="#fff0ff"/>`
};

const ornaments={
  archer:'M-18 26Q-13 0 19-24M-12 9Q-30 3-11-21Q-4-6-12 9ZM-5 0Q22-12 24-1Q10 10-5 0ZM-16 19Q1 7 11 18Q-2 27-16 19Z',
  mage:'M-25 13Q-4 30 15 11T2-14Q-11-15-7-3T5-1M-22 1Q-26-20-2-26M-8 27Q16 29 23 8',
  knight:'M-22-18 0 0 22-18M-22-6 0 12 22-6M-15 12 0 25 15 12M0-29 6-21 0-13-6-21Z',
  darkMage:'M0-39V40M-31-22 30 23M-31 23 31-22M0-20Q6-8 19-14Q12 0 19 14Q5 8 0 20Q-6 8-19 14Q-12 0-19-14Q-6-8 0-20Z'
};

// PvP preview: only these schools stay open, the rest are shown locked.
const previewOpen=new Set(['archer','mage']);
const previewLocked=new Set(branches.filter(b=>!previewOpen.has(b.id)).map(b=>b.id));
const previewHint='В PvP доступны: Лесной отряд и Магия';

function sector({id,name,color},i,talents,previewLock=false){
  const angle=i*90-45,upper=i<2;
  const locked=!talents.unlocked(id)||previewLock;
  const ready=talents.availableCount(id);
  const arc=upper?'M-137 -121 A183 183 0 0 1 137 -121':'M137 -201 A243 243 0 0 0 -137 -201';
  return `<g role="button" aria-label="${name}${ready?`, доступно талантов: ${ready}`:''}" aria-disabled="${locked}" data-ready="${ready}" tabindex="0" data-branch="${id}" style="color:${color}" transform="rotate(${angle})">
    <path class="slice" d="M-114 -118 -158 -196 -148 -214 A260 260 0 0 1 148 -214 L158 -196 114 -118 A164 164 0 0 0 -114 -118Z"/>
    <g pointer-events="none">
      <path d="M-144 -203 A249 249 0 0 1 144 -203 L111 -129 A170 170 0 0 0 -111 -129Z" fill="currentColor" opacity=".13"/>
      <path d="M-144 -203 A249 249 0 0 1 144 -203" fill="none" stroke="currentColor" stroke-width="3"/>
      ${[-1,1].map(side=>`<path transform="rotate(${side*27}) translate(0 -209) scale(${side} 1)" d="${ornaments[id]}" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.5" opacity=".65"/>`).join('')}
      <g class="symbol" transform="translate(0 ${upper?-221:-199}) rotate(${-angle}) translate(-25 -25) scale(.93)">${icons[id]}</g>
      <path id="arc-${id}" d="${arc}" fill="none"/>
      <text><textPath href="#arc-${id}" startOffset="50%">${name}</textPath></text>
      <g class="ready-badge" transform="translate(0 -160)">
        <circle r="15" fill="#0b111b" stroke="${ready?'#ffe276':'#655f54'}" stroke-width="2"/>
        <text x="0" y="5" stroke="none" fill="${ready?'#ffe276':'#817a6d'}">${ready?'!':''}${ready}</text>
      </g>
      ${locked?`<g class="school-lock" transform="translate(49 ${upper?-217:-198}) rotate(${-angle})">
        <circle r="17" fill="#0e1120" stroke="#d7b67c" stroke-width="2"/>
        <g transform="translate(-12 -12)" color="#ffe3a8">${lockShape}</g>
      </g>`:''}
    </g>
  </g>`;
}

function mainRing(talents,preview=false){
  return `<svg viewBox="-280 -280 560 560" aria-label="Школы прокачки">
    <circle r="158" stroke="#c9a267" stroke-width="2" fill="none"/>
    <circle r="151" stroke="#e6bf7577" stroke-width="2" stroke-dasharray="2 8" fill="none"/>
    ${branches.map((school,i)=>sector(school,i,talents,preview&&previewLocked.has(school.id))).join('')}
    <g pointer-events="none">${branches.map((_,i)=>`<g transform="rotate(${90*i})">
      <path d="M0 -151V-246" stroke="#bd9656" stroke-width="2"/>
      <path d="M0 -274 13 -252 0 -221 -13 -252Z" fill="#1b1a27" stroke="#e5be79" stroke-width="3"/>
      <path d="M0 -265 7 -252 0 -235 -7 -252Z" fill="#db4250"/>
      <path d="M0 -146 8 -158 0 -174 -8 -158Z" fill="#efcd85"/>
    </g>`).join('')}</g>
    <g role="button" tabindex="0" data-talents="general" aria-label="Общие таланты" style="color:#ffcf66">
      <path class="slice" d="M-127 67 A144 144 0 0 0 127 67 L73 39 A83 83 0 0 1 -73 39Z"/>
      <g pointer-events="none">
        <path d="M-119 69 A138 138 0 0 0 119 69 L77 45 A89 89 0 0 1 -77 45Z" fill="#ffb944" opacity=".12"/>
        <path d="M-122 68 A140 140 0 0 0 122 68" stroke="#ffda85" stroke-width="2" fill="none"/>
        <path d="M-110 69 -97 68 -96 81 -109 82Z M110 69 97 68 96 81 109 82Z" fill="#ffcf70"/>
        <g class="symbol" transform="translate(0 99)">
          <path d="M0-27 7-9 27-8 11 5 16 24 0 13 -16 24 -11 5 -27-8 -7-9Z" fill="#ffbc40" stroke="#49251b" stroke-width="5"/>
          <path d="M0-27 7-9 27-8 11 5 16 24 0 13 -16 24 -11 5 -27-8 -7-9Z" fill="#ffc64d" stroke="#fff1aa" stroke-width="2"/>
          <path d="M0 0V-26L7-9ZM0 0 26-8 11 5ZM0 0 16 23 0 13ZM0 0-16 23-11 5ZM0 0-26-8-7-9Z" fill="#e48c28"/>
          <path d="M0-8 6 0 0 8-6 0Z" fill="#fff8cf"/>
        </g>
        <text x="-55" y="104" transform="rotate(30 -55 104)">Общие</text>
        <text x="56" y="103" transform="rotate(-30 56 103)">таланты</text>
      </g>
    </g>
  </svg>`;
}

function subclassPoint(index,count){
  const angles=count===1?[-90]:count===3?[-90,30,150]:[-42,138];
  const angle=angles[index]*Math.PI/180,r=196;
  const x=Math.round(Math.cos(angle)*r),y=Math.round(Math.sin(angle)*r);
  return {x,y,left:`${(x+280)/5.6}%`,top:`${(y+280)/5.6}%`};
}

function treePage(school,talents){
  const activePaths=school.subclasses.filter(sub=>talents.populated(sub.id));
  const points=activePaths.map((sub,i)=>({...sub,...subclassPoint(i,activePaths.length)}));
  return `<div class="tree" style="--school:${school.color}">
    <svg viewBox="-280 -280 560 560" aria-hidden="true">
      <defs>
        <radialGradient id="tree-aura"><stop stop-color="${school.color}" stop-opacity=".26"/><stop offset=".56" stop-color="${school.color}" stop-opacity=".07"/><stop offset="1" stop-color="${school.color}" stop-opacity="0"/></radialGradient>
      </defs>
      <circle r="274" fill="url(#tree-aura)"/>
      <circle r="250" fill="none" stroke="#c2a16b" stroke-opacity=".7" stroke-width="1.6"/>
      <circle r="241" fill="none" stroke="#dab77e" stroke-opacity=".45" stroke-dasharray="2 8" stroke-width="2"/>
      <circle r="181" fill="none" stroke="${school.color}" stroke-opacity=".28" stroke-dasharray="3 9" stroke-width="2"/>
      <g fill="#e2c486" opacity=".7">
        ${[0,45,90,135,180,225,270,315].map(a=>`<path d="M0 -250 ${4.5} -245 0 -240 ${-4.5} -245Z" transform="rotate(${a})"/>`).join('')}
      </g>
      ${points.map(point=>`<g transform="translate(${point.x} ${point.y})">
        <circle r="61" fill="#080d17" fill-opacity=".75" stroke="${point.color}" stroke-opacity=".28" stroke-width="2"/>
        <circle r="57" fill="none" stroke="${point.color}" stroke-opacity=".5" stroke-width="1.5" stroke-dasharray="2 5"/>
        <path d="M-68 0H-61M61 0H68M0 -68V-61M0 61V68" stroke="${point.color}" stroke-opacity=".6" stroke-width="2"/>
      </g>`).join('')}
      ${points.map(point=>`<path d="M0 0L${point.x} ${point.y}" fill="none" stroke="var(--school)" stroke-opacity=".4" stroke-width="2"/>`).join('')}
      <circle r="70" fill="#0e1524" fill-opacity=".72" stroke="#d7bc82" stroke-opacity=".86" stroke-width="2.4"/>
      <circle r="62" fill="none" stroke="#f0d79e" stroke-opacity=".5" stroke-dasharray="2 7" stroke-width="1.8"/>
      <g fill="#f0d79e" opacity=".8">
        <path d="M0 -70 5 -65 0 -60 -5 -65Z"/><path d="M0 70 5 65 0 60 -5 65Z"/>
        <path d="M-70 0 -65 -5 -60 0 -65 5Z"/><path d="M70 0 65 -5 60 0 65 5Z"/>
      </g>
    </svg>
    ${points.map(point=>{
      const locked=!talents.unlocked(point.id);
      const active=talents.studied(point.id);
      const ready=talents.availableCount(point.id);
      return `<button class="subnode${active?' is-selected':''}${locked?' is-locked':''}" style="--x:${point.left};--y:${point.top};--sub-color:${point.color}" data-sub="${point.id}" data-ready="${ready}" aria-label="${point.name}${ready?`, доступно талантов: ${ready}`:''}" aria-disabled="${locked}">
      <span class="subnode-art"><svg viewBox="0 0 120 120" aria-hidden="true">${subArt[point.id]}</svg>${locked?`<span class="subnode-lock" aria-hidden="true">${lockIcon}</span>`:''}</span>
      <span class="subnode-name">${point.name}</span>
      <span class="subnode-count" aria-hidden="true">${ready?'!':''}${ready}</span>
      <span class="subnode-rune" aria-hidden="true">${locked?lockIcon:'◇'}</span>
    </button>`;
    }).join('')}
    <button class="school-core" data-talents="${school.id}" aria-label="Таланты класса: ${school.name}">
      <svg viewBox="0 0 56 56" aria-hidden="true">${icons[school.id]}</svg>
      Таланты
    </button>
    <button class="tree-back" data-back>← Все школы</button>
  </div>`;
}

export function createUpgradeWheel(dialog,talents,options={}){
  const preview=!talents;
  talents??={populated:()=>true,unlocked:()=>true,studied:()=>false,availableCount:()=>0,requirement:()=>''};
  let school=null;
  const hint=()=>preview?previewHint:`Очки: ${talents.points}`;
  function explain(item){
    const id=item.dataset.branch||item.dataset.sub;
    const text=preview&&previewLocked.has(id)?'Класс пока закрыт':talents.requirement(id)||hint();
    dialog.querySelector('.slots').textContent=text;
  }
  function render(){
    dialog.classList.toggle('subclass-view',!!school);
    dialog.innerHTML=`<h2>${school?.name??(preview?'Классы':'Прокачка')}</h2>
      ${school?treePage(school,talents):mainRing(talents,preview)}
      <div class="slots" aria-live="polite">${hint()}</div>
      <button data-close autofocus><kbd>E</kbd> Закрыть</button>`;
    if(options.onSubclass){
      for(const node of dialog.querySelectorAll('[data-talents]'))node.remove();
      if(school){
        const core=document.createElement('div');
        core.className='school-core';
        core.innerHTML=`<svg viewBox="0 0 56 56" aria-hidden="true">${icons[school.id]}</svg>Подкласс`;
        dialog.querySelector('.tree').append(core);
      }
    }
    if(preview){
      for(const node of dialog.querySelectorAll('[data-talents],.ready-badge,.subnode-count'))node.remove();
      for(const node of dialog.querySelectorAll('[data-sub]')){node.disabled=true;node.classList.add('preview-open')}
      for(const node of dialog.querySelectorAll('[data-branch]')){
        const locked=previewLocked.has(node.dataset.branch)||
          !!options.lockedBranch&&node.dataset.branch!==options.lockedBranch;
        node.classList.add(locked?'preview-locked':'preview-open');
        node.setAttribute('aria-disabled',String(locked));
        node.classList.toggle('chosen',node.dataset.branch===options.lockedBranch);
      }
    }
    for(const item of dialog.querySelectorAll('[data-branch],[data-sub]')){
      const id=item.dataset.branch||item.dataset.sub;
      item.classList.toggle('chosen',talents.studied(id));
      const requirement=talents.requirement(id);
      if(requirement)item.setAttribute('aria-description',requirement);
      item.onpointerenter=item.onfocus=()=>explain(item);
      item.onpointerleave=item.onblur=()=>{dialog.querySelector('.slots').textContent=hint()};
    }
    if(dialog.open)dialog.querySelector('[data-close]').focus({preventScroll:true});
  }
  function visit(branch){school=branch;render()}
  dialog.onkeydown=e=>{
    const item=e.target.closest('g[data-branch],g[data-talents]');
    if(item&&(e.code==='Enter'||e.code==='Space')){
      e.preventDefault();if(!e.repeat)activate(item);
    }
  };
  function activate(item){
    if(item.getAttribute('aria-disabled')==='true'){explain(item);return}
    if(item.dataset.sub&&options.onSubclass)options.onSubclass(school.id,item.dataset.sub);
    else if(item.dataset.branch&&options.onBranch)options.onBranch(item.dataset.branch);
    else if(item.dataset.branch)visit(branches.find(b=>b.id===item.dataset.branch));
    else if(!preview)talents.open(item.dataset.talents||item.dataset.sub,render);
  }
  dialog.onclick=e=>{
    const item=e.target.closest('[data-branch],[data-sub],[data-close],[data-back],[data-talents]');
    if(!item){if(e.target===dialog)dialog.close();return}
    if(item.hasAttribute('data-close'))dialog.close();
    else if(item.hasAttribute('data-back'))visit(null);
    else activate(item);
  };
  dialog.oncancel=e=>{if(school){e.preventDefault();visit(null)}};
  return {
    get open(){return dialog.open},
    get schoolId(){return talents.schoolId},
    reset(){school=null;if(dialog.open)dialog.close()},
    refresh(){if(dialog.open)render()},
    resume(){render();dialog.showModal()},
    toggle(){if(dialog.open)dialog.close();else{visit(null);dialog.showModal()}}
  };
}
