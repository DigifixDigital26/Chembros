import React from 'react';
import { Beaker, CheckCircle2, Lightbulb } from 'lucide-react';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';

const FORMULATION_TRANSLATIONS = {
  en: {
    heading: 'Formulation & Product Development',
    introParagraphs: [
      'We are a custom formulation and product development service provider offering tailored R&D solutions to individuals, startups, entrepreneurs, cosmetic brands, perfume houses, FMCG companies and established manufacturers.',
      "We specialise in developing customised formulations according to clients' specific requirements, including desired composition, fragrance, texture, performance, quality standards and target cost.",
      'Our services cover the following product categories:'
    ],
    productCategories: [
      {
        number: '01',
        title: 'Fragrance and Perfumery Formulations',
        products: [
          'Perfumes (Men, Women and Unisex)',
          'Attar',
          'Solid Perfumes',
          'Roll-on Perfumes',
          'Body Mists',
          'Deodorants',
          'Room Fresheners',
          'Car Perfumes',
          'Reed Diffusers',
          'Essential Oil and Fragrance Blends'
        ]
      },
      {
        number: '02',
        title: 'Skin Care and Cosmetic Formulations',
        products: [
          'Skin Serums',
          'Face Wash',
          'Face Creams',
          'Moisturizers',
          'Sunscreens',
          'Body Lotions and Body Butters',
          'Face Toners',
          'Micellar Water',
          'Makeup Removers',
          'Lip Balms and Lip Scrubs',
          'Under-eye Creams',
          'Face Masks and Scrubs'
        ]
      },
      {
        number: '03',
        title: 'Hair Care Formulations',
        products: [
          'Hair Serums',
          'Hair Oils',
          'Shampoos and Conditioners',
          'Hair Masks',
          'Anti-Dandruff Shampoos',
          'Hair Styling Gels and Creams',
          'Beard Oils and Beard Balms',
          'Hair Sprays'
        ]
      },
      {
        number: '04',
        title: 'Soap and Bath Care Formulations',
        products: [
          'Handmade and Herbal Soaps',
          'Glycerin Soaps',
          'Liquid Handwash',
          'Body Wash',
          'Shower Gels',
          'Bath Salts',
          'Bath Bombs',
          'Exfoliating Scrubs',
          'Hand and Foot Creams'
        ]
      },
      {
        number: '05',
        title: 'Home Care and Cleaning Formulations',
        products: [
          'Floor Cleaners',
          'Toilet Cleaners',
          'Bathroom Cleaners',
          'Glass Cleaners',
          'Kitchen Cleaners',
          'Dishwashing Liquids and Gels',
          'Liquid Laundry Detergents',
          'Fabric Softeners',
          'Multipurpose Cleaners',
          'Disinfectant Surface Cleaners',
          'Tile Cleaners',
          'Degreasers',
          'Fabric Fresheners'
        ]
      },
      {
        number: '06',
        title: 'Herbal and Natural Product Formulations',
        products: [
          'Herbal Hair Oils',
          'Herbal Shampoos',
          'Herbal Face Washes',
          'Herbal Creams and Lotions',
          'Botanical Extract-Based Products',
          'Natural Lip Balms',
          'Essential Oil-Based Products',
          'Herbal Soaps'
        ]
      },
      {
        number: '07',
        title: 'Hygiene and Personal Care Formulations',
        products: [
          'Hand Sanitizers',
          'Mouthwash',
          'Toothpaste',
          'Personal Hygiene Products',
          'Intimate Hygiene Washes',
          'Foot Care Products',
          'Personal Hygiene Sprays'
        ]
      },
      {
        number: '08',
        title: 'Baby Care and Pet Care Formulations',
        products: [
          'Baby Shampoos and Wash',
          'Baby Lotions',
          'Baby Massage Oils',
          'Pet Shampoos',
          'Pet Conditioners',
          'Pet Grooming Sprays'
        ]
      },
      {
        number: '09',
        title: 'Automotive and Industrial Care Formulations',
        products: [
          'Car Shampoos',
          'Dashboard Polish',
          'Car Interior Cleaners',
          'Car Air Fresheners',
          'Tyre Polish',
          'Industrial Degreasers',
          'Institutional Cleaning Solutions'
        ]
      },
      {
        number: '10',
        title: 'Professional and Specialised Formulations',
        products: [
          'Salon Hair Care Products',
          'Spa and Massage Oils',
          'Facial Treatment Products',
          'Aftershave Lotions',
          'Shaving Creams',
          'Beard Wash',
          'Fabric Perfumes',
          'Stain Removers',
          'Fabric Ironing Sprays'
        ]
      }
    ],
    servicesHeading: 'Our Custom Formulation Services',
    servicePrefix: 'SERVICE',
    services: [
      'Custom Formulation Development',
      'New Product Development (NPD)',
      'Reverse Engineering and Benchmarking',
      'Research and Development (R&D)',
      'Formulation Optimisation',
      'Fragrance Development and Customisation',
      'Stability Testing and Quality Evaluation',
      'Prototype and Sample Development',
      'Cost-effective Formulation Development',
      'Scale-up and Manufacturing Support',
      'Private Label and Third-Party Product Development'
    ],
    approachHeading: 'Our Approach',
    approachText:
      "Every formulation is developed according to the client's requirements. We provide customised R&D, prototype development and formulation support to help clients transform their product ideas into market-ready products."
  },
  fr: {
    heading: 'Formulation et Développement de Produits',
    introParagraphs: [
      'Nous sommes un prestataire de services de formulation sur mesure et de développement de produits offrant des solutions R&D adaptées aux particuliers, startups, entrepreneurs, marques cosmétiques, maisons de parfumerie, entreprises FMCG et fabricants établis.',
      'Nous sommes spécialisés dans le développement de formulations personnalisées selon les exigences spécifiques de nos clients, notamment la composition souhaitée, le parfum, la texture, la performance, les standards de qualité et le coût cible.',
      'Nos services couvrent les catégories de produits suivantes :'
    ],
    productCategories: [
      {
        number: '01',
        title: 'Formulations de Parfums et Parfumerie',
        products: [
          'Parfums (Homme, Femme et Mixte)',
          'Attar',
          'Parfums Solides',
          'Parfums Roll-on',
          'Brumes Corporelles',
          'Déodorants',
          'Désodorisants d’Intérieur',
          'Parfums pour Voiture',
          'Diffuseurs à Bâtonnets',
          'Mélanges d’Huiles Essentielles et de Parfums'
        ]
      },
      {
        number: '02',
        title: 'Formulations de Soins de la Peau et Cosmétiques',
        products: [
          'Sérums pour la Peau',
          'Nettoyants Visage',
          'Crèmes Visage',
          'Hydratants',
          'Crèmes Solaires',
          'Laits et Beurres Corporels',
          'Lotions Toniques Visage',
          'Eau Micellaire',
          'Démaquillants',
          'Baumes et Gommages à Lèvres',
          'Crèmes Contour des Yeux',
          'Masques et Gommages Visage'
        ]
      },
      {
        number: '03',
        title: 'Formulations de Soins Capillaires',
        products: [
          'Sérums Capillaires',
          'Huiles Capillaires',
          'Shampooings et Après-shampooings',
          'Masques Capillaires',
          'Shampooings Antipelliculaires',
          'Gels et Crèmes Coiffantes',
          'Huiles et Baumes à Barbe',
          'Laques et Sprays Capillaires'
        ]
      },
      {
        number: '04',
        title: 'Formulations de Savons et Soins du Bain',
        products: [
          'Savons Artisanaux et aux Plantes',
          'Savons à la Glycérine',
          'Savons Liquides pour les Mains',
          'Gels Lavants Corps',
          'Gels Douche',
          'Sels de Bain',
          'Bombes de Bain',
          'Gommages Exfoliants',
          'Crèmes Mains et Pieds'
        ]
      },
      {
        number: '05',
        title: 'Formulations d’Entretien de la Maison et Nettoyage',
        products: [
          'Nettoyants Sols',
          'Nettoyants WC',
          'Nettoyants Salle de Bain',
          'Nettoyants Vitres',
          'Nettoyants Cuisine',
          'Liquides et Gels Vaisselle',
          'Lessives Liquides',
          'Assouplissants Textiles',
          'Nettoyants Multi-usages',
          'Nettoyants Désinfectants de Surfaces',
          'Nettoyants Carrelage',
          'Dégraissants',
          'Désodorisants Textiles'
        ]
      },
      {
        number: '06',
        title: 'Formulations de Produits à Base de Plantes et Naturels',
        products: [
          'Huiles Capillaires aux Plantes',
          'Shampooings aux Plantes',
          'Nettoyants Visage aux Plantes',
          'Crèmes et Lotions aux Plantes',
          'Produits à Base d’Extraits Botaniques',
          'Baumes à Lèvres Naturels',
          'Produits à Base d’Huiles Essentielles',
          'Savons aux Plantes'
        ]
      },
      {
        number: '07',
        title: 'Formulations d’Hygiène et Soins Personnels',
        products: [
          'Gels Hydroalcooliques',
          'Bains de Bouche',
          'Dentifrices',
          'Produits d’Hygiène Personnelle',
          'Soins Lavants Intimes',
          'Produits de Soin des Pieds',
          'Sprays d’Hygiène Personnelle'
        ]
      },
      {
        number: '08',
        title: 'Formulations Soins Bébé et Animaux',
        products: [
          'Shampooings et Soins Lavants Bébé',
          'Lotions Bébé',
          'Huiles de Massage Bébé',
          'Shampooings pour Animaux',
          'Après-shampooings pour Animaux',
          'Sprays de Toilettage pour Animaux'
        ]
      },
      {
        number: '09',
        title: 'Formulations Entretien Automobile et Industriel',
        products: [
          'Shampooings Auto',
          'Rénovateurs Tableau de Bord',
          'Nettoyants Intérieur Voiture',
          'Désodorisants Auto',
          'Brillants Pneus',
          'Dégraissants Industriels',
          'Solutions de Nettoyage Institutionnel'
        ]
      },
      {
        number: '10',
        title: 'Formulations Professionnelles et Spécialisées',
        products: [
          'Produits Capillaires de Salon',
          'Huiles de Spa et de Massage',
          'Produits de Soin Facial',
          'Lotions Après-rasage',
          'Crèmes à Raser',
          'Nettoyants Barbe',
          'Parfums pour Textiles',
          'Détachants',
          'Sprays d’Aide au Repassage'
        ]
      }
    ],
    servicesHeading: 'Nos Services de Formulation sur Mesure',
    servicePrefix: 'SERVICE',
    services: [
      'Développement de Formulations sur Mesure',
      'Développement de Nouveaux Produits (NPD)',
      'Rétro-ingénierie et Benchmarking',
      'Recherche et Développement (R&D)',
      'Optimisation de Formulation',
      'Développement et Personnalisation de Parfums',
      'Tests de Stabilité et Évaluation Qualité',
      'Développement de Prototypes et d’Échantillons',
      'Développement de Formulations Économiques',
      'Montée en Échelle et Support de Fabrication',
      'Développement Marque Blanche et Sous-traitance'
    ],
    approachHeading: 'Notre Approche',
    approachText:
      'Chaque formulation est développée selon les exigences du client. Nous proposons une R&D personnalisée, un développement de prototypes et un accompagnement en formulation pour transformer vos idées en produits prêts pour le marché.'
  },
  zh: {
    heading: '配方与产品开发',
    introParagraphs: [
      '我们是一家定制配方与产品开发服务提供商，为个人、初创企业、创业者、化妆品品牌、香水企业、快消品（FMCG）公司及成熟制造企业提供定制化研发解决方案。',
      '我们专注于根据客户的具体要求开发定制配方，包括所需的成分组合、香型、质地、性能表现、质量标准及目标成本。',
      '我们的服务涵盖以下产品类别：'
    ],
    productCategories: [
      {
        number: '01',
        title: '香氛与香水配方',
        products: [
          '香水（男士、女士及中性）',
          '传统精油香水 (Attar)',
          '固体香膏',
          '滚珠香水',
          '身体喷雾',
          '止汗除臭剂',
          '室内空气清新剂',
          '车载香水',
          '藤条香薰',
          '精油与香精调香混合配方'
        ]
      },
      {
        number: '02',
        title: '护肤与化妆品配方',
        products: [
          '护肤精华液',
          '洁面乳',
          '面霜',
          '保湿霜 / 乳液',
          '防晒霜',
          '身体乳与身体黄油霜',
          '爽肤水',
          '胶束卸妆水',
          '卸妆产品',
          '润唇膏与唇部磨砂膏',
          '眼霜',
          '面膜与面部磨砂膏'
        ]
      },
      {
        number: '03',
        title: '护发产品配方',
        products: [
          '护发精华液',
          '护发精油',
          '洗发水与护发素',
          '发膜',
          '去屑洗发水',
          '造型啫喱与发乳',
          '胡须油与胡须膏',
          '定型喷雾'
        ]
      },
      {
        number: '04',
        title: '香皂与洗浴护理配方',
        products: [
          '手工皂与草本皂',
          '甘油皂',
          '洗手液',
          '沐浴露',
          '淋浴啫喱',
          '浴盐',
          '泡澡球',
          '去角质磨砂膏',
          '护手霜与护足霜'
        ]
      },
      {
        number: '05',
        title: '家居护理与清洁配方',
        products: [
          '地板清洁剂',
          '洁厕灵',
          '浴室清洁剂',
          '玻璃清洁剂',
          '厨房清洁剂',
          '洗洁精与洗碗啫喱',
          '洗衣液',
          '织物柔顺剂',
          '多功能清洁剂',
          '消毒表面清洁剂',
          '瓷砖清洁剂',
          '除油剂',
          '衣物清新喷雾'
        ]
      },
      {
        number: '06',
        title: '草本与天然产品配方',
        products: [
          '草本护发油',
          '草本洗发水',
          '草本洁面乳',
          '草本面霜与乳液',
          '植物提取物基产品',
          '天然润唇膏',
          '精油基产品',
          '草本香皂'
        ]
      },
      {
        number: '07',
        title: '卫生与个人护理配方',
        products: [
          '免洗洗手液',
          '漱口水',
          '牙膏',
          '个人卫生护理产品',
          '私处护理洗液',
          '足部护理产品',
          '个人卫生喷雾'
        ]
      },
      {
        number: '08',
        title: '婴幼儿护理与宠物护理配方',
        products: [
          '婴儿洗发沐浴露',
          '婴儿润肤乳',
          '婴儿按摩油',
          '宠物洗毛水',
          '宠物护毛素',
          '宠物护理喷雾'
        ]
      },
      {
        number: '09',
        title: '汽车与工业护理配方',
        products: [
          '汽车洗车液',
          '仪表盘抛光剂',
          '汽车内饰清洁剂',
          '车载空气清新剂',
          '轮胎光亮剂',
          '工业除油剂',
          '机构商用清洁方案'
        ]
      },
      {
        number: '10',
        title: '专业与特种配方',
        products: [
          '沙龙专业护发产品',
          '水疗与按摩油',
          '面部护理疗程产品',
          '须后水 / 乳液',
          '剃须膏',
          '胡须清洁露',
          '织物香水',
          '去渍剂',
          '衣物熨烫喷雾'
        ]
      }
    ],
    servicesHeading: '我们的定制配方服务',
    servicePrefix: '服务',
    services: [
      '定制配方开发',
      '新产品开发 (NPD)',
      '逆向工程与对标分析',
      '研究与开发 (R&D)',
      '配方优化',
      '香氛开发与定制',
      '稳定性测试与质量评估',
      '原型与样品开发',
      '高性价比配方开发',
      '放大生产与制造支持',
      '自有品牌与第三方产品开发'
    ],
    approachHeading: '我们的开发方式',
    approachText:
      '每项配方均根据客户的具体要求进行开发。我们提供定制研发、原型开发及配方支持，帮助客户将产品创意转化为面向市场的产品。'
  }
};

const pickText = (primary, fallback, key) => {
  const val = primary?.[key];
  return typeof val === 'string' && val.trim().length > 0 ? val : fallback[key];
};

const pickStringArray = (primary, fallback, key) => {
  const enItems = Array.isArray(fallback?.[key]) ? fallback[key] : [];
  const rawItems = Array.isArray(primary?.[key]) ? primary[key] : [];
  if (rawItems.length === 0) return enItems;
  return enItems.map((enItem, idx) =>
    typeof rawItems[idx] === 'string' && rawItems[idx].trim().length > 0 ? rawItems[idx] : enItem
  );
};

const resolveCategories = (primary, fallback) => {
  const enCats = Array.isArray(fallback?.productCategories) ? fallback.productCategories : [];
  const rawCats = Array.isArray(primary?.productCategories) ? primary.productCategories : [];
  if (rawCats.length === 0) return enCats;
  return enCats.map((enCat, idx) => {
    const rawCat = rawCats[idx];
    if (!rawCat) return enCat;
    const enProducts = Array.isArray(enCat.products) ? enCat.products : [];
    const rawProducts = Array.isArray(rawCat.products) ? rawCat.products : [];
    const products =
      rawProducts.length >= enProducts.length
        ? rawProducts.map((p, pIdx) => (typeof p === 'string' && p.trim() ? p : enProducts[pIdx]))
        : enProducts;
    return {
      number: enCat.number,
      title: typeof rawCat.title === 'string' && rawCat.title.trim() ? rawCat.title : enCat.title,
      products
    };
  });
};

const FormulationProductSection = ({ surfaceOrder = 'services' }) => {
  const { currentLang } = useLocalizedPath();

  const enData = FORMULATION_TRANSLATIONS.en;
  const rawData = FORMULATION_TRANSLATIONS[currentLang] || enData;

  const content = {
    heading: pickText(rawData, enData, 'heading'),
    introParagraphs: pickStringArray(rawData, enData, 'introParagraphs'),
    productCategories: resolveCategories(rawData, enData),
    servicesHeading: pickText(rawData, enData, 'servicesHeading'),
    servicePrefix: pickText(rawData, enData, 'servicePrefix'),
    services: pickStringArray(rawData, enData, 'services'),
    approachHeading: pickText(rawData, enData, 'approachHeading'),
    approachText: pickText(rawData, enData, 'approachText')
  };

  const isServicesLayout = surfaceOrder === 'services';
  const categoriesBg = isServicesLayout
    ? 'border-t border-[#D4DBE4] bg-[#F1F4F8]'
    : 'border-b border-[#D4DBE4] bg-white';
  const categoryCardBg = isServicesLayout ? 'bg-white' : 'bg-[#F8F9FB]';
  const servicesBg = isServicesLayout
    ? 'border-t border-[#D4DBE4] bg-white'
    : 'border-b border-[#D4DBE4] bg-[#F1F4F8]';
  const serviceCardBg = isServicesLayout ? 'bg-[#F8F9FB]' : 'bg-white';
  const approachBg = isServicesLayout
    ? 'border-t border-[#D4DBE4] bg-[#F1F4F8]'
    : 'border-b border-[#D4DBE4] bg-[#F8F9FB]';

  return (
    <>
      {/* Separate Section 1: Formulation & Product Development + 10 Product Categories */}
      <section id="formulation-product-development" className={`${categoriesBg} py-14`}>
        <div className="container-corporate">
          <div className="max-w-4xl">
            <h2 className="font-display text-2xl font-bold text-[#1B2A41] sm:text-3xl">
              {content.heading}
            </h2>
            <div className="mt-2.5 h-[2px] w-14 bg-[#C62828]" aria-hidden="true" />
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#4A5565] sm:text-base">
              {content.introParagraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {content.productCategories.map((category) => (
              <article
                key={category.number}
                className={`rounded border border-[#D4DBE4] ${categoryCardBg} p-5 shadow-subtle`}
              >
                <div className="flex items-center gap-3 border-b border-[#D4DBE4] pb-3.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-[#1B2A41] text-xs font-bold text-white">
                    {category.number}
                  </span>
                  <h3 className="font-display text-base font-bold text-[#1B2A41]">
                    {category.number}. {category.title}
                  </h3>
                </div>

                <ul className="mt-4 grid gap-x-4 gap-y-2 sm:grid-cols-2">
                  {category.products.map((product, pIdx) => (
                    <li
                      key={`${category.number}-${pIdx}`}
                      className="flex items-start gap-2 text-sm text-[#1F2430]"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C62828]" />
                      <span>{product}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Separate Section 2: Our Custom Formulation Services */}
      <section className={`${servicesBg} py-14`}>
        <div className="container-corporate">
          <div className="max-w-3xl">
            <h2 className="font-display text-2xl font-bold text-[#1B2A41] sm:text-3xl">
              {content.servicesHeading}
            </h2>
            <div className="mt-2.5 h-[2px] w-14 bg-[#C62828]" aria-hidden="true" />
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {content.services.map((service, idx) => (
              <article
                key={`${idx}-${service}`}
                className={`flex items-start gap-3.5 rounded border border-[#D4DBE4] ${serviceCardBg} p-5 shadow-subtle`}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-[#1B2A41] text-white">
                  <Beaker className="h-4 w-4" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#C62828]">
                    {content.servicePrefix} {String(idx + 1).padStart(2, '0')}
                  </span>
                  <h3 className="mt-0.5 font-display text-sm font-semibold leading-snug text-[#1B2A41] sm:text-base">
                    {service}
                  </h3>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Separate Section 3: Our Approach */}
      <section className={`${approachBg} py-14`}>
        <div className="container-corporate">
          <div className="rounded border border-[#D4DBE4] border-l-4 border-l-[#1B2A41] bg-white p-6 shadow-subtle sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded bg-[#1B2A41] text-white">
                <Lightbulb className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold text-[#1B2A41]">
                  {content.approachHeading}
                </h2>
                <div className="mt-2 h-[2px] w-12 bg-[#C62828]" aria-hidden="true" />
                <p className="mt-4 max-w-4xl text-sm leading-relaxed text-[#4A5565] sm:text-base">
                  {content.approachText}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default FormulationProductSection;
