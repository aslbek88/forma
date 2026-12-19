import express from 'express';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const sessionAge = 6 * 60 * 60 * 1000;
const windowMs = 15 * 60 * 1000;
const statuses = ['new', 'review', 'resolved'];
const token = () => randomBytes(32).toString('base64url');
const sha = (value) => createHash('sha256').update(value).digest();

export function requestOrigin(req, configured) {
 const origin = req.get('origin');
 if (!origin || req.get('sec-fetch-site') === 'cross-site') return false;
 if (configured) return origin === configured;
 return /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(origin) && origin === 'http://' + req.get('host');
}

export function fixedWindow(limit, duration, now=Date.now) {
 const counters = new Map();
 return (key) => {
  const time = now();
  let current = counters.get(key);
  if (!current || current.until <= time) {
   if (counters.size >= 256) {
    for (const [k, value] of counters) if (value.until <= time) counters.delete(k);
    if (counters.size >= 256 && !counters.has(key)) return Math.ceil(duration / 1000);
   }
   current = { attempts:0, until:time+duration };
   counters.set(key,current);
  }
  return ++current.attempts > limit ? Math.ceil((current.until-time)/1000) : 0;
 };
}

export function createAdminRouter({ repo, keyHash, origin, now=Date.now, loginLimit=8 }) {
 const router = express.Router();
 const sessions = new Map();
 const secure = origin?.startsWith('https:') || false;
 const name = secure ? '__Secure-forma-admin' : 'forma-admin';
 const cookie = { httpOnly:true, sameSite:'strict',secure,path:'/api/admin' };
 const enabled = typeof keyHash === 'string' && /^[0-9a-f]{64}$/i.test(keyHash);
 const expected = enabled ? Buffer.from(keyHash,'hex') : null;
 const loginGate = fixedWindow(loginLimit,windowMs,now);
 const json = (req,res,next) => req.is('application/json')?next():res.status(415).json({error:'unsupported_media_type'});
 const sameOrigin = (req,res,next) => requestOrigin(req,origin)?next():res.status(403).json({error:'forbidden'});
 router.use((_req,res,next)=>{res.set('Cache-Control','no-store');return enabled?next():res.status(503).json({error:'admin_disabled'})});
 router.post('/login',sameOrigin,json,(req,res)=>{
  const retry = loginGate(req.ip || 'local');
  if (retry) return res.set('Retry-After',String(retry)).status(429).json({error:'rate_limited'});
  const password = req.body?.password;
  if (typeof password !== 'string' || password.length < 20 || password.length > 128 || !timingSafeEqual(sha(password),expected)) return res.status(401).json({error:'invalid_credentials'});
  const time=now();
  for(const [id,session] of sessions) if(session.expiry<=time || sessions.size>=24) sessions.delete(id);
  const id=token(),csrf=token();
  sessions.set(id,{csrf,expiry:time+sessionAge});
  return res.cookie(name,id,{...cookie,maxAge:sessionAge}).json({csrf});
 });
 router.use((req,res,next)=>{
  const id=(req.get('cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(name+'='))?.slice(name.length+1);
  const session=sessions.get(id);
  if (!session || session.expiry <= now()) {
   if(id)sessions.delete(id);
   res.clearCookie(name,cookie);
   return res.status(401).json({error:'unauthorized'});
  }
  req.admin={id,...session};
  return next();
 });
 const csrf = (req,res,next) => {
  const value=req.get('x-forma-csrf');
  return typeof value==='string' && value.length===req.admin.csrf.length && timingSafeEqual(sha(value),sha(req.admin.csrf)) ? next():res.status(403).json({error:'forbidden'});
 };
 const guard=[sameOrigin,json,csrf];
 const handle=(fn)=>async(req,res,next)=>{try{await fn(req,res)}catch(error){next(error)}};
 const idOk=(id)=> typeof id==='string' && /^[1-9]\d{0,18}$/.test(id) && BigInt(id)<=9223372036854775807n;
 router.get('/session',(req,res)=>res.json({csrf:req.admin.csrf}));
 router.post('/logout',...guard,(req,res)=>{sessions.delete(req.admin.id);return res.clearCookie(name,cookie).json({ok:true})});
 router.post('/inquiries/list',...guard,handle(async(req,res)=>{
  const {status='',q='',before=null}=req.body ?? {};
  if((status!==''&&!statuses.includes(status)) || typeof q!=='string' || q.length>120 || (before!==null&&!idOk(before))) return res.status(400).json({error:'invalid_filter'});
  return res.json(await repo.list({status,q:q.trim(),before}));
 }));
 router.get('/inquiries/:id',handle(async(req,res)=>{
  if(!idOk(req.params.id))return res.status(404).json({error:'not_found'});
  const inquiry=await repo.find(req.params.id);
  return inquiry?res.json(inquiry):res.status(404).json({error:'not_found'});
 }));
 router.patch('/inquiries/:id',...guard,handle(async(req,res)=>{
  const {status,previous}=req.body ?? {};
  if(!idOk(req.params.id) || !statuses.includes(status) || !statuses.includes(previous)) return res.status(400).json({error:'invalid_status'});
  const result=await repo.updateStatus(req.params.id,status,previous);
  if(result.kind==='missing')return res.status(404).json({error:'not_found'});
  if(result.kind==='conflict')return res.status(409).json({error:'status_conflict'});
  return res.json(await repo.find(req.params.id));
 }));
 router.use((_req,res)=>res.status(404).json({error:'not_found'}));
 return router;
}
