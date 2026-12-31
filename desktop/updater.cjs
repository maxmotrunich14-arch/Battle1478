const {app,dialog}=require('electron');
const {autoUpdater}=require('electron-updater');
const {updateErrorMessage}=require('./updatePolicy.cjs');

function createUpdater(win){
  let busy=false,downloaded=false,label='Обновить игру',lastProgress=-1;
  autoUpdater.autoDownload=false;
  autoUpdater.autoInstallOnAppQuit=false;
  autoUpdater.allowDowngrade=false;
  autoUpdater.allowPrerelease=false;
  function render(){
    if(win.isDestroyed())return;
    win.webContents.executeJavaScript(`(()=>{
      const link=document.getElementById('desktop-update');
      if(link){
        link.textContent=${JSON.stringify(label)};
        link.setAttribute('aria-disabled',${JSON.stringify(String(busy))});
      }
    })()`).catch(()=>{});
  }
  function status(text){label=text;render()}
  autoUpdater.on('error',error=>console.error('Обновление:',error.message));
  autoUpdater.on('download-progress',progress=>{
    if(win.isDestroyed())return;
    const percent=Math.floor(progress.percent);
    win.setProgressBar(progress.percent/100);
    if(percent!==lastProgress){
      lastProgress=percent;
      status(`Скачивание обновления: ${percent}%`);
    }
  });
  async function install(){
    const answer=await dialog.showMessageBox(win,{
      type:'info',title:'Обновление готово',
      message:'Перезапустить игру и установить обновление?',
      detail:'Игра закроется. Не начинайте матч перед перезапуском.',
      buttons:['Установить и перезапустить','Позже'],defaultId:0,cancelId:1
    });
    if(answer.response===0)autoUpdater.quitAndInstall(false,true);
  }
  async function check(){
    if(busy)return;
    busy=true;
    try{
      if(downloaded){await install();return}
      if(!app.isPackaged){
        await dialog.showMessageBox(win,{message:'Проверка обновлений доступна в установленной версии приложения.'});
        return;
      }
      status('Проверка обновлений…');
      const result=await autoUpdater.checkForUpdates();
      if(!result?.isUpdateAvailable){
        await dialog.showMessageBox(win,{type:'info',message:`Установлена актуальная версия ${app.getVersion()}.`});
        return;
      }
      const answer=await dialog.showMessageBox(win,{
        type:'info',title:'Новая версия',
        message:`Доступна версия ${result.updateInfo.version}`,
        detail:`У вас версия ${app.getVersion()}. Обновление будет загружено с GitHub.`,
        buttons:['Скачать обновление','Позже'],defaultId:0,cancelId:1
      });
      if(answer.response!==0)return;
      status('Скачивание обновления: 0%');
      await autoUpdater.downloadUpdate();
      downloaded=true;
      await install();
    }catch(error){
      if(!win.isDestroyed())await dialog.showMessageBox(win,{
        type:'warning',title:'Обновление игры',message:updateErrorMessage(error)
      });
    }finally{
      busy=false;
      if(!win.isDestroyed())win.setProgressBar(-1);
      status(downloaded?'Установить обновление':'Обновить игру');
    }
  }
  return {check,render};
}
module.exports={createUpdater};
