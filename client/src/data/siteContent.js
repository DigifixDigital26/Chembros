import { LEGAL_FALLBACKS } from './legalFallbacks.js';

export const SITE_CONTENT = {
  key: 'primary',
  companyInfo: {
    name: 'Chembros Pharma',
    tagline: {
      en: 'Pharmaceutical Research & Custom Chemical Synthesis',
      fr: 'Recherche Pharmaceutique et Synthèse Chimique sur Mesure',
      zh: '药物研发与定制化学合成'
    },
    logo: { url: '', publicId: '' },
    email: 'enquiry@chembrospharma.com',
    salesEmail: 'enquiry@chembrospharma.com',
    phone: '+91 99716 29176',
    address: {
      en: 'Plot No - 91/4, Sector 87, Faridabad, Haryana - 121002',
      fr: 'Plot No - 91/4, Sector 87, Faridabad, Haryana - 121002, Inde',
      zh: 'Plot No - 91/4, Sector 87, Faridabad, Haryana - 121002'
    },
    socialLinks: {
      linkedin: 'https://www.linkedin.com',
      twitter: '',
      website: ''
    }
  },
  settings: {
    defaultLanguage: 'en',
    enabledLanguages: ['en', 'fr', 'zh']
  },
  banner: {
    isActive: false,
    link: '/products',
    translations: {
      en: {
        text: 'New nitrosamine and process impurity reference standards added to our catalogue.',
        ctaLabel: 'Browse Standards'
      },
      fr: {
        text: "Nouveaux étalons de référence d'impuretés nitrosamines et de procédé ajoutés à notre catalogue.",
        ctaLabel: 'Parcourir le Catalogue'
      },
      zh: {
        text: '我们的产品目录现已新增亚硝胺及工艺杂质对照品。',
        ctaLabel: '浏览对照品'
      }
    }
  },
  hero: {
    image: { url: '/images/hero-lab.webp', publicId: '' },
    translations: {
      en: {
        headline: 'Advancing Pharmaceutical Research Through Precision Chemistry',
        description:
          'Delivering reliable custom synthesis, impurity standards, and specialized research solutions for pharmaceutical and biotechnology industries.',
        primaryCta: 'Explore Our Services',
        secondaryCta: 'Discuss Your Project'
      },
      fr: {
        headline: 'Faire Progresser la Recherche Pharmaceutique par la Chimie de Précision',
        description:
          "Fournir des solutions fiables de synthèse sur mesure, d'étalons d'impuretés et de recherche spécialisée pour les industries pharmaceutiques et biotechnologiques.",
        primaryCta: 'Découvrir Nos Services',
        secondaryCta: 'Discuter de Votre Projet'
      },
      zh: {
        headline: '以精密化学推动前沿药物研发创新',
        description:
          '为全球制药及生物技术企业提供可靠的定制合成、杂质对照品及专业化化学研发解决方案。',
        primaryCta: '探索我们的服务',
        secondaryCta: '洽谈您的项目'
      }
    }
  },
  about: {
    image: { url: '/images/about-lab.webp', publicId: '' },
    translations: {
      en: {
        sectionTitle: 'About Us',
        heading: 'Custom Chemical Synthesis for Pharmaceutical R&D',
        intro:
          'Chembros Pharma supplies research chemicals, API intermediates, and custom synthesis for medicinal chemistry, analytical testing, and process research teams worldwide.',
        expertise:
          'Our chemists specialize in multi-step organic synthesis, heterocyclic chemistry, chiral separation, and structure confirmation of small molecules.',
        capabilities:
          'We synthesize compounds from milligram reference standards and isotope-labeled metabolites to multi-hundred-gram intermediates with clear routes and reliable delivery.',
        infrastructure:
          'Our labs include modern fume hoods, automated flash chromatography, preparative HPLC, analytical LC-MS, and multinuclear NMR access.',
        commitment:
          'We provide clear project updates, verified analytical data, and strict IP protection for every client.'
      },
      fr: {
        sectionTitle: 'À Propos',
        heading: 'Synthèse Chimique sur Mesure pour la R&D Pharmaceutique',
        intro:
          'Chembros Pharma fournit des produits chimiques de recherche, intermédiaires API et synthèses sur mesure pour les équipes de chimie médicinale, d’analyse et de procédés.',
        expertise:
          'Nos chimistes sont spécialisés en synthèse organique multi-étapes, chimie hétérocyclique, séparation chirale et confirmation de structure.',
        capabilities:
          'Nous synthétisons des étalons au milligramme, des métabolites marqués et des intermédiaires jusqu’à plusieurs centaines de grammes.',
        infrastructure:
          'Nos laboratoires disposent de hottes modernes, chromatographie flash, HPLC préparative, LC-MS analytique et accès RMN multinucléaire.',
        commitment:
          'Nous garantissons un suivi transparent, des données analytiques vérifiées et une protection stricte de la propriété intellectuelle.'
      },
      zh: {
        sectionTitle: '关于我们',
        heading: '面向药物研发的定制化学合成伙伴',
        intro:
          'Chembros Pharma 为全球药物化学、分析测试及工艺研究团队提供科研化学品、API 中间体与定制合成服务。',
        expertise:
          '我们的化学团队擅长多步有机合成、杂环化学、手性拆分及小分子结构确证。',
        capabilities:
          '我们可完成从毫克级对照品、同位素标记代谢物到百克级中间体的合成交付。',
        infrastructure:
          '实验室配备现代通风橱、自动快速制备色谱、制备型 HPLC、分析型 LC-MS 及多核 NMR 检测支持。',
        commitment:
          '我们为每位客户提供清晰的项目进度反馈、可靠的分析数据及严格的知识产权保护。'
      }
    }
  },
  services: [
    {
      id: 'custom-synthesis',
      slug: 'custom-synthesis',
      icon: 'FlaskConical',
      image: { url: '/images/synthesis-lab.webp', publicId: '' },
      displayOrder: 1,
      isActive: true,
      translations: {
        en: {
          title: 'Custom Synthesis',
          shortDescription:
            'Tailored multi-step synthesis of non-commercial building blocks, scaffolds, and advanced pharmaceutical intermediates from milligram to multigram scale.',
          fullDescription:
            'We design efficient, scalable synthetic routes for novel and literature molecules. Our chemists handle air- and moisture-sensitive reactions, transition-metal catalysis, high-pressure hydrogenations, and complex heterocyclic scaffolds with regular milestone updates.',
          deliverables: [
            'Route scouting and feasibility evaluation',
            'Milligram to kilogram laboratory batch delivery',
            'Comprehensive analytical characterization package'
          ]
        },
        fr: {
          title: 'Synthèse sur Mesure',
          shortDescription:
            'Synthèse multi-étapes adaptée de blocs de construction, squelettes et intermédiaires pharmaceutiques avancés du milligramme au multigramme.',
          fullDescription:
            'Nous concevons des voies de synthèse efficaces pour des molécules inédites ou issues de la littérature, incluant les réactions sensibles à l’air et à l’humidité, la catalyse par métaux de transition et les hétérocycles complexes.',
          deliverables: [
            'Évaluation de faisabilité et recherche de voie de synthèse',
            'Livraison de lots du milligramme au kilogramme en laboratoire',
            'Dossier complet de caractérisation analytique'
          ]
        },
        zh: {
          title: '定制合成',
          shortDescription:
            '提供从毫克级到百克级非市售分子砌块、核心骨架及高级医药中间体的多步定制合成服务。',
          fullDescription:
            '针对新型目标分子与文献化合物，我们的化学团队擅长无水无氧操作、过渡金属催化反应及复杂杂环构建，并按节点向客户同步实验进展。',
          deliverables: [
            '合成路线设计与可行性评估',
            '毫克级至公斤级实验室批次交付',
            '完整的分析表征检测数据包'
          ]
        }
      }
    },
    {
      id: 'medicinal-chemistry',
      slug: 'medicinal-chemistry',
      icon: 'Atom',
      image: { url: '/images/medchem-lab.webp', publicId: '' },
      displayOrder: 2,
      isActive: true,
      translations: {
        en: {
          title: 'Medicinal Chemistry',
          shortDescription:
            'Hit-to-lead analog synthesis, focused compound libraries, and structure-activity relationship (SAR) support for discovery programs.',
          fullDescription:
            'Working seamlessly alongside discovery biology and computational teams, we synthesize focused analog series, bioisosteres, and tool compounds on flexible FTE or fee-for-service models to accelerate lead optimization.',
          deliverables: [
            'Focused SAR library synthesis (10–100+ analogs)',
            'Chiral separation and stereoisomer preparation',
            'Weekly progress reports and analytical spectra'
          ]
        },
        fr: {
          title: 'Chimie Médicinale',
          shortDescription:
            'Synthèse d’analogues hit-to-lead, chimiothèques ciblées et soutien aux études relation structure-activité (SAR) pour vos programmes.',
          fullDescription:
            'En étroite collaboration avec vos équipes de découverte, nous préparons des séries d’analogues ciblées, bioisostères et molécules sondes en mode FTE ou forfaitaire pour accélérer l’optimisation des têtes de série.',
          deliverables: [
            'Synthèse de chimiothèques SAR ciblées',
            'Séparation chirale et préparation de stéréoisomères',
            'Rapports hebdomadaires et spectres analytiques'
          ]
        },
        zh: {
          title: '药物化学',
          shortDescription:
            '支持先导化合物发现与优化（Hit-to-Lead）、聚焦化合物库构建及构效关系（SAR）研究。',
          fullDescription:
            '紧密配合客户生物活性筛选团队，提供灵活的 FTE 或 FFS 合作模式，快速合成系列类似物、电子等排体及工具化合物，助力先导化合物优化。',
          deliverables: [
            '聚焦 SAR 化合物库合成',
            '手性拆分及单一立体异构体制备',
            '周期性科研进展报告及谱图数据'
          ]
        }
      }
    },
    {
      id: 'impurity-standards',
      slug: 'impurity-standards',
      icon: 'Microscope',
      image: { url: '/images/standards-lab.webp', publicId: '' },
      displayOrder: 3,
      isActive: true,
      translations: {
        en: {
          title: 'Impurity Standards',
          shortDescription:
            'Well-characterized process impurities, forced-degradation products, and nitrosamine reference standards for analytical method validation.',
          fullDescription:
            'We prepare high-purity API process impurities, excipient-interaction degradants, and nitrosamine reference materials supported by 1H/13C NMR, HRMS, HPLC purity, and Certificate of Analysis documentation.',
          deliverables: [
            'Process, degradation, and nitrosamine impurities',
            'Full structural elucidation (NMR, MS, HPLC)',
            'Certificate of Analysis & Safety Data Sheet'
          ]
        },
        fr: {
          title: "Étalons d'Impuretés",
          shortDescription:
            "Impuretés de procédé caractérisées, produits de dégradation forcée et étalons de nitrosamines pour la validation analytique.",
          fullDescription:
            "Nous préparons des impuretés de procédé de haute pureté, des produits de dégradation et des étalons nitrosamines accompagnés de RMN 1H/13C, HRMS, pureté HPLC et d'un certificat d'analyse.",
          deliverables: [
            'Impuretés de procédé, dégradation et nitrosamines',
            'Élúcidation structurale complète (RMN, MS, HPLC)',
            "Certificat d'Analyse et Fiche de Données de Sécurité"
          ]
        },
        zh: {
          title: '杂质对照品',
          shortDescription:
            '提供经全面结构表征的工艺杂质、强降解杂质及亚硝胺类对照品，助力分析方法开发与验证。',
          fullDescription:
            '专注于高纯度 API 工艺杂质、降解产物及亚硝胺杂质的定向合成与纯化，每批次均随附 1H/13C NMR、HRMS、HPLC 纯度检测报告及 COA。',
          deliverables: [
            '工艺杂质、降解杂质与亚硝胺对照品',
            '完整结构确证（NMR、质谱、HPLC）',
            '分析证书（COA）与安全技术说明书（SDS）'
          ]
        }
      }
    },
    {
      id: 'metabolite-standards',
      slug: 'metabolite-standards',
      icon: 'Dna',
      image: { url: '/images/rd-facility.webp', publicId: '' },
      displayOrder: 4,
      isActive: true,
      translations: {
        en: {
          title: 'Metabolite Standards',
          shortDescription:
            'Phase I and Phase II drug metabolites including glucuronides, N-oxides, hydroxylated derivatives, and stable-isotope labeled analogs.',
          fullDescription:
            'Supporting DMPK and bioanalytical laboratories with chemically synthesized drug metabolites and deuterated internal standards (D3–D8) required for LC-MS/MS quantitation and metabolite profiling.',
          deliverables: [
            'Oxidative and conjugated Phase I/II metabolites',
            'Deuterated (d-labeled) internal reference standards',
            'Mass spectrometry and NMR structural confirmation'
          ]
        },
        fr: {
          title: 'Étalons de Métabolites',
          shortDescription:
            'Métabolites médicamenteux de Phase I et II incluant glucuronides, N-oxydes, dérivés hydroxylés et analogues marqués aux isotopes stables.',
          fullDescription:
            'Soutien aux laboratoires DMPK et bioanalytiques avec des métabolites de synthèse et des étalons internes deutérés (D3–D8) destinés au dosage par LC-MS/MS.',
          deliverables: [
            'Métabolites oxydatifs et conjugués de Phase I/II',
            'Étalons internes deutérés (marqués au deutérium)',
            'Confirmation structurale par spectrométrie de masse et RMN'
          ]
        },
        zh: {
          title: '代谢物对照品',
          shortDescription:
            '提供 I 相及 II 相药物代谢产物（包括葡萄糖醛酸苷、氮氧化物、羟基化衍生物）及稳定同位素标记内标。',
          fullDescription:
            '为药物代谢动力学（DMPK）及生物分析实验室提供化学合成的标准代谢物和氘代内标物（D3–D8），满足 LC-MS/MS 定量分析需求。',
          deliverables: [
            'I 相氧化代谢产物与 II 相结合代谢产物',
            '氘代稳定同位素内标物',
            '质谱与核磁共振结构确证数据'
          ]
        }
      }
    },
    {
      id: 'agrochemical-discovery',
      slug: 'agrochemical-discovery',
      icon: 'Sprout',
      image: { url: '/images/agrochem-lab.webp', publicId: '' },
      displayOrder: 5,
      isActive: true,
      translations: {
        en: {
          title: 'Agrochemical Discovery',
          shortDescription:
            'Custom synthesis of crop-protection scaffolds, fluorinated heterocycles, environmental degradants, and analytical residue standards.',
          fullDescription:
            'We support agricultural science organizations with novel heterocyclic chemistry, halogenation/fluorination building blocks, and reference standards for residue and environmental fate studies.',
          deliverables: [
            'Fluorinated and heterocyclic discovery building blocks',
            'Environmental and soil metabolite reference standards',
            'Multi-gram sample delivery for screening trials'
          ]
        },
        fr: {
          title: 'Découverte Agrochimique',
          shortDescription:
            'Synthèse sur mesure de squelettes phytosanitaires, hétérocycles fluorés, produits de dégradation environnementale et étalons de résidus.',
          fullDescription:
            'Nous accompagnons les acteurs de la recherche agronomique avec une chimie hétérocyclique innovante, des intermédiaires fluorés et des étalons de référence pour les études de résidus.',
          deliverables: [
            'Intermédiaires fluorés et hétérocycliques',
            'Étalons de métabolites environnementaux',
            'Échantillons multigrammes pour essais de criblage'
          ]
        },
        zh: {
          title: '农用化学品研发',
          shortDescription:
            '提供作物保护活性分子骨架、含氟杂环砌块、环境降解产物及农药残留分析对照品的定制合成。',
          fullDescription:
            '面向现代农化研发机构，开展新型杂环分子设计合成、氟化学关键砌块制备及环境代谢残留对照品研发。',
          deliverables: [
            '含氟及新型杂环药物筛选砌块',
            '环境与土壤降解代谢对照品',
            '用于田间与室内筛选的多克级样品交付'
          ]
        }
      }
    },
    {
      id: 'scale-up-synthesis',
      slug: 'scale-up-synthesis',
      icon: 'Layers',
      image: { url: '/images/scaleup-lab.webp', publicId: '' },
      displayOrder: 6,
      isActive: true,
      translations: {
        en: {
          title: 'Scale-up Synthesis',
          shortDescription:
            'Non-GMP process research, route optimization, and safe scale-up from gram discovery quantities to multi-hundred-gram and kilogram lab batches.',
          fullDescription:
            'Our process chemistry team replaces hazardous reagents, streamlines workups, develops robust crystallization protocols, and delivers consistent multi-gram to kilogram intermediates in jacketed glass reactors.',
          deliverables: [
            'Synthetic route optimization and impurity control',
            'Crystallization and purification process development',
            'Consistent laboratory scale-up batch production'
          ]
        },
        fr: {
          title: 'Synthèse à Grande Échelle',
          shortDescription:
            'Recherche de procédés non-BPF, optimisation de voie et montée en échelle maîtrisée du gramme au kilogramme en réacteurs de laboratoire.',
          fullDescription:
            'Notre équipe de chimie des procédés remplace les réactifs critiques, optimise les étapes d’isolement et de cristallisation et réalise des lots reproductibles jusqu’à plusieurs kilogrammes en réacteurs double enveloppe.',
          deliverables: [
            'Optimisation des voies de synthèse et contrôle des impuretés',
            'Développement de protocoles de cristallisation et purification',
            'Production reproductible de lots d’échelle laboratoire'
          ]
        },
        zh: {
          title: '放大合成',
          shortDescription:
            '开展非 GMP 工艺优化与路线改进，实现从克级研究样品向百克及公斤级实验室批次的平稳放大。',
          fullDescription:
            '工艺化学团队专注于高危试剂替代、后处理简化及结晶纯化工艺开发，依托夹套玻璃反应釜平台实现可重复的规模化样品制备。',
          deliverables: [
            '合成工艺路线优化与杂质控制研究',
            '结晶与分离纯化工艺开发',
            '稳定的百克至公斤级实验室批次交付'
          ]
        }
      }
    }
  ],
  whyChooseUs: {
    translations: {
      en: {
        title: 'Why Choose Chembros Pharma',
        subtitle: 'Experienced chemists, clear communication, and verified analytical quality.',
        items: [
          {
            title: 'Verified Quality',
            description: 'Every batch is tested by HPLC, MS, and NMR before shipping.'
          },
          {
            title: 'Experienced Chemists',
            description: 'Our team handles complex multi-step organic synthesis and purification.'
          },
          {
            title: 'Custom Project Scope',
            description: 'We match your target purity, salt form, isotope label, and quantity.'
          },
          {
            title: 'Direct Communication',
            description: 'You get regular updates, interim spectra, and clear timelines.'
          },
          {
            title: 'On-Time Delivery',
            description: 'We track milestones closely to keep your research on schedule.'
          },
          {
            title: 'Strict Confidentiality',
            description: 'Your structures, routes, and files stay private and protected.'
          }
        ]
      },
      fr: {
        title: 'Pourquoi Choisir Chembros Pharma',
        subtitle: 'Chimistes expérimentés, suivi clair et qualité analytique vérifiée.',
        items: [
          {
            title: 'Qualité Vérifiée',
            description: 'Chaque lot est contrôlé par HPLC, MS et RMN avant expédition.'
          },
          {
            title: 'Chimistes Expérimentés',
            description: 'Notre équipe maîtrise les synthèses multi-étapes et purifications complexes.'
          },
          {
            title: 'Projets sur Mesure',
            description: 'Nous adaptons pureté, forme saline, marquage isotopique et quantité.'
          },
          {
            title: 'Communication Directe',
            description: 'Vous recevez des bilans réguliers, spectres intermédiaires et délais clairs.'
          },
          {
            title: 'Livraison Ponctuelle',
            description: 'Nous suivons chaque jalon pour respecter votre calendrier.'
          },
          {
            title: 'Confidentialité Stricte',
            description: 'Vos structures, voies de synthèse et fichiers restent protégés.'
          }
        ]
      },
      zh: {
        title: '为什么选择 Chembros Pharma',
        subtitle: '经验丰富的化学团队、清晰的沟通反馈与经过核验的分析质量。',
        items: [
          {
            title: '质量可靠',
            description: '每批产品发货前均经 HPLC、MS 和 NMR 检测确认。'
          },
          {
            title: '资深科研团队',
            description: '团队擅长复杂多步有机合成及高难度分离纯化。'
          },
          {
            title: '灵活定制方案',
            description: '可根据需求定制纯度、盐型、同位素标记及克级用量。'
          },
          {
            title: '直接高效沟通',
            description: '定期同步实验进度、中间体谱图及明确交期。'
          },
          {
            title: '按时交付',
            description: '按阶段节点严格把控进度，保障您的研发计划。'
          },
          {
            title: '严格保密',
            description: '您的分子结构、合成路线与文件资料均受严格保护。'
          }
        ]
      }
    }
  },
  researchDevelopment: {
    image: { url: '/images/rd-facility.webp', publicId: '' },
    secondaryImage: { url: '/images/synthesis-lab.webp', publicId: '' },
    translations: {
      en: {
        title: 'Research & Development',
        headline: 'Driven by Science. Focused on Innovation.',
        description:
          'Our R&D laboratories integrate synthetic route design, catalytic methodology screening, and high-resolution purification to solve complex chemical synthesis challenges across small molecules, heterocycles, and reference standards.',
        equipmentTitle: 'Key Laboratory Capabilities & Instrumentation',
        equipmentList: [
          'Analytical HPLC (UV / PDA / ELSD) & LC-MS Systems',
          'Preparative HPLC & Automated Flash Chromatography',
          'Multinuclear NMR Access (1H, 13C, 19F, 31P, 2D)',
          'Chiral SFC / HPLC Separation Capabilities',
          'Jacketed Glass Reactors (1L to 20L Scale)',
          'Karl Fischer Titration & Thermal Analysis Support'
        ]
      },
      fr: {
        title: 'Recherche & Développement',
        headline: 'Guidés par la Science. Centrés sur l’Innovation.',
        description:
          'Nos laboratoires R&D associent conception de voies de synthèse, criblage catalytique et purification haute résolution pour relever des défis synthétiques complexes sur les petites molécules et étalons de référence.',
        equipmentTitle: 'Équipements et Capacités de Laboratoire',
        equipmentList: [
          'Systèmes HPLC analytiques (UV / PDA / ELSD) & LC-MS',
          'HPLC préparative & chromatographie flash automatisée',
          'Accès RMN multinucléaire (1H, 13C, 19F, 31P, 2D)',
          'Séparation chirale SFC / HPLC',
          'Réacteurs double enveloppe en verre (1L à 20L)',
          'Titrage Karl Fischer et support d’analyse thermique'
        ]
      },
      zh: {
        title: '研究与开发',
        headline: '以科学为驱动，专注于化学创新。',
        description:
          '研发实验室集合成路线设计、催化反应筛选与高分辨纯化于一体，致力于攻克小分子药物、杂环化合物及复杂对照品合成中的关键技术难题。',
        equipmentTitle: '核心实验室仪器与研发平台',
        equipmentList: [
          '分析型 HPLC (UV / PDA / ELSD) 与 LC-MS 联用仪',
          '制备型 HPLC 及全自动快速制备色谱系统',
          '多核核磁共振（1H, 13C, 19F, 31P, 二维谱）分析支持',
          '手性 SFC / HPLC 分离制备能力',
          '夹套玻璃反应釜平台（1L 至 20L 放大规模）',
          '卡尔费休水分测定及理化性质检测平台'
        ]
      }
    }
  },
  qualityAssurance: {
    image: { url: '/images/quality-lab.webp', publicId: '' },
    translations: {
      en: {
        title: 'Quality Assurance',
        headline: 'Analytical Testing & Clear Documentation',
        description:
          'Every batch shipped by Chembros Pharma is tested under internal analytical protocols. We confirm chemical identity, purity, and lot traceability.',
        pillars: [
          {
            title: 'In-Process Checks',
            description: 'We monitor reactions by TLC and LC-MS, then verify final purity before packaging.'
          },
          {
            title: 'Analytical Testing',
            description: 'We confirm identity and purity with HPLC, Mass Spectrometry (ESI-MS/HRMS), and 1H/13C NMR.'
          },
          {
            title: 'Batch Documents',
            description: 'Each standard ships with a Certificate of Analysis (CoA), spectral summary, and Safety Data Sheet (SDS).'
          },
          {
            title: 'Traceability & Storage',
            description: 'Every lot has a unique lot number, controlled storage (2–8°C or -20°C), and sealed amber vials.'
          }
        ]
      },
      fr: {
        title: 'Assurance Qualité',
        headline: 'Vérification Analytique Complète et Documentation Rigoureuse',
        description:
          'Chaque lot expédié par Chembros Pharma est évalué selon des protocoles analytiques internes structurés garantissant la confirmation structurale, la pureté chromatographique et la traçabilité.',
        pillars: [
          {
            title: 'Protocoles de Contrôle Qualité',
            description: 'Suivi en cours de réaction par CCM et LC-MS suivi d’une vérification finale de pureté avant conditionnement.'
          },
          {
            title: 'Tests Analytiques Approfondis',
            description: 'Confirmation d’identité et de pureté combinant HPLC, spectrométrie de masse (ESI-MS/HRMS) et RMN 1H/13C.'
          },
          {
            title: 'Documentation Technique',
            description: 'Chaque lot est fourni avec un Certificat d’Analyse (CoA), les spectres clés et une Fiche de Données de Sécurité (FDS).'
          },
          {
            title: 'Traçabilité et Conservation',
            description: 'Numérotation de lot traçable, stockage sous atmosphère contrôlée (2–8°C ou -20°C) et flacons ambrés scellés.'
          }
        ]
      },
      zh: {
        title: '质量保证',
        headline: '全面的分析检测核验与规范文档体系',
        description:
          'Chembros Pharma 出厂的每一份科研样品均经过内部结构化的分析检验流程，确保分子结构确证、色谱纯度透明及完整的批次可追溯性。',
        pillars: [
          {
            title: '质量控制流程',
            description: '反应过程采用 TLC 与 LC-MS 实时监控，分装前完成终产品多维度纯度复核。'
          },
          {
            title: '全面分析检测',
            description: '结合高效液相色谱（HPLC）、高分辨质谱（ESI-MS/HRMS）及 1H/13C 核磁共振确认结构与纯度。'
          },
          {
            title: '完整技术文档',
            description: '每批标准品均配备分析证书（CoA）、关键谱图汇总及化学品安全技术说明书（SDS）。'
          },
          {
            title: '标准品规范与可追溯性',
            description: '严格的批次编号管理、温控干燥储存（2–8°C 或 -20°C）以及避光密封包装，保障样品稳定性。'
          }
        ]
      }
    }
  },
  workingProcess: {
    translations: {
      en: {
        title: 'Our Working Process',
        subtitle: 'A transparent four-stage workflow from initial scientific inquiry to characterized compound delivery.',
        steps: [
          {
            stepNumber: '01',
            title: 'Project Discussion',
            description: 'Review target chemical structure, purity requirements, timeline, and synthetic feasibility under confidentiality.'
          },
          {
            stepNumber: '02',
            title: 'Research and Development',
            description: 'Execute route scouting, multi-step organic synthesis, and purification with scheduled scientific updates.'
          },
          {
            stepNumber: '03',
            title: 'Quality Assessment',
            description: 'Perform comprehensive HPLC, MS, and NMR verification alongside Certificate of Analysis compilation.'
          },
          {
            stepNumber: '04',
            title: 'Final Delivery',
            description: 'Secure temperature-appropriate packaging, cold-chain dispatch where required, and full electronic data transfer.'
          }
        ]
      },
      fr: {
        title: 'Notre Processus de Travail',
        subtitle: 'Un déroulement transparent en quatre étapes, de l’étude initiale à la livraison du composé caractérisé.',
        steps: [
          {
            stepNumber: '01',
            title: 'Discussion du Projet',
            description: 'Analyse de la structure cible, des spécifications de pureté, des délais et de la faisabilité en toute confidentialité.'
          },
          {
            stepNumber: '02',
            title: 'Recherche et Développement',
            description: 'Mise en œuvre des voies de synthèse, réaction multi-étapes et purification avec suivi scientifique régulier.'
          },
          {
            stepNumber: '03',
            title: 'Évaluation Qualité',
            description: 'Contrôle analytique complet par HPLC, MS et RMN accompagné de la rédaction du Certificat d’Analyse.'
          },
          {
            stepNumber: '04',
            title: 'Livraison Finale',
            description: 'Conditionnement sécurisé adapté à la stabilité thermique et expédition avec l’ensemble du dossier analytique.'
          }
        ]
      },
      zh: {
        title: '工作流程',
        subtitle: '从项目技术评估到全套表征样品交付的透明四步协作机制。',
        steps: [
          {
            stepNumber: '01',
            title: '项目沟通评估',
            description: '在保密协议框架下确认目标分子结构、纯度指标、交期及合成路线可行性。'
          },
          {
            stepNumber: '02',
            title: '研发与合成实施',
            description: '开展路线探索、多步有机合成及制备纯化，并按约定周期同步科研进展。'
          },
          {
            stepNumber: '03',
            title: '质量检测评估',
            description: '完成 HPLC、质谱与核磁共振全套分析验证，编制分析证书（CoA）。'
          },
          {
            stepNumber: '04',
            title: '最终交付',
            description: '根据样品稳定性采用温控密封包装发货，并同步移交完整电子版谱图与技术文档。'
          }
        ]
      }
    }
  },
  cta: {
    translations: {
      en: {
        headline: 'Have a Complex Synthesis Requirement?',
        description: 'Connect with our scientific team to discuss your next research project.',
        buttonLabel: 'Request a Quote'
      },
      fr: {
        headline: 'Vous Avez un Besoin Complexe de Synthèse ?',
        description: 'Contactez notre équipe scientifique pour discuter de votre prochain projet de recherche.',
        buttonLabel: 'Demander un Devis'
      },
      zh: {
        headline: '有复杂的化学合成需求吗？',
        description: '联系我们的科研团队，共同探讨您的下一项药物研发或定制合成项目。',
        buttonLabel: '申请报价'
      }
    }
  },
  footer: {
    translations: {
      en: {
        description:
          'Chembros Pharma delivers custom chemical synthesis, impurity reference standards, and analytical chemistry support for global pharmaceutical and biotechnology research.',
        copyright: '© 2026 Chembros Pharma. All rights reserved. For research and laboratory use only.'
      },
      fr: {
        description:
          'Chembros Pharma fournit des services de synthèse chimique sur mesure, des étalons d’impuretés et un support analytique pour la recherche pharmaceutique et biotechnologique.',
        copyright: '© 2026 Chembros Pharma. Tous droits réservés. Réservé exclusivement à la recherche en laboratoire.'
      },
      zh: {
        description:
          'Chembros Pharma 为全球制药及生物技术研发机构提供精密定制合成、杂质对照品及分析化学技术支持。',
        copyright: '© 2026 Chembros Pharma 版权所有。仅供科研及实验室分析用途。'
      }
    }
  },
  legal: LEGAL_FALLBACKS
};
