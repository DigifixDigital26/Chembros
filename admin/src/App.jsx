import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import LoadingSpinner from './components/common/LoadingSpinner.jsx';

const AdminLayout = lazy(() => import('./layouts/AdminLayout.jsx'));
const ProtectedAdminRoute = lazy(() => import('./routes/ProtectedAdminRoute.jsx'));

const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage.jsx'));
const AdminForgotPasswordPage = lazy(() => import('./pages/admin/AdminForgotPasswordPage.jsx'));
const AdminResetPasswordPage = lazy(() => import('./pages/admin/AdminResetPasswordPage.jsx'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage.jsx'));
const AdminProductsPage = lazy(() => import('./pages/admin/AdminProductsPage.jsx'));
const AdminProductFormPage = lazy(() => import('./pages/admin/AdminProductFormPage.jsx'));
const AdminInventoryPage = lazy(() => import('./pages/admin/AdminInventoryPage.jsx'));
const AdminCategoriesPage = lazy(() => import('./pages/admin/AdminCategoriesPage.jsx'));
const AdminInquiriesPage = lazy(() => import('./pages/admin/AdminInquiriesPage.jsx'));
const PublicationsPage = lazy(() => import('./pages/admin/PublicationsPage.jsx'));
const AdminAccountPage = lazy(() => import('./pages/admin/AdminAccountPage.jsx'));

const LegacyAdminRedirect = () => {
  const location = useLocation();
  const targetPath = location.pathname.replace(/^\/admin(?=\/|$)/, '') || '/dashboard';
  return <Navigate to={`${targetPath}${location.search}${location.hash}`} replace />;
};

const App = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<LoadingSpinner />}>
          <Routes>
            {/* Public Admin Authentication Routes */}
            <Route path="/login" element={<AdminLoginPage />} />
            <Route path="/forgot-password" element={<AdminForgotPasswordPage />} />
            <Route path="/reset-password" element={<AdminResetPasswordPage />} />

            {/* Legacy /admin/* redirects (preserves query tokens e.g. reset-password?token=...) */}
            <Route path="/admin" element={<Navigate to="/dashboard" replace />} />
            <Route path="/admin/*" element={<LegacyAdminRedirect />} />

            {/* Protected Admin Dashboard Routes */}
            <Route path="/" element={<ProtectedAdminRoute />}>
              <Route element={<AdminLayout />}>
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboardPage />} />
                <Route path="products" element={<AdminProductsPage />} />
                <Route path="products/new" element={<AdminProductFormPage />} />
                <Route path="products/edit/:id" element={<AdminProductFormPage />} />
                <Route path="inventory" element={<AdminInventoryPage />} />
                <Route path="categories" element={<AdminCategoriesPage />} />
                <Route path="inquiries" element={<AdminInquiriesPage />} />
                <Route path="events" element={<PublicationsPage key="events" kind="events" />} />
                <Route path="news" element={<PublicationsPage key="news" kind="news" />} />
                <Route path="account" element={<AdminAccountPage />} />
              </Route>
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
