import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { validateEnv } from '../config/env.js';
import connectDB, { getSupabase } from '../config/db.js';
import categoryRepository from '../repositories/categoryRepository.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const NEW_CATEGORIES = [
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

const migrate = async () => {
  validateEnv();
  await connectDB();

  const ensuredCategories = {};
  for (const catData of NEW_CATEGORIES) {
    const existing = await categoryRepository.findBySlug(catData.slug);
    const doc = existing
      ? await categoryRepository.updateById(existing.id, {
          translations: catData.translations,
          displayOrder: catData.displayOrder,
          isActive: true
        })
      : await categoryRepository.create({
          slug: catData.slug,
          translations: catData.translations,
          displayOrder: catData.displayOrder,
          isActive: true
        });
    ensuredCategories[catData.slug] = doc;
  }

  const newSlugs = new Set(NEW_CATEGORIES.map((c) => c.slug));
  const allCategories = await categoryRepository.findAll();
  const legacyCategories = allCategories.filter((c) => !newSlugs.has(c.slug));
  const defaultTarget = ensuredCategories['drug-related-research-compounds'];

  let reassignedCount = 0;
  const supabase = getSupabase();
  for (const legacyCat of legacyCategories) {
    const { data: updatedRows, error } = await supabase
      .from('Product')
      .update({ category_id: defaultTarget.id })
      .eq('category_id', legacyCat.id)
      .select('id');
    if (error) throw error;
    reassignedCount += (updatedRows || []).length;
    await categoryRepository.updateById(legacyCat.id, { isActive: false });
  }

  console.log(
    `Category migration complete. Ensured ${NEW_CATEGORIES.length} active categories. ` +
      `Reassigned ${reassignedCount} legacy product(s) to "${defaultTarget.translations.en.name}" and deactivated ${legacyCategories.length} legacy category record(s).`
  );
  process.exit(0);
};

migrate().catch((err) => {
  console.error('Migration error:', err?.message || err);
  process.exit(1);
});
