import {createServer} from 'node:http';
import sirv from 'sirv';
import {attachRooms} from './rooms.js';

const server=createServer(sirv('dist',{etag:true}));
attachRooms(server);
server.listen(Number(process.env.PORT||3000),'0.0.0.0',()=>{
  console.log('Arena listening on',server.address().port);
});
