import {readFileSync,writeFileSync,renameSync,rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {validateBook,loadBook} from './src/progression/model.js';

const file=fileURLToPath(new URL('./src/progression/tree.json',import.meta.url));
const local=new Set(['127.0.0.1','::1','::ffff:127.0.0.1']);
export const treeEditorPlugin={
  name:'local-talent-editor',apply:'serve',
  handleHotUpdate({file:path}){
    if(path.replaceAll('\\','/')===file.replaceAll('\\','/'))return [];
  },
  configureServer(server){
    server.middlewares.use('/__arena/tree',async(req,res)=>{
      const reply=(code,text)=>{res.statusCode=code;res.end(text)};
      const host=req.headers.host;
      if(req.method!=='POST'||!local.has(req.socket.remoteAddress)||
        !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)||
        req.headers.origin!==`http://${host}`||req.headers['content-type']!=='application/json')
        return reply(403,'Запись доступна только на локальном сервере разработки.');
      let next,base;
      try{
        let body='';
        req.setEncoding('utf8');
        for await(const part of req){
          body+=part;
          if(body.length>6000000)return reply(413,'Слишком большое дерево.');
        }
        const data=JSON.parse(body);
        next=validateBook(data.tree);
        base=validateBook(data.base);
      }catch{return reply(400,'Ошибка формата дерева.')}
      const tmp=file+'.tmp';
      try{
        const current=loadBook(JSON.parse(readFileSync(file,'utf8')));
        if(JSON.stringify(current)!==JSON.stringify(base))
          return reply(409,'Файл уже изменён. Экспортируйте черновик и обновите страницу.');
        writeFileSync(tmp,JSON.stringify(next,null,2)+'\n',{flag:'wx'});
        try{renameSync(tmp,file)}finally{rmSync(tmp,{force:true})}
        reply(200,'Сохранено в src/progression/tree.json');
      }catch{reply(500,'Не удалось записать файл дерева.')}
    });
  }
};
