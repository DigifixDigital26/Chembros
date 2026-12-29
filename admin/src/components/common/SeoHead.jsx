import { useEffect } from 'react';

const SeoHead = ({ title }) => {
  useEffect(() => {
    document.title = title ? `${title} | Chembros Pharma` : 'Admin Portal | Chembros Pharma';
    document.documentElement.lang = 'en';

    let metaRobots = document.head.querySelector('meta[name="robots"]');
    if (!metaRobots) {
      metaRobots = document.createElement('meta');
      metaRobots.setAttribute('name', 'robots');
      document.head.appendChild(metaRobots);
    }
    metaRobots.setAttribute('content', 'noindex, nofollow');
  }, [title]);

  return null;
};

export default SeoHead;
