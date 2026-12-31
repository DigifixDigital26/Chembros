import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import AdminSidebar from '../components/admin/AdminSidebar.jsx';
import AdminHeader from '../components/admin/AdminHeader.jsx';
import SeoHead from '../components/common/SeoHead.jsx';

const resolvePageTitle = (pathname) => {
  if (pathname.startsWith('/products/new')) return 'Add Product';
  if (pathname.startsWith('/products/edit')) return 'Edit Product';
  if (pathname.startsWith('/products')) return 'Product Management';
  if (pathname.startsWith('/categories')) return 'Product Categories';
  if (pathname.startsWith('/inventory')) return 'Stock Overview';
  if (pathname.startsWith('/inquiries')) return 'Inquiry Management';
  if (pathname.startsWith('/news')) return 'News';
  if (pathname.startsWith('/events')) return 'Events';
  if (pathname.startsWith('/account')) return 'Account & Security';
  return 'Dashboard Overview';
};

const AdminLayout = () => {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen overflow-x-clip bg-[#F5F7F9] text-[#303B46]">
      <SeoHead title={resolvePageTitle(location.pathname)} noindex />
      <AdminSidebar mobileOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminHeader
          title={resolvePageTitle(location.pathname)}
          onOpenSidebar={() => setSidebarOpen(true)}
        />
        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
