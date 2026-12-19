import React,{useEffect,useRef,useState} from 'react';
import Icon from './Icon.jsx';
import {studioOffers} from './studio-offerings.js';
import './brief.css';

const unclear={id:'undecided',name:'Пока не определились'};
const initialDraft={service:'',goal:'',material:''};
export function formatBrief({service,goal,material}){
 const clean=text=>text.replace(/\r\n?/g,'\n').trim();
 return ['Бриф проекта для FORMA','Направление: '+service,'Цель\n'+clean(goal),material.trim()&&'Что уже есть\n'+clean(material)].filter(Boolean).join('\n\n')+'\n';
}

export default function BriefBuilder(){
 const options=[...studioOffers,unclear];
 const [draft,setDraft]=useState(initialDraft);
 const [summary,setSummary]=useState('');
 const [feedback,setFeedback]=useState('');
 const [error,setError]=useState(null);
 const sectionRef=useRef(null),serviceRef=useRef(null),goalRef=useRef(null),resultRef=useRef(null),outputRef=useRef(null);
 const copyVersion=useRef(0),editing=useRef(false);
 useEffect(()=>{
  if(location.hash!=='#brief')return;
  const frame=requestAnimationFrame(()=>{sectionRef.current?.scrollIntoView({block:'start'});sectionRef.current?.focus({preventScroll:true})});
  return()=>cancelAnimationFrame(frame);
 },[]);
 useEffect(()=>{
  if(summary){resultRef.current?.focus({preventScroll:true});resultRef.current?.scrollIntoView({block:'nearest'});return}
  if(editing.current){goalRef.current?.focus();editing.current=false}
 },[summary]);

 function change(key,value){
  setDraft(v=>({...v,[key]:value}));
  if(error?.field===key)setError(null);
 }
 function build(e){
  e.preventDefault();
  const service=options.find(item=>item.id===draft.service);
  if(!service){setError({field:'service',message:'Выберите направление или «Пока не определились».'});serviceRef.current?.focus();return}
  if(draft.goal.trim().length<8){setError({field:'goal',message:'Опишите цель хотя бы несколькими словами.'});goalRef.current?.focus();return}
  setError(null);setFeedback('');setSummary(formatBrief({...draft,service:service.name}));
 }
 function edit(){
  copyVersion.current++;editing.current=true;setFeedback('');setSummary('');
 }
 async function copy(){
  const version=++copyVersion.current;
  try{
   if(!navigator.clipboard?.writeText)throw new Error('Clipboard is not available');
   await navigator.clipboard.writeText(summary);
   if(copyVersion.current===version)setFeedback('Бриф скопирован.');
  }catch{
   if(copyVersion.current!==version)return;
   outputRef.current?.focus();outputRef.current?.select();
   setFeedback('Текст выделен. Скопируйте его вручную или скачайте файл.');
  }
 }
 function download(){
  copyVersion.current++;
  const file=new Blob([summary],{type:'text/plain;charset=utf-8'});
  const url=URL.createObjectURL(file);
  const link=document.createElement('a');link.href=url;link.download='forma-brief.txt';
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  setFeedback('Бриф подготовлен как файл .txt.');
 }

 return <section className="wrap studio-brief" id="brief" ref={sectionRef} tabIndex={-1} aria-labelledby="studio-brief-title">
  <div className="studio-brief-panel">
   <div className="studio-brief-intro">
    <h2 id="studio-brief-title">Составьте бриф.</h2>
    <p>Укажите задачу и что уже есть. Получите текст, который можно скопировать или скачать.</p>
    <p className="studio-brief-privacy">Данные остаются на этой странице. Бриф никуда не отправляется. <a href="/contact" data-route="true">Перейти к контактам <Icon name="diagonal"/></a></p>
   </div>
   {summary?
    <div className="studio-brief-result">
     <h3 ref={resultRef} tabIndex={-1}>Бриф готов</h3>
     <label htmlFor="studio-brief-output">Текст брифа</label>
     <textarea id="studio-brief-output" ref={outputRef} value={summary} readOnly rows={8} spellCheck={false}/>
     <div className="studio-brief-actions">
      <button type="button" className="button" onClick={copy}>Скопировать</button>
      <button type="button" className="button subtle" onClick={download}>Скачать .txt</button>
      <button type="button" className="studio-brief-edit" onClick={edit}>Редактировать</button>
     </div>
     <p className="studio-brief-feedback" role="status">{feedback||'Ничего не отправлено.'}</p>
    </div>:
    <form className="studio-brief-form" noValidate onSubmit={build}>
     <label htmlFor="studio-brief-service">Направление</label>
     <div className="studio-brief-select">
      <select id="studio-brief-service" ref={serviceRef} value={draft.service} onChange={e=>change('service',e.target.value)} required aria-invalid={error?.field==='service'?true:undefined} aria-describedby={error?.field==='service'?'studio-brief-error':undefined}>
       <option value="" disabled>Выберите направление</option>
       {options.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
      </select><Icon name="diagonal"/>
     </div>
     <label htmlFor="studio-brief-goal">Что должно измениться?</label>
     <textarea id="studio-brief-goal" ref={goalRef} value={draft.goal} onChange={e=>change('goal',e.target.value)} placeholder="Например, клиенты смогут сами сделать заказ на сайте." rows={3} maxLength={1200} required aria-invalid={error?.field==='goal'?true:undefined} aria-describedby={error?.field==='goal'?'studio-brief-error':undefined}/>
     <label htmlFor="studio-brief-material">Что уже есть? <small>Необязательно</small></label>
     <textarea id="studio-brief-material" value={draft.material} onChange={e=>change('material',e.target.value)} placeholder="Ссылка на сайт, макеты или рабочий процесс." rows={2} maxLength={600}/>
     {error&&<p className="studio-brief-error" id="studio-brief-error" role="alert">{error.message}</p>}
     <button type="submit" className="button">Подготовить текст <Icon name="right"/></button>
    </form>}
  </div>
 </section>
}
