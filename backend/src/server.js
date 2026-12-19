import express from 'express';
import path from 'node:path';
import { InquiryRepository } from './repositories/InquiryRepository.js';
import { InquiryService } from './services/InquiryService.js';
import { InquiryController } from './controllers/InquiryController.js';
import { createAdminRouter, fixedWindow, requestOrigin } from './admin.js';

const app=express();
const origin=process.env.APP_ORIGIN || undefined;
const repo=new InquiryRepository(process.env.DATABASE_URL);
await repo.init();
const controller=new InquiryController(new InquiryService(repo));
const intake= fixedWindow(20, 15*60*1000);
app.disable('x-powered-by');
app.use((_req,res,next)=>{
 res.set({
  'Content-Security-Policy':"default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; object-src 'none'; img-src 'self' data:; style-src 'self'; style-src-attr 'unsafe-inline'",
  'X-Content-Type-Options':'nosniff',
  'X-Frame-Options':'DENY',
  'Referrer-Policy':'same-origin',
  'Permissions-Policy':'camera=(), microphone=(), geolocation=()'
 });
 if(origin?.startsWith('https:'))res.set('Strict-Transport-Security','max-age=31536000');
 next();
});
app.use('/api/admin',(_req,res,next)=>{res.set('Cache-Control','no-store');next()});
app.use('/api',express.json({limit:'16kb'}));
app.use('/api/admin',createAdminRouter({repo,keyHash:process.env.FORMA_ADMIN_KEY_SHA256,origin}));
app.post('/api/inquiries',(req,res,next)=>{
 if(!req.is('application/json'))return res.status(415).json({error:'unsupported_media_type'});
 if(req.get('origin')&&!requestOrigin(req,origin))return res.status(403).json({error:'forbidden'});
 const retry=intake(req.ip || 'local');
 if(retry)return res.set('Retry-After',String(retry)).status(429).json({error:'rate_limited'});
 return controller.create(req,res,next);
});
app.get('/api/health',(_req,res)=>res.json({ok:true}));
app.use('/api',(_req,res)=>res.status(404).json({error:'not_found'}));
app.use(express.static('public',{index:false}));
const redirects = {
 '/services':'services','/services/product':'services','/services/design':'services','/services/engineering':'services',
 '/approach':'process','/lab':'projects','/contact':'contact','/work':'projects','/work/property':'projects',
 '/work/erp':'erp','/work/mobile':'mobile','/work/archive':'projects','/work/route':'projects','/work/desk':'projects'
};
app.get('*',(req,res)=>{
 const route=req.path.replace(/\/+$/,'') || '/';
 if(Object.hasOwn(redirects,route))return res.redirect(302,'/#'+redirects[route]);
 if(route==='/admin')res.set({'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'});
 else if(route!=='/')return res.sendStatus(404);
 return res.sendFile(path.resolve('public/index.html'));
});
app.use((error,_req,res,_next)=>{
 const status=[400,413,415].includes(error.status)?error.status:503;
 if(status===503)console.error('Backend request failed');
 if(!res.headersSent)res.status(status).json({error:status===503?'service_unavailable':'invalid_request'});
});
const server=app.listen(process.env.PORT||3000,'0.0.0.0');
process.on('SIGTERM',()=>server.close(()=>repo.close()));
