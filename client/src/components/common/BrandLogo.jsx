import React from 'react';

const BrandLogo = ({ className = '', size = 'md', compact = false }) => {
  const heightClass = compact
    ? 'h-8 sm:h-9 lg:h-10'
    : size === 'sm'
      ? 'h-8 sm:h-9'
      : size === 'lg'
        ? 'h-10 sm:h-12 lg:h-14'
        : 'h-8 sm:h-10 lg:h-11';

  return (
    <img
      src="/images/chembros-logo.svg"
      alt="Chembros Pharma"
      width="708"
      height="106"
      loading="eager"
      className={`block w-auto max-w-full object-contain object-left transition-all duration-200 ${heightClass} ${className}`}
    />
  );
};

export default BrandLogo;
