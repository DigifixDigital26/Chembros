import bcrypt from 'bcrypt';
import { createAuthClient, getSupabase } from '../config/db.js';
import { mapSupabaseError } from '../utils/validators.js';

const ADMIN_PUBLIC_COLUMNS =
  'id, auth_user_id, name, email, role, is_active, token_version, last_login_at, created_at';
const ADMIN_AUTH_COLUMNS = `${ADMIN_PUBLIC_COLUMNS}, password`;

const normalizeAdmin = (row, { includePassword = false } = {}) => {
  if (!row) return null;
  const normalized = {
    id: row.id,
    _id: row.id,
    authUserId: row.auth_user_id || null,
    name: row.name,
    email: row.email,
    role: row.role,
    isActive: row.is_active !== false,
    tokenVersion: Number(row.token_version ?? 0),
    lastLoginAt: row.last_login_at || null,
    createdAt: row.created_at || null
  };
  if (includePassword) {
    normalized.password = row.password || null;
  }
  return normalized;
};

const toDbUpdates = (updates = {}) => {
  const mapped = {};
  if (updates.name !== undefined) mapped.name = String(updates.name).trim();
  if (updates.email !== undefined) mapped.email = String(updates.email).toLowerCase().trim();
  if (updates.role !== undefined) mapped.role = updates.role;
  if (updates.isActive !== undefined) mapped.is_active = Boolean(updates.isActive);
  if (updates.tokenVersion !== undefined) mapped.token_version = Number(updates.tokenVersion);
  if (updates.lastLoginAt !== undefined) mapped.last_login_at = updates.lastLoginAt;
  if (updates.authUserId !== undefined) mapped.auth_user_id = updates.authUserId;
  if (updates.password !== undefined) mapped.password = updates.password;
  return mapped;
};

const hashAdminPassword = async (plainPassword) => {
  if (typeof plainPassword !== 'string' || plainPassword.length < 10) {
    throw new Error('Password must be at least 10 characters long.');
  }
  if (Buffer.byteLength(plainPassword, 'utf8') > 72) {
    throw new Error('Password must not exceed 72 bytes.');
  }
  return bcrypt.hash(plainPassword, 12);
};

export const verifyAdminPassword = async (candidatePassword, passwordHash) => {
  if (typeof candidatePassword !== 'string' || Buffer.byteLength(candidatePassword) > 72 || !passwordHash) return false;
  return bcrypt.compare(candidatePassword, passwordHash);
};

export const verifyAdminCredentials = async (admin, candidatePassword) => {
  if (!admin || typeof candidatePassword !== 'string' || !candidatePassword) {
    return false;
  }
  if (admin.password) {
    return verifyAdminPassword(candidatePassword, admin.password);
  }
  if (admin.authUserId) {
    const { data, error } = await createAuthClient().auth.signInWithPassword({
      email: admin.email,
      password: candidatePassword
    });
    return !error && data?.user?.id === admin.authUserId;
  }
  return false;
};

const adminRepository = {
  async findByEmail(email, { includePassword = false } = {}) {
    const normalizedEmail = String(email || '').toLowerCase().trim();
    if (!normalizedEmail) return null;

    const { data, error } = await getSupabase()
      .from('profiles')
      .select(includePassword ? ADMIN_AUTH_COLUMNS : ADMIN_PUBLIC_COLUMNS)
      .eq('email', normalizedEmail)
      .maybeSingle();

    if (error) throw mapSupabaseError(error, 'Failed to query administrator.');
    return normalizeAdmin(data, { includePassword });
  },

  async findById(id, { includePassword = false } = {}) {
    if (id === undefined || id === null || id === '') return null;
    const { data, error } = await getSupabase()
      .from('profiles')
      .select(includePassword ? ADMIN_AUTH_COLUMNS : ADMIN_PUBLIC_COLUMNS)
      .eq('id', id)
      .maybeSingle();

    if (error) throw mapSupabaseError(error, 'Failed to load administrator.');
    return normalizeAdmin(data, { includePassword });
  },

  async isEmailTaken(email, excludeId) {
    const normalizedEmail = String(email || '').toLowerCase().trim();
    let query = getSupabase()
      .from('profiles')
      .select('id')
      .eq('email', normalizedEmail);
    if (excludeId !== undefined && excludeId !== null) {
      query = query.neq('id', excludeId);
    }
    const { data, error } = await query.maybeSingle();
    if (error) throw mapSupabaseError(error, 'Failed to verify email uniqueness.');
    return Boolean(data);
  },

  async create({ name, email, password, role = 'admin', isActive = true }) {
    const passwordHash = await hashAdminPassword(password);
    const { data, error } = await getSupabase()
      .from('profiles')
      .insert({
        name: String(name || '').trim(),
        email: String(email || '').toLowerCase().trim(),
        password: passwordHash,
        role,
        is_active: isActive,
        token_version: 0
      })
      .select(ADMIN_PUBLIC_COLUMNS)
      .single();

    if (error) throw mapSupabaseError(error, 'Failed to create administrator.');
    return normalizeAdmin(data);
  },

  async updateById(id, updates) {
    const payload = toDbUpdates(updates);
    if (payload.password !== undefined) {
      payload.password = await hashAdminPassword(payload.password);
    }

    const { data, error } = await getSupabase()
      .from('profiles')
      .update(payload)
      .eq('id', id)
      .select(ADMIN_PUBLIC_COLUMNS)
      .maybeSingle();

    if (error) throw mapSupabaseError(error, 'Failed to update administrator.');
    return normalizeAdmin(data);
  },

  async incrementTokenVersion(id) {
    const current = await this.findById(id);
    if (!current) return null;
    return this.updateById(id, { tokenVersion: current.tokenVersion + 1 });
  },

  async listActiveAdmins() {
    const { data, error } = await getSupabase()
      .from('profiles')
      .select('id, name, email, role, is_active')
      .eq('is_active', true)
      .order('name', { ascending: true });

    if (error) throw mapSupabaseError(error, 'Failed to load admin accounts.');
    return (data || []).map((row) => ({
      id: row.id,
      _id: row.id,
      name: row.name,
      email: row.email,
      role: 'admin'
    }));
  }
};

export default adminRepository;
