import { getSupabase } from '../config/db.js';
import { mapSupabaseError } from '../utils/validators.js';

import AppError from '../utils/AppError.js';

const OTP_TABLE = 'admin_otps';
const RESET_TABLE = 'admin_password_resets';

/**
 * Repository for admin OTP verification and password reset records in Supabase.
 * Only hashed tokens/OTPs are persisted; plaintext secrets are never stored.
 */
const authSecurityRepository = {
  // --------------------------------------------------------------------------
  // OTP Records
  // --------------------------------------------------------------------------
  async createOtp({ adminId, otpHash, expiresAt }) {
    const { data, error } = await getSupabase()
      .from(OTP_TABLE)
      .insert({
        admin_id: adminId,
        otp_hash: otpHash,
        expires_at: expiresAt,
        attempts: 0,
        used_at: null
      })
      .select('id, admin_id, otp_hash, expires_at, attempts, used_at, created_at')
      .single();

    if (error) throw mapSupabaseError(error, 'Failed to create OTP verification record.');
    return data;
  },

  async findLatestActiveOtp(adminId) {
    const nowIso = new Date().toISOString();
    const { data, error } = await getSupabase()
      .from(OTP_TABLE)
      .select('id, admin_id, otp_hash, expires_at, attempts, used_at, created_at')
      .eq('admin_id', adminId)
      .is('used_at', null)
      .gt('expires_at', nowIso)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw mapSupabaseError(error, 'Failed to query OTP verification record.');
    return data;
  },

  async findLatestOtpForCooldown(adminId) {
    const { data, error } = await getSupabase()
      .from(OTP_TABLE)
      .select('id, admin_id, created_at, expires_at, used_at')
      .eq('admin_id', adminId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw mapSupabaseError(error, 'Failed to check OTP cooldown.');
    return data;
  },

  async invalidateActiveOtpsForAdmin(adminId) {
    const nowIso = new Date().toISOString();
    const { error } = await getSupabase()
      .from(OTP_TABLE)
      .update({ used_at: nowIso })
      .eq('admin_id', adminId)
      .is('used_at', null);

    if (error) throw mapSupabaseError(error, 'Failed to invalidate previous OTP records.');
  },

  async incrementOtpAttempts(otpId, nextAttempts, { invalidate = false } = {}) {
    const updates = { attempts: nextAttempts };
    if (invalidate) {
      updates.used_at = new Date().toISOString();
    }
    const { data, error } = await getSupabase()
      .from(OTP_TABLE)
      .update(updates)
      .eq('id', otpId)
      .eq('attempts', nextAttempts - 1)
      .is('used_at', null)
      .select('id, attempts, used_at')
      .maybeSingle();

    if (error) throw mapSupabaseError(error, 'Failed to update OTP attempt count.');
    return data;
  },

  async markOtpUsed(otpId) {
    const { data, error } = await getSupabase()
      .from(OTP_TABLE)
      .update({ used_at: new Date().toISOString() })
      .eq('id', otpId)
      .is('used_at', null)
      .gt('expires_at', new Date().toISOString())
      .select('id').maybeSingle();

    if (error) throw mapSupabaseError(error, 'Failed to mark OTP as used.');
    if (!data) throw new AppError('Expired or already used. Please request a new verification.', 400);
  },

  async cleanupExpiredOtps() {
    const cutoffIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { error } = await getSupabase()
      .from(OTP_TABLE)
      .delete()
      .lt('expires_at', cutoffIso);

    if (error) throw mapSupabaseError(error, 'Failed to clean up expired OTP records.');
  },

  // --------------------------------------------------------------------------
  // Password Reset Records
  // --------------------------------------------------------------------------
  async createPasswordReset({ adminId, tokenHash, expiresAt }) {
    const { data, error } = await getSupabase()
      .from(RESET_TABLE)
      .insert({
        admin_id: adminId,
        token_hash: tokenHash,
        expires_at: expiresAt,
        used_at: null
      })
      .select('id, admin_id, token_hash, expires_at, used_at, created_at')
      .single();

    if (error) throw mapSupabaseError(error, 'Failed to create password reset record.');
    return data;
  },

  async findValidPasswordResetByHash(tokenHash) {
    const nowIso = new Date().toISOString();
    const { data, error } = await getSupabase()
      .from(RESET_TABLE)
      .select('id, admin_id, token_hash, expires_at, used_at, created_at')
      .eq('token_hash', tokenHash)
      .is('used_at', null)
      .gt('expires_at', nowIso)
      .maybeSingle();

    if (error) throw mapSupabaseError(error, 'Failed to validate password reset token.');
    return data;
  },

  async invalidateActiveResetsForAdmin(adminId) {
    const nowIso = new Date().toISOString();
    const { error } = await getSupabase()
      .from(RESET_TABLE)
      .update({ used_at: nowIso })
      .eq('admin_id', adminId)
      .is('used_at', null);

    if (error) throw mapSupabaseError(error, 'Failed to invalidate previous password reset tokens.');
  },

  async markPasswordResetUsed(resetId) {
    const { data, error } = await getSupabase()
      .from(RESET_TABLE)
      .update({ used_at: new Date().toISOString() })
      .eq('id', resetId)
      .is('used_at', null)
      .gt('expires_at', new Date().toISOString())
      .select('id').maybeSingle();

    if (error) throw mapSupabaseError(error, 'Failed to mark password reset token as used.');
    if (!data) throw new AppError('Expired or already used. Please request a new verification.', 400);
  },

  async cleanupExpiredResets() {
    const cutoffIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { error } = await getSupabase()
      .from(RESET_TABLE)
      .delete()
      .lt('expires_at', cutoffIso);

    if (error) throw mapSupabaseError(error, 'Failed to clean up expired password reset records.');
  }
};

export default authSecurityRepository;
