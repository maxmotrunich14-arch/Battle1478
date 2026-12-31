import {build} from 'vite';
import {rolldown} from 'rolldown';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import fs from 'node:fs/promises';

const dir=fileURLToPath(new URL('.',import.meta.url));
const root=path.resolve(dir,'..');
process.chdir(root);
await build({build:{outDir:path.join(dir,'web'),emptyOutDir:true}});
const html=path.join(dir,'web/index.html');
await fs.writeFile(html,(await fs.readFile(html,'utf8'))
  .replace('value="solo"','value="solo" selected')
  .replace(/<option value="dev">.*?<\/option>/,''));
const entry=path.join(root,'desktop-entry.js').replaceAll('\\','/');
const bundle=await rolldown({
  input:entry,platform:'node',external:['bufferutil','utf-8-validate'],
  plugins:[{
    name:'desktop-server',
    resolveId(id){if(id===entry)return entry},
    load(id){if(id===entry)return "export {attachRooms} from './rooms.js';export {default as serve} from 'sirv';"}
  }]
});
await bundle.write({format:'cjs',file:path.join(dir,'game.cjs')});
await bundle.close();
for(const name of ['ws','sirv','totalist','mrmime','@polka/url']){
  const source=path.join(root,'node_modules',name);
  for(const file of await fs.readdir(source)){
    if(/^licen[sc]e/i.test(file)){
      await fs.copyFile(path.join(source,file),path.join(dir,name.replaceAll('/','-')+'-LICENSE.txt'));
    }
  }
}
