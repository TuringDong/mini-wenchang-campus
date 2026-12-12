import http from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';

const [fileArg, hostArg, portArg='8130', tokenArg] = process.argv.slice(2);
const isPrivate = ip => /^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\./.test(ip);
const addrs = Object.values(networkInterfaces()).flat().filter(entry=>entry.family==='IPv4'&&!entry.internal&&isPrivate(entry.address));
const addr = hostArg ? addrs.find(entry=>entry.address===hostArg) : addrs[0];
const port = Number(portArg);
if(!fileArg||!addr||!Number.isInteger(port)||port<1024||port>65535){
  throw new Error('Usage: node serve-phone.mjs <playable.html> [private-LAN-IPv4] [port]');
}
const file = resolve(fileArg);
const initial = statSync(file);
if(!initial.isFile()||!file.toLowerCase().endsWith('.html'))throw new Error('Expected a standalone playable HTML file.');
const token = tokenArg || randomBytes(12).toString('hex');
if(!/^[a-z0-9_-]{18,64}$/i.test(token))throw new Error('Invalid link identifier.');
const pathname = '/campus/'+token;
const ipv4 = address=>address.split('.').reduce((acc,value)=>(acc<<8)|Number(value),0);
const netmask = ipv4(addr.netmask);
const network = ipv4(addr.address)&netmask;

const server = http.createServer((req,res)=>{
  const ip=req.socket.remoteAddress||'';
  const onSameLan=/^\d+\.\d+\.\d+\.\d+$/.test(ip)&&(ipv4(ip)&netmask)===network;
  const requested=(req.url||'').split('?',1)[0];
  if(!onSameLan||requested!==pathname||!['GET','HEAD'].includes(req.method)){
    res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});
    res.end('Not found');
    return;
  }
  let stat;
  try { stat=statSync(file); } catch {res.writeHead(503);res.end();return;}
  res.writeHead(200,{
    'Content-Type':'text/html; charset=utf-8',
    'Content-Length':stat.size,
    'Cache-Control':'no-store',
    'Referrer-Policy':'no-referrer',
    'X-Content-Type-Options':'nosniff'
  });
  if(req.method==='HEAD'){res.end();return;}
  const stream=createReadStream(file);
  stream.on('error',()=>res.destroy());
  stream.pipe(res);
});
server.listen(port,addr.address,()=>{
  console.log('Phone URL: http://'+addr.address+':'+port+pathname);
});
