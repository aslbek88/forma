import { test } from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';
import { InquiryRepository } from './repositories/InquiryRepository.js';
import { InquiryService } from './services/InquiryService.js';

test('isolated PostgreSQL: validate, write, find, filter, change status, audit',async()=>{
 const url=new URL(process.env.DATABASE_URL);
 const name='forma_qa_'+process.pid+'_'+Date.now();
 assert.match(name,/^forma_qa_\d+_\d+$/);
 url.pathname='/postgres';
 const dba=new pg.Client({connectionString:url.toString()});
 await dba.connect();
 try{
  await dba.query('CREATE DATABASE '+name);
  try{
   url.pathname='/'+name;
   const repo=new InquiryRepository(url.toString());
   try{
    await repo.init();await repo.init();
    const service=new InquiryService(repo);
    await assert.rejects(service.create({name:'Fixture',email:'wrong',message:'Hello'}),{status:400});
    for(let i=1;i<=27;i++)await service.create({name:'Fixture '+i,email:'case'+i+'@example.invalid',message:'A <draft> & test',service:'design'});
    const all=await repo.list({q:'Fixture',status:'new',before:null});
    assert.equal(all.rows.length,25);assert.equal(all.counts.new,27);assert.equal(all.rows[0].service,'design');
    const more=await repo.list({q:'Fixture',status:'new',before:all.next});assert.equal(more.rows.length,2);
    const id=all.rows[0].id;
    assert.deepEqual(await repo.updateStatus(id,'review','new'),{kind:'ok',status:'review'});
    assert.deepEqual(await repo.updateStatus(id,'resolved','new'),{kind:'conflict'});
    const detail=await repo.find(id);assert.equal(detail.message,'A <draft> & test');
    assert.equal(detail.history.length,1);assert.equal(detail.history[0].previous,'new');
    assert.equal((await repo.list({q:'case27@example.invalid',status:'review',before:null})).rows.length,1);
   }finally{await repo.close()}
  }finally{await dba.query('DROP DATABASE '+name)}
 }finally{await dba.end()}
});
