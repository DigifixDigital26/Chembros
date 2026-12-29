import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ExternalLink, Menu, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { PUBLIC_SITE_URL } from '../../services/api.js';

const AdminHeader = ({ title, onOpenSidebar }) => {
  const { admin } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
    setSearchQuery('');
  };

  const initials = (admin?.name || 'AD')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#E3E8ED] bg-white px-4 py-3 sm:px-6">
      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded border border-[#E3E8ED] text-[#183153] lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="truncate text-base font-bold text-[#183153] sm:text-xl">{title}</h1>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <form onSubmit={handleSearch} className="hidden items-center sm:flex">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#687583]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products or SKU..."
              className="w-56 rounded border border-[#E3E8ED] bg-[#F5F7F9] py-1.5 pl-8 pr-3 text-xs text-[#303B46] focus:border-[#315B85] focus:bg-white focus:outline-none"
            />
          </div>
        </form>

        <a
          href={PUBLIC_SITE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden items-center gap-1 rounded border border-[#E3E8ED] px-2.5 py-1.5 text-xs font-medium text-[#315B85] hover:border-[#315B85] md:inline-flex"
        >
          <span>View Site</span>
          <ExternalLink className="h-3 w-3" />
        </a>

        {/* Admin Profile */}
        <Link
          to="/account"
          className="flex items-center gap-2.5 rounded border border-[#E3E8ED] bg-[#F5F7F9] px-2.5 py-1.5 hover:border-[#315B85]"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded bg-[#183153] text-xs font-bold text-white">
            {initials}
          </span>
          <div className="hidden text-left leading-tight md:block">
            <p className="text-xs font-semibold text-[#183153]">{admin?.name || 'Administrator'}</p>
            <p className="text-[10px] uppercase text-[#687583]">{admin?.role || 'admin'}</p>
          </div>
        </Link>
      </div>
    </header>
  );
};

export default AdminHeader;
