import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {EventEmitter} from 'node:events';
import {createRequire} from 'node:module';

const require=createRequire(import.meta.url);
const source=fs.readFileSync(new URL('../desktop/updater.cjs',import.meta.url),'utf8');
function fixture({answers=[],available=true,failure=null}={}){
  const updater=new EventEmitter(),messages=[],labels=[];
  let checks=0,downloads=0,installs=0;
  updater.checkForUpdates=async()=>{
    checks++;
    if(failure)throw failure;
    return {isUpdateAvailable:available,updateInfo:{version:'0.0.7'}};
  };
  updater.downloadUpdate=async()=>{downloads++;updater.emit('download-progress',{percent:50})};
  updater.quitAndInstall=()=>{installs++};
  const electron={
    app:{isPackaged:true,getVersion:()=> '0.0.6'},
    dialog:{showMessageBox:async(_win,options)=>{
      messages.push(options);
      return {response:answers.shift()??1};
    }}
  };
  const context={
    module:{exports:{}},console,
    require:name=>name==='electron'?electron:name==='electron-updater'?{autoUpdater:updater}:require('../desktop/updatePolicy.cjs')
  };
  vm.runInNewContext(source,context);
  const win={isDestroyed:()=>false,setProgressBar:()=>{},webContents:{
    executeJavaScript:async text=>{labels.push(text)}
  }};
  const controller=context.module.exports.createUpdater(win);
  return {controller,updater,messages,labels,counts:()=>({checks,downloads,installs})};
}
test('Desktop update checks only on request and prevents parallel downloads',async()=>{
  const f=fixture({answers:[0,0]});
  assert.equal(f.counts().checks,0);
  await Promise.all([f.controller.check(),f.controller.check()]);
  assert.deepEqual(f.counts(),{checks:1,downloads:1,installs:1});
  assert.equal(f.updater.autoDownload,false);
  assert.equal(f.updater.autoInstallOnAppQuit,false);
});
test('Cancelling update leaves the current installation intact',async()=>{
  const f=fixture({answers:[1]});
  await f.controller.check();
  assert.deepEqual(f.counts(),{checks:1,downloads:0,installs:0});
});
test('Downloaded update can be installed later without downloading again',async()=>{
  const f=fixture({answers:[0,1,0]});
  await f.controller.check();
  assert.equal(f.counts().installs,0);
  await f.controller.check();
  assert.deepEqual(f.counts(),{checks:1,downloads:1,installs:1});
});
test('No new version and unpublished release leave application usable',async()=>{
  const current=fixture({available:false});
  await current.controller.check();
  assert.match(current.messages[0].message,/актуальная версия/);
  const missing=fixture({failure:Object.assign(new Error('404'),{code:'ERR_UPDATER_LATEST_VERSION_NOT_FOUND'})});
  await missing.controller.check();
  assert.match(missing.messages[0].message,/ещё не опубликованы/);
  await missing.controller.check();
  assert.equal(missing.counts().checks,2);
  assert.equal(missing.counts().downloads,0);
});
