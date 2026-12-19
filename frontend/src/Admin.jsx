import React,{useEffect,useRef,useState} from 'react';
import './admin.css';

const statuses={new:'Новая',review:'В работе',resolved:'Закрыта'};
const services={product:'Цифровые продукты',design:'Дизайн и брендинг',engineering:'Инженерия'};
const fmt=new Intl.DateTimeFormat('ru',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Tashkent'});
const formatDate=(value)=>value?fmt.format(new Date(value)):'';
const base='/api/admin';
async function call(route,{method='GET',body,csrf,signal}={}){
 const headers={};
 if(body!==undefined)headers['Content-Type']='application/json';
 if(csrf)headers['X-Forma-Csrf']=csrf;
 const res=await fetch(base+route,{method,headers,body:body===undefined?undefined:JSON.stringify(body),signal,cache:'no-store'});
 if(!res.ok)throw Object.assign(new Error('request failed'),{status:res.status});
 return res.json();
}
function SignIn({onSignIn,unavailable}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const title=useRef(null); useEffect(()=>title.current?.focus(),[]);
 return <div className="admin-login"><p className="admin-kicker">FORMA · личный доступ</p><h1 ref={title} tabIndex={-1}>Вход в админку</h1>
  <p>Здесь хранится переписка по заявкам. Панель открывается только с ключом владельца.</p>
  {unavailable?<p className="admin-notice" role="alert">Вход сейчас недоступен. Проверьте настройки или попробуйте позже.</p>:
  <form onSubmit={async e=>{
   e.preventDefault();if(busy)return;
   const form=e.currentTarget,field=form.elements.password;
   setBusy(true);setError('');
   try{const result=await call('/login',{method:'POST',body:{password:field.value}});field.value='';onSignIn(result.csrf)}
   catch(e){setError(e.status===401?'Ключ не подошёл.':e.status===429?'Слишком много попыток. Попробуйте позже.':'Войти не удалось. Попробуйте снова.');field.value='';field.focus()}
   finally{setBusy(false)}
  }}>
   <label htmlFor="forma-admin-pass">Ключ владельца</label>
   <input id="forma-admin-pass" name="password" type="password" autoComplete="current-password" required maxLength={128} spellCheck={false} aria-describedby={error?'login-error':undefined}/>
   {error&&<p id="login-error" role="alert" className="admin-notice">{error}</p>}
   <button className="admin-primary" type="submit" disabled={busy}>{busy?'Проверяем…':'Войти'}</button>
  </form>}
  <a data-route href="/">Вернуться на сайт</a>
 </div>;
}
function Inbox({csrf,onExpire}){
 const [query,setQuery]=useState({status:'',q:'',before:null});
 const [pages,setPages]=useState([]);
 const [list,setList]=useState({rows:[],counts:{},next:null});
 const [loading,setLoading]=useState(true);
 const [listError,setListError]=useState('');
 const [detail,setDetail]=useState(null);
 const [detailId,setDetailId]=useState(null);
 const [detailError,setDetailError]=useState('');
 const [status,setStatus]=useState('');
 const [busy,setBusy]=useState(false);
 const [leaving,setLeaving]=useState(false);
 const [flash,setFlash]=useState('');
 const [reload,setReload]=useState(0);
 const [detailReload,setDetailReload]=useState(0);
 const view=useRef(null),mounted=useRef(true);
 const cameFrom=useRef(null),queueHeading=useRef(null),mainTitle=useRef(null);
 useEffect(()=>mainTitle.current?.focus(),[]);
 const actionEpoch=useRef(0);
 const pending=useRef(false);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;actionEpoch.current++}},[]);
 const fail=(error,fallback)=>{if(error.status===401){onExpire();return ''}return fallback};
 useEffect(()=>{
  const ctrl=new AbortController();
  setLoading(true);setListError('');
  call('/inquiries/list',{method:'POST',body:query,csrf,signal:ctrl.signal}).then(data=>{if(!ctrl.signal.aborted)setList(data)}).catch(e=>{if(!ctrl.signal.aborted)setListError(fail(e,'Не удалось загрузить заявки.'))}).finally(()=>{if(!ctrl.signal.aborted)setLoading(false)});
  return()=>ctrl.abort();
 },[query,csrf,reload]);
 useEffect(()=>{
  setDetail(null);setDetailError('');setStatus('');
  if(!detailId)return;
  const ctrl=new AbortController();
  call('/inquiries/'+detailId,{signal:ctrl.signal}).then(data=>{
   if(ctrl.signal.aborted)return;
   setDetail(data);setStatus(data.status);
  }).catch(e=>{if(!ctrl.signal.aborted)setDetailError(fail(e,'Заявку не удалось открыть.'))});
  return()=>ctrl.abort();
 },[detailId,csrf,detailReload]);
 useEffect(()=>{if(detailId)view.current?.focus()},[detailId]);
 function open(id,e){actionEpoch.current++;cameFrom.current=e.currentTarget;setDetailId(id);setFlash('')}
 function close(){actionEpoch.current++;setDetailId(null);const trigger=cameFrom.current; (trigger?.isConnected?trigger:queueHeading.current)?.focus()}
 function filter(patch){setPages([]);setQuery(x=>({...x,...patch,before:null}));}
 async function save(e){
  e.preventDefault(); if(pending.current||!detail||status===detail.status)return;
  pending.current=true; const sequence=++actionEpoch.current; const id=detail.id;
  setBusy(true);setFlash('');
  try{
   const updated=await call('/inquiries/'+id,{method:'PATCH',body:{status,previous:detail.status},csrf});
   if(!mounted.current)return;
   setReload(x=>x+1);
   if(sequence===actionEpoch.current){setDetail(updated);setStatus(updated.status);setFlash('Статус сохранён.');}
  }catch(error){
   if(mounted.current&&sequence===actionEpoch.current){
    if(error.status===409){setReload(x=>x+1);setDetailReload(x=>x+1);setFlash('Статус уже изменился. Проверьте новую версию.')}
    else setFlash(fail(error,'Не удалось сохранить. Попробуйте ещё раз.'));
   }
  }finally{pending.current=false;if(mounted.current)setBusy(false)}
 }
 async function logout(){
  if(leaving)return;
  setLeaving(true);setFlash('');
  try{await call('/logout',{method:'POST',body:{},csrf});onExpire()}
  catch(e){if(e.status===401)onExpire();else{setLeaving(false);setDetailId(null);setFlash('Не удалось выйти. Попробуйте ещё раз.')}}
 }
 const current=Object.keys(statuses);
 return <div className="admin-shell"><header className="admin-top"><div><p className="admin-kicker">FORMA · рабочее пространство</p><h1 ref={mainTitle} tabIndex={-1}>Заявки</h1></div><div className="admin-nav"><a data-route href="/">На сайт</a><button type="button" onClick={logout} disabled={leaving}>{leaving?'Выходим…':'Выйти'}</button></div></header>
  <p className="admin-announcement" role="status">{detailId?'':flash}</p>
  <div className="admin-stats" role="group" aria-label="Фильтр по статусу">
   <button type="button" aria-pressed={!query.status} onClick={()=>filter({status:''})}>Все <strong>{current.reduce((a,k)=>a+(list.counts[k]||0),0)}</strong></button>
   {current.map(k=><button type="button" key={k} aria-pressed={query.status===k} onClick={()=>filter({status:k})}>{statuses[k]} <strong>{list.counts[k]||0}</strong></button>)}
  </div>
  <form className="admin-search" onSubmit={e=>{e.preventDefault();filter({q:e.currentTarget.elements.q.value})}}>
   <label htmlFor="forma-inbox-search">Имя или почта</label><div><input id="forma-inbox-search" name="q" type="search" maxLength={120} placeholder="Найти заявку" autoComplete="off" spellCheck={false}/><button type="submit">Найти</button>{query.q&&<button type="reset" onClick={()=>filter({q:''})}>Сбросить</button>}</div>
  </form>
  <div className="admin-columns">
   <section className="admin-queue" aria-labelledby="queue-heading" aria-busy={loading}><h2 id="queue-heading" ref={queueHeading} tabIndex={-1}>Очередь</h2>
    {loading?<p role="status">Загружаем заявки…</p>:listError?<p role="alert">{listError} <button type="button" onClick={()=>setReload(n=>n+1)}>Повторить</button></p>:list.rows.length?<ol>{list.rows.map(row=><li key={row.id}><button type="button" className="admin-row" aria-pressed={detailId===row.id} onClick={e=>open(row.id,e)}><strong>{row.name}</strong><span>{row.email}</span><small className={'admin-pill '+row.status}>{statuses[row.status]}</small><time dateTime={row.created_at}>{formatDate(row.created_at)}</time></button></li>)}</ol>:<p>{query.status||query.q?'По этим условиям ничего не найдено.':'Пока заявок нет. Новые обращения появятся здесь.'}</p>}
    {!listError&&(pages.length>0||list.next)&&<div className="admin-nav">
     <button type="button" disabled={loading||!pages.length} onClick={()=>{setQuery(x=>({...x,before:pages.at(-1)}));setPages(x=>x.slice(0,-1))}}>Назад</button>
     <button type="button" disabled={loading||!list.next} onClick={()=>{setPages(x=>[...x,query.before]);setQuery(x=>({...x,before:list.next}))}}>Дальше</button>
    </div>}
   </section>
   <section ref={view} tabIndex={-1} className="admin-detail" data-open={!!detailId} aria-labelledby="detail-heading"><div className="admin-detail-top"><h2 id="detail-heading">Карточка</h2>{detailId&&<button type="button" onClick={close}>Закрыть</button>}</div>
    {!detailId?<p>Выберите заявку, чтобы прочитать сообщение и изменить статус.</p>:detailError?<p role="alert">{detailError} <button type="button" onClick={()=>setDetailReload(n=>n+1)}>Повторить</button></p>:!detail?<p role="status">Загружаем карточку…</p>:<>
     <h3>{detail.name}</h3><p>{detail.email} · <time dateTime={detail.created_at}>{formatDate(detail.created_at)}</time></p>
     {detail.service&&<p>Услуга: {services[detail.service]}</p>}<p className="admin-message">{detail.message}</p>
     <form className="admin-status" onSubmit={save}><fieldset disabled={busy}><legend>Статус заявки</legend>{current.map(k=><label key={k}><input type="radio" name="status" value={k} checked={status===k} onChange={()=>setStatus(k)}/>{statuses[k]}</label>)}</fieldset><button className="admin-primary" type="submit" disabled={busy||detail.status===status}>{busy?'Сохраняем…':'Сохранить статус'}</button><p className="admin-save-message" role="status">{flash}</p></form>
     <details className="admin-history"><summary>История статусов</summary>{detail.history.length?<ol>{detail.history.map((row,i)=><li key={i}><time dateTime={row.changed_at}>{formatDate(row.changed_at)}</time> · {statuses[row.previous]} → {statuses[row.status]}</li>)}</ol>:<p>Статус ещё не меняли.</p>}</details>
    </>}
   </section>
  </div>
 </div>;
}
export default function Admin(){
 const [session,setSession]=useState({kind:'loading'});
 useEffect(()=>{
  const verify=()=>{const ctrl=new AbortController();
   call('/session',{signal:ctrl.signal}).then(({csrf})=>{if(!ctrl.signal.aborted)setSession({kind:'ready',csrf})}).catch(e=>{if(!ctrl.signal.aborted)setSession({kind:e.status===401?'login':'unavailable'})});
   return ctrl;
  };
  let ctrl=verify();
  const restore=(e)=>{if(e.persisted){ctrl.abort();setSession({kind:'loading'});ctrl=verify()}};
  window.addEventListener('pageshow',restore);
  return()=>{ctrl.abort();window.removeEventListener('pageshow',restore)};
 },[]);
 if(session.kind==='loading')return <p className="admin-login" role="status">Проверяем доступ…</p>;
 if(session.kind!=='ready')return <SignIn onSignIn={csrf=>setSession({kind:'ready',csrf})} unavailable={session.kind==='unavailable'}/>;
 return <Inbox csrf={session.csrf} onExpire={()=>setSession({kind:'login'})}/>;
}
