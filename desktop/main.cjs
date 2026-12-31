const {app,BrowserWindow,Menu,dialog}=require('electron');
const {createServer}=require('node:http');
const path=require('node:path');
const {attachRooms,serve}=require('./game.cjs');
const {createUpdater}=require('./updater.cjs');
const online='https://battle1478-production.up.railway.app';
const onlineRooms=online.replace(/^https:/,'wss:')+'/rooms';
let win,networkMode=true;
app.setName('blood-arena');
const primary=app.requestSingleInstanceLock();
if(!primary)app.quit();
app.on('second-instance',()=>{
  if(win){if(win.isMinimized())win.restore();win.focus()}
});
app.on('window-all-closed',()=>app.quit());
app.whenReady().then(()=>{
  if(!primary)return;
  Menu.setApplicationMenu(null);
  const files=serve(path.join(__dirname,'web'));
  const server=createServer((req,res)=>{
    if(req.url==='/healthz'){
      res.writeHead(200,{'Content-Type':'application/json'});
      return res.end('{"service":"arena-rooms"}');
    }
    files(req,res);
  });
  attachRooms(server);
  server.on('error',e=>{
    if(e.code==='EADDRINUSE')return server.listen(0,'127.0.0.1');
    dialog.showErrorBox('Ошибка запуска',e.message);
    app.quit();
  });
  server.on('listening',()=>{
    const origin=`http://127.0.0.1:${server.address().port}`;
    win=new BrowserWindow({width:1366,height:850,backgroundColor:'#141416',
      webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,devTools:false}});
    const page=win.webContents;
    const updates=createUpdater(win);
    page.setWindowOpenHandler(()=>({action:'deny'}));
    let pending;
    function openGame(network){
      clearTimeout(pending);
      networkMode=network;
      if(network) pending=setTimeout(()=>openGame(false),10000);
      const target=network?`${origin}/?server=${encodeURIComponent(onlineRooms)}`:`${origin}/`;
      page.loadURL(target).catch(error=>{
        if(error.code==='ERR_ABORTED'||page.isDestroyed())return;
        if(network)openGame(false);
        else dialog.showErrorBox('Ошибка запуска',error.message);
      });
    }
    page.once('destroyed',()=>clearTimeout(pending));
    page.on('will-navigate',(event,url)=>{
      const target=new URL(url);
      if(target.origin===origin&&target.pathname==='/desktop-switch'){
        event.preventDefault();
        openGame(!networkMode);
      }else if(target.origin===origin&&target.pathname==='/desktop-update'){
        event.preventDefault();
        void updates.check();
      }else if(target.origin!==origin&&target.origin!==online)event.preventDefault();
    });
    page.on('will-redirect',(event,url)=>{
      if(![origin,online].includes(new URL(url).origin))event.preventDefault();
    });
    page.on('dom-ready',()=>{
      clearTimeout(pending);
      const url=new URL(page.getURL());
      if(url.pathname!=='/'&&url.pathname!=='/index.html')return;
      const network=url.searchParams.has('server');
      networkMode=network;
      page.executeJavaScript(`(()=>{
        const lobby=document.querySelector('#lobby footer');
        if(!lobby)return false;
        document.querySelector('#dev-preview')?.remove();
        document.querySelector('#mode option[value="dev"]')?.remove();
        const buildMarker=document.createElement('strong');
        buildMarker.id='desktop-build-marker';
        buildMarker.textContent='7';
        buildMarker.setAttribute('aria-label','Тест обновления: сборка 7');
        buildMarker.style.cssText='display:inline-block;font:700 36px/1 sans-serif;color:#f0d19a;border:2px solid #a88a58;border-radius:6px;padding:4px 12px;margin-right:16px;flex-shrink:0';
        document.querySelector('#lobby header').prepend(buildMarker);
        const link=document.createElement('a');
        link.href='/desktop-switch';
        link.className='classic-link';
        link.textContent='${network?'Играть без интернета':'Подключиться к онлайн-игре'}';
        lobby.prepend(link);
        const update=document.createElement('a');
        update.id='desktop-update';
        update.href='/desktop-update';
        update.className='classic-link';
        update.textContent='Обновить игру';
        lobby.prepend(update);
        const version=document.createElement('small');
        version.textContent='Приложение ${app.getVersion()}';
        lobby.append(version);
        const nick=document.querySelector('#nick');
        if(!nick.value)nick.value='Игрок';
        if(!${network}){
          document.querySelector('#lobby header span').textContent='АРЕНА / ОФЛАЙН';
          document.querySelector('#status').hidden=true;
          const lobbyPing=document.querySelector('#lobby-ping');
          if(lobbyPing)lobbyPing.hidden=true;
          document.querySelector('#join').hidden=true;
          const panel=document.querySelector('#list').parentElement;
          for(const child of panel.children)child.hidden=true;
          panel.prepend(link);
          for(const option of document.querySelectorAll('#mode option')){
            if(option.value!=='solo')option.remove();
          }
        }
        return true;
      })()`).then(ok=>{if(!ok&&network)openGame(false);else updates.render()});
    });
    page.on('before-input-event',(event,key)=>{
      if(key.key==='F11'&&key.type==='keyDown'&&!key.isAutoRepeat){
        event.preventDefault();
        win.setFullScreen(!win.isFullScreen());
      }
    });
    win.maximize();
    openGame(true);
  });
  server.listen(31479,'127.0.0.1');
});
