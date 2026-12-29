import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail } from 'lucide-react';
import api, { PUBLIC_SITE_URL } from '../../services/api.js';
import BrandLogo from '../../components/common/BrandLogo.jsx';
import SeoHead from '../../components/common/SeoHead.jsx';

const AdminForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Please enter your administrator email address.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: trimmedEmail });
      setSuccessMsg(
        data.message ||
          'If an administrator account with that email exists, a password reset link has been sent.'
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to process password reset request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F7F9] px-4 py-10">
      <SeoHead title="Forgot Password" noindex />
      <div className="w-full max-w-md rounded border border-[#E3E8ED] bg-white p-5 shadow-subtle sm:p-8">
        <div className="mb-6 flex justify-center">
          <BrandLogo companyName="Chembros Pharma" subtitle="Administration Portal" variant="dark" />
        </div>

        <h1 className="text-center text-xl font-bold text-[#183153]">Forgot Password</h1>
        <p className="mt-1 text-center text-xs text-[#687583]">
          Enter your registered administrator email address. A secure password reset link will be sent to the configured administrator email.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="rounded border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
              {successMsg}
            </div>
          )}

          <div>
            <label htmlFor="forgot-email" className="mb-1 block text-xs font-semibold text-[#183153]">
              Administrator Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#687583]" />
              <input
                id="forgot-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@company.com"
                className="input-corporate pl-9"
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-navy w-full justify-center py-2.5">
            {submitting ? 'Sending reset link...' : 'Send Password Reset Link'}
          </button>
        </form>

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

export default AdminForgotPasswordPage;
