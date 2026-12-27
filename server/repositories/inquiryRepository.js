import crypto from 'crypto';
import { getSupabase } from '../config/db.js';
import { mapSupabaseError } from '../utils/validators.js';

const INQUIRY_WITH_PRODUCT = '*, productObj:Product(id, sku, slug, translations, cas_number)';

const sanitizeAttachment = (attachment, { includeStorageKey = false } = {}) => {
  if (!attachment || typeof attachment !== 'object') return {};
  const result = {
    url: attachment.url || '',
    filename: attachment.filename || '',
    mimetype: attachment.mimetype || '',
    size: Number(attachment.size || 0)
  };
  if (includeStorageKey && attachment.storageKey) {
    result.storageKey = attachment.storageKey;
  }
  return result;
};

const normalizeInquiry = (row, { includeStorageKey = false } = {}) => {
  if (!row) return null;
  const prod = row.productObj
    ? {
        id: row.productObj.id,
        _id: row.productObj.id,
        sku: row.productObj.sku,
        slug: row.productObj.slug,
        translations: row.productObj.translations,
        casNumber: row.productObj.cas_number
      }
    : row.product_id || null;

  return {
    id: row.id,
    _id: row.id,
    inquiryNumber: row.inquiry_number,
    type: row.type,
    status: row.status,
    serviceCategory: row.service_category || '',
    fullName: row.full_name,
    companyName: row.company_name || '',
    email: row.email,
    country: row.country || '',
    phone: row.phone || '',
    subject: row.subject || '',
    product: prod,
    productName: row.product_name || '',
    casNumber: row.cas_number || '',
    requiredQuantity: row.required_quantity || '',
    targetPurity: row.target_purity || '',
    projectRequirements: row.project_requirements || '',
    message: row.message || '',
    ndaRequested: Boolean(row.nda_requested),
    privacyConsent: Boolean(row.privacy_consent),
    attachment: sanitizeAttachment(row.attachment, { includeStorageKey }),
    language: row.language || 'en',
    internalNotes: Array.isArray(row.internal_notes) ? row.internal_notes : [],
    assignedTo: row.assigned_to ?? null,
    adminReplies: Array.isArray(row.admin_replies) ? row.admin_replies : [],
    isArchived: Boolean(row.is_archived),
    archivedAt: row.archived_at || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
};

const toDbPayload = (data = {}) => {
  const mapped = {};
  if (data.inquiryNumber !== undefined) mapped.inquiry_number = data.inquiryNumber;
  if (data.type !== undefined) mapped.type = data.type;
  if (data.status !== undefined) mapped.status = data.status;
  if (data.serviceCategory !== undefined) mapped.service_category = data.serviceCategory;
  if (data.fullName !== undefined) mapped.full_name = data.fullName;
  if (data.companyName !== undefined) mapped.company_name = data.companyName;
  if (data.email !== undefined) mapped.email = data.email;
  if (data.country !== undefined) mapped.country = data.country;
  if (data.phone !== undefined) mapped.phone = data.phone;
  if (data.subject !== undefined) mapped.subject = data.subject;
  if (data.product !== undefined) mapped.product_id = data.product;
  if (data.productName !== undefined) mapped.product_name = data.productName;
  if (data.casNumber !== undefined) mapped.cas_number = data.casNumber;
  if (data.requiredQuantity !== undefined) mapped.required_quantity = data.requiredQuantity;
  if (data.targetPurity !== undefined) mapped.target_purity = data.targetPurity;
  if (data.projectRequirements !== undefined) mapped.project_requirements = data.projectRequirements;
  if (data.message !== undefined) mapped.message = data.message;
  if (data.ndaRequested !== undefined) mapped.nda_requested = Boolean(data.ndaRequested);
  if (data.privacyConsent !== undefined) mapped.privacy_consent = Boolean(data.privacyConsent);
  if (data.attachment !== undefined) mapped.attachment = data.attachment;
  if (data.language !== undefined) mapped.language = data.language;
  if (data.internalNotes !== undefined) mapped.internal_notes = data.internalNotes;
  if (data.assignedTo !== undefined) mapped.assigned_to = data.assignedTo;
  if (data.adminReplies !== undefined) mapped.admin_replies = data.adminReplies;
  if (data.isArchived !== undefined) mapped.is_archived = Boolean(data.isArchived);
  if (data.archivedAt !== undefined) mapped.archived_at = data.archivedAt;
  return mapped;
};

const generateInquiryNumber = () => {
  const year = new Date().getFullYear();
  const token = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `INQ-${year}-${token}`;
};

const inquiryRepository = {
  async countAll() {
    const { count, error } = await getSupabase()
      .from('enquiries')
      .select('id', { count: 'exact', head: true });

    if (error) throw mapSupabaseError(error, 'Failed to count inquiries.');
    return count || 0;
  },

  async findRecent(limit = 5) {
    const { data, error } = await getSupabase()
      .from('enquiries')
      .select(INQUIRY_WITH_PRODUCT)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw mapSupabaseError(error, 'Failed to load recent inquiries.');
    return (data || []).map((r) => normalizeInquiry(r));
  },

  async findAdmin({ page = 1, limit = 20, type, status, search, archived = 'false' } = {}) {
    let query = getSupabase()
      .from('enquiries')
      .select(INQUIRY_WITH_PRODUCT, { count: 'exact' });

    if (archived === 'true') {
      query = query.eq('is_archived', true);
    } else if (archived !== 'all') {
      query = query.or('is_archived.is.null,is_archived.eq.false');
    }

    if (type) query = query.eq('type', type);
    if (status) query = query.eq('status', status);
    if (search) {
      const pattern = `%${search}%`;
      query = query.or(
        [
          `inquiry_number.ilike.${pattern}`,
          `full_name.ilike.${pattern}`,
          `company_name.ilike.${pattern}`,
          `email.ilike.${pattern}`,
          `country.ilike.${pattern}`,
          `service_category.ilike.${pattern}`,
          `cas_number.ilike.${pattern}`,
          `product_name.ilike.${pattern}`,
          `subject.ilike.${pattern}`
        ].join(',')
      );
    }

    const from = (page - 1) * limit;
    const to = from + limit - 1;
    const { data, count, error } = await query
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) throw mapSupabaseError(error, 'Failed to load inquiries.');
    return {
      inquiries: (data || []).map((r) => normalizeInquiry(r)),
      total: count || 0
    };
  },

  async findAllForExport({ type, status, search, archived = 'false' } = {}) {
    let query = getSupabase()
      .from('enquiries')
      .select(INQUIRY_WITH_PRODUCT);

    if (archived === 'true') {
      query = query.eq('is_archived', true);
    } else if (archived !== 'all') {
      query = query.or('is_archived.is.null,is_archived.eq.false');
    }

    if (type) query = query.eq('type', type);
    if (status) query = query.eq('status', status);
    if (search) {
      const pattern = `%${search}%`;
      query = query.or(
        [
          `inquiry_number.ilike.${pattern}`,
          `full_name.ilike.${pattern}`,
          `company_name.ilike.${pattern}`,
          `email.ilike.${pattern}`,
          `country.ilike.${pattern}`,
          `service_category.ilike.${pattern}`,
          `cas_number.ilike.${pattern}`,
          `product_name.ilike.${pattern}`,
          `subject.ilike.${pattern}`
        ].join(',')
      );
    }

    const { data, error } = await query.order('created_at', { ascending: false }).limit(2000);
    if (error) throw mapSupabaseError(error, 'Failed to export inquiries.');
    return (data || []).map((r) => normalizeInquiry(r));
  },

  async findById(id, { includeStorageKey = false } = {}) {
    if (id === undefined || id === null || id === '') return null;
    const { data, error } = await getSupabase()
      .from('enquiries')
      .select(INQUIRY_WITH_PRODUCT)
      .eq('id', id)
      .maybeSingle();

    if (error) throw mapSupabaseError(error, 'Failed to load inquiry.');
    return normalizeInquiry(data, { includeStorageKey });
  },

  async create(payload) {
    const inquiryNumber = payload.inquiryNumber || generateInquiryNumber();
    const { data, error } = await getSupabase()
      .from('enquiries')
      .insert(toDbPayload({ ...payload, inquiryNumber }))
      .select('*')
      .single();

    if (error) throw mapSupabaseError(error, 'Failed to submit inquiry.');
    return normalizeInquiry(data, { includeStorageKey: true });
  },

  async updateById(id, updates) {
    const { data, error } = await getSupabase()
      .from('enquiries')
      .update(toDbPayload(updates))
      .eq('id', id)
      .select(INQUIRY_WITH_PRODUCT)
      .maybeSingle();

    if (error) throw mapSupabaseError(error, 'Failed to update inquiry.');
    return normalizeInquiry(data);
  },

  async deleteById(id) {
    const { error } = await getSupabase()
      .from('enquiries')
      .delete()
      .eq('id', id);

    if (error) throw mapSupabaseError(error, 'Failed to delete inquiry.');
  }
};

export default inquiryRepository;
