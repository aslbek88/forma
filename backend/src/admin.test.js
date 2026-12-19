import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createHash } from 'node:crypto';
import { createAdminRouter, fixedWindow } from './admin.js';

const pass='synthetic-test-owner-key-not-for-production';
const keyHash=createHash('sha256').update(pass).digest('hex');
const origin='http://localhost:8080';
const item={id:'1',name:'Тест',email:'forma-fixture@example.invalid',message:'Доставка <черновик> & "срочно"',status:'new'};
async function fixture(options,fn) {
 const app=express();app.use(express.json({limit:'16kb'}));
 let status='new',writes=0;
 const repo={list:async()=>({rows:[{id:'1',status}]}),find:async()=>({...item,status}),updateStatus:async(_id,to,from)=>{
  if(status!==from)return {kind:'conflict'};
  status=to;writes++;return {kind:'ok',status};
 }};
 app.use('/api/admin',createAdminRouter({repo,keyHash,origin,...options}));
 const server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s))});
 const root='http://127.0.0.1:'+server.address().port+'/api/admin';
 const get=(route,{body,csrf,cookie,method='GET',from=origin}={})=>fetch(root+route,{method,headers:{
  ...(from?{origin:from}:{}), ...(body===undefined?{}:{'content-type':'application/json'}),...(csrf?{'x-forma-csrf':csrf}:{}),...(cookie?{cookie}:{})
 },body:body===undefined?undefined:JSON.stringify(body)});
 try{await fn(get,()=>({status,writes}))}finally{await new Promise(r=>server.close(r))}
}
test('authorization, origin, CSRF, status conflicts and revoked sessions',async()=>{
 await fixture({},async(get,state)=>{
  const request={method:'PATCH',body:{status:'review',previous:'new'}};
  assert.equal((await get('/inquiries/1')).status,401);
  assert.equal((await get('/inquiries/1',request)).status,401);
  assert.equal((await get('/login',{method:'POST',body:{password:pass},from:'http://unrelated.invalid'})).status,403);
  const res=await get('/login',{method:'POST',body:{password:pass}}); assert.equal(res.status,200);
  const line=res.headers.get('set-cookie');assert.match(line,/HttpOnly/);assert.match(line,/SameSite=Strict/);
  const cookie=line.split(';')[0],{csrf}=await res.json();
  const one=await get('/inquiries/1',{cookie});assert.equal(one.headers.get('cache-control'),'no-store');assert.equal((await one.json()).message,item.message);
  assert.equal((await get('/inquiries/list',{method:'POST',body:{},csrf,cookie})).status,200);
  assert.equal((await get('/inquiries/1',{...request,cookie})).status,403);
  assert.equal((await get('/inquiries/1',{...request,cookie,csrf,from:'http://unrelated.invalid'})).status,403);
  assert.deepEqual(state(),{status:'new',writes:0});
  assert.equal((await get('/inquiries/1',{...request,cookie,csrf})).status,200);
  assert.equal((await get('/inquiries/1',{...request,cookie,csrf})).status,409);
  assert.deepEqual(state(),{status:'review',writes:1});
  assert.equal((await get('/logout',{method:'POST',body:{},cookie,csrf})).status,200);
  assert.equal((await get('/inquiries/1',{cookie})).status,401);
  assert.equal((await get('/inquiries/1',{...request,cookie,csrf})).status,401);
 });
});
test('disabled without key, bounded login attempts, and time-to-live',async()=>{
 await fixture({keyHash:''},async(get)=>assert.equal((await get('/session')).status,503));
 let now=10;
 await fixture({loginLimit:2,now:()=>now},async(get)=>{
  const post=(password)=>get('/login',{method:'POST',body:{password}});
  assert.equal((await post('bad')).status,401);assert.equal((await post('bad')).status,401);
  assert.equal((await post(pass)).status,429);now+=15*60*1000+1;
  const valid=await post(pass);assert.equal(valid.status,200);
  const cookie=valid.headers.get('set-cookie').split(';')[0];
  assert.equal((await get('/session',{cookie})).status,200);
  now+=6*60*60*1000;
  assert.equal((await get('/session',{cookie})).status,401);
 });
});
test('intake budget replenishes after expiration',()=>{
 let now=0;const take=fixedWindow(1,1000,()=>now);
 assert.equal(take('fixture'),0);assert.equal(take('fixture'),1);now=1001;assert.equal(take('fixture'),0);
});
