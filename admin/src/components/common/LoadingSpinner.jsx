import React from 'react';

const LoadingSpinner = ({ label = 'Loading...' }) => {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#E3E8ED] border-t-[#315B85]" />
      <p className="mt-3 text-sm text-[#687583]">{label}</p>
    </div>
  );
};

export default LoadingSpinner;
