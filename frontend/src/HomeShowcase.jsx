import React from 'react';
import Icon from './Icon.jsx';
import './studio-home.css';

export default function HomeShowcase(){
 return <section className="wrap studio-hero" aria-labelledby="forma-home-title">
  <div>
   <p className="studio-hero-label">Студия цифровых продуктов</p>
   <h1 id="forma-home-title">Разрабатываем сайты, ERP и приложения.</h1>
  </div>
  <div className="studio-hero-intro">
   <p>Каталоги недвижимости, внутренние системы и интерфейсы цифровых продуктов. От UX/UI до запуска.</p>
   <div className="studio-hero-actions">
    <a className="button" href="#brief">Составить бриф <Icon name="diagonal"/></a>
    <a className="studio-project-link" href="/work" data-route="true">Смотреть проекты <Icon name="right"/></a>
   </div>
  </div>
 </section>;
}
