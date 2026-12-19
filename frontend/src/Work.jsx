import React,{lazy,Suspense} from 'react';
import Icon from './Icon.jsx';
import './work-cases.css';

const demos={
 property:lazy(()=>import('./cases/PropertyDemo.jsx')),
 erp:lazy(()=>import('./cases/ErpDemo.jsx')),
 mobile:lazy(()=>import('./cases/MobileAppDemo.jsx'))
};

export const work=[
 {id:'property',service:'product',name:'Каталог недвижимости',kind:'Сайт и каталог',theme:'property',blurb:'Найдите объект под свои условия и сравните подходящие варианты.',task:'Помочь покупателю перейти от списка объектов к короткому списку подходящих.',solution:'Фильтры по условиям, карточки объектов и сравнение без потери контекста.'},
 {id:'erp',service:'engineering',name:'Производственная ERP',kind:'Учёт производства',theme:'erp',blurb:'Посчитайте стоимость материалов для партии и проверьте наличие сырья.',task:'Показать стоимость материалов и их нехватку до запуска партии.',solution:'Расход сырья, стоимость материалов и резерв сверяются в одном сценарии.'},
 {id:'mobile',service:'design',name:'Заявки на обслуживание',kind:'Приложение и UX/UI',theme:'mobile',blurb:'Выберите IT-услугу и время, затем измените или отмените запись.',task:'Упростить обращение в сервис и сделать статус заявки понятным.',solution:'Пошаговое оформление, проверка времени, перенос и отмена в мобильном интерфейсе.'}
];

function isCaseChunkError(error){
 return /(?:Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Unable to preload CSS for)/i.test(error?.message||'');
}

class CaseChunkBoundary extends React.Component{
 state={unavailable:false};
 static getDerivedStateFromError(error){
  if(!isCaseChunkError(error))throw error;
  return {unavailable:true};
 }
 render(){
  if(!this.state.unavailable)return this.props.children;
  return <section className="work-demo" aria-labelledby="case-retry-title">
   <h2 id="case-retry-title">Демо не загрузилось</h2>
   <p role="alert">Возможно, открыта предыдущая версия сайта. Обновите страницу, чтобы открыть демо.</p>
   <div className="actions"><button className="button" type="button" onClick={()=>window.location.reload()}>Обновить страницу</button></div>
  </section>;
 }
}

export function CaseDemo({item}){
 const Demo=demos[item.id];
 return Demo?<CaseChunkBoundary key={item.id}><Suspense fallback={<p role="status">Открываем демо…</p>}><Demo/></Suspense></CaseChunkBoundary>:null;
}

export function CasePreview({item}){
 if(item.id==='property')return <div className="product-visual product-visual-property" aria-hidden="true">
  <div className="product-catalog-preview">
   <div className="product-preview-caption"><strong>Подбор недвижимости</strong><small>2 варианта</small></div>
   <div className="product-preview-filters"><span>Центр</span><span>2 комнаты</span></div>
   <div className="product-listing-rows">
    <div><strong>Двор · А12</strong><span>64 м² · 800 млн сум</span></div>
    <div><strong>Двор · А16</strong><span>70 м² · 875 млн сум</span></div>
   </div>
  </div>
 </div>;
 if(item.id==='erp')return <div className="product-visual product-visual-erp" aria-hidden="true">
  <div className="product-erp-preview">
   <div className="product-preview-caption"><strong>Производственный заказ</strong><small>120 коробов</small></div>
   <div className="product-preview-tables"><span>Вафельная основа</span><strong>Хватает</strong><span>Кремовая начинка</span><strong>Не хватает 13,44 кг</strong></div>
   <div className="product-erp-total"><span>Стоимость материалов</span><strong>4 123 200 сум</strong></div>
  </div>
 </div>;
 return <div className="product-visual product-visual-mobile" aria-hidden="true">
  <div className="product-mobile-preview">
   <div className="product-preview-caption"><strong>Заявки</strong><Icon name="layers"/></div>
   <div className="product-mobile-ticket"><span>Доступ к сервису</span><strong>Запланирована</strong></div>
   <div className="product-mobile-ticket"><span>Рабочее место</span><strong>Отменена</strong></div>
  </div>
 </div>;
}
export function CaseArt({item}){return <CasePreview item={item}/>;}
