import {storage} from './settings.js';
import './intro.css';

export function showIntro(){
  const key='arena-joke-intro';
  if(storage.read(key,'on')==='off')return;
  const intro=document.createElement('dialog');
  intro.id='arena-intro';
  intro.setAttribute('aria-labelledby','intro-quote');
  intro.innerHTML=`
    <div id="intro-quote">разрабу <strong>ПОХУЙ</strong> на игру,<br>так что я делал то что мог</div>
    <form method="dialog">
      <button value="skip" autofocus>Пропустить</button>
      <button value="hide">Больше не показывать</button>
    </form>`;
  document.body.append(intro);
  intro.showModal();
  const timer=setTimeout(()=>intro.close(),5500);
  intro.onclose=()=>{
    clearTimeout(timer);
    if(intro.returnValue==='hide')storage.write(key,'off');
    intro.remove();
  };
}
