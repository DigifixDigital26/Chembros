import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import PDFDocument from 'pdfkit';
import SVGtoPDF from 'svg-to-pdfkit';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_LOGO_SVG_PATH = path.resolve(__dirname, '..', 'assets', 'chembros-logo.svg');
const CLIENT_LOGO_SVG_PATH = path.resolve(__dirname, '..', '..', 'client', 'public', 'images', 'chembros-logo.svg');

const COLORS = {
  primary: '#183153',
  dark: '#1F2430',
  accent: '#D7262E',
  teal: '#4D8985',
  muted: '#5B6270',
  border: '#E2E5EB',
  lightBg: '#F4F5F7',
  white: '#FFFFFF'
};

const LABELS = {
  en: {
    datasheet: 'PRODUCT TECHNICAL DATASHEET',
    sku: 'SKU',
    category: 'Category',
    availability: 'Availability',
    inStock: 'In Stock',
    madeToOrder: 'Made to Order',
    casNumber: 'CAS Number',
    molecularFormula: 'Molecular Formula',
    molecularWeight: 'Molecular Weight',
    pubchemCid: 'PubChem CID',
    smiles: 'SMILES',
    purity: 'Purity',
    appearance: 'Appearance',
    storageCondition: 'Storage Conditions',
    leadTime: 'Lead Time',
    packSizes: 'Pack Sizes',
    referencePrice: 'Reference Price',
    chemicalProperties: 'Chemical & Physical Identifiers',
    description: 'Product Description',
    whatWeOffer: 'What We Offer',
    specifications: 'Scientific Specifications',
    parameter: 'Parameter',
    value: 'Specification',
    documents: 'Available Scientific Documentation',
    docAvailable: 'Available',
    contactTitle: 'Company & Enquiry Contact',
    pageOf: 'Page {page} of {total}',
    researchNotice: 'For laboratory research and analytical development use only.'
  },
  fr: {
    datasheet: 'FICHE TECHNIQUE PRODUIT',
    sku: 'SKU',
    category: 'Catégorie',
    availability: 'Disponibilité',
    inStock: 'En stock',
    madeToOrder: 'Synthèse à la demande',
    casNumber: 'Numéro CAS',
    molecularFormula: 'Formule moléculaire',
    molecularWeight: 'Masse molaire',
    pubchemCid: 'PubChem CID',
    smiles: 'SMILES',
    purity: 'Pureté',
    appearance: 'Apparence',
    storageCondition: 'Conditions de stockage',
    leadTime: 'Délai de livraison',
    packSizes: 'Conditionnements',
    referencePrice: 'Prix indicatif',
    chemicalProperties: 'Identifiants chimiques et physiques',
    description: 'Description du produit',
    whatWeOffer: 'Notre offre',
    specifications: 'Spécifications scientifiques',
    parameter: 'Paramètre',
    value: 'Spécification',
    documents: 'Documentation scientifique disponible',
    docAvailable: 'Disponible',
    contactTitle: 'Coordonnées et demandes',
    pageOf: 'Page {page} sur {total}',
    researchNotice: 'Destiné exclusivement à la recherche en laboratoire et au développement analytique.'
  },
  zh: {
    datasheet: '产品技术数据表',
    sku: 'SKU',
    category: '产品类别',
    availability: '供货状态',
    inStock: '现货供应',
    madeToOrder: '按需定制',
    casNumber: 'CAS 编号',
    molecularFormula: '分子式',
    molecularWeight: '分子量',
    pubchemCid: 'PubChem CID',
    smiles: 'SMILES',
    purity: '纯度',
    appearance: '外观性状',
    storageCondition: '储存条件',
    leadTime: '货期',
    packSizes: '包装规格',
    referencePrice: '参考价格',
    chemicalProperties: '化学与理化参数',
    description: '产品描述',
    whatWeOffer: '服务与供货说明',
    specifications: '科学规格参数',
    parameter: '检测项目',
    value: '规格指标',
    documents: '随附科学文档',
    docAvailable: '可提供',
    contactTitle: '公司联系方式',
    pageOf: '第 {page} 页 / 共 {total} 页',
    researchNotice: '仅限实验室研发与分析检测使用。'
  }
};

const cleanText = (val) => {
  if (val === undefined || val === null) return '';
  const str = String(val).trim();
  if (!str || str === 'undefined' || str === 'null') return '';
  return str;
};

const loadLogoSvg = () => {
  try {
    const logoPath = fs.existsSync(SERVER_LOGO_SVG_PATH) ? SERVER_LOGO_SVG_PATH : CLIENT_LOGO_SVG_PATH;
    if (!fs.existsSync(logoPath)) return null;
    let svg = fs.readFileSync(logoPath, 'utf8');
    // Inline class styles for svg-to-pdfkit compatibility
    svg = svg
      .replace(/class="cls-1"/g, 'fill="#ffffff"')
      .replace(/class="cls-2"/g, 'fill="#000000" stroke="#000000" stroke-width="15.416" stroke-linejoin="round"')
      .replace(/class="cls-3"/g, 'fill="none" stroke="#1F2430" stroke-width="7.916" stroke-linejoin="round"')
      .replace(/class="cls-4"/g, 'fill="#C8102E" stroke="#C8102E" stroke-width="5.833" stroke-linejoin="round"')
      .replace(/class="cls-5"/g, 'fill="#1F2430"')
      .replace(/class="cls-6"/g, 'fill="#C8102E"');
    return svg;
  } catch {
    return null;
  }
};

export const generateProductPdfBuffer = async (product, { lang = 'en' } = {}) => {
  const safeLang = ['en', 'fr', 'zh'].includes(lang) ? lang : 'en';
  const L = LABELS[safeLang] || LABELS.en;

  const trans = product.translations?.[safeLang] || product.translations?.en || {};
  const enTrans = product.translations?.en || {};
  const productName = cleanText(trans.name) || cleanText(enTrans.name) || cleanText(product.sku);
  const shortDescription = cleanText(trans.shortDescription) || cleanText(enTrans.shortDescription);
  const description = cleanText(trans.description) || cleanText(enTrans.description);
  const categoryName =
    cleanText(product.category?.translations?.[safeLang]?.name) ||
    cleanText(product.category?.translations?.en?.name);

  const specsRaw =
    Array.isArray(trans.specifications) && trans.specifications.length > 0
      ? trans.specifications
      : Array.isArray(enTrans.specifications)
      ? enTrans.specifications
      : [];
  const specifications = specsRaw.filter((s) => cleanText(s?.label) && cleanText(s?.value));

  const availabilityLabel =
    product.availabilityStatus === 'in_stock' || (!product.availabilityStatus && product.stockStatus === 'in_stock')
      ? L.inStock
      : L.madeToOrder;

  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: 45, bottom: 58, left: 45, right: 45 },
    bufferPages: true,
    info: {
      Title: `${productName}${product.sku ? ` (${product.sku})` : ''} - Chembros Pharma`,
      Author: 'Chembros Pharma',
      Subject: L.datasheet
    }
  });

  const chunks = [];
  doc.on('data', (chunk) => chunks.push(chunk));

  const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const bottomLimit = doc.page.height - doc.page.margins.bottom - 10;

  const ensureSpace = (neededHeight = 60) => {
    if (doc.y + neededHeight > bottomLimit) {
      doc.addPage();
      drawPageHeader(false);
    }
  };

  const logoSvg = loadLogoSvg();

  const drawPageHeader = (isFirstPage = true) => {
    const startY = 32;
    if (logoSvg) {
      try {
        SVGtoPDF(doc, logoSvg, 45, startY, { width: 165, height: 25, preserveAspectRatio: 'xMinYMid meet' });
      } catch {
        doc.font('Helvetica-Bold').fontSize(14).fillColor(COLORS.dark).text('Chembros Pharma', 45, startY + 4);
      }
    } else {
      doc.font('Helvetica-Bold').fontSize(14).fillColor(COLORS.dark).text('Chembros Pharma', 45, startY + 4);
    }

    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor(COLORS.accent)
      .text(L.datasheet, 45, startY + 7, { width: pageWidth, align: 'right' });

    doc
      .moveTo(45, startY + 32)
      .lineTo(45 + pageWidth, startY + 32)
      .strokeColor(COLORS.border)
      .lineWidth(1)
      .stroke();

    doc.y = isFirstPage ? startY + 44 : startY + 42;
  };

  const drawSectionHeading = (title) => {
    ensureSpace(44);
    const y = doc.y;
    doc.rect(45, y + 2, 3, 13).fill(COLORS.accent);
    doc
      .font('Helvetica-Bold')
      .fontSize(10.5)
      .fillColor(COLORS.primary)
      .text(title.toUpperCase(), 54, y + 2, { width: pageWidth - 10 });
    doc.y = y + 22;
  };

  drawPageHeader(true);

  // Product Title Banner
  const skuText = cleanText(product.sku);
  if (skuText || categoryName) {
    const metaLine = [skuText ? `${L.sku}: ${skuText}` : '', categoryName].filter(Boolean).join('  |  ');
    doc.font('Helvetica-Bold').fontSize(8.5).fillColor(COLORS.accent).text(metaLine, 45, doc.y);
    doc.moveDown(0.35);
  }

  doc
    .font('Helvetica-Bold')
    .fontSize(18)
    .fillColor(COLORS.dark)
    .text(productName, 45, doc.y, { width: pageWidth });

  if (shortDescription) {
    doc.moveDown(0.35);
    doc.font('Helvetica').fontSize(10).fillColor(COLORS.muted).text(shortDescription, 45, doc.y, { width: pageWidth });
  }

  doc.moveDown(0.8);

  // Chemical & Physical Identifiers Table
  const identifierRows = [
    [L.sku, skuText],
    [L.casNumber, cleanText(product.casNumber)],
    [L.molecularFormula, cleanText(product.molecularFormula)],
    [L.molecularWeight, cleanText(product.molecularWeight)],
    [L.category, categoryName],
    [L.availability, availabilityLabel],
    [L.purity, cleanText(product.purity)],
    [L.storageCondition, cleanText(product.storageCondition)],
    [L.leadTime, cleanText(product.leadTime)],
    [L.appearance, cleanText(product.appearance)],
    [L.pubchemCid, product.pubchemCid ? String(product.pubchemCid) : ''],
    [
      L.packSizes,
      Array.isArray(product.packSizes) && product.packSizes.length > 0 ? product.packSizes.join(', ') : ''
    ],
    [
      L.referencePrice,
      product.showPrice && product.price !== null && product.price !== undefined
        ? `${cleanText(product.currency) || 'USD'} ${Number(product.price).toLocaleString()}`
        : ''
    ],
    [L.smiles, cleanText(product.smiles)]
  ].filter(([, val]) => Boolean(val));

  if (identifierRows.length > 0) {
    drawSectionHeading(L.chemicalProperties);
    const labelColW = 155;
    const valColW = pageWidth - labelColW;

    for (let i = 0; i < identifierRows.length; i += 1) {
      const [label, value] = identifierRows[i];
      const valHeight = doc.heightOfString(value, { width: valColW - 16, font: 'Helvetica', size: 9.5 });
      const rowHeight = Math.max(22, valHeight + 10);
      ensureSpace(rowHeight + 4);

      const rowY = doc.y;
      if (i % 2 === 0) {
        doc.rect(45, rowY, pageWidth, rowHeight).fill(COLORS.lightBg);
      }
      doc
        .rect(45, rowY, pageWidth, rowHeight)
        .strokeColor(COLORS.border)
        .lineWidth(0.5)
        .stroke();

      doc
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor(COLORS.muted)
        .text(label, 53, rowY + 6, { width: labelColW - 12 });

      doc
        .font('Helvetica')
        .fontSize(9.5)
        .fillColor(COLORS.dark)
        .text(value, 45 + labelColW + 8, rowY + 6, { width: valColW - 16 });

      doc.y = rowY + rowHeight;
    }
    doc.moveDown(0.9);
  }

  // Product Description
  if (description && description !== shortDescription) {
    drawSectionHeading(L.description);
    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor(COLORS.dark)
      .text(description, 45, doc.y, { width: pageWidth, lineGap: 3 });
    doc.moveDown(0.9);
  }

  // What We Offer
  const whatWeOffer = cleanText(product.whatWeOffer);
  if (whatWeOffer) {
    drawSectionHeading(L.whatWeOffer);
    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor(COLORS.dark)
      .text(whatWeOffer, 45, doc.y, { width: pageWidth, lineGap: 3 });
    doc.moveDown(0.9);
  }

  // Scientific Specifications
  if (specifications.length > 0) {
    drawSectionHeading(L.specifications);
    const paramW = 180;
    const specW = pageWidth - paramW;

    ensureSpace(26);
    const headerY = doc.y;
    doc.rect(45, headerY, pageWidth, 22).fill(COLORS.primary);
    doc.font('Helvetica-Bold').fontSize(9).fillColor(COLORS.white).text(L.parameter, 53, headerY + 6, { width: paramW - 12 });
    doc.font('Helvetica-Bold').fontSize(9).fillColor(COLORS.white).text(L.value, 45 + paramW + 8, headerY + 6, { width: specW - 16 });
    doc.y = headerY + 22;

    for (let i = 0; i < specifications.length; i += 1) {
      const spec = specifications[i];
      const lbl = cleanText(spec.label);
      const val = cleanText(spec.value);
      const h = Math.max(22, doc.heightOfString(val, { width: specW - 16, size: 9.5 }) + 10);
      ensureSpace(h + 4);

      const y = doc.y;
      if (i % 2 === 1) {
        doc.rect(45, y, pageWidth, h).fill(COLORS.lightBg);
      }
      doc.rect(45, y, pageWidth, h).strokeColor(COLORS.border).lineWidth(0.5).stroke();
      doc.font('Helvetica-Bold').fontSize(9).fillColor(COLORS.dark).text(lbl, 53, y + 6, { width: paramW - 12 });
      doc.font('Helvetica').fontSize(9.5).fillColor(COLORS.dark).text(val, 45 + paramW + 8, y + 6, { width: specW - 16 });
      doc.y = y + h;
    }
    doc.moveDown(0.9);
  }

  // Approved Scientific Documentation References (no private URLs)
  const docRefs = [
    { label: 'Certificate of Analysis (CoA)', doc: product.coaDocument },
    { label: 'HPLC Report', doc: product.hplcReport },
    { label: 'NMR Report', doc: product.nmrReport },
    { label: 'Technical Data Sheet (TDS)', doc: product.technicalDataSheet },
    { label: 'Safety Data Sheet (SDS)', doc: product.safetyDataSheet }
  ].filter((item) => item.doc && item.doc.url && item.doc.approved !== false);

  if (docRefs.length > 0) {
    drawSectionHeading(L.documents);
    for (const ref of docRefs) {
      ensureSpace(22);
      const fname = cleanText(ref.doc.filename);
      const line = fname ? `${ref.label} — ${fname}` : `${ref.label} (${L.docAvailable})`;
      doc.font('Helvetica').fontSize(9.5).fillColor(COLORS.dark).text(`•  ${line}`, 50, doc.y, { width: pageWidth - 10 });
      doc.moveDown(0.25);
    }
    doc.moveDown(0.6);
  }

  // Contact Information Box
  ensureSpace(75);
  drawSectionHeading(L.contactTitle);
  const boxY = doc.y;
  doc.rect(45, boxY, pageWidth, 56).fill(COLORS.lightBg).strokeColor(COLORS.border).lineWidth(0.75).stroke();
  doc
    .font('Helvetica-Bold')
    .fontSize(9.5)
    .fillColor(COLORS.primary)
    .text('Chembros Pharma', 55, boxY + 9);
  doc
    .font('Helvetica')
    .fontSize(8.5)
    .fillColor(COLORS.dark)
    .text('Plot No. 91/4, Jeevana Nagar, Wazirpur Road, Nehar Par, Old Faridabad, Haryana, India', 55, boxY + 23, {
      width: pageWidth - 20
    })
    .text('Email: chembrospharma@gmail.com   |   Tel: +91 99716 29176', 55, boxY + 37, {
      width: pageWidth - 20
    });

  // Render footers + page numbers on every page
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i += 1) {
    doc.switchToPage(i);
    const footerY = doc.page.height - 40;
    doc
      .moveTo(45, footerY - 6)
      .lineTo(45 + pageWidth, footerY - 6)
      .strokeColor(COLORS.border)
      .lineWidth(0.75)
      .stroke();

    doc
      .font('Helvetica')
      .fontSize(7.5)
      .fillColor(COLORS.muted)
      .text(L.researchNotice, 45, footerY, { width: pageWidth * 0.7, align: 'left' });

    const pageLabel = L.pageOf.replace('{page}', String(i + 1)).replace('{total}', String(range.count));
    doc
      .font('Helvetica-Bold')
      .fontSize(7.5)
      .fillColor(COLORS.primary)
      .text(pageLabel, 45, footerY, { width: pageWidth, align: 'right' });
  }

  return new Promise((resolve, reject) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.end();
  });
};
