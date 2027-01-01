import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CircleCheck } from 'lucide-react';
import { DIVISIONS } from '../../data/divisionsData.js';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import { useSite } from '../../context/SiteContext.jsx';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Action } from '../../components/public/CompanySections.jsx';

const photos = {
 'custom-synthesis':'dyes',
 'medicinal-chemistry':'research',
 'impurity-standards':'microscope',
 'metabolite-standards':'formulation',
 'agrochemical-discovery':'agrochemistry',
 'scale-up-synthesis':'doctor'
};

export default function ServicesPage() {
 const {currentLang,buildPath}=useLocalizedPath();
 const {content}=useSite();
 const services=content.services.filter(s=>s.isActive).sort((a,b)=>a.displayOrder-b.displayOrder);
 return <div className="cb-page">
 <SeoHead title="Five Chemistry Divisions | Chembros Pharma" description="Explore our five chemistry divisions: Custom Synthesis, API Intermediates, Pharmaceutical Impurity Synthesis, Fluorescent Dyes and Specialty Chemicals."/>
 <section className="cb-wrap cb-section">
 <h1 className="cb-title">Chemistry Divisions</h1>
 <div className="cb-cards cb-divisions">
 {DIVISIONS.map(d=>{
  const {title,shortTitle,subtitle}=d.translations[currentLang] || d.translations.en;
  return <Link key={d.key} className="cb-card cb-card-copy" to={buildPath(d.route)}>
    <h2>{title}</h2><p>{subtitle}</p><span>{shortTitle} <ArrowRight size={15}/></span>
  </Link>
 })}
 </div>
 </section>
 <section className="cb-band">
 <div className="cb-narrow">
  <h2>Five Specialised Chemistry Divisions</h2>
  <p>Focused expertise across the chemistry that pharmaceutical and life-science research depends on.</p>
 </div>
 </section>
 <div className="cb-services">
 {services.map(service=>{
 const {title,shortDescription,fullDescription,deliverables}=service.translations[currentLang] || service.translations.en;
 const photo=photos[service.slug];
 return <section key={service.id}>
 <div className="cb-narrow cb-service">
  <div>
   <h2 className="cb-rule">{title}</h2>
   <p className="cb-lead">{shortDescription}</p>
   <p>{fullDescription}</p>
   <h3>What We Offer</h3>
   <ul>{deliverables.map(text=><li key={text}><CircleCheck size={16}/>{text}</li>)}</ul>
   <Action to={'/contact?subject=Quote&service='+encodeURIComponent(title)}>Enquire About This Division</Action>
  </div>
  <div className="cb-frame"><img loading="lazy" decoding="async" width={photo === "doctor" ? 191 : photo === "research" ? 1280 : 405} height={photo === "research" ? 960 : 270} src={photo?'/design/'+photo+'.webp':service.image.url} alt=""/></div>
 </div>
 </section>
 })}
 </div>
 <section className="cb-quote"><div className="cb-narrow">
  <div><h2>Have a Complex Synthesis Requirement?</h2><p>Connect with our scientific team to discuss your next research project.</p></div>
  <Action to="/request-quote">Request a Quote</Action>
 </div></section>
 </div>
}