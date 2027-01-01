import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import './CompanyPages.css';

export function Action({to,children,outline=false}){
 const {buildPath}=useLocalizedPath();
 return <Link className={outline?'cb-button cb-outline':'cb-button'} to={buildPath(to)}>{children}{!outline && <ArrowRight size={16}/>}</Link>
}

export function PhotoBanner({title, image, children, summary='Research compounds, fluorescent dyes and custom synthesis for pharmaceutical research.'}){
 return <section className="cb-banner" style={{'--photo':'url("'+image+'")'}}>
 <div className="cb-wrap"><h1>{title}</h1><p>{summary}</p>{children}</div>
 </section>
}

export function ResearchSection({overview=false}){
 return <section className="cb-wrap cb-section cb-split">
  <div className="cb-copy">
   <h2>Research, Innovation &amp; Development</h2>
   <p>Our research services cover custom synthesis, API intermediates and pharmaceutical impurities. For a specialised compound, share its structure, target purity and quantity so our team can review your requirements.</p>
   <p>For product development, we work from your technical brief to select ingredients, prepare samples and refine formulations based on testing.</p>
   {overview && <Action to="/research-development">Research &amp; Development</Action>}
  </div>
  <img className="cb-photo" width="1280" height="960" loading="lazy" src="/design/research.webp" alt="Chemist working in the research laboratory"/>
 </section>
}

export function Solution({consultation}){
 return <section className="cb-solution cb-section">
  <div className="cb-wrap">
   <h2>Looking for a Research or Chemical Solution?</h2>
   <p>Connect with our team to discuss your product requirements and business enquiries.</p>
   <div className="cb-actions">
    <Action to={consultation || '/contact'}>{consultation?'Request a Consultation':'Contact Our Team'}</Action>
    <Action to="/products" outline>Explore Products</Action>
   </div>
  </div>
 </section>
}