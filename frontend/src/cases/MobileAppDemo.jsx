import React, { useEffect, useReducer, useRef } from 'react';
import './mobile-app-demo.css';

const SERVICES = [
  { id: 'access', label: 'Доступ к сервису', minutes: 20, times: [['09:00', '11:20', '15:00'], ['10:00', '13:20', '16:00']] },
  { id: 'desk', label: 'Рабочее место', minutes: 40, times: [['10:00', '13:00', '16:00'], ['09:20', '11:40', '14:00']] },
  { id: 'network', label: 'Связь и сеть', minutes: 30, times: [['09:30', '12:00', '15:30'], ['10:30', '13:00', '15:00']] }
];
const DAYS = ['Понедельник', 'Вторник'];
const blank = () => ({ service: '', day: 0, time: '' });
const start = () => ({ page: 'edit', draft: blank(), tickets: [], serial: 1, id: null, editing: null, confirm: false, note: '' });
const serviceOf = (id) => SERVICES.find(s => s.id === id);
const timeRange = (time, minutes) => {
  const [h, m] = time.split(':').map(Number), end = h * 60 + m + minutes;
  return time + '–' + String(Math.floor(end / 60)).padStart(2, '0') + ':' + String(end % 60).padStart(2, '0');
};
const free = (s, id, day, time) => !!serviceOf(id)?.times[day]?.includes(time) &&
  !s.tickets.some(t => !t.cancelled && t.id !== s.editing && t.service === id && t.day === day && t.time === time);
function transition(s, a) {
  const d = s.draft;
  if (a.type === 'new') return {...s, page:'edit', editing:null, id:null, draft:blank(), confirm:false, note:''};
  if (a.type === 'open') return s.tickets.some(t => t.id === a.id) ? {...s, page:'ticket', editing:null, id:a.id, confirm:false, note:''} : s;
  if (a.type === 'edit') {
    const t = s.tickets.find(t => t.id === s.id && !t.cancelled);
    return t ? {...s, page:'edit', editing:t.id, draft:{service:t.service,day:t.day,time:t.time}, confirm:false, note:''} : s;
  }
  if (s.page === 'edit') {
    if (a.type === 'service' && serviceOf(a.value)) return {...s, draft:{...d,service:a.value,time:''}};
    if (a.type === 'day' && (a.value === 0 || a.value === 1)) return {...s, draft:{...d,day:a.value,time:''}};
    if (a.type === 'time' && free(s,d.service,d.day,a.value)) return {...s,draft:{...d,time:a.value}};
    if (a.type === 'review' && free(s,d.service,d.day,d.time)) return {...s,page:'review',note:''};
  }
  if (s.page === 'review' && a.type === 'back') return {...s, page:'edit'};
  if (s.page === 'review' && a.type === 'save' && free(s,d.service,d.day,d.time)) {
    const id = s.editing || 'SD-' + String(s.serial).padStart(3,'0');
    const item = {...d,id,cancelled:false};
    return {...s,page:'ticket',id,editing:null,serial:s.serial + (s.editing ? 0 : 1),confirm:false,
      tickets:s.editing ? s.tickets.map(t => t.id === id ? item : t) : [item,...s.tickets],
      note:s.editing ? 'Время демо-заявки обновлено.' : 'Демо-заявка создана.'};
  }
  if (s.page === 'ticket' && a.type === 'askCancel' && s.tickets.some(t=>t.id===s.id&&!t.cancelled)) return {...s,confirm:true,note:''};
  if (s.page === 'ticket' && a.type === 'keep') return {...s,confirm:false};
  if (s.page === 'ticket' && a.type === 'cancel' && s.confirm) return {...s,confirm:false,
    tickets:s.tickets.map(t => t.id===s.id ? {...t,cancelled:true} : t),note:'Демо-заявка отменена. Время снова доступно.'};
  return s;
}

export default function MobileAppDemo() {
  const [s, dispatch] = useReducer(transition, undefined, start);
  const heading = useRef(null), prior = useRef(null), keep = useRef(null), cancel = useRef(null);
  const selected = s.tickets.find(t => t.id === s.id), d = s.draft;
  const ticketView = s.page === 'ticket' && selected;
  const item = ticketView || d, svc = serviceOf(item.service);
  const active = s.tickets.filter(t => !t.cancelled).length;
  const go = (type, extra = {}) => dispatch({type,...extra});
  useEffect(() => {
    const key = s.page + ':' + (s.id || '');
    if (prior.current) {
      if (s.confirm && !prior.current.confirm) keep.current?.focus({preventScroll:true});
      else if (prior.current.confirm && !s.confirm) (cancel.current || heading.current)?.focus({preventScroll:true});
      else if (key !== prior.current.key) heading.current?.focus({preventScroll:true});
    }
    prior.current = {key,confirm:s.confirm};
  },[s.page,s.id,s.confirm]);
  const title = s.page === 'review' ? 'Проверьте заявку' : ticketView ? 'Заявка ' + selected.id : s.editing ? 'Изменить запись' : 'Запись к специалисту';
  return <section className="fma-desk" aria-label="Интерактивное демо приложения сервис-деска" lang="ru">
    <div className="fma-desk__bar"><span className="fma-desk__word"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 7.5h11a3.5 3.5 0 0 1 0 7H8m2-12h6a6.5 6.5 0 0 1 0 13H9l-5 4v-4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>Сервис-деск</span><span className="fma-desk__flag">Демо</span></div>
    <div className="fma-desk__layout">
      <div className="fma-desk__main">
        <h3 ref={heading} tabIndex={-1}>{title}</h3>
        {s.page === 'edit' && <>
          <p className="fma-desk__hint">Выберите тему и время консультации. Расписание учебное.</p>
          <fieldset><legend>С чем помочь?</legend><div className="fma-desk__choices">{SERVICES.map(v => <button key={v.id} type="button" aria-pressed={d.service===v.id} onClick={()=>{if(d.service!==v.id)go('service',{value:v.id});}}>{v.label}<span>{v.minutes} мин</span></button>)}</div></fieldset>
          {svc && <><fieldset><legend>День демо-недели</legend><div className="fma-desk__chips">{DAYS.map((label,i)=><button key={label} type="button" aria-pressed={d.day===i} onClick={()=>{if(i!==d.day)go('day',{value:i});}}>{label}</button>)}</div></fieldset>
          <fieldset><legend>Время начала</legend><div className="fma-desk__chips">{svc.times[d.day].map(t => {const avail=free(s,svc.id,d.day,t);return <button key={t} type="button" disabled={!avail} aria-pressed={d.time===t} onClick={()=>go('time',{value:t})}>{t}{!avail && ' · занято'}</button>;})}</div></fieldset></>}
          <div className="fma-desk__actions"><button type="button" className="fma-desk__primary" disabled={!free(s,d.service,d.day,d.time)} onClick={()=>go('review')}>Проверить заявку <span aria-hidden="true">→</span></button>{s.editing && <button type="button" onClick={()=>go('open',{id:s.editing})}>Не менять</button>}</div>
        </>}
        {(s.page === 'review' || ticketView) && svc && <>
          <p className="fma-desk__hint">{ticketView ? (selected.cancelled ? 'Запись отменена, выбранное время освобождено.' : 'Запись сохранена только в этом окне.') : 'Время свободно в учебном расписании. Проверьте детали перед сохранением.'}</p>
          <dl className="fma-desk__facts">
            <div><dt>Тема</dt><dd>{svc.label}</dd></div>
            <div><dt>Когда</dt><dd>{DAYS[item.day]}<br/>{timeRange(item.time,svc.minutes)}</dd></div>
            <div><dt>{ticketView ? 'Статус' : 'Длительность'}</dt><dd>{ticketView ? (selected.cancelled ? 'Отменена' : 'Запланирована') : svc.minutes + ' минут'}</dd></div>
          </dl>
          {s.page === 'review' ? <div className="fma-desk__actions"><button type="button" className="fma-desk__primary" onClick={()=>go('save')}>{s.editing ? 'Сохранить изменения' : 'Создать демо-заявку'}</button><button type="button" onClick={()=>go('back')}>Назад</button></div>
          : !selected.cancelled && (s.confirm ? <div className="fma-desk__confirm"><strong>Отменить эту запись?</strong><div className="fma-desk__actions"><button type="button" className="fma-desk__primary" ref={keep} onClick={()=>go('keep')}>Оставить</button><button type="button" onClick={()=>go('cancel')}>Да, отменить</button></div></div> :
          <div className="fma-desk__actions"><button type="button" className="fma-desk__primary" onClick={()=>go('edit')}>Изменить запись</button><button type="button" ref={cancel} onClick={()=>go('askCancel')}>Отменить запись</button></div>)}
        </>}
        <span role="status" className="fma-desk__sr">{s.note}</span>
      </div>
      <aside className="fma-desk__queue" aria-label="Список заявок"><h4>Мои заявки</h4><p>Активных: <b>{active}</b></p>
        {s.tickets.length ? <ul>{s.tickets.map(t=><li key={t.id}><button type="button" className="fma-desk__row" aria-current={ticketView && t.id===s.id ? 'true' : undefined} onClick={()=>go('open',{id:t.id})}><strong>{t.id}</strong><span>{serviceOf(t.service).label}</span><small>{DAYS[t.day]}, {t.time} · {t.cancelled?'Отменена':'Запланирована'}</small></button></li>)}</ul> : <div className="fma-desk__empty">Здесь появится ваша первая демо-заявка.</div>}
        {s.tickets.length>0 && s.page !== 'edit' && <button type="button" onClick={()=>go('new')}>Новая заявка <span aria-hidden="true">+</span></button>}
      </aside>
    </div>
    <div className="fma-desk__footer">Учебный прототип. Ничего не отправляется, после перезагрузки заявки исчезнут.</div>
  </section>;
}
