import {talentById} from './heroTree.js';

const controls={
  veil:['roll','F'],pulse:['roll','F'],blind:['blind','C'],squad:['summon','R'],
  sentinels:['summon','R'],night:['ultimate','V'],nova:['ultimate','V'],orb:['cast','T']
};
const symbols={
  veil:'M4 20Q0 12 9 12C9 1 24 3 23 12Q32 14 27 20H8M5 24H19M13 28H24',
  squad:'M16 27V3M11 9L16 3L21 9M10 26L5 11L2 17M5 11L12 14M22 26L27 11L30 17M27 11L20 14',
  sight:'M2 16Q16 0 30 16Q16 32 2 16ZM11 16a5 5 0 1 0 10 0a5 5 0 1 0-10 0',
  blind:'M3 15Q16 2 29 15Q16 28 3 15ZM5 28L27 4M14 16L18 14',
  robin:'M6 11C-2 10 4 0 9 6C13 1 17 8 12 10L22 20C28 16 32 24 26 25C26 33 16 29 20 23ZM5 26L27 4M19 5L27 4L26 12',
  trail:'M9 5Q2 6 7 17L13 15Q14 4 9 5ZM8 21L13 19M23 11Q16 9 18 22L24 24Q30 13 23 11ZM18 26L23 28',
  night:'M20 3A13 13 0 1 0 29 21A12 12 0 0 1 20 3ZM24 5V13M20 9H28',
  marksman:'M4 4Q28 4 28 28L4 4M3 29L28 4M19 5L28 4L27 13',
  prey:'M5 16a11 11 0 1 0 22 0a11 11 0 1 0-22 0M16 1V11M16 21V31M1 16H11M21 16H31',
  fear:'M5 26V13A11 11 0 0 1 27 13V29L21 24L16 29L10 24L5 29ZM10 12L13 15M22 12L19 15M13 21Q16 16 19 21',
  pulse:'M3 10Q16 0 29 10M6 15Q16 8 26 15M9 20Q16 15 23 20M13 26L16 22L19 26L16 30Z',
  sentinels:'M4 6L16 3L28 6V15Q26 24 16 29Q6 24 4 15ZM9 12L13 16M23 12L19 16M16 8V12',
  orb:'M6 16a10 10 0 1 0 20 0a10 10 0 1 0-20 0M11 15Q12 10 17 11M3 24Q20 22 29 7',
  echo:'M4 9Q11 16 4 23M12 6Q22 16 12 26M20 3Q33 16 20 29',
  shell:'M4 8L16 3L28 8Q27 23 16 29Q5 23 4 8ZM16 8V24M9 11L16 15L23 11',
  nova:'M16 1L19 11L29 6L23 16L31 21L20 21L16 31L12 21H1L9 16L3 6L13 11Z',
  pact:'M16 29L4 16C-2 4 11 1 16 10C21 1 34 4 28 16ZM10 16H22M16 11V21',
  overload:'M19 2L5 19H15L12 30L28 12H17Z'
};
export function icon(id){
  return `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="${symbols[id]||'M16 3L28 16L16 29L4 16Z'}"/></svg>`;
}

export function updateBar(bar,p,m,fighting){
  const ids=p.talents||[];
  bar.hidden=!fighting||!ids.length;
  if(bar.hidden)return;
  const key=ids.join(',');
  if(bar.dataset.ids!==key){
    bar.dataset.ids=key;
    bar.dataset.school=p.branch;
    bar.innerHTML=[...ids].sort((a,b)=>Number(!!controls[b])-Number(!!controls[a])).map(id=>{
      const t=talentById(id),control=controls[id];
      const title=`${t.name} · ${t.kind} — ${t.text}`;
      return control?`<button type="button" data-id="${id}" data-control="${control[0]}" title="${title}" aria-label="${title}">${icon(id)}<kbd>${control[1]}</kbd><b></b></button>`:
        `<span data-id="${id}" tabindex="0" title="${title}" aria-label="${title}">${icon(id)}</span>`;
    }).join('');
  }
  for(const button of bar.querySelectorAll('button')){
    const id=button.dataset.id;
    const wait=id==='blind'?m.blindWait:button.dataset.control==='roll'?Math.ceil(p.dodgeCooldown):p.waits?.[id];
    const armed=id==='blind'&&p.blindArmed;
    const text=armed?'✓':wait?String(wait):'';
    const label=button.querySelector('b');
    if(label.textContent!==text)label.textContent=text;
    button.disabled=!!(wait||armed||!p.hp);
  }
}
