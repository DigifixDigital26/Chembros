import React from 'react';

const STATUS_STYLES = {
  in_stock: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  low_stock: 'border-amber-300 bg-amber-50 text-amber-800',
  out_of_stock: 'border-[#E2E5EB] bg-[#F4F5F7] text-[#5B6270]'
};

const STATUS_LABELS = {
  in_stock: 'In Stock',
  low_stock: 'Low Stock',
  out_of_stock: 'Made to Order / Out of Stock'
};

const StockBadge = ({ status = 'out_of_stock' }) => {
  const style = STATUS_STYLES[status] || STATUS_STYLES.out_of_stock;
  const label = STATUS_LABELS[status] || status;

  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold ${style}`}>
      {label}
    </span>
  );
};

export default StockBadge;
