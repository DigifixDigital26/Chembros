import React, {useState} from 'react';
import {Link, useSearchParams} from 'react-router-dom';
import {Building2, Globe, Mail, Phone, MapPin, Send} from 'lucide-react';
import {useCompanyContact} from '../../hooks/usePublicInfo.js';
import {useLocalizedPath} from '../../hooks/useLocalizedPath.js';
import api from '../../services/api.js';
import SeoHead from '../../components/common/SeoHead.jsx';
import '../../components/public/CompanyPages.css';

const subjects=['General','Quote','Order','Technical','Other'];

function ContactDetails(){
 const {name,email,phone,tel,address,maps}=useCompanyContact();
 const rows=[
  [Building2,'Company Name',name],
  [Globe,'Website',<a className="cb-red" href="https://www.chembrospharma.com">www.chembrospharma.com</a>],
  [Mail,'General & Quotation Enquiries',<a className="cb-red" href={'mailto:'+email}>{email}</a>],
  [Phone,'Telephone',<a href={tel}>{phone}</a>],
  [MapPin,'Address',<a href={maps} target="_blank" rel="noreferrer" title="Open in Google Maps">{address}</a>]
 ];
 return <div>
 <h2 className="cb-rule">Company Contact Details</h2>
 <dl className="cb-details">
 {rows.map(([Icon,label,value])=><div key={label}>
  <dt><Icon size={20}/>{label}</dt>
  <dd>{value}</dd>
 </div>)}
 </dl>
 </div>
}

function ContactForm({subject,service}){
 const {currentLang,buildPath}=useLocalizedPath();
 const [submitting,setSubmitting]=useState(false);
 const [feedback,setFeedback]=useState(null);
 const customSubject=subject && !subjects.includes(subject);

 async function handleSubmit(event){
  event.preventDefault();
  if(submitting)return;
  const form=event.currentTarget;
  const fields=Object.fromEntries([...new FormData(form)].map(([key,value])=>[key,value.trim()]));
  function invalid(field,text){
   form.elements.namedItem(field).focus();
   setFeedback({error:true,text});
  }
  if(!fields.fullName)return invalid('fullName','Please enter your name.');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(fields.email))return invalid('email','Please enter a valid business email address.');
  if(fields.phone && (!/^\+?[\d ().-]+$/.test(fields.phone) || !/^\d{7,15}$/.test(fields.phone.replace(/\D/g,''))))return invalid('phone','Please enter a valid phone number with 7 to 15 digits.');
  if(!fields.productName)return invalid('productName','Please specify the product or service.');
  if(!fields.message)return invalid('message','Please enter your message.');
  if(!fields.privacyConsent)return invalid('privacyConsent','Please agree to the privacy policy before sending.');
  setFeedback(null);
  setSubmitting(true);
  try{
   const {data}=await api.post('/inquiries',{...fields,type:'contact',privacyConsent:true,consent:true,language:currentLang});
   form.reset();
   const reference=data.inquiry?.inquiryNumber;
   setFeedback({text:'Thank you for your enquiry.'+(reference?' Reference '+reference+'.':'')+' We reply within one working day.'});
  }catch(error){
   setFeedback({error:true,text:error.response?.data?.message || 'Unable to send your message right now. Please try again.'});
  }finally{setSubmitting(false)}
 }

 return <form className="cb-contact-panel" onSubmit={handleSubmit} aria-busy={submitting} onInput={()=>setFeedback(null)}>
  <h2 className="cb-rule">Send Us a Message</h2>
  <fieldset disabled={submitting}>
   <label>Full Name *<input name="fullName" autoComplete="name" required maxLength={150}/></label>
   <label>Company / Organisation<input name="companyName" autoComplete="organization" maxLength={180}/></label>
   <label>Business Email *<input name="email" type="email" autoComplete="email" required maxLength={180}/></label>
   <label>Phone Number (Optional)<input name="phone" type="tel" autoComplete="tel" maxLength={40}/></label>
   <label className="cb-wide">Enquiry type
    <select name="subject" defaultValue={customSubject?'Quote':subject||'General'}>{subjects.map(s=><option key={s}>{s}</option>)}</select>
   </label>
   <label className="cb-wide">Product / Service *<input name="productName" required defaultValue={service.slice(0,250)} maxLength={250}/></label>
   <label className="cb-wide">Message *<textarea name="message" required defaultValue={customSubject?subject.slice(0,4000):''} maxLength={4000}/></label>
   <div className="cb-wide cb-consent">
    <input id="contact-privacy" type="checkbox" name="privacyConsent" required aria-labelledby="consent-label"/>
    <span id="consent-label"><label htmlFor="contact-privacy">I agree to the </label><Link to={buildPath('/privacy-policy')}>Privacy &amp; Confidentiality</Link></span>
   </div>
   {feedback && <p className="cb-wide" role={feedback.error?'alert':'status'}>{feedback.text}</p>}
   <div className="cb-wide"><button className="cb-button" type="submit"><Send size={16}/>{submitting?'Sending…':'Submit Enquiry'}</button></div>
  </fieldset>
 </form>
}

export default function ContactPage(){
 const [params]=useSearchParams();
 return <div className="cb-page">
 <SeoHead title="Contact Us | Chembros Pharma" description="Contact Chembros Pharma. We reply within one working day."/>
 <section className="cb-band"><div className="cb-narrow"><h1>Contact Us</h1><p>Connect directly with our chemistry and commercial team.</p></div></section>
 <section className="cb-narrow cb-contact">
 <ContactDetails/>
 <ContactForm key={params.toString()} subject={params.get('subject')} service={params.get('service')||''}/>
 </section>
 </div>
}