import React from 'react';
import { DIVISIONS } from '../../data/divisionsData.js';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import SeoHead from '../../components/common/SeoHead.jsx';
import Overview, { Row, Accordion } from '../../components/public/Overview.jsx';

const visuals = [
  ['synthesis', 'Request an intermediate'],
  ['reactor', 'Request a synthesis quote'],
  ['vials', 'Request an impurity'],
  ['cyan', 'Find a dye'],
  ['powder', 'Check availability']
];
export default function DivisionPage({ divisionKey }) {
  const { currentLang } = useLocalizedPath();
  const index = DIVISIONS.findIndex((d) => d.key === divisionKey);
  const division = DIVISIONS[index];
  const trans = division.translations[currentLang] || division.translations.en;
  const [photo, action] = visuals[index];
  const quote = '/request-quote?service=' + encodeURIComponent(division.serviceCategoryValue);
  const dyes = divisionKey === 'fluorescent-dyes';
  const categories = ['nir-cyanine-dyes', 'fluorescein-rhodamine-dyes', 'dye-drug-conjugates'];
  const rows = dyes
    ? ['Cyanine dyes', 'Fluorescein and rhodamine dyes', 'Dye–drug conjugates']
    : trans.capabilities.slice(0, 3).map((c) => c.title);
  return (
    <>
      <SeoHead title={trans.title} description={trans.subtitle} />
      <Overview
        service
        label={'Chemistry division 0' + (index + 1)}
        title={trans.title}
        summary={trans.subtitle}
        action={action}
        to={dyes ? '/products?category=' + categories[0] : quote}
        photo={photo}
        heading="Areas of work"
        next={DIVISIONS[(index + 1) % DIVISIONS.length]}
      >
        {rows.map((title, i) => (
          <Row key={title} to={dyes ? '/products?category=' + categories[i] : quote}>
            {title}
          </Row>
        ))}
        <Accordion
          rows={[
            [
              trans.capabilitiesTitle,
              <>
                <p>{trans.overview}</p>
                {trans.capabilities.map((c) => (
                  <p className="mt-3" key={c.title}>
                    <b>{c.title}</b> {c.description}
                  </p>
                ))}
                <p>{trans.disclaimer}</p>
              </>
            ]
          ]}
        />
      </Overview>
    </>
  );
}
