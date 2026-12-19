import React, {useId, useState} from 'react';
import './property-demo.css';

// Synthetic, local-only fixture. Price is in millions of UZS; area is in m².
const stock = [
  {id:'a12', name:'Двор', unit:'А12', district:'Центр', rooms:2, area:64, price:800, floor:4, floors:8, feature:'Окна во двор', aspect:'Восток'},
  {id:'b08', name:'Террасы', unit:'В08', district:'Север', rooms:1, area:42, price:510, floor:3, floors:6, feature:'Отдельная кухня', aspect:'Юг'},
  {id:'k21', name:'Квартал', unit:'К21', district:'Центр', rooms:3, area:87, price:1105, floor:6, floors:9, feature:'Два санузла', aspect:'Юго-запад'},
  {id:'a16', name:'Двор', unit:'А16', district:'Центр', rooms:2, area:70, price:875, floor:5, floors:8, feature:'Кухня-гостиная', aspect:'Запад'},
  {id:'l14', name:'Линия', unit:'Л14', district:'Восток', rooms:3, area:78, price:920, floor:4, floors:7, feature:'Угловая гостиная', aspect:'Юго-восток'},
  {id:'l07', name:'Линия', unit:'Л07', district:'Восток', rooms:2, area:58, price:690, floor:2, floors:7, feature:'Гардеробная', aspect:'Юг'}
];
const selectLots = (items, district, rooms, budget) => items.filter(x => (!district || x.district === district) && (!rooms || x.rooms === Number(rooms)) && (!budget || x.price <= Number(budget)));
const countText = n => n===1?'1 вариант':n>1&&n<5?n+' варианта':n+' вариантов';
const num = n => new Intl.NumberFormat('ru-RU',{maximumFractionDigits:1}).format(n);
const full = p => '«'+p.name+'» · '+p.unit;
const unitPrice = p => num(p.price / p.area);
const metrics = p => [['Площадь',num(p.area)+' м²'],['Комнаты',p.rooms],['Этаж',p.floor+' из '+p.floors],['За 1 м²',unitPrice(p)+' млн сум'],['Окна',p.aspect],['Планировка',p.feature]];
function comparison(a,b) {
  const delta = Math.abs(a.price-b.price), space = Math.abs(a.area-b.area);
  return (delta ? full(a.price<b.price?a:b)+' дешевле на '+num(delta)+' млн сум.' : 'Цена совпадает.')+' '+(space ? full(a.area>b.area?a:b)+' просторнее на '+num(space)+' м².' : 'Площадь совпадает.');
}
function Select({label,value,change,items}) {
  return <label className="prx-field"><span>{label}</span><span className="prx-select"><select value={value} onChange={e=>change(e.target.value)}>{items.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select><svg aria-hidden="true" focusable="false" viewBox="0 0 16 16"><path d="m4 6 4 4 4-4" /></svg></span></label>;
}
export default function PropertyDemo() {
  const [district,sd]=useState(''), [rooms,sr]=useState(''), [budget,sb]=useState('');
  const [open,setOpen]=useState(null), [saved,setSaved]=useState([]);
  const uid=useId(), lots=selectLots(stock,district,rooms,budget), pair=saved.map(id=>stock.find(p=>p.id===id));
  const reset=()=>{sd('');sr('');sb('');setOpen(null);};
  const pick=id=>setSaved(ids=>ids.includes(id)?ids.filter(x=>x!==id):ids.length<2?[...ids,id]:ids);
  return <section className="prx-shell" aria-labelledby={uid+'title'}>
    <header className="prx-intro"><div className="prx-cap"><span className="prx-marker" aria-hidden="true"/>FORMA <span>/</span> Цифровые продукты</div>
      <h2 id={uid+'title'}>Поиск квартиры</h2><p>Выберите район и бюджет. Сравните две планировки по площади и цене за метр.</p>
      <small>Демонстрационный каталог. Все объекты и цены вымышлены.</small></header>
    <div className="prx-tools">
      <Select label="Район" value={district} change={sd} items={[['','Все районы'],...['Центр','Север','Восток'].map(d=>[d,d])]} />
      <Select label="Комнаты" value={rooms} change={sr} items={[['','Любое число'],['1','1 комната'],['2','2 комнаты'],['3','3 комнаты']]} />
      <Select label="Бюджет, млн сум" value={budget} change={sb} items={[['','Без ограничения'],['600','До 600'],['800','До 800'],['950','До 950']]} />
      <button type="button" className="prx-text" disabled={!(district||rooms||budget)} onClick={reset}>Сбросить</button>
    </div>
    <div className="prx-stock"><div className="prx-listhead"><h3>Предложения</h3><span role="status" aria-live="polite" aria-atomic="true">{countText(lots.length)} из {stock.length}</span></div>
      {lots.length===0?<p className="prx-empty">Таких квартир в демокаталоге нет. Увеличьте бюджет или сбросьте фильтры.</p>:
      <ul className="prx-list">{lots.map(p=>{const checked=saved.includes(p.id), blocked=!checked&&saved.length===2, exp=open===p.id;
        return <li key={p.id} className="prx-lot"><div className="prx-lotline">
          <button type="button" className="prx-name" aria-expanded={exp} aria-controls={uid+p.id} onClick={()=>setOpen(exp?null:p.id)}><span className="prx-symbol" aria-hidden="true">{exp?'−':'+'}</span><span><strong>{full(p)}</strong><small>{p.district} · {p.rooms}-комн. · {num(p.area)} м²</small></span></button>
          <div className="prx-price"><strong>{num(p.price)} млн сум</strong><small>{unitPrice(p)} млн/м²</small></div>
          <button type="button" className="prx-pick" data-saved={checked} aria-pressed={checked} aria-label={(checked?'Убрать из сравнения ':'Сравнить ')+full(p)} disabled={blocked} onClick={()=>pick(p.id)}>{checked?'Выбрано':'Сравнить'}</button>
        </div><dl id={uid+p.id} className="prx-detail" hidden={!exp}>{metrics(p).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></li>;
      })}</ul>}</div>
    <aside className="prx-compare" aria-labelledby={uid+'cmp'}><div className="prx-listhead"><h3 id={uid+'cmp'}>Сравнение</h3><span role="status" aria-live="polite">Выбрано: {saved.length} из 2</span></div>
      {!saved.length?<p>Отметьте две квартиры в списке, чтобы увидеть разницу.</p>:<><div className="prx-pair">{pair.map(p=><div key={p.id}><strong>{full(p)}</strong><span>{num(p.area)} м² · {num(p.price)} млн сум · {unitPrice(p)} млн/м²</span><button aria-label={'Убрать '+full(p)+' из сравнения'} type="button" className="prx-text" onClick={()=>pick(p.id)}>Убрать</button></div>)}</div><p className="prx-result" aria-live="polite">{pair.length===2?comparison(pair[0],pair[1]):'Добавьте вторую квартиру для сравнения.'}</p></>}
    </aside>
  </section>;
}