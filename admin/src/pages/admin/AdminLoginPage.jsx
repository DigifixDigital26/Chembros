import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';

import { useAuth } from '../../context/AuthContext.jsx';
import { PUBLIC_SITE_URL } from '../../services/api.js';
import BrandLogo from '../../components/common/BrandLogo.jsx';
import SeoHead from '../../components/common/SeoHead.jsx';

const OTP_LENGTH = 6;

const AdminLoginPage = () => {
  const { login, verifyOtp, resendOtp } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const otpRefs = useRef([]);

  const [step, setStep] = useState('credentials');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(''));

  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [submitting, setSubmitting] = useState(false);

  const [otpStatus, setOtpStatus] = useState('');

  const rawFrom = location.state?.from?.pathname || '';
  const destination =
    rawFrom && !rawFrom.startsWith('/login') ? rawFrom : '/dashboard';

  const otpValue = otp.join('');

  // Countdown
  useEffect(() => {
    if (cooldown <= 0) return undefined;

    const timer = setTimeout(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearTimeout(timer);
  }, [cooldown]);

  // Focus first OTP input when OTP screen opens
  useEffect(() => {
    if (step === 'otp') {
      const timer = setTimeout(() => {
        otpRefs.current[0]?.focus();
      }, 150);

      return () => clearTimeout(timer);
    }
  }, [step]);

  // Format countdown
  const formatCountdown = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, '0')}:${String(
      remainingSeconds
    ).padStart(2, '0')}`;
  };

  // Login with credentials
  const handleCredentialsSubmit = async (e) => {
    e.preventDefault();

    setError('');
    setSuccessMsg('');

    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);

    try {
      const result = await login(trimmedEmail, password);

      if (result?.requiresOtp) {
        setStep('otp');
        setOtp(Array(OTP_LENGTH).fill(''));

        setCooldown(
          Number(result.resendCooldownSeconds || 60)
        );

        setSuccessMsg(
          result.message ||
            'A 6-digit verification code has been sent to your administrator email.'
        );
      } else {
        navigate(destination, { replace: true });
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to sign in. Please verify your credentials.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Update individual OTP digit
  const handleOtpChange = (index, value) => {
    if (submitting) return;

    setError('');
    setOtpStatus('');

    const digits = value.replace(/\D/g, '');

    if (!digits) {
      setOtp((prev) => {
        const updated = [...prev];
        updated[index] = '';
        return updated;
      });

      return;
    }

    // Handle complete OTP paste
    if (digits.length > 1) {
      const pastedDigits = digits.slice(0, OTP_LENGTH).split('');

      setOtp((prev) => {
        const updated = [...prev];

        pastedDigits.forEach((digit, i) => {
          if (index + i < OTP_LENGTH) {
            updated[index + i] = digit;
          }
        });

        return updated;
      });

      const nextIndex = Math.min(
        index + pastedDigits.length,
        OTP_LENGTH - 1
      );

      otpRefs.current[nextIndex]?.focus();

      return;
    }

    setOtp((prev) => {
      const updated = [...prev];
      updated[index] = digits[0];
      return updated;
    });

    // Automatically focus next input
    if (index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  // Keyboard navigation
  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (!otp[index] && index > 0) {
        otpRefs.current[index - 1]?.focus();

        setOtp((prev) => {
          const updated = [...prev];
          updated[index - 1] = '';
          return updated;
        });
      } else {
        setOtp((prev) => {
          const updated = [...prev];
          updated[index] = '';
          return updated;
        });
      }

      setError('');
      setOtpStatus('');
    }

    if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      otpRefs.current[index - 1]?.focus();
    }

    if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      e.preventDefault();
      otpRefs.current[index + 1]?.focus();
    }
  };

  // Paste OTP
  const handleOtpPaste = (e) => {
    e.preventDefault();

    if (submitting) return;

    const pastedText = e.clipboardData.getData('text');
    const digits = pastedText.replace(/\D/g, '').slice(0, OTP_LENGTH);

    if (!digits) return;

    const updated = digits.split('');

    setOtp([
      ...updated,
      ...Array(OTP_LENGTH - updated.length).fill(''),
    ]);

    setError('');
    setOtpStatus('');

    const focusIndex = Math.min(digits.length, OTP_LENGTH) - 1;

    otpRefs.current[focusIndex]?.focus();
  };

  // Verify OTP
  const handleOtpSubmit = async (e) => {
    e.preventDefault();

    setError('');
    setSuccessMsg('');
    setOtpStatus('');

    const cleanedOtp = otpValue.replace(/\D/g, '').slice(0, OTP_LENGTH);

    if (cleanedOtp.length !== OTP_LENGTH) {
      setError('Please enter the 6-digit verification code.');
      setOtpStatus('error');
      return;
    }

    setSubmitting(true);

    try {
      await verifyOtp(cleanedOtp);

      navigate(destination, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Verification failed. Please check the code and try again.'
      );

      setOtpStatus('error');
    } finally {
      setSubmitting(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (cooldown > 0 || resending || submitting) return;

    setError('');
    setSuccessMsg('');

    setResending(true);

    try {
      const result = await resendOtp();

      setOtp(Array(OTP_LENGTH).fill(''));
      setOtpStatus('');

      setCooldown(
        Number(result.resendCooldownSeconds || 60)
      );

      setSuccessMsg(
        result.message ||
          'A new 6-digit verification code has been sent.'
      );

      setTimeout(() => {
        otpRefs.current[0]?.focus();
      }, 100);
    } catch (err) {
      const retryAfter = err.response?.data?.retryAfter;

      if (typeof retryAfter === 'number' && retryAfter > 0) {
        setCooldown(retryAfter);
      }

      setError(
        err.response?.data?.message ||
          'Unable to resend verification code.'
      );
    } finally {
      setResending(false);
    }
  };

  // Return to credentials
  const handleBackToLogin = () => {
    setStep('credentials');

    setOtp(Array(OTP_LENGTH).fill(''));

    setPassword('');

    setError('');
    setSuccessMsg('');

    setCooldown(0);
    setOtpStatus('');
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F7F9] px-4 py-8 sm:py-10">

      <SeoHead title="Administrator Sign In" noindex />

      <div className="w-full max-w-md rounded-lg border border-[#E3E8ED] bg-white p-5 shadow-subtle sm:p-8">

        {/* Brand Logo */}
        <div className="mb-7 flex justify-center">
          <BrandLogo
            companyName="Chembros Pharma"
            subtitle="Administration Portal"
            variant="dark"
          />
        </div>

        {step === 'credentials' ? (
          <>
            {/* Login Heading */}
            <h1 className="text-center text-xl font-bold text-[#183153]">
              Administrator Sign In
            </h1>

            <p className="mt-2 text-center text-xs leading-5 text-[#687583]">
              Sign in with your authorized administrator credentials
              to manage products, inquiries, and website content.
            </p>

            <form
              onSubmit={handleCredentialsSubmit}
              className="mt-7 space-y-5"
            >
              {error && (
                <div
                  role="alert"
                  className="rounded border border-red-300 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-800"
                >
                  {error}
                </div>
              )}

              {/* Email */}
              <div>
                <label
                  htmlFor="admin-email"
                  className="mb-2 block text-xs font-semibold text-[#183153]"
                >
                  Email Address
                </label>

                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#687583]" />

                  <input
                    id="admin-email"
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

              {/* Password */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="admin-password"
                    className="block text-xs font-semibold text-[#183153]"
                  >
                    Password
                  </label>

                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-[#183153] transition-colors hover:text-[#D7262E] hover:underline"
                  >
                    Forgot Password?
                  </Link>
                </div>

                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#687583]" />

                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="input-corporate pl-9 pr-10"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? 'Hide password' : 'Show password'
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#687583] transition-colors hover:text-[#183153]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-navy flex w-full items-center justify-center gap-2 py-3 transition-all disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Verifying credentials...
                  </>
                ) : (
                  'Continue'
                )}
              </button>
            </form>
          </>
        ) : (
          <>
            {/* OTP Icon */}
            <div className="mb-5 flex justify-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F5F7F9] text-[#183153]">
                <Lock className="h-7 w-7" strokeWidth={1.8} />
              </div>
            </div>

            {/* OTP Heading */}
            <h1 className="text-center text-xl font-bold text-[#183153]">
              Enter Verification Code
            </h1>

            <p className="mx-auto mt-2 max-w-xs text-center text-xs leading-5 text-[#687583]">
              Enter the 6-digit verification code sent to your
              administrator email. The code expires in 5 minutes.
            </p>

            <form
              onSubmit={handleOtpSubmit}
              className="mt-7 space-y-6"
            >
              {/* Success Message */}
              {successMsg && (
                <div
                  role="status"
                  className="rounded border border-emerald-300 bg-emerald-50 px-3.5 py-3 text-xs font-medium leading-5 text-emerald-900"
                >
                  {successMsg}
                </div>
              )}

              {/* Error Message */}
              {error && (
                <div
                  role="alert"
                  className="rounded border border-red-300 bg-red-50 px-3.5 py-3 text-xs font-medium leading-5 text-red-800"
                >
                  {error}
                </div>
              )}

              {/* Six OTP Inputs */}
              <div>
                <div
                  className="flex justify-center gap-2 sm:gap-3"
                  onPaste={handleOtpPaste}
                >
                  {otp.map((digit, index) => (
                    <input
                      key={index}
                      ref={(element) => {
                        otpRefs.current[index] = element;
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete={
                        index === 0 ? 'one-time-code' : 'off'
                      }
                      pattern="[0-9]*"
                      maxLength={6}
                      value={digit}
                      disabled={submitting}
                      aria-label={`Verification digit ${index + 1}`}
                      aria-invalid={otpStatus === 'error'}
                      onChange={(e) =>
                        handleOtpChange(index, e.target.value)
                      }
                      onKeyDown={(e) =>
                        handleOtpKeyDown(index, e)
                      }
                      onFocus={(e) => e.target.select()}
                      className={`
                        h-12 w-10 rounded-md border
                        bg-[#F5F7F9] text-center
                        font-mono text-lg font-bold text-[#183153]
                        outline-none transition-all duration-200
                        sm:h-14 sm:w-12 sm:text-xl
                        ${
                          otpStatus === 'error'
                            ? 'border-red-500 bg-red-50 focus:ring-2 focus:ring-red-100'
                            : digit
                              ? 'border-[#183153] bg-white'
                              : 'border-[#E3E8ED]'
                        }
                        hover:border-[#183153]
                        focus:border-[#183153]
                        focus:bg-white
                        focus:ring-2
                        focus:ring-[#183153]/10
                        disabled:cursor-not-allowed
                        disabled:opacity-60
                      `}
                    />
                  ))}
                </div>

                <p className="mt-3 text-center text-[11px] text-[#687583]">
                  Enter the verification code to continue.
                </p>
              </div>

              {/* Verify Button */}
              <button
                type="submit"
                disabled={submitting || otpValue.length !== OTP_LENGTH}
                className="btn-navy flex w-full items-center justify-center gap-2 py-3 transition-all disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Verifying code...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    Verify OTP
                  </>
                )}
              </button>
            </form>

            {/* Resend OTP Countdown */}
            <div className="mt-6 text-center">
              {resending ? (
                <div className="inline-flex items-center justify-center gap-2 text-xs font-medium text-[#687583]">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  Sending new verification code...
                </div>
              ) : cooldown > 0 ? (
                <p className="text-xs text-[#687583]">
                  Resend OTP in{' '}
                  <span className="font-semibold text-[#183153]">
                    {formatCountdown(cooldown)}
                  </span>
                </p>
              ) : (
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={submitting}
                  className="text-xs font-semibold text-[#183153] transition-colors hover:text-[#D7262E] hover:underline disabled:opacity-50"
                >
                  Resend OTP
                </button>
              )}
            </div>

            {/* Back to Login */}
            <div className="mt-5 flex justify-center">
              <button
                type="button"
                onClick={handleBackToLogin}
                className="inline-flex items-center gap-2 text-xs font-medium text-[#687583] transition-colors hover:text-[#183153]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Sign In
              </button>
            </div>
          </>
        )}

        {/* Footer */}
        <div className="mt-7 border-t border-[#E3E8ED] pt-5 text-center">
          <a
            href={PUBLIC_SITE_URL}
            className="text-xs font-medium text-[#687583] transition-colors hover:text-[#183153]"
          >
            Return to Public Website
          </a>
        </div>
      </div>
    </div>
  );
};

export default AdminLoginPage;
