import source from './tree.json';
import {effects,validateBook,loadBook,createProgress,adjacent,assignUnlock,prerequisite,talentLabel} from './model.js';
import {branches,paths} from './schools.js';
import {skills,skillDescription} from './skills.js';
import {traits} from './specialties.js';
import './editor.css';

const local=import.meta.env.DEV&&['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const storageKey='arena-talent-tree-v1';
const clone=tree=>structuredClone(tree);
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const $=id=>document.getElementById(id);
const dialog=$('talents'),map=$('talent-map'),world=$('talent-world'),nodes=$('talent-nodes');
const panel=$('talent-info'),message=$('talent-message');
const tools=$('talent-tools');
const canEdit=!!tools&&import.meta.env.MODE!=='player';
const labels={learned:'Изучено',ready:'Можно изучить',later:'Позже'};
const note=text=>{message.textContent=text};
const caps={armor:'Предел снижения урона — 80%.',haste:'Предел бонуса — 300%.',speed:'Максимальная скорость — 600.',
  crit:'До 100%. Действует на оружие и кулаки.',dodge:'До 70% от базовой перезарядки в 1,2 с.',
  fury:'Бонус к ударам оружием и кулаками.',pierce:'Действует на удачные выстрелы из лука.'};
function describeTalent(n){
  if(traits[n.effect])return traits[n.effect].description.replace('@',n.value);
  if(skills[n.effect])return `Автоматический навык. ${skillDescription(n.effect,n.value)}`;
  return `${effects[n.effect].name}: +${n.value}. ${caps[n.effect]??''}`;
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function branchOptions(select,include=()=>true){
  select.replaceChildren(new Option('★ Общие таланты','general'));
  for(const school of branches){
    const group=document.createElement('optgroup');
    group.label=school.name;
    for(const path of [school,...school.subclasses]){
      if(!include(path.id))continue;
      const label=(path===school?'Класс: ':'↳ ')+path.name;
      group.append(new Option(label,path.id));
    }
    select.append(group);
  }
}

export function createTalents(hero,requestLearn){
  let saved=loadBook(source);
  if(canEdit&&!local){
    try{const raw=localStorage.getItem(storageKey);if(raw)saved=loadBook(JSON.parse(raw))}catch{}
  }
  let run,tree,selected,editing,linking,history,drag,saving=false;
  let book,branch;
  const picker=$('talent-branch');
  let zoom=1,ox=0,oy=0;
  const current=()=>tree.nodes.find(n=>n.id===selected);
  function dirty(){
    if(!editing)return false;
    try{return !same(validateBook(book),saved)}catch{return true}
  }
  function remember(){
    history.push({book:clone(book),branch,selected});
    if(history.length>50)history.shift();
    $('talent-undo').disabled=false;
    note('');
  }
  function transform(){world.style.transform=`translate(${ox}px,${oy}px) scale(${zoom})`}
  function fit(){
    const xs=tree.nodes.map(n=>n.x),ys=tree.nodes.map(n=>n.y);
    const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
    const top=editing?42:0;
    zoom=Math.max(.01,Math.min(1.55,map.clientWidth/(w+170),(map.clientHeight-40-top)/(h+154)));
    ox=(map.clientWidth-(2*x+w)*zoom)/2;
    oy=(map.clientHeight-52+top-(2*y+h)*zoom)/2;
    transform();
  }
  function scale(factor,x=map.clientWidth/2,y=map.clientHeight/2){
    const next=clamp(zoom*factor,.025,3);
    ox=x-(x-ox)*next/zoom;oy=y-(y-oy)*next/zoom;
    zoom=next;transform();
  }
  function lines(){
    const byId=new Map(tree.nodes.map(n=>[n.id,n]));
    const root=byId.get('root');
    $('talent-lines').innerHTML=`<g transform="translate(${root.x} ${root.y})" fill="none" stroke="#c49a5f" opacity=".24">
      <circle r="95"/><circle r="102" stroke-dasharray="2 6" stroke-width="3"/>
      <circle r="240"/><circle r="247" stroke-dasharray="2 9"/><circle r="370"/>
      ${Array.from({length:16},(_,i)=>`<path transform="rotate(${i*22.5})" d="M0 -224 5 -240 0 -256 -5 -240Z M0 -102V-224"/>`).join('')}
      </g>`+tree.links.map(([a,b])=>{
        const u=byId.get(a),v=byId.get(b);
        const active=editing?selected===a||selected===b:run.learned.has(a)&&run.learned.has(b);
        const d=`M${u.x} ${u.y}L${v.x} ${v.y}`;
        return `<path d="${d}" stroke="#060912" stroke-width="8"/><path d="${d}" stroke="${active?'#ffda82':'#806b52'}" stroke-width="4"/>
          <path d="${d}" stroke="${active?'#fff8ce':'#342d30'}" stroke-width="2" stroke-dasharray="3 6"/>`;
      }).join('');
  }
  function position(button,n){button.style.left=n.x+'px';button.style.top=n.y+'px'}
  function drawNodes(){
    nodes.replaceChildren();
    for(const n of tree.nodes){
      const button=document.createElement('button'),effect=effects[n.effect];
      button.className='gem';
      button.classList.toggle('major',n.cost!==1);
      if(!editing){
        const state=run.status(n);
        button.classList.add(state);
        button.setAttribute('aria-label',`${talentLabel(tree,n)} · ${labels[state]}`);
      }
      button.dataset.node=n.id;
      button.style.setProperty('--gem',effect.color);
      button.setAttribute('aria-pressed',String(n.id===selected));
      button.title=n.id==='root'?n.name:`${talentLabel(tree,n)} · ${describeTalent(n)} · Цена: ${n.cost}`;
      button.classList.toggle('finisher',!!skills[n.effect]);
      button.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${effect.path}"/></svg><b></b>`;
      button.querySelector('b').textContent=talentLabel(tree,n);
      if(n.unlocks?.length){
        button.classList.add('opens-path');
        button.title+=' · Открывает: '+n.unlocks.map(id=>paths.get(id).name).join(', ');
      }
      position(button,n);
      button.onclick=e=>{if(e.detail===0)select(n.id)};
      nodes.append(button);
    }
    lines();
  }
  function editUnlocks(node){
    const box=document.createElement('div');
    box.className='unlock-list';
    box.textContent=branch==='general'?'Открывает классы':'Открывает подклассы';
    for(const {id,name} of branch==='general'?branches:paths.get(branch).subclasses){
      const old=prerequisite(tree,id),active=old===node;
      const button=document.createElement('button');
      button.dataset.unlock=id;
      button.setAttribute('aria-pressed',String(active));
      button.textContent=(active?'✓ ':'＋ ')+name+(old&&!active?` · ${talentLabel(tree,old)}`:'');
      button.onclick=()=>{
        if(old&&!active&&!confirm(`Перенести «${name}» с таланта «${talentLabel(tree,old)}» на «${talentLabel(tree,node)}»?`))return;
        remember();assignUnlock(tree,id,active?null:node);render();
        note(active?`Снято назначение: ${name}`:`${talentLabel(tree,node)} → ${name}`);
      };
      box.append(button);
    }
    const help=document.createElement('p');
    help.textContent='Нажмите, чтобы назначить. Повторное нажатие снимает галочку.';
    box.append(help);panel.append(box);
  }
  function showPanel(){
    const n=current(),root=n.id==='root';
    if(!editing){
      panel.innerHTML='<h3></h3><p></p><strong></strong><p></p><button class="primary">Изучить</button><hr><div id="talent-legend"></div><p></p>';
      for(const [state,label] of Object.entries(labels)){
        const row=document.createElement('div');
        row.className=state;
        const count=tree.nodes.filter(node=>node.id!=='root'&&run.status(node)===state).length;
        row.textContent=`${label} · ${count}`;
        $('talent-legend').append(row);
      }
      panel.querySelector('h3').textContent=talentLabel(tree,n);
      const [description,hint,progress]=panel.querySelectorAll('p');
      description.textContent=root?'Начните с любого соседнего таланта. Затем двигайтесь по связям в любом направлении.':describeTalent(n);
      if(root&&tree.nodes.length===1)description.textContent='В этой ветке пока нет талантов.';
      if(n.unlocks?.length){
        const list=document.createElement('div');
        list.className='unlock-rewards';
        list.textContent=(run.learned.has(n.id)?'✓ Открыто: ':'★ После изучения: ')+n.unlocks.map(id=>paths.get(id).name).join(', ');
        description.after(list);
      }
      panel.querySelector('strong').textContent=root?'':`Цена: ${n.cost} очк.`;
      const state=run.status(n);
      hint.textContent=!run.unlocked(branch)?`Просмотр. Требуется: ${run.requirement(branch)}`:
        root?'':state==='later'?(!run.available(n.id)?'Сначала изучите соседний талант.':`Не хватает очков: ${n.cost-run.points}.`):labels[state];
      progress.textContent=run.points===Infinity?'Очки не ограничены. Таланты действуют до конца забега.':'Новое очко за каждые 5 убийств. Осталось: '+run.untilPoint+'. Таланты действуют до конца забега.';
      const learn=panel.querySelector('button');
      learn.hidden=learn.disabled=state!=='ready';
      learn.onclick=()=>{
        if(requestLearn){
          learn.disabled=true;
          requestLearn(branch,n.id);
          return;
        }
        if(!run.learn(n.id))return;
        render();
        if(n.unlocks?.length)note('★ Открыто: '+n.unlocks.map(id=>paths.get(id).name).join(', '));
      };
      const jump=(id,text)=>{
        const link=document.createElement('button');
        link.textContent=text;
        link.onclick=()=>browse(id);
        return link;
      };
      for(const id of n.unlocks??[])if(run.unlocked(id))learn.after(jump(id,paths.get(id).name+' →'));
      if(branch!=='general'){
        const parent=paths.get(branch).parent??'general';
        panel.querySelector('hr').before(jump(parent,'← '+paths.get(parent).name));
      }
      if(root){
        const guide=document.createElement('div');
        guide.className='unlock-list';
        for(const gate of tree.nodes.filter(node=>node.unlocks?.length)){
          const button=document.createElement('button');
          button.textContent=(run.learned.has(gate.id)?'✓ ':'★ ')+talentLabel(tree,gate)+' → '+gate.unlocks.map(id=>paths.get(id).name).join(', ');
          button.onclick=()=>{select(gate.id);fit();$('talent-panel').scrollTop=0};
          guide.append(button);
        }
        for(const node of tree.nodes.filter(n=>skills[n.effect])){
          const button=document.createElement('button');
          button.textContent='✦ '+node.name;
          button.onclick=()=>{select(node.id);fit();$('talent-panel').scrollTop=0};
          guide.append(button);
        }
        if(guide.childElementCount){
          guide.prepend('Нажмите, чтобы найти талант:');
          description.after(guide);
        }
      }
      return;
    }
    $('talent-delete').disabled=root;
    $('talent-undo').disabled=!history.length;
    $('talent-link').textContent=linking?'Отменить выбор связи':'Связать / разъединить';
    panel.innerHTML=`<label>Название<input maxlength="36" required id="talent-name"></label>
      ${root?'<p>Выберите узел и добавьте к нему ветку. Перетаскивайте узлы и карту мышью. Колесо меняет масштаб.</p>':
        `<label>Эффект<select id="talent-effect"></select></label>
        <div class="talent-pair"><label>Бонус<input id="talent-value" type="number" min="1" max="999" required></label>
        <label>Цена в очках<input id="talent-cost" type="number" min="1" max="99" required></label></div><p></p>`}`;
    if(!root){
      for(const [key,e] of Object.entries(effects))if(key!=='root')$('talent-effect').add(new Option(e.name,key));
      panel.querySelector('p').textContent=describeTalent(n);
      if(!paths.get(branch).parent)editUnlocks(n);
    }else if(branch!=='general'){
      const parent=paths.get(branch).parent??'general',from=book[parent],gate=prerequisite(from,branch);
      panel.querySelector('p').textContent=(gate?`Открывает: ${paths.get(parent).name} → ${talentLabel(from,gate)}.`:
        `Укажите условие в ветке «${paths.get(parent).name}».`)+(parent==='general'?' Выберите талант этого класса, чтобы назначить подклассы.':'');
    }else{
      panel.querySelector('p').textContent='Выберите талант для открытия класса. Подклассы назначаются в ветке соответствующего класса.';
    }
    for(const key of root?['name']:['name','effect','value','cost']){
      const field=$('talent-'+key);
      field.value=n[key];
      field.onchange=()=>{
        if(!field.reportValidity()||!field.value.trim()){field.value=n[key];return}
        const value=field.type==='number'?field.valueAsNumber:field.value.trim();
        if(n[key]===value)return;
        remember();n[key]=value;drawNodes();
        if(key==='effect'||key==='value')panel.querySelector('p').textContent=describeTalent(n);
      };
    }
  }
  function render(){
    $('talent-count').textContent=editing?`${tree.nodes.length} узл. · ${tree.links.length} связ.`:`Очки: ${run.points===Infinity?'∞':run.points}`;
    drawNodes();showPanel();
  }
  function select(id){
    note('');
    if(linking&&id!==selected){
      remember();
      if(adjacent(tree,selected).includes(id))tree.links=tree.links.filter(p=>!(p.includes(selected)&&p.includes(id)));
      else tree.links.push([selected,id]);
    }
    selected=id;linking=false;render();
  }
  function switchBranch(id){
    branch=id;tree=book[id];picker.value=id;
    drag=null;linking=false;selected='root';
    render();fit();$('talent-panel').scrollTop=0;
  }
  function browse(id){
    if(!run.visit(id,true))return;
    branch=id;tree=run.tree;picker.value=id;selected='root';drag=null;
    $('talent-title').textContent=paths.get(id).name;
    note('');render();fit();$('talent-panel').scrollTop=0;
  }
  picker.onchange=()=>{
    if(editing){switchBranch(picker.value);note('Все ветки сохраняются вместе.')}
    else browse(picker.value);
  };
  function open(edit,after,id='general'){
    if(edit&&(!canEdit||!$('dev-menu').open))return;
    if(!edit&&!run.visit(id))return;
    editing=edit;branch=id;book=edit?clone(saved):null;
    tree=edit?book[id]:run.tree;
    branchOptions(picker,edit?undefined:run.populated);
    $('branch-picker').hidden=!edit&&!run.practice;picker.value=id;
    history=[];linking=false;drag=null;selected='root';
    if(canEdit)tools.hidden=tools.inert=!edit;
    $('talent-title').textContent=edit?'Редактор талантов':paths.get(id).name;
    if(canEdit){
      $('talent-save').hidden=!edit;
      $('talent-save').textContent=local?'Сохранить в проект':'Сохранить в браузере';
    }
    note(edit?(local?'Файл: src/progression/tree.json':'Для переноса в проект экспортируйте JSON. Запись в проект доступна при локальной разработке.'):'');
    dialog.onclose=()=>{
      drag=null;
      if(canEdit){tools.hidden=tools.inert=true;$('talent-save').hidden=true}
      after?.();
    };
    dialog.showModal();render();fit();
    $('talent-panel').scrollTop=0;
  }
  function close(){
    if(!saving&&(!dirty()||confirm('Закрыть редактор без сохранения изменений?')))dialog.close();
  }
  if(canEdit){
    $('edit-talents').onclick=()=>open(true);
    tools.addEventListener('click',e=>{
      if(!editing||!$('dev-menu').open||!dialog.open){e.preventDefault();e.stopImmediatePropagation()}
    },true);
  }
  $('talent-close').onclick=close;
  dialog.oncancel=e=>{e.preventDefault();close()};
  dialog.onkeydown=e=>{if(!editing&&e.code==='KeyE'&&!e.repeat){e.preventDefault();e.stopPropagation();close()}};
  if(canEdit){
  $('talent-add').onclick=()=>{
    if(tree.nodes.length>=300){note('Достигнут предел: 300 узлов.');return}
    const from=current(),root=tree.nodes.find(n=>n.id==='root');
    const a=Math.atan2(from.y-root.y,from.x-root.x);
    let point;
    for(let i=0;i<600;i++){
      const angle=a+i*Math.PI/6,r=130+Math.floor(i/12)*100;
      const x=Math.round(from.x+r*Math.cos(angle)),y=Math.round(from.y+r*Math.sin(angle));
      if(Math.max(Math.abs(x),Math.abs(y))<=5000&&tree.nodes.every(n=>Math.hypot(n.x-x,n.y-y)>100)){point={x,y};break}
    }
    if(!point){note('Сначала освободите место рядом с узлом.');return}
    remember();
    const id='n'+Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16).padStart(8,'0')).join('');
    tree.nodes.push({id,...point,name:'Новый талант',effect:from.effect==='root'?'damage':from.effect,value:1,cost:1});
    tree.links.push([selected,id]);selected=id;linking=false;render();
    ox=map.clientWidth/2-point.x*zoom;oy=map.clientHeight/2-point.y*zoom;transform();
    $('talent-name').select();
  };
  $('talent-link').onclick=()=>{
    linking=!linking;showPanel();
    note(linking?'Выберите второй узел на карте. Существующая связь будет удалена.':'');
  };
  $('talent-delete').onclick=()=>{
    if(selected==='root')return;
    remember();tree.nodes=tree.nodes.filter(n=>n.id!==selected);
    tree.links=tree.links.filter(edge=>!edge.includes(selected));
    selected='root';linking=false;render();note('Узел удалён. Проверьте связи оставшихся веток.');
  };
  $('talent-undo').onclick=()=>{
    if(!history.length)return;
    const last=history.pop();
    if(!last)return;
    const changed=branch!==last.branch;
    ({book,branch,selected}=last);tree=book[branch];picker.value=branch;
    linking=false;render();if(changed)fit();note('');
  };
  }
  map.onwheel=e=>{e.preventDefault();const r=map.getBoundingClientRect();scale(Math.exp(-e.deltaY*.0015),e.clientX-r.left,e.clientY-r.top)};
  $('talent-zoom').onclick=e=>{
    if(!e.target.dataset.zoom)return;
    const factor=Number(e.target.dataset.zoom);
    if(factor)scale(factor);else fit();
  };
  map.onpointerdown=e=>{
    if(e.button!==0||drag||e.target.closest('#talent-zoom'))return;
    const button=e.target.closest('[data-node]'),node=tree.nodes.find(n=>n.id===button?.dataset.node);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,ox,oy,node,button,nx:node?.x,ny:node?.y};
    map.setPointerCapture(e.pointerId);
  };
  map.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<5)return;
    if(editing&&drag.node&&!linking){
      if(!drag.moved)remember();
      drag.node.x=clamp(Math.round(drag.nx+dx/zoom),-5000,5000);
      drag.node.y=clamp(Math.round(drag.ny+dy/zoom),-5000,5000);
      position(drag.button,drag.node);lines();
    }else{ox=drag.ox+dx;oy=drag.oy+dy;transform()}
    drag.moved=true;
  };
  map.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;
    if(drag.node&&(!drag.moved||editing&&!linking))select(drag.node.id);
    drag=null;
  };
  map.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null};
  window.addEventListener('resize',()=>{if(dialog.open)fit()});
  if(canEdit){
  $('talent-export').onclick=()=>{
    const link=document.createElement('a');
    link.download='tree.json';link.href=URL.createObjectURL(new Blob([JSON.stringify(book,null,2)],{type:'application/json'}));
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);
  };
  $('talent-import').onclick=()=>$('talent-file').click();
  $('talent-file').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';
    if(!file)return;
    try{
      if(file.size>6000000)throw Error('Файл слишком большой.');
      const data=JSON.parse(await file.text());
      const next=loadBook(data?.nodes?{...book,general:data}:data);
      if(!dialog.open||!editing||saving)return;
      remember();book=next;switchBranch('general');
      note('Проверьте ветки и нажмите «Сохранить».');
    }catch(error){note(error instanceof SyntaxError?'Неверный формат JSON.':error.message)}
  };
  $('talent-save').onclick=async()=>{
    if(saving||!editing||!$('dev-menu').open)return;
    try{
      const next=validateBook(clone(book));
      saving=true;$('talent-save').disabled=true;
      if(local){
        const response=await fetch('/__arena/tree',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tree:next,base:saved})});
        const text=await response.text();
        if(!response.ok||!text.startsWith('Сохранено'))throw Error(text.slice(0,150)||'Ошибка записи проекта');
      }else localStorage.setItem(storageKey,JSON.stringify(next));
      saved=next;
      note((local?'Записано в src/progression/tree.json.':'Сохранено в браузере.')+
        (dirty()?' Есть новые несохранённые правки.':' Изменения действуют со следующего забега.'));
    }catch(error){note(error.message)}
    finally{saving=false;$('talent-save').disabled=false}
  };
  }
  return {
    sync(data,error){
      run.syncStudies(data);
      if(dialog.open){render();note(error||'')}
    },
    reset(practice){run=createProgress(saved,hero,practice)},
    kill(){run.kill()},
    setUnlimited(enabled){run?.setUnlimited(enabled)},
    get points(){return run.points===Infinity?'∞':run.points},
    get visible(){return dialog.open},
    unlocked(id){return run.unlocked(id)},
    populated(id){return run.populated(id)},
    requirement(id){return run.requirement(id)},
    studied(id){return run.studied(id)},
    availableCount(id){return run.availableCount(id)},
    get schoolId(){return run.schoolId},
    open(id,after){open(false,after,id)}
  };
}
