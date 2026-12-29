import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SiteProvider } from './context/SiteContext.jsx';
import PublicLayout from './layouts/PublicLayout.jsx';
import LoadingSpinner from './components/common/LoadingSpinner.jsx';

const HomePage = lazy(() => import('./pages/public/HomePage.jsx'));
const AboutPage = lazy(() => import('./pages/public/AboutPage.jsx'));
const ServicesPage = lazy(() => import('./pages/public/ServicesPage.jsx'));
const DivisionPage = lazy(() => import('./pages/public/DivisionPage.jsx'));
const ProductsPage = lazy(() => import('./pages/public/ProductsPage.jsx'));
const ProductDetailsPage = lazy(() => import('./pages/public/ProductDetailsPage.jsx'));
const ResearchDevelopmentPage = lazy(() => import('./pages/public/ResearchDevelopmentPage.jsx'));
const QualityPage = lazy(() => import('./pages/public/QualityPage.jsx'));
const ContactPage = lazy(() => import('./pages/public/ContactPage.jsx'));
const RequestQuotePage = lazy(() => import('./pages/public/RequestQuotePage.jsx'));
const PrivacyPolicyPage = lazy(() => import('./pages/public/PrivacyPolicyPage.jsx'));
const AcademicProgramPage = lazy(() => import('./pages/public/AcademicProgramPage.jsx'));
const TermsPage = lazy(() => import('./pages/public/TermsPage.jsx'));

const renderPublicChildren = () => (
  <>
    <Route index element={<HomePage />} />
    <Route path="about" element={<AboutPage />} />
    <Route path="services" element={<ServicesPage />} />
    <Route path="divisions/api-intermediates" element={<DivisionPage divisionKey="api-intermediates" />} />
    <Route path="api-intermediates" element={<DivisionPage divisionKey="api-intermediates" />} />
    <Route path="divisions/custom-synthesis" element={<DivisionPage divisionKey="custom-synthesis" />} />
    <Route path="custom-synthesis" element={<DivisionPage divisionKey="custom-synthesis" />} />
    <Route path="divisions/impurity-synthesis" element={<DivisionPage divisionKey="impurity-synthesis" />} />
    <Route path="impurity-synthesis" element={<DivisionPage divisionKey="impurity-synthesis" />} />
    <Route path="divisions/fluorescent-dyes" element={<DivisionPage divisionKey="fluorescent-dyes" />} />
    <Route path="fluorescent-dyes" element={<DivisionPage divisionKey="fluorescent-dyes" />} />
    <Route path="divisions/specialty-fine-chemicals" element={<DivisionPage divisionKey="specialty-fine-chemicals" />} />
    <Route path="specialty-fine-chemicals" element={<DivisionPage divisionKey="specialty-fine-chemicals" />} />
    <Route path="products" element={<ProductsPage />} />
    <Route path="products/:slug" element={<ProductDetailsPage />} />
    <Route path="research-development" element={<ResearchDevelopmentPage />} />
    <Route path="quality" element={<QualityPage />} />
    <Route path="quality-capabilities" element={<QualityPage />} />
    <Route path="contact" element={<ContactPage />} />
    <Route path="request-quote" element={<RequestQuotePage />} />
    <Route path="privacy-policy" element={<PrivacyPolicyPage />} />
    <Route path="privacy-confidentiality" element={<PrivacyPolicyPage />} />
    <Route path="academic-program" element={<AcademicProgramPage />} />
    <Route path="terms" element={<TermsPage />} />
  </>
);

const App = () => {
  return (
    <BrowserRouter>
      <SiteProvider>
        <Suspense fallback={<LoadingSpinner />}>
          <Routes>
            {/* Public Routes (Unprefixed Default + Localized SEO Prefixes) */}
            <Route path="/" element={<PublicLayout />}>
              {renderPublicChildren()}
            </Route>
            <Route path="/en" element={<PublicLayout />}>
              {renderPublicChildren()}
            </Route>
            <Route path="/fr" element={<PublicLayout />}>
              {renderPublicChildren()}
            </Route>
            <Route path="/zh" element={<PublicLayout />}>
              {renderPublicChildren()}
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </SiteProvider>
    </BrowserRouter>
  );
};

export default App;
