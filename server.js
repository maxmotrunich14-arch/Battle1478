import {createServer} from 'node:http';
import sirv from 'sirv';
import {attachRooms} from './rooms.js';

const files=sirv('dist',{etag:true});
const server=createServer((req,res)=>{
  if(req.url==='/healthz'){
    res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
    return res.end(JSON.stringify({service:'arena-rooms'}));
  }
  files(req,res);
});
attachRooms(server);
server.listen(Number(process.env.PORT||3000),'0.0.0.0',()=>{
  console.log('Arena listening on',server.address().port);
});
