import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Beaker,
  CheckCircle2,
  FileText,
  FlaskConical,
  GraduationCap,
  Microscope,
  Paperclip,
  Send,
  Users
} from 'lucide-react';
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

const PROJECT_COLLABORATION_TRANSLATIONS = {
  en: {
    eyebrow: 'Academic & Industry Collaboration',
    heading: 'Formulation Research & Product Development Projects',
    paragraphs: [
      'Students, researchers, academic institutions, individuals, startups and entrepreneurs can approach Chembros Pharma to discuss formulation research, product development ideas and project requirements.',
      'We welcome discussions related to custom formulation research, prototype development, cosmetic and skincare formulations, fragrance development, herbal product research and other product development projects.'
    ],
    whoCanApproachTitle: 'Who Can Approach Us?',
    whoCanApproachGroups: [
      'Students',
      'Research Scholars',
      'Academic Institutions',
      'Startups and Entrepreneurs',
      'Cosmetic and Personal Care Brands',
      'Perfume and Fragrance Businesses',
      'Established Manufacturers',
      'Independent Product Developers'
    ],
    discussionAreasTitle: 'Areas of Project Discussion',
    discussionAreas: [
      'Formulation Research Projects',
      'Custom Product Development Projects',
      'Research and Development Support',
      'Prototype Development',
      'Cosmetic and Skincare Formulation Projects',
      'Fragrance and Perfume Development Projects',
      'Herbal and Natural Product Research',
      'Hair Care and Personal Care Formulation Projects',
      'Home Care Product Formulation Projects',
      'Industrial and Academic Collaboration'
    ],
    processTitle: 'Project Collaboration Process',
    stagePrefix: 'STAGE',
    processStages: [
      'Share Your Project Idea',
      'Discuss Project Requirements',
      'Technical Feasibility Discussion',
      'Formulation or Research Planning',
      'Prototype and Development Discussion'
    ],
    ctaHeading: 'Have a Formulation or Product Development Project?',
    ctaDescription:
      'Share your project idea or research requirements with Chembros Pharma. Our team can discuss suitable formulation development, R&D and prototype development possibilities based on your requirements.',
    ctaButton: 'Discuss Your Project'
  },
  fr: {
    eyebrow: 'Collaboration Académique & Industrielle',
    heading: 'Projets de Recherche en Formulation et Développement de Produits',
    paragraphs: [
      'Les étudiants, chercheurs, établissements académiques, particuliers, startups et entrepreneurs peuvent contacter Chembros Pharma pour discuter de recherche en formulation, d’idées de développement de produits et des exigences de leurs projets.',
      'Nous accueillons les discussions liées à la recherche en formulation sur mesure, au développement de prototypes, aux formulations cosmétiques et de soins de la peau, au développement de parfums, à la recherche sur les produits à base de plantes et à d’autres projets de développement de produits.'
    ],
    whoCanApproachTitle: 'Qui Peut Nous Contacter ?',
    whoCanApproachGroups: [
      'Étudiants',
      'Chercheurs et Doctorants',
      'Établissements Académiques',
      'Startups et Entrepreneurs',
      'Marques Cosmétiques et de Soins Personnels',
      'Entreprises de Parfumerie et Fragrances',
      'Fabricants Établis',
      'Développeurs de Produits Indépendants'
    ],
    discussionAreasTitle: 'Domaines de Discussion de Projet',
    discussionAreas: [
      'Projets de Recherche en Formulation',
      'Projets de Développement de Produits sur Mesure',
      'Soutien en Recherche et Développement',
      'Développement de Prototypes',
      'Projets de Formulation Cosmétique et Soins de la Peau',
      'Projets de Développement de Parfums et Fragrances',
      'Recherche sur les Produits à Base de Plantes et Naturels',
      'Projets de Formulation Capillaire et Soins Personnels',
      'Projets de Formulation de Produits Ménagers',
      'Collaboration Industrielle et Académique'
    ],
    processTitle: 'Processus de Collaboration de Projet',
    stagePrefix: 'ÉTAPE',
    processStages: [
      'Partagez Votre Idée de Projet',
      'Discutez des Exigences du Projet',
      'Discussion de Faisabilité Technique',
      'Planification de Formulation ou de Recherche',
      'Discussion sur les Prototypes et le Développement'
    ],
    ctaHeading: 'Vous Avez un Projet de Formulation ou de Développement de Produit ?',
    ctaDescription:
      'Partagez votre idée de projet ou vos besoins de recherche avec Chembros Pharma. Notre équipe pourra discuter des possibilités adaptées de développement de formulation, de R&D et de prototypage selon vos exigences.',
    ctaButton: 'Discuter de Votre Projet'
  },
  zh: {
    eyebrow: '学术与产业合作',
    heading: '配方研究与产品开发项目',
    paragraphs: [
      '学生、研究人员、高校与科研院所、个人、初创企业及创业者均可联系 Chembros Pharma，探讨配方研究、产品开发构想与项目具体需求。',
      '我们欢迎围绕定制配方研究、原型开发、化妆品与护肤品配方、香氛开发、草本产品研究及其他产品开发项目的交流与探讨。'
    ],
    whoCanApproachTitle: '哪些对象可以联系我们？',
    whoCanApproachGroups: [
      '学生',
      '科研学者',
      '高校与学术机构',
      '初创企业与创业者',
      '化妆品与个人护理品牌',
      '香水与香氛企业',
      '成熟制造企业',
      '独立产品开发人员'
    ],
    discussionAreasTitle: '项目交流与合作方向',
    discussionAreas: [
      '配方研究项目',
      '定制产品开发项目',
      '研究与开发支持',
      '原型开发',
      '化妆品与护肤配方项目',
      '香水与香氛开发项目',
      '草本与天然产物研究',
      '护发与个人护理配方项目',
      '家居护理产品配方项目',
      '产学研协同合作'
    ],
    processTitle: '项目合作流程',
    stagePrefix: '阶段',
    processStages: [
      '分享您的项目构想',
      '沟通项目具体需求',
      '技术可行性探讨',
      '配方或研究方案规划',
      '原型与开发讨论'
    ],
    ctaHeading: '有配方或产品开发项目需求吗？',
    ctaDescription:
      '欢迎向 Chembros Pharma 分享您的项目构想或科研需求。我们的团队将根据您的具体要求，探讨合适的配方开发、研发支持与原型制备方案。',
    ctaButton: '洽谈您的项目'
  }
};

const pickTextField = (primary, fallback, key) => {
  const val = primary?.[key];
  return typeof val === 'string' && val.trim().length > 0 ? val : fallback[key];
};

const pickArrayField = (primary, fallback, key) => {
  const enItems = Array.isArray(fallback?.[key]) ? fallback[key] : [];
  const rawItems = Array.isArray(primary?.[key]) ? primary[key] : [];
  if (rawItems.length === 0) return enItems;
  return enItems.map((enItem, idx) => {
    const rawItem = rawItems[idx];
    return typeof rawItem === 'string' && rawItem.trim().length > 0 ? rawItem : enItem;
  });
};

const AcademicProgramPage = () => {
  const { currentLang, buildPath } = useLocalizedPath();
  const verificationRef = useRef(null);
  const guidanceRef = useRef(null);

  const enProjectCollab = PROJECT_COLLABORATION_TRANSLATIONS.en;
  const rawProjectCollab = PROJECT_COLLABORATION_TRANSLATIONS[currentLang] || enProjectCollab;
  const projectCollab = {
    eyebrow: pickTextField(rawProjectCollab, enProjectCollab, 'eyebrow'),
    heading: pickTextField(rawProjectCollab, enProjectCollab, 'heading'),
    paragraphs: pickArrayField(rawProjectCollab, enProjectCollab, 'paragraphs'),
    whoCanApproachTitle: pickTextField(rawProjectCollab, enProjectCollab, 'whoCanApproachTitle'),
    whoCanApproachGroups: pickArrayField(rawProjectCollab, enProjectCollab, 'whoCanApproachGroups'),
    discussionAreasTitle: pickTextField(rawProjectCollab, enProjectCollab, 'discussionAreasTitle'),
    discussionAreas: pickArrayField(rawProjectCollab, enProjectCollab, 'discussionAreas'),
    processTitle: pickTextField(rawProjectCollab, enProjectCollab, 'processTitle'),
    stagePrefix: pickTextField(rawProjectCollab, enProjectCollab, 'stagePrefix'),
    processStages: pickArrayField(rawProjectCollab, enProjectCollab, 'processStages'),
    ctaHeading: pickTextField(rawProjectCollab, enProjectCollab, 'ctaHeading'),
    ctaDescription: pickTextField(rawProjectCollab, enProjectCollab, 'ctaDescription'),
    ctaButton: pickTextField(rawProjectCollab, enProjectCollab, 'ctaButton')
  };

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

      {/* Formulation Research & Product Development Projects */}
      <section className="border-t border-[#D4DBE4] bg-[#F1F4F8] py-14">
        <div className="container-corporate space-y-12">
          {/* Heading & Main Description */}
          <div className="max-w-4xl">
            <span className="text-xs font-bold uppercase tracking-[0.15em] text-[#C62828]">
              {projectCollab.eyebrow}
            </span>
            <h2 className="mt-2 font-display text-2xl font-bold text-[#1B2A41] sm:text-3xl">
              {projectCollab.heading}
            </h2>
            <div className="mt-2.5 h-[2px] w-14 bg-[#C62828]" aria-hidden="true" />
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#4A5565] sm:text-base">
              {projectCollab.paragraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </div>

          {/* Who Can Approach Us & Areas of Project Discussion */}
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Who Can Approach Us? */}
            <div className="rounded border border-[#D4DBE4] bg-white p-6 shadow-subtle lg:col-span-5">
              <div className="flex items-center gap-2.5">
                <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded bg-[#1B2A41] text-white">
                  <Users className="h-4 w-4" />
                </div>
                <h3 className="font-display text-lg font-bold text-[#1B2A41]">
                  {projectCollab.whoCanApproachTitle}
                </h3>
              </div>
              <div className="mt-2.5 h-[2px] w-12 bg-[#C62828]" aria-hidden="true" />
              <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
                {projectCollab.whoCanApproachGroups.map((group, idx) => (
                  <div
                    key={`${idx}-${group}`}
                    className="flex items-center gap-3 rounded border border-[#E2E5EB] bg-[#F8F9FB] px-3.5 py-2.5 text-sm font-medium text-[#1F2430]"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[#1B2A41] text-[11px] font-bold text-white">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span>{group}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Areas of Project Discussion */}
            <div className="rounded border border-[#D4DBE4] bg-white p-6 shadow-subtle lg:col-span-7">
              <div className="flex items-center gap-2.5">
                <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded bg-[#1B2A41] text-white">
                  <Beaker className="h-4 w-4" />
                </div>
                <h3 className="font-display text-lg font-bold text-[#1B2A41]">
                  {projectCollab.discussionAreasTitle}
                </h3>
              </div>
              <div className="mt-2.5 h-[2px] w-12 bg-[#C62828]" aria-hidden="true" />
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {projectCollab.discussionAreas.map((area, idx) => (
                  <div
                    key={`${idx}-${area}`}
                    className="flex items-start gap-2.5 rounded border border-[#E2E5EB] bg-[#F8F9FB] p-3.5 text-sm text-[#1F2430]"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#C62828]" />
                    <span>{area}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Project Collaboration Process */}
          <div>
            <h3 className="font-display text-xl font-bold text-[#1B2A41] sm:text-2xl">
              {projectCollab.processTitle}
            </h3>
            <div className="mt-2 h-[2px] w-12 bg-[#C62828]" aria-hidden="true" />
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {projectCollab.processStages.map((stage, idx) => (
                <div
                  key={`${idx}-${stage}`}
                  className="rounded border border-[#D4DBE4] bg-white p-5 shadow-subtle"
                >
                  <span className="text-xs font-bold uppercase tracking-wider text-[#C62828]">
                    {projectCollab.stagePrefix} {String(idx + 1).padStart(2, '0')}
                  </span>
                  <h4 className="mt-1.5 font-display text-sm font-semibold leading-snug text-[#1B2A41]">
                    {stage}
                  </h4>
                </div>
              ))}
            </div>
          </div>

          {/* Academic Program CTA */}
          <div className="rounded border border-[#1B2A41] bg-[#1B2A41] p-6 text-white shadow-subtle sm:p-8">
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-2xl">
                <div className="mb-3 h-[2px] w-12 bg-[#C62828]" aria-hidden="true" />
                <h3 className="font-display text-xl font-bold text-white sm:text-2xl">
                  {projectCollab.ctaHeading}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#D5DAE3] sm:text-base">
                  {projectCollab.ctaDescription}
                </p>
              </div>
              <Link
                to={`${buildPath('/contact')}?subject=${encodeURIComponent(
                  'Formulation Research & Product Development Project'
                )}`}
                className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded bg-white px-6 py-3 text-sm font-semibold text-[#1B2A41] transition-colors hover:bg-[#F1F4F8] md:w-auto"
              >
                <span>{projectCollab.ctaButton}</span>
                <ArrowRight className="h-4 w-4 text-[#1B2A41]" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default AcademicProgramPage;
