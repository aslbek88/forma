import React from 'react';
import Icon from './Icon.jsx';
import {work,CasePreview} from './Work.jsx';
import {studioOffers} from './studio-offerings.js';
import './home-editorial.css';

function HomeLink({to,children,...props}){
 return <a href={to} data-route="true" {...props}>{children}</a>
}



function Projects(){
 return <section className="home-editorial-section home-projects" aria-labelledby="home-projects-title">
  <div className="home-editorial-heading">
   <div><h2 id="home-projects-title">Попробуйте в работе.</h2><p>Три наших демо на тестовых данных. Откройте кейс и пройдите сценарий сами.</p></div>
   <HomeLink className="home-text-link" to="/work">Все проекты <Icon name="diagonal"/></HomeLink>
  </div>
  <div className="home-project-spread home-product-spread">
   {work.map(item=><article key={item.id}>
    <HomeLink className="home-project-link" to={'/work/'+item.id} aria-labelledby={'home-case-'+item.id}>
     <CasePreview item={item}/>
     <div className="home-project-meta">
      <div><p className="home-project-kind">Демо · {item.kind}</p><h3 id={'home-case-'+item.id}>{item.name}</h3><p className="home-project-description">{item.blurb}</p></div>
      <span className="home-link-icon"><Icon name="diagonal"/></span>
     </div>
    </HomeLink>
   </article>)}
  </div>
 </section>
}

function Services(){
 return <section className="home-editorial-section home-services" aria-labelledby="home-services-title">
  <div className="home-services-intro"><h2 id="home-services-title">Что разрабатываем</h2></div>
  <ul className="home-service-list">{studioOffers.map(s=><li key={s.id}>
   <HomeLink className="home-service-link" to={'/services/'+s.id} aria-labelledby={'home-service-'+s.id}>
    <div><h3 id={'home-service-'+s.id}>{s.name}</h3><p>{s.out}</p></div>
    <span className="home-link-icon"><Icon name="diagonal"/></span>
   </HomeLink>
  </li>)}</ul>
 </section>
}



export default function HomeEditorial(){
 return <div className="wrap home-editorial"><Projects/><Services/></div>
}
