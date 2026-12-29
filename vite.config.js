import { defineConfig } from 'vite';
import {fileURLToPath} from 'node:url';
import {treeEditorPlugin} from './treeEditorPlugin.js';
import {attachRooms} from './rooms.js';

function setup({httpServer,middlewares}){
  middlewares.use('/healthz',(_req,res)=>{
    res.setHeader('Content-Type','application/json');
    res.end(JSON.stringify({service:'arena-rooms'}));
  });
  if(httpServer)attachRooms(httpServer);
}

export default defineConfig(({mode})=>({
  // Relative asset URLs let the built game live in any sub-folder on a static host.
  base: './',
  build:{
    outDir:mode==='netlify'?'netlify-drop':'dist',
    emptyOutDir:true,
    copyPublicDir:mode!=='netlify',
    rollupOptions:{input:{
      index:fileURLToPath(new URL('./index.html',import.meta.url)),
      legacy:fileURLToPath(new URL('./legacy.html',import.meta.url)),
      classic:fileURLToPath(new URL('./classic/index.html',import.meta.url))
    }}
  },
  plugins:[treeEditorPlugin,{name:'arena-rooms',configureServer:setup,configurePreviewServer:setup}]
}));
