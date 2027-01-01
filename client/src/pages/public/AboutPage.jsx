import React from 'react';
import {Link} from 'react-router-dom';
import {ArrowRight} from 'lucide-react';
import SeoHead from '../../components/common/SeoHead.jsx';
import {PhotoBanner, ResearchSection, Solution} from '../../components/public/CompanySections.jsx';
import {FormulationSummary} from '../../components/public/FormulationProductSection.jsx';
import {useProductGroups} from '../../hooks/usePublicInfo.js';
import {useLocalizedPath} from '../../hooks/useLocalizedPath.js';

export default function AboutPage(){
 const groups=useProductGroups();
 const {buildPath}=useLocalizedPath();
 return <div className="cb-page">
 <SeoHead title="About Us | Chembros Pharma" description="Custom chemical synthesis for pharmaceutical R&D. Research chemicals, API intermediates and custom synthesis for R&D teams worldwide."/>
 <PhotoBanner title="About Us" image="/images/desk 2.webp"/>
 <section className="cb-wrap cb-section cb-split">
  <div className="cb-copy">
   <h2>About Chembros Pharma</h2>
   <p>Chembros Pharma supplies specialised chemicals for pharmaceutical research and scientific development.</p>
   <p>Our portfolio includes drug-related research compounds, fluorescent dyes and dye–drug conjugates. We also work with clients on custom synthesis and formulation projects.</p>
  </div>
  <img className="cb-photo" width="1200" height="900" loading="lazy" src="/images/desk 2.webp" alt="Rotary evaporator in the Chembros laboratory"/>
 </section>
 <section className="cb-wrap cb-section">
  <h2 className="cb-center">Explore Our Product Categories</h2>
  <div className="cb-cards">
   {groups.map(({name,path,description,dimensions, image})=>
    <Link className="cb-card" key={path} to={buildPath(path)}>
     <img loading="lazy" decoding="async" width={dimensions[0]} height={dimensions[1]} src={image} alt=""/>
     <div className="cb-card-copy">
      <h3>{name}</h3>
      <p>{description}</p>
      <span>Explore Products <ArrowRight size={14}/></span>
     </div>
    </Link>
   )}
  </div>
 </section>
 <ResearchSection overview/>
 <FormulationSummary overview/>
 <Solution/>
 </div>
}