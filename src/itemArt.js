import {items} from './weapons/catalog.js';
import {pixelIcon} from './weapons/pixels.js';
// Shared ink sketches for the wooden counter, radial inventory and attack button.
const sketches={
  stick:`<path d="M7 53 30 30 39 17 52 6 58 11 46 22 37 35 12 59Z" fill="#a66d39" stroke="#ffe3a3"/><path d="m30 30-3-11 4-2 4 9M16 46l5 5M20 42l5 5"/>`,
  stringStick:`<path d="M7 6Q50 10 57 57" stroke="#cc9656" stroke-width="6"/><path d="M7 6 57 57M9 54 47 15 39 17M47 15l-2 9"/>`,
  staff:`<path d="M7 57 43 21" stroke="#d5a061" stroke-width="6"/><path d="M30 20 44 34 56 29M30 20 35 8" stroke="#ffdf98"/><path fill="#38baff" d="M39 14 59 5 50 25 40 24Z"/>`,
  shortBow:`<path d="M9 6Q46 4 58 54" stroke="#d4a052" stroke-width="6"/><path d="M9 6 13 50 58 54M5 59 48 12 38 14M48 12l-2 10"/>`,
  'unit-blade':`<path d="M9 55 21 43 17 39 7 49Q0 50 5 55T9 55ZM12 34 29 51M20 37 37 15 55 7 49 26 26 43Z M24 39 50 13M38 16 40 23 46 24"/>`,
  'unit-sword':`<path d="M9 50 21 38 26 43 14 55ZM11 32 32 53M18 33 44 7 58 5 56 19 30 45ZM24 39 55 8M12 46 18 52M6 52 12 58 7 61 3 57Z"/>`,
  'unit-standard':`<path d="M14 60V10M10 10 14 3 18 10ZM17 13Q30 7 41 14L57 14 48 25 57 36Q43 39 33 34Q27 31 17 35ZM32 16 39 23 32 30 25 23Z"/>`,
  'unit-longbow':`<path d="M6 4Q15 12 29 10Q51 12 54 35L60 57 9 53Z M6 4Q44 24 60 57 M5 58 57 6 46 10M57 6 53 18M5 48 15 58M9 44 19 54"/>`,
  spear:`<path d="M8 55 43 20M11 57 45 23M38 20 46 26 58 5Z"/>
    <path d="M58 5 42 23M34 24l6 6m-3-9 6 6M36 27q-12-5-21 4 7-1 10 3l-6 4q12 0 17-11"/>`,
  bow:`<path d="M7 8c12 11 21-2 35 14s2 24 14 34M7 8Q39 14 43 30T56 56M7 8l5 44 44 4"/>
    <path d="M8 56 52 12m-11 2 14-5-5 14-3-7ZM9 48l7 7m-4-10 7 7"/>`,
  whip:`<path d="M14 47C-6 13 44-5 54 20S24 57 21 33s24-21 19-4q-2 7-10 4"/>
    <path d="M17 45C1 15 42 1 51 21S28 53 24 33M9 55l14-15 5 5-15 14ZM9 51l8 8M29 33l5-9 2 6"/>`,
  grimoire:`<path d="M7 14Q20 9 32 18 43 10 57 14v36q-15-3-25 4-11-7-25-4Z"/>
    <path d="M32 18v36m-20-4V10q10-1 20 6 11-7 20-6v35q-11-1-20 6-8-7-20-6"/>
    <path d="m22 21 6 9-6 8-6-9Zm16 3 9-3m-9 10 9-3m-9 10 6-3"/>`,
  fist:`<path d="M11 30V17q4-6 10-1v-4q5-6 11 0 7-4 11 3 9-2 10 7v15L42 53H22L11 39ZM21 16v13m11-17v16m11-13v13M11 27h23q6 7-3 10H21m12 1 3 7"/>`,
  tonic:`<path d="M25 8h14v9H25Zm2 10v6C5 35 14 56 32 56s27-21 5-32v-6M17 36q8-5 15 0t15 0M21 40q0 7 7 9M24 21h16"/>`
};
import {packIcon} from './weapons/pack.js';
export function sketch(id){
  const url=packIcon(id);
  if(url)return `<svg viewBox="0 0 64 64" aria-hidden="true"><image href="${url}" width="64" height="64" style="image-rendering:pixelated"/></svg>`;
  const icon=pixelIcon(id==='sharpSpear'?'stake':id);
  if(icon)return icon;
  const art=sketches[items[id]?.icon??id]??sketches[id.replace(/^unit-/,'')]??'<path d="M32 4 54 32 32 60 10 32Z M32 18 42 32 32 46 22 32Z"/>';
  return `<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${art}</svg>`;
}
