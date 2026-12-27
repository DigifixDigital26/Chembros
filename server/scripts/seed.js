import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { validateEnv } from '../config/env.js';
import connectDB from '../config/db.js';
import adminRepository from '../repositories/adminRepository.js';
import categoryRepository from '../repositories/categoryRepository.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const CATEGORIES_SEED = [
  {
    slug: 'drug-related-research-compounds',
    displayOrder: 1,
    translations: {
      en: {
        name: 'Drug-related Research Compounds',
        description: 'Well-characterized pharmaceutical research compounds, API impurities, metabolites, and reference standards.'
      },
      fr: {
        name: 'Composés de Recherche Pharmaceutique',
        description: 'Composés de recherche pharmaceutique caractérisés, impuretés d’API, métabolites et étalons de référence.'
      },
      zh: {
        name: '药物相关研究化合物',
        description: '经过全面表征的药物研究化合物、原料药杂质、代谢产物及对照品。'
      }
    }
  },
  {
    slug: 'nir-cyanine-dyes',
    displayOrder: 2,
    translations: {
      en: {
        name: 'NIR & Cyanine Dyes',
        description: 'Near-infrared fluorophores, polymethine cyanine dyes, and reactive Cy5/Cy7 derivatives for bioimaging.'
      },
      fr: {
        name: 'Colorants NIR et Cyanines',
        description: 'Fluorophores proche infrarouge, colorants cyanines polyméthines et dérivés réactifs Cy5/Cy7 pour la bio-imagerie.'
      },
      zh: {
        name: '近红外与花菁染料',
        description: '用于生物成像与标记研究的近红外荧光团、聚甲川花菁染料及活性 Cy5/Cy7 衍生物。'
      }
    }
  },
  {
    slug: 'fluorescein-rhodamine-dyes',
    displayOrder: 3,
    translations: {
      en: {
        name: 'Fluorescein & Rhodamine Dyes',
        description: 'High-purity xanthene, fluorescein, and rhodamine fluorophores with tailored functional handles.'
      },
      fr: {
        name: 'Colorants Fluorescéine et Rhodamine',
        description: 'Fluorophores xanthènes, fluorescéines et rhodamines de haute pureté dotés de groupements fonctionnels.'
      },
      zh: {
        name: '荧光素与罗丹明染料',
        description: '带有定制活性官能团的高纯度氧杂蒽、荧光素及罗丹明系列荧光染料。'
      }
    }
  },
  {
    slug: 'dye-drug-conjugates',
    displayOrder: 4,
    translations: {
      en: {
        name: 'Dye–Drug Conjugates',
        description: 'Targeted fluorophore–drug conjugates and fluorescently labeled small molecules for theranostic and assay research.'
      },
      fr: {
        name: 'Conjugués Colorant–Médicament',
        description: 'Conjugués fluorophore–médicament ciblés et petites molécules marquées par fluorescence pour la recherche théranostique.'
      },
      zh: {
        name: '染料–药物偶联物',
        description: '用于诊疗一体化与生物活性示踪研究的靶向荧光团–药物偶联物及荧光标记小分子。'
      }
    }
  }
];

const runSeed = async () => {
  validateEnv();

  const adminEmail = String(process.env.SEED_ADMIN_EMAIL || '').toLowerCase().trim();
  const adminPassword = String(process.env.SEED_ADMIN_PASSWORD || '');
  const adminName = String(process.env.SEED_ADMIN_NAME || 'System Administrator').trim();

  if (!adminEmail || !adminPassword) {
    throw new Error('SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be set in environment before seeding.');
  }

  await connectDB();

  let admin = await adminRepository.findByEmail(adminEmail, { includePassword: true });
  if (!admin) {
    admin = await adminRepository.create({
      name: adminName,
      email: adminEmail,
      password: adminPassword,
      role: 'super_admin',
      isActive: true
    });
    console.log(`Seeded admin account: ${admin.email}`);
  } else {
    if (!admin.password) {
      await adminRepository.updateById(admin.id, { password: adminPassword, isActive: true });
      console.log(`Updated password for existing admin account: ${admin.email}`);
    } else {
      console.log(`Admin account already exists: ${admin.email}`);
    }
  }

  for (const catData of CATEGORIES_SEED) {
    const existing = await categoryRepository.findBySlug(catData.slug);
    if (!existing) {
      const cat = await categoryRepository.create(catData);
      console.log(`Seeded category: ${cat.translations.en.name}`);
    }
  }

  console.log('Database seed complete (admin and default categories).');
  process.exit(0);
};

runSeed().catch((err) => {
  console.error('Seed error:', err?.message || err);
  process.exit(1);
});
