import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import { getLocalizedValue, resolveAssetUrl } from '../../utils/formatters.js';
import StockBadge from '../common/StockBadge.jsx';

const ProductCard = ({ product }) => {
  const { currentLang, buildPath } = useLocalizedPath();

  const name =
    getLocalizedValue(product.translations, currentLang, 'name') ||
    getLocalizedValue(product.translations, 'en', 'name') ||
    product.sku;
  const categoryName = getLocalizedValue(product.category?.translations, currentLang, 'name');
  const primaryImage = resolveAssetUrl(product.images?.[0]?.url || '');

  const packSizes = Array.isArray(product.packSizes) ? product.packSizes.filter(Boolean) : [];
  const [selectedPack, setSelectedPack] = useState(packSizes[0] || '');

  const isDiscontinued = product.status === 'archived' || product.status === 'discontinued';
  const detailsPath = buildPath(`/products/${product.slug}`);
  const quotePath = `${buildPath('/request-quote')}?product=${encodeURIComponent(product.slug)}${
    selectedPack ? `&packSize=${encodeURIComponent(selectedPack)}` : ''
  }`;

  return (
    <article className="flex flex-col overflow-hidden rounded border border-[#D4DBE4] bg-white shadow-subtle transition-shadow hover:shadow-card">
      <Link
        to={detailsPath}
        className="relative flex h-44 items-center justify-center border-b border-[#D4DBE4] bg-[#F1F4F8] p-4"
      >
        <div className="absolute left-3 top-3">
          <StockBadge status={product.stockStatus} />
        </div>
        {primaryImage ? (
          <img
            src={primaryImage} width="320" height="200"
            alt={name}
            loading="lazy"
            decoding="async"
            className="max-h-full max-w-full object-contain"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-[#4A5565]">
            {product.sku}
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1 flex items-center justify-between gap-2 text-[11px] font-medium text-[#4A5565]">
          <span className="truncate uppercase tracking-wide">{categoryName || 'Research Chemical'}</span>
          <span className="shrink-0 font-semibold text-[#1B2A41]">{product.sku}</span>
        </div>

        <Link to={detailsPath} className="group">
          <h3 className="font-display line-clamp-2 min-h-[42px] text-[15px] font-semibold leading-snug text-[#1B2A41] group-hover:underline">
            {name}
          </h3>
        </Link>

        <dl className="mt-3 space-y-1.5 border-t border-[#F1F4F8] pt-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <dt className="shrink-0 text-[#4A5565]">CAS No.</dt>
            <dd className="min-w-0 truncate text-right font-medium text-[#1B2A41]">
              {product.casNumber || '—'}
            </dd>
          </div>
          {packSizes.length > 0 && (
            <div className="pt-1">
              <dt className="mb-1.5 text-[#4A5565]">Pack Size</dt>
              <dd className="flex flex-wrap gap-1.5">
                {packSizes.map((size) => {
                  const active = selectedPack === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedPack(size)}
                      className={`rounded border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                        active
                          ? 'border-[#1B2A41] bg-[#1B2A41] text-white'
                          : 'border-[#D4DBE4] bg-[#F1F4F8] text-[#1B2A41] hover:border-[#1B2A41]'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </dd>
            </div>
          )}
        </dl>

        <div className="mt-auto grid grid-cols-1 gap-2 pt-4 min-[375px]:grid-cols-2">
          <Link
            to={detailsPath}
            className="btn-public-outline min-h-[38px] px-2.5 py-2 text-center text-xs"
          >
            View Details
          </Link>
          {isDiscontinued ? (
            <span className="inline-flex min-h-[38px] cursor-not-allowed items-center justify-center rounded border border-[#D4DBE4] bg-[#F1F4F8] px-2.5 py-2 text-center text-xs font-medium text-[#4A5565]">
              Discontinued
            </span>
          ) : (
            <Link
              to={quotePath}
              className="btn-public-navy min-h-[38px] px-2.5 py-2 text-center text-xs"
            >
              Request a Quote
            </Link>
          )}
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
