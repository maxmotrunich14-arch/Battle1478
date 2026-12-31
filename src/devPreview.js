// Loaded only by Vite development builds.
export function createPreview(){
  if(new URLSearchParams(location.search).get('preview')!=='camera')return null;
  const panel=document.createElement('aside');
  panel.id='dev-preview';
  panel.style.cssText='position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:10000;max-width:calc(100vw - 24px);padding:12px;background:#182327ef;border:2px solid #a6e7cc;border-radius:8px;color:#edfff7;text-align:center;box-shadow:0 0 24px #a6e7cc33;font:14px sans-serif';
  panel.innerHTML='<strong>DEV · Граница камеры отодвинута</strong><div>Чуть больше пространства у стены · прежнее приближение</div>';
  panel.style.pointerEvents='auto';
  document.body.append(panel);
  return {};
}
