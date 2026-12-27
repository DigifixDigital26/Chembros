import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, ExternalLink, Mail, MapPin, Phone, Send } from 'lucide-react';
import api from '../../services/api.js';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import SeoHead from '../../components/common/SeoHead.jsx';

const SUBJECT_OPTIONS = ['Quote', 'Order', 'Technical', 'Other'];

const ContactPage = () => {
  const { currentLang, buildPath } = useLocalizedPath();
  const [searchParams] = useSearchParams();

  const initialSubjectParam = searchParams.get('subject') || '';
  const matchedSubject = SUBJECT_OPTIONS.includes(initialSubjectParam) ? initialSubjectParam : 'Quote';

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    companyName: '',
    subject: matchedSubject,
    message: ''
  });

  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    const subj = searchParams.get('subject');
    if (subj) {
      if (SUBJECT_OPTIONS.includes(subj)) {
        setFormData((prev) => ({ ...prev, subject: subj }));
      } else {
        setFormData((prev) => ({ ...prev, subject: 'Quote', message: prev.message || subj }));
      }
    }
  }, [searchParams]);

  const email = 'enquiry@chembrospharma.com';
  const phone = '+91 99716 29176';
  const cleanTel = phone.replace(/[^+\d]/g, '');
  const address = 'Plot No - 91/4, Sector 87, Faridabad, Haryana - 121002';
  const mapsUrl =
    'https://www.google.com/maps/search/?api=1&query=Plot+No+-+91%2F4+Sector+87+Faridabad+Haryana+121002';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFeedback(null);

    if (!formData.fullName.trim()) {
      return setFeedback({ type: 'error', text: 'Please enter your name.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(formData.email.trim())) {
      return setFeedback({ type: 'error', text: 'Please enter a valid business email address.' });
    }
    if (!formData.subject) {
      return setFeedback({ type: 'error', text: 'Please select a subject.' });
    }
    if (!formData.message.trim()) {
      return setFeedback({ type: 'error', text: 'Please enter your message.' });
    }
    if (!privacyConsent) {
      return setFeedback({ type: 'error', text: 'Please agree to the Privacy Policy before sending.' });
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/inquiries', {
        type: 'contact',
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        companyName: formData.companyName.trim(),
        subject: formData.subject,
        message: formData.message.trim(),
        privacyConsent: true,
        consent: true,
        language: currentLang
      });

      setFeedback({
        type: 'success',
        text: `Thank you for your inquiry (Ref: ${data.inquiry?.inquiryNumber || 'Submitted'}). We reply within one working day.`
      });

      setFormData({
        fullName: '',
        email: '',
        companyName: '',
        subject: 'Quote',
        message: ''
      });
      setPrivacyConsent(false);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Unable to send your message right now. Please try again.'
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SeoHead
        title="Contact Us | Chembros Pharma"
        description="Contact Chembros Pharma. We reply within one working day."
      />

      {/* Header */}
      <section className="border-b border-[#D4DBE4] bg-[#F1F4F8] py-10">
        <div className="container-corporate">
          <h1 className="font-display text-2xl font-bold italic text-[#1B2A41] sm:text-3xl">
            Contact us
          </h1>
          <div className="mt-2.5 h-[2px] w-14 bg-[#C62828]" aria-hidden="true" />
          <p className="mt-2.5 text-sm text-[#4A5565]">We reply within one working day.</p>
        </div>
      </section>

      {/* Main Two-Column Content */}
      <section className="bg-white py-12">
        <div className="container-corporate grid gap-8 lg:grid-cols-12">
          {/* Left: Company Details & Map Link */}
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded border border-[#D4DBE4] bg-white p-6 shadow-subtle">
              <div className="space-y-5">
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#1B2A41]" />
                  <div>
                    <h2 className="text-xs font-bold uppercase tracking-wider text-[#1B2A41]">Email</h2>
                    <a
                      href={`mailto:${email}`}
                      className="mt-1 inline-block text-sm font-medium text-[#4A5565] [overflow-wrap:anywhere] hover:text-[#1B2A41] hover:underline"
                    >
                      {email}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3 border-t border-[#F1F4F8] pt-4">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#1B2A41]" />
                  <div>
                    <h2 className="text-xs font-bold uppercase tracking-wider text-[#1B2A41]">Phone</h2>
                    <a
                      href={`tel:${cleanTel}`}
                      className="mt-1 inline-block text-sm font-medium text-[#4A5565] hover:text-[#1B2A41] hover:underline"
                    >
                      {phone}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3 border-t border-[#F1F4F8] pt-4">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#1B2A41]" />
                  <div>
                    <h2 className="text-xs font-bold uppercase tracking-wider text-[#1B2A41]">Address</h2>
                    <p className="mt-1 text-sm leading-relaxed text-[#4A5565]">{address}</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 rounded border border-[#D4DBE4] bg-[#F1F4F8] p-6 text-center">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#1B2A41] hover:underline"
                >
                  <MapPin className="h-4 w-4" />
                  <span>Map · open in Google Maps</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Right: Simplified Contact Form */}
          <div className="lg:col-span-7">
            <div className="rounded border border-[#D4DBE4] bg-white p-6 shadow-subtle sm:p-8">
              <h2 className="font-display text-lg font-bold text-[#1B2A41]">Send us a message</h2>
              <div className="mt-2 h-[2px] w-12 bg-[#C62828]" aria-hidden="true" />

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                {feedback && (
                  <div
                    className={`flex items-start gap-2 rounded border px-4 py-3 text-sm ${
                      feedback.type === 'success'
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                        : 'border-red-300 bg-red-50 text-red-800'
                    }`}
                  >
                    {feedback.type === 'success' && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />}
                    <span>{feedback.text}</span>
                  </div>
                )}

                <div>
                  <label htmlFor="contact-name" className="mb-1 block text-xs font-semibold text-[#1B2A41]">
                    Name *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="input-corporate"
                  />
                </div>

                <div>
                  <label htmlFor="contact-email" className="mb-1 block text-xs font-semibold text-[#1B2A41]">
                    Business Email *
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="input-corporate"
                  />
                </div>

                <div>
                  <label htmlFor="contact-company" className="mb-1 block text-xs font-semibold text-[#1B2A41]">
                    Company
                  </label>
                  <input
                    id="contact-company"
                    type="text"
                    value={formData.companyName}
                    onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                    className="input-corporate"
                  />
                </div>

                <div>
                  <label htmlFor="contact-subject" className="mb-1 block text-xs font-semibold text-[#1B2A41]">
                    Subject
                  </label>
                  <select
                    id="contact-subject"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="input-corporate"
                  >
                    {SUBJECT_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="contact-message" className="mb-1 block text-xs font-semibold text-[#1B2A41]">
                    Message *
                  </label>
                  <textarea
                    id="contact-message"
                    rows="4"
                    required
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="input-corporate"
                  />
                </div>

                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#4A5565]">
                  <input
                    type="checkbox"
                    required
                    checked={privacyConsent}
                    onChange={(e) => setPrivacyConsent(e.target.checked)}
                    className="h-4 w-4 accent-[#1B2A41]"
                  />
                  <span>
                    I agree to the{' '}
                    <Link to={buildPath('/privacy-policy')} className="font-semibold text-[#1B2A41] underline">
                      Privacy Policy
                    </Link>
                    . *
                  </span>
                </label>

                <button type="submit" disabled={submitting} className="btn-public-navy w-full sm:w-auto">
                  <Send className="h-4 w-4" />
                  <span>{submitting ? 'Sending...' : 'Send'}</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default ContactPage;
