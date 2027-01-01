import { useSite } from '../context/SiteContext.jsx';
import { useLocalizedPath } from './useLocalizedPath.js';
import { getLocalizedText, getLocalizedValue } from '../utils/formatters.js';

const groups = [
  ['drug-related-research-compounds','Drug-related Research Compounds','Well-characterized pharmaceutical research compounds, API impurities, metabolites, and reference standards.', 'compounds'],
  ['nir-cyanine-dyes','NIR & Cyanine Dyes','Near-infrared fluorophores, polymethine cyanine dyes, and reactive Cy5/Cy7 derivatives for bioimaging.', 'dyes'],
  ['fluorescein-rhodamine-dyes','Fluorescein & Rhodamine Dyes','High-purity xanthene, fluorescein, and rhodamine fluorophores with tailored functional handles.', 'microscope'],
  ['dye-drug-conjugates','Dye–Drug Conjugates','Targeted fluorophore–drug conjugates and fluorescently labeled small molecules for theranostic and assay research.', 'doctor']
];

export function useProductGroups() {
  const { categories } = useSite();
  const { currentLang } = useLocalizedPath();
  return groups.map(([slug, name, description, image]) => {
    const translations = categories.find(item => item.slug === slug)?.translations;
    return {
      name: getLocalizedValue(translations,currentLang,'name',name),
      description: getLocalizedValue(translations,currentLang,'description',description),
      dimensions: image === 'compounds' ? [300, 158] : image === 'doctor' ? [191, 270] : [405, 270],
      image: '/design/'+image+'.webp',
      path: '/products?category='+slug
    };
  });
}

export function useCompanyContact() {
  const { content: {companyInfo} } = useSite();
  const { currentLang } = useLocalizedPath();
  const { name, phone, email } = companyInfo;
  const address = getLocalizedText(companyInfo.address,currentLang);
  return {name,phone,email,address,tel:'tel:'+phone.replace(/[^+\d]/g,''),maps:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(address)};
}