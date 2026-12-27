import { defineConfig } from 'vite';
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
  build:{outDir:mode==='netlify'?'netlify-drop':'dist',emptyOutDir:true,copyPublicDir:mode!=='netlify'},
  plugins:[treeEditorPlugin,{name:'arena-rooms',configureServer:setup,configurePreviewServer:setup}]
}));
