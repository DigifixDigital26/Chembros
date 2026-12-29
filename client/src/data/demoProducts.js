// Exactly 4 demo products: one product per category.
// Images must be available inside public/images/

export const DEMO_PRODUCTS = [
  {
    _id: "chembros-product-0001",
    isDemo: true,
    sku: "CB-DEMO-0001",
    slug: "rivaroxaban",

    category: {
      _id: "demo-cat-drug-related-research-compounds",
      slug: "drug-related-research-compounds",
      translations: {
        en: { name: "Drug-related Research Compounds" },
        fr: { name: "Composés de recherche liés aux médicaments" },
        zh: { name: "药物相关研究化合物" },
      },
    },

    translations: {
      en: {
        name: "Rivaroxaban",
        shortDescription: "Direct factor Xa inhibitor (anticoagulant)",
        description: "Direct factor Xa inhibitor (anticoagulant)",
        specifications: [],
      },
      fr: {
        name: "Rivaroxaban",
        shortDescription: "Inhibiteur direct du facteur Xa (anticoagulant)",
        description: "Inhibiteur direct du facteur Xa (anticoagulant)",
        specifications: [],
      },
      zh: {
        name: "利伐沙班",
        shortDescription: "直接 Xa 因子抑制剂（抗凝剂）",
        description: "直接 Xa 因子抑制剂（抗凝剂）",
        specifications: [],
      },
    },

    casNumber: "366789-02-8",
    pubchemCid: 9875401,
    smiles:
      "C1COCC(=O)N1C2=CC=C(C=C2)N3C[C@@H](OC3=O)CNC(=O)C4=CC=C(S4)Cl",
    molecularFormula: "C19H18ClN3O5S",
    molecularWeight: "435.89 g/mol",

    whatWeOffer:
      "Reference sample · process & degradation impurities · intermediates",

    packSizes: [],

    images: [
      {
        url: "/images/demo 1.webp",
        alt: "Rivaroxaban",
      },
    ],

    price: null,
    currency: "USD",
    showPrice: false,
    stockStatus: "in_stock",
    isFeatured: true,
  },

  {
    _id: "chembros-product-0006",
    isDemo: true,
    sku: "CB-DEMO-0006",
    slug: "ir-780-iodide",

    category: {
      _id: "demo-cat-nir-cyanine-dyes",
      slug: "nir-cyanine-dyes",
      translations: {
        en: { name: "NIR & Cyanine Dyes" },
        fr: { name: "Colorants NIR et cyanines" },
        zh: { name: "近红外与花菁染料" },
      },
    },

    translations: {
      en: {
        name: "IR-780 iodide",
        shortDescription: "Heptamethine cyanine, abs. ≈ 780 nm",
        description: "Heptamethine cyanine, abs. ≈ 780 nm",
        specifications: [],
      },
      fr: {
        name: "IR-780 iodure",
        shortDescription: "Cyanine heptaméthine, absorption ≈ 780 nm",
        description: "Cyanine heptaméthine, absorption ≈ 780 nm",
        specifications: [],
      },
      zh: {
        name: "IR-780 碘化物",
        shortDescription: "七甲川花菁染料，吸收波长约 780 nm",
        description: "七甲川花菁染料，吸收波长约 780 nm",
        specifications: [],
      },
    },

    casNumber: "207399-07-3",
    pubchemCid: 43833460,
    smiles:
      "CCCN\\1C2=CC=CC=C2C(/C1=C\\C=C\\3/CCCC(=C3Cl)/C=C/C4=[N+](C5=CC=CC=C5C4(C)C)CCC)(C)C.[I-]",
    molecularFormula: "C36H44ClIN2",
    molecularWeight: "667.12 g/mol",

    whatWeOffer:
      "Dye · functionalised & conjugation-ready derivatives",

    packSizes: [],

    images: [
      {
        url: "/images/demo 2.webp",
        alt: "IR-780 iodide",
      },
    ],

    price: null,
    currency: "USD",
    showPrice: false,
    stockStatus: "in_stock",
    isFeatured: true,
  },

  {
    _id: "chembros-product-0010",
    isDemo: true,
    sku: "CB-DEMO-0010",
    slug: "fluorescein",

    category: {
      _id: "demo-cat-fluorescein-rhodamine-dyes",
      slug: "fluorescein-rhodamine-dyes",
      translations: {
        en: { name: "Fluorescein & Rhodamine Dyes" },
        fr: { name: "Colorants fluorescéine et rhodamine" },
        zh: { name: "荧光素与罗丹明染料" },
      },
    },

    translations: {
      en: {
        name: "Fluorescein",
        shortDescription:
          "Xanthene dye, abs./em. ≈ 490 / 515 nm (basic pH)",
        description:
          "Xanthene dye, abs./em. ≈ 490 / 515 nm (basic pH)",
        specifications: [],
      },
      fr: {
        name: "Fluorescéine",
        shortDescription:
          "Colorant xanthène, absorption/émission ≈ 490 / 515 nm (pH basique)",
        description:
          "Colorant xanthène, absorption/émission ≈ 490 / 515 nm (pH basique)",
        specifications: [],
      },
      zh: {
        name: "荧光素",
        shortDescription: "氧杂蒽染料，吸收/发射波长约 490 / 515 nm（碱性 pH）",
        description: "氧杂蒽染料，吸收/发射波长约 490 / 515 nm（碱性 pH）",
        specifications: [],
      },
    },

    casNumber: "2321-07-5",
    pubchemCid: 16850,
    smiles:
      "C1=CC=C2C(=C1)C(=O)OC23C4=C(C=C(C=C4)O)OC5=C3C=CC(=C5)O",
    molecularFormula: "C20H12O5",
    molecularWeight: "332.31 g/mol",

    whatWeOffer:
      "Dye · FITC, carboxyfluorescein & other reactive forms",

    packSizes: [],

    images: [
      {
        url: "/images/demo 3.webp",
        alt: "Fluorescein",
      },
    ],

    price: null,
    currency: "USD",
    showPrice: false,
    stockStatus: "in_stock",
    isFeatured: true,
  },

  
];