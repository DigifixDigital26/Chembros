import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, FileText, FlaskConical, GraduationCap, Microscope, Paperclip, Send } from 'lucide-react';
import api from '../../services/api.js';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import SeoHead from '../../components/common/SeoHead.jsx';

const GUIDANCE_PROGRAMS = [
  {
    title: 'Synthetic Scheme Design',
    description: 'Route planning for your target molecule with mentor-led synthetic feasibility review.',
    icon: FlaskConical
  },
  {
    title: 'New Chemical Entity Synthesis',
    description: 'Hands-on research synthesis support in our Faridabad laboratory.',
    icon: GraduationCap
  },
  {
    title: 'Characterization Guidance',
    description: 'NMR, MS and HPLC spectral data interpretation for academic researchers.',
    icon: Microscope
  }
];

const AcademicProgramPage = () => {
  const { currentLang, buildPath } = useLocalizedPath();
  const verificationRef = useRef(null);
  const guidanceRef = useRef(null);

  const [formState, setFormState] = useState({
    fullName: '',
    email: '',
    institution: '',
    programInterest: 'Academic Account Verification',
    message: ''
  });
  const [studentIdFile, setStudentIdFile] = useState(null);
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const selectProgram = (programTitle) => {
    setFormState((prev) => ({
      ...prev,
      programInterest: `Research Guidance: ${programTitle}`,
      message: prev.message || `Inquiry regarding ${programTitle}.`
    }));
    verificationRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (!formState.fullName.trim()) {
      return setFeedback({ type: 'error', text: 'Please enter your full name.' });
    }
    if (!/^\S+@\S+\.\S+$/.test(formState.email.trim())) {
      return setFeedback({ type: 'error', text: 'Please enter a valid university or academic email address.' });
    }
    if (!privacyConsent) {
      return setFeedback({ type: 'error', text: 'Please agree to the Privacy Policy before submitting.' });
    }

    setSubmitting(true);
    try {
      const payload = new FormData();
      payload.append('type', 'contact');
      payload.append('fullName', formState.fullName.trim());
      payload.append('email', formState.email.trim());
      payload.append('companyName', formState.institution.trim());
      payload.append('subject', formState.programInterest);
      payload.append(
        'message',
        formState.message.trim() || `Academic program verification request for ${formState.institution.trim() || formState.email.trim()}.`
      );
      payload.append('privacyConsent', 'true');
      payload.append('consent', 'true');
      payload.append('language', currentLang);
      if (studentIdFile) {
        payload.append('attachment', studentIdFile);
      }

      const { data } = await api.post('/inquiries', payload);
      setFeedback({
        type: 'success',
        text: `Your academic verification request (${data.inquiry?.inquiryNumber || 'submitted'}) has been received for admin approval.`
      });
      setFormState({
        fullName: '',
        email: '',
        institution: '',
        programInterest: 'Academic Account Verification',
        message: ''
      });
      setStudentIdFile(null);
      setPrivacyConsent(false);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Unable to submit your request right now. Please try again.'
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SeoHead
        title="Academic Program | Chembros Pharma"
        description="Research chemicals for students and university labs. Verified academic accounts get student pricing and research guidance."
      />

      {/* Hero Section */}
      <section className="bg-[#1B2A41] py-14 text-white">
        <div className="container-corporate">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#D5DAE3]">
            FOR UNIVERSITIES
          </p>
          <h1 className="mt-3 max-w-3xl font-display text-3xl font-bold italic text-white sm:text-4xl">
            Research chemicals for students and university labs
          </h1>
          <div className="mt-4 h-[2px] w-16 bg-[#C62828]" aria-hidden="true" />
          <p className="mt-4 max-w-2xl text-sm text-[#D5DAE3] sm:text-base">
            Verified academic accounts get student pricing and research guidance.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => verificationRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="inline-flex min-h-[44px] items-center justify-center rounded bg-white px-6 py-2.5 text-sm font-semibold text-[#1B2A41] transition-colors hover:bg-[#F1F4F8]"
            >
              Verify Academic Email
            </button>
            <button
              type="button"
              onClick={() => guidanceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="inline-flex min-h-[44px] items-center justify-center rounded border border-white/60 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/10"
            >
              See Guidance
            </button>
          </div>
        </div>
      </section>

      {/* Three Academic Benefit Cards */}
      <section className="bg-white py-12">
        <div className="container-corporate grid gap-6 md:grid-cols-3">
          <div className="rounded border border-[#D4DBE4] bg-[#F1F4F8] p-6">
            <h2 className="font-display text-base font-bold text-[#1B2A41]">Student Pricing</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#4A5565]">
              Academic pricing is available for verified university accounts and research groups. Custom synthesis is quoted separately.
            </p>
          </div>
          <div className="rounded border border-[#D4DBE4] bg-[#F1F4F8] p-6">
            <h2 className="font-display text-base font-bold text-[#1B2A41]">Small Packs</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#4A5565]">
              Milligram research pack sizes suited for thesis work, method development and university course laboratories.
            </p>
          </div>
          <div className="rounded border border-[#D4DBE4] bg-[#F1F4F8] p-6">
            <h2 className="font-display text-base font-bold text-[#1B2A41]">Full Data Included</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#4A5565]">
              CoA, Spectra and SDS included with every batch to support academic documentation and verification.
            </p>
          </div>
        </div>
      </section>

      {/* Research Guidance & Training */}
      <section ref={guidanceRef} className="border-y border-[#D4DBE4] bg-[#F1F4F8] py-12">
        <div className="container-corporate">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold text-[#1B2A41]">
              Research Guidance &amp; Training
            </h2>
            <div className="mt-2 h-[2px] w-12 bg-[#C62828]" aria-hidden="true" />
          </div>

          <div className="divide-y divide-[#D4DBE4] rounded border border-[#D4DBE4] bg-white">
            {GUIDANCE_PROGRAMS.map((prog) => {
              const Icon = prog.icon;
              return (
                <div
                  key={prog.title}
                  className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-4">
                    <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded bg-[#F1F4F8] text-[#1B2A41]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-base font-semibold text-[#1B2A41]">{prog.title}</h3>
                      <p className="mt-1 text-sm text-[#4A5565]">{prog.description}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectProgram(prog.title)}
                    className="btn-public-outline shrink-0 text-xs"
                  >
                    Inquire / Register &rsaquo;
                  </button>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded border border-[#D4DBE4] bg-white p-5 sm:flex-row sm:items-center">
            <p className="text-sm font-medium text-[#1B2A41]">
              Lab supervisor? Ask about academic pricing for your group.
            </p>
            <Link to={buildPath('/contact')} className="btn-public-navy shrink-0 text-xs">
              Contact Us
            </Link>
          </div>
        </div>
      </section>

      {/* Academic Verification Form */}
      <section ref={verificationRef} className="bg-white py-12">
        <div className="container-corporate max-w-3xl">
          <div className="rounded border border-[#D4DBE4] bg-white p-6 shadow-subtle sm:p-8">
            <h2 className="font-display text-xl font-bold text-[#1B2A41]">Academic Verification</h2>
            <div className="mt-2 h-[2px] w-12 bg-[#C62828]" aria-hidden="true" />
            <p className="mt-2.5 text-sm text-[#4A5565]">
              Submit your university email address or attach your student/faculty ID for account approval.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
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

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1B2A41]">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formState.fullName}
                    onChange={(e) => setFormState({ ...formState, fullName: e.target.value })}
                    className="input-corporate"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1B2A41]">University Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="name@university.edu"
                    value={formState.email}
                    onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                    className="input-corporate"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1B2A41]">
                    University / Institution
                  </label>
                  <input
                    type="text"
                    value={formState.institution}
                    onChange={(e) => setFormState({ ...formState, institution: e.target.value })}
                    className="input-corporate"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1B2A41]">Program / Request</label>
                  <select
                    value={formState.programInterest}
                    onChange={(e) => setFormState({ ...formState, programInterest: e.target.value })}
                    className="input-corporate"
                  >
                    <option value="Academic Account Verification">Academic Account Verification</option>
                    <option value="Research Guidance: Synthetic Scheme Design">Synthetic Scheme Design</option>
                    <option value="Research Guidance: New Chemical Entity Synthesis">New Chemical Entity Synthesis</option>
                    <option value="Research Guidance: Characterization Guidance">Characterization Guidance</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1B2A41]">
                  Student / Faculty ID Upload (Optional — PDF, JPG, PNG)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="btn-public-outline cursor-pointer px-4 py-2 text-xs">
                    <Paperclip className="h-3.5 w-3.5" />
                    <span>Attach ID Document</span>
                    <input
                      type="file"
                      className="hidden"
                      accept=".pdf,.jpg,.jpeg,.png,.webp"
                      onChange={(e) => setStudentIdFile(e.target.files?.[0] || null)}
                    />
                  </label>
                  {studentIdFile && (
                    <span className="flex items-center gap-2 text-xs text-[#4A5565]">
                      <FileText className="h-3.5 w-3.5" />
                      <span>{studentIdFile.name}</span>
                      <button
                        type="button"
                        onClick={() => setStudentIdFile(null)}
                        className="text-[#1B2A41] underline"
                      >
                        Remove
                      </button>
                    </span>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1B2A41]">Notes / Research Details</label>
                <textarea
                  rows="3"
                  value={formState.message}
                  onChange={(e) => setFormState({ ...formState, message: e.target.value })}
                  className="input-corporate"
                />
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[#4A5565]">
                <input
                  type="checkbox"
                  required
                  checked={privacyConsent}
                  onChange={(e) => setPrivacyConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#1B2A41]"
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
                <span>{submitting ? 'Submitting...' : 'Submit Verification Request'}</span>
              </button>
            </form>
          </div>
        </div>
      </section>
    </>
  );
};

export default AcademicProgramPage;
