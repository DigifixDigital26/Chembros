import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Lock } from 'lucide-react';
import api, { PUBLIC_SITE_URL } from '../../services/api.js';
import BrandLogo from '../../components/common/BrandLogo.jsx';
import SeoHead from '../../components/common/SeoHead.jsx';

const validateStrongPassword = (value) => {
  if (value.length < 10 || value.length > 72) {
    return 'Password must be between 10 and 72 characters long.';
  }
  if (!/[A-Z]/.test(value)) return 'Password must contain at least one uppercase letter.';
  if (!/[a-z]/.test(value)) return 'Password must contain at least one lowercase letter.';
  if (!/[0-9]/.test(value)) return 'Password must contain at least one digit.';
  if (!/[^A-Za-z0-9]/.test(value)) return 'Password must contain at least one special character.';
  return '';
};

const AdminResetPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!token) {
      setError('Missing password reset token. Please request a new reset link.');
      return;
    }

    const strengthError = validateStrongPassword(newPassword);
    if (strengthError) {
      setError(strengthError);
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        token,
        newPassword,
        confirmPassword
      });
      setSuccessMsg(
        data.message || 'Password has been reset successfully. Please sign in with your new password.'
      );
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to reset password. The link may have expired or already been used.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F7F9] px-4 py-10">
      <SeoHead title="Reset Password" noindex />
      <div className="w-full max-w-md rounded border border-[#E3E8ED] bg-white p-5 shadow-subtle sm:p-8">
        <div className="mb-6 flex justify-center">
          <BrandLogo companyName="Chembros Pharma" subtitle="Administration Portal" variant="dark" />
        </div>

        <h1 className="text-center text-xl font-bold text-[#183153]">Reset Password</h1>
        <p className="mt-1 text-center text-xs text-[#687583]">
          Create a strong new password for your Chembros Pharma administrator account.
        </p>

        {!token && !successMsg ? (
          <div className="mt-6 space-y-4">
            <div className="rounded border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
              Invalid or missing password reset token. Please request a new password reset link.
            </div>
            <Link to="/forgot-password" className="btn-navy w-full justify-center py-2.5">
              Request New Reset Link
            </Link>
          </div>
        ) : successMsg ? (
          <div className="mt-6 space-y-4 text-center">
            <div className="flex justify-center text-emerald-700">
              <CheckCircle2 className="h-10 w-10" />
            </div>
            <div className="rounded border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
              {successMsg}
            </div>
            <Link to="/login" className="btn-navy w-full justify-center py-2.5">
              Sign In with New Password
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="rounded border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="new-password" className="mb-1 block text-xs font-semibold text-[#183153]">
                New Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#687583]" />
                <input
                  id="new-password"
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 10 characters"
                  className="input-corporate pl-9 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#687583] hover:text-[#183153]"
                >
                  {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-1 text-[11px] text-[#687583]">
                Must be 10–72 characters with uppercase, lowercase, number, and special character.
              </p>
            </div>

            <div>
              <label htmlFor="confirm-password" className="mb-1 block text-xs font-semibold text-[#183153]">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#687583]" />
                <input
                  id="confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  className="input-corporate pl-9 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#687583] hover:text-[#183153]"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-navy w-full justify-center py-2.5">
              {submitting ? 'Updating password...' : 'Reset Password'}
            </button>
          </form>
        )}

        <div className="mt-6 flex items-center justify-between border-t border-[#E3E8ED] pt-4">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#183153] hover:text-[#D7262E]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Sign In</span>
          </Link>
          <a href={PUBLIC_SITE_URL} className="text-xs font-medium text-[#687583] hover:text-[#183153]">
            Public Website
          </a>
        </div>
      </div>
    </div>
  );
};

export default AdminResetPasswordPage;
