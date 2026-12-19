import React,{useId,useState} from 'react';
import Icon from './Icon.jsx';
import './floor-guide.css';

const stops=[
 {id:'entrance',name:'Вход',x:115,y:275,desc:'Здесь берут карту и начинают маршрут.',room:[24,218,184,120]},
 {id:'light',name:'Галерея света',x:115,y:102,desc:'Световые объекты: начните с витрины у входа в зал.',room:[24,28,184,130]},
 {id:'reflection',name:'Зал отражений',x:320,y:275,desc:'Зеркальные инсталляции меняются, если пройти зал вдоль стен.',room:[208,218,216,120]},
 {id:'terrace',name:'Медиа-терраса',x:320,y:102,desc:'Зал с короткими видео и аудио. Он входит в часовой маршрут.',room:[208,28,216,130]},
 {id:'garden',name:'Сад во дворе',x:524,y:275,desc:'Открытый двор и место для короткой паузы.',room:[424,218,192,120]},
 {id:'exit',name:'Выход',x:524,y:102,desc:'Здесь заканчивается маршрут. Вход остался в юго-западном углу плана.',room:[424,28,192,130]}
];
const routes={30:[0,1,2,5],60:[0,1,2,3,4,5]};
const defaultVisit={minutes:30,active:0};
const planWidth=640,planHeight=365,hallY=189;
const walls='M24 28H510M538 28H616V338H129M101 338H24V28 M208 28V158M424 28V158 M24 158H101M129 158H306M334 158H510M538 158H616 M24 218H101M129 218H306M334 218H510M538 218H616 M208 218V338M424 218V338';
const doors='M101 158v-22a22 22 0 0 1 22 22M306 158v-22a22 22 0 0 1 22 22M510 158v-22a22 22 0 0 1 22 22M101 218v22a22 22 0 0 0 22-22M306 218v22a22 22 0 0 0 22-22M510 218v22a22 22 0 0 0 22-22';
function readVisit(){
 try{
  const v=window.history.state?.formaFloorGuideV1;
  return (v?.minutes===30||v?.minutes===60)&&routes[v.minutes].includes(v.active)?{minutes:v.minutes,active:v.active}:defaultVisit;
 }catch{return defaultVisit}
}
function getPath(indices,active){
 return indices.slice(0,active).map((idx,i)=>{
  const a=stops[idx],b=stops[indices[i+1]];
  return `M${a.x} ${a.y}V${hallY}H${b.x}V${b.y}`;
 }).join(' ');
}

export default function FloorGuide({home=false}){
 const [visit,setVisit]=useState(()=>home?readVisit():defaultVisit);
 const {minutes,active}=visit;
 const id=useId();
 const indices=routes[minutes];
 const step=indices.indexOf(active)+1;
 const point=stops[active];
 function remember(e){
  if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  try{
   const state=window.history.state;
   if(state!==null&&(typeof state!=='object'||Array.isArray(state)))return;
   window.history.replaceState({...state,formaFloorGuideV1:visit},'');
  }catch{/* The case link still works if history cannot be written. */}
 }
 function pick(idx){setVisit(v=>({...v,active:idx}))}
 return <section className={'floor-guide'+(home?' floor-guide-home':'')} aria-labelledby={id}>
  <div className="floor-guide-head">
   <div>{home&&<p className="floor-guide-label">Интерактивное демо</p>}<h2 id={id}>{home?'Маршрут выставки':'Маршрут по этажу'}</h2></div>
   <div className="floor-guide-routes" role="group" aria-label="Длительность маршрута">
    {[30,60].map(m=><button key={m} type="button" aria-pressed={m===minutes} onClick={()=>setVisit(v=>v.minutes===m?v:{minutes:m,active:routes[m].includes(v.active)?v.active:0})}>{m} мин</button>)}
   </div>
  </div>
  <div className="floor-guide-body">
   <div className="floor-guide-map">
    <div className="floor-map-meta"><span>Павильон Севера</span><span>1-й этаж</span></div>
    <div className="floor-map-plan" role="group" aria-label="План этажа">
     <svg viewBox={`0 0 ${planWidth} ${planHeight}`} className="floor-map-svg" aria-hidden="true" focusable="false">
      <rect x="24" y="28" width="592" height="310" className="floor-map-concourse"/>
      {stops.map(({id:roomId,room},idx)=><rect key={roomId} x={room[0]} y={room[1]} width={room[2]} height={room[3]} className={'floor-map-room'+(active===idx?' is-active':indices.includes(idx)?' is-on-route':'')}/>)}
      <path className="floor-map-walls" d={walls} vectorEffect="non-scaling-stroke"/>
      <path className="floor-map-door" d={doors} vectorEffect="non-scaling-stroke"/>
      <path className="floor-map-route" d={getPath(indices,indices.length-1)} vectorEffect="non-scaling-stroke"/>
      {step>1&&<path className="floor-map-progress" d={getPath(indices,step-1)} vectorEffect="non-scaling-stroke"/>}
      {stops.map(({id:roomId,name,x,y})=><text key={roomId} className="floor-map-room-name" textAnchor="middle" x={x} y={y<hallY?y-50:y+50}>{name}</text>)}
      <path className="floor-map-arrow" d="M115 357v-12m-4 4 4-4 4 4M524 20V8m-4 4 4-4 4 4" />
     </svg>
     {indices.map((idx,i)=><button key={stops[idx].id} className="floor-map-pin" type="button" style={{left:(stops[idx].x/planWidth*100)+'%',top:(stops[idx].y/planHeight*100)+'%'}} aria-label={`На плане: ${i+1}. ${stops[idx].name}`} aria-pressed={idx===active} onClick={()=>pick(idx)}><span>{i+1}</span></button>)}
    </div>
   </div>
   <div className="floor-guide-detail">
    <div className="floor-guide-current" role="status" aria-atomic="true">
     <p>Остановка {step} из {indices.length} · {minutes} мин</p><h3>{point.name}</h3><p>{point.desc}</p>
    </div>
    <ol className="floor-guide-stops" aria-label="Остановки по порядку" role="list">
     {indices.map((idx,i)=><li key={stops[idx].id}><button type="button" aria-pressed={idx===active} onClick={()=>pick(idx)}><span aria-hidden="true">{i+1}</span>{stops[idx].name}</button></li>)}
    </ol>
   </div>
  </div>
  {home&&<div className="floor-guide-foot"><p>Демонстрационный маршрут, не расписание реальной выставки.</p><a href="/work/route" data-route="true" onClick={remember}>Открыть кейс <Icon name="diagonal"/></a></div>}
 </section>;
}
