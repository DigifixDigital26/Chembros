import React, {useEffect,useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Link} from 'react-router-dom';
import {PhotoBanner, ResearchSection,Solution} from '../../components/public/CompanySections.jsx';
import {Specs} from '../../components/public/Compound.jsx';
import SeoHead from '../../components/common/SeoHead.jsx';
import api from '../../services/api.js';
import {useLocalizedPath} from '../../hooks/useLocalizedPath.js';
import {getLocalizedValue,resolveAssetUrl} from '../../utils/formatters.js';

function ResearchCompounds(){
 const [products,setProducts]=useState(null);
 const [failed,setFailed]=useState(false);
 const {currentLang,buildPath}=useLocalizedPath();
 useEffect(()=>{
  const controller=new AbortController();
  api.get('/products',{params:{limit:4,sort:'newest'},signal:controller.signal})
   .then(({data})=>setProducts(data.products.slice(0,4)))
   .catch(()=>{if(!controller.signal.aborted)setFailed(true)});
  return ()=>controller.abort();
 },[]);
 return <section className="cb-section cb-wrap">
  <div className="cb-compounds"><h2>Explore Our Research Compounds</h2><Link className="cb-outline-dark" to={buildPath('/products')}>View All Products</Link></div>
  {failed ? <p role="alert">Unable to load compounds. Please try again later.</p> :
    !products?.length ? <p role="status">{products?'No compounds available.':'Loading compounds…'}</p> :
    <div className="cb-cards">{products.map(product=>{
     const name=getLocalizedValue(product.translations,currentLang,'name',product.sku);
     const src=resolveAssetUrl(product.images?.[0]?.url || '');
     return <article key={product.slug} className="cb-card cb-compound">
      {src && <img src={src} width="320" height="200" loading="lazy" decoding="async" alt={name+' structure'}/>}
      <h3>{name}</h3>
      <Specs product={product}/>
      <Link to={buildPath('/products/'+product.slug)} aria-label={'View Details for '+name}>View Details</Link>
     </article>
    })}</div>}
 </section>
}

export default function ResearchDevelopmentPage(){
 const {t}=useTranslation();
 return <div className="cb-page">
 <SeoHead title={t('pages.rd.bannerTitle')} description={t('pages.rd.bannerSubtitle')}/>
 <PhotoBanner title={t('pages.rd.bannerTitle')} image="/design/research.webp"/>
 <ResearchSection/>
 <ResearchCompounds/>
 <Solution/>
 </div>
}