import { defineConfig } from 'vite';
import {treeEditorPlugin} from './treeEditorPlugin.js';

export default defineConfig(({mode})=>({
  // Relative asset URLs let the built game live in any sub-folder on a static host.
  base: './',
  build:{outDir:mode==='netlify'?'netlify-drop':'dist',emptyOutDir:true,copyPublicDir:mode!=='netlify'},
  plugins:[treeEditorPlugin]
}));
