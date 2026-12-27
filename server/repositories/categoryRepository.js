import { getSupabase } from '../config/db.js';
import { mapSupabaseError } from '../utils/validators.js';

export const normalizeCategory = (row) => {
  if (!row) return null;
  return {
    id: row.id,
    _id: row.id,
    slug: row.slug,
    translations: row.translations || {
      en: { name: '', description: '' },
      fr: { name: '', description: '' },
      zh: { name: '', description: '' }
    },
    image: row.image || { url: '' },
    displayOrder: Number(row.display_order ?? 0),
    isActive: row.is_active !== false,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
};

const toDbPayload = (data = {}) => {
  const mapped = {};
  if (data.slug !== undefined) mapped.slug = data.slug;
  if (data.translations !== undefined) mapped.translations = data.translations;
  if (data.image !== undefined) mapped.image = data.image;
  if (data.displayOrder !== undefined) mapped.display_order = Number(data.displayOrder) || 0;
  if (data.isActive !== undefined) mapped.is_active = Boolean(data.isActive);
  return mapped;
};

const categoryRepository = {
  async findAll({ activeOnly = false } = {}) {
    let query = getSupabase()
      .from('Category')
      .select('*')
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: true });

    if (activeOnly) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;
    if (error) throw mapSupabaseError(error, 'Failed to load categories.');
    return (data || []).map(normalizeCategory);
  },

  async findById(id) {
    if (id === undefined || id === null || id === '') return null;
    const { data, error } = await getSupabase()
      .from('Category')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw mapSupabaseError(error, 'Failed to load category.');
    return normalizeCategory(data);
  },

  async findBySlug(slug, { activeOnly = false } = {}) {
    const normalized = String(slug || '').toLowerCase().trim();
    if (!normalized) return null;

    let query = getSupabase()
      .from('Category')
      .select('*')
      .eq('slug', normalized);

    if (activeOnly) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query.maybeSingle();
    if (error) throw mapSupabaseError(error, 'Failed to load category.');
    return normalizeCategory(data);
  },

  async findIdsByNameSearch(searchTerm, { activeOnly = false } = {}) {
    if (!searchTerm) return [];
    const pattern = `%${searchTerm}%`;
    let query = getSupabase()
      .from('Category')
      .select('id')
      .or(
        `translations->en->>name.ilike.${pattern},translations->fr->>name.ilike.${pattern},translations->zh->>name.ilike.${pattern}`
      );

    if (activeOnly) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;
    if (error) throw mapSupabaseError(error, 'Failed to search categories.');
    return (data || []).map((row) => row.id);
  },

  async create(payload) {
    const { data, error } = await getSupabase()
      .from('Category')
      .insert(toDbPayload(payload))
      .select('*')
      .single();

    if (error) throw mapSupabaseError(error, 'Failed to create category.');
    return normalizeCategory(data);
  },

  async updateById(id, updates) {
    const { data, error } = await getSupabase()
      .from('Category')
      .update(toDbPayload(updates))
      .eq('id', id)
      .select('*')
      .maybeSingle();

    if (error) throw mapSupabaseError(error, 'Failed to update category.');
    return normalizeCategory(data);
  },

  async deleteById(id) {
    const { error } = await getSupabase()
      .from('Category')
      .delete()
      .eq('id', id);

    if (error) throw mapSupabaseError(error, 'Failed to delete category.');
  }
};

export default categoryRepository;
