import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLocalizedPath } from '../../hooks/useLocalizedPath.js';
import { getLocalizedValue, resolveAssetUrl } from '../../utils/formatters.js';
import StockBadge from '../common/StockBadge.jsx';

const ProductRow = ({ product }) => {
  const { currentLang, buildPath } = useLocalizedPath();

  const name =
    getLocalizedValue(product.translations, currentLang, 'name') ||
    getLocalizedValue(product.translations, 'en', 'name') ||
    product.sku;
  const categoryName = getLocalizedValue(product.category?.translations, currentLang, 'name');
  const primaryImage = resolveAssetUrl(product.images?.[0]?.url || '');
  const detailsPath = buildPath(`/products/${product.slug}`);

  const packSizes = Array.isArray(product.packSizes) ? product.packSizes.filter(Boolean) : [];
  const [selectedPack, setSelectedPack] = useState(packSizes[0] || '');

  const isDiscontinued = product.status === 'archived' || product.status === 'discontinued';
  const quotePath = `${buildPath('/request-quote')}?product=${encodeURIComponent(product.slug)}${
    selectedPack ? `&packSize=${encodeURIComponent(selectedPack)}` : ''
  }`;

  return (
    <article className="flex flex-col gap-4 bg-white p-4 transition-colors hover:bg-[#F1F4F8]/50 sm:p-5 md:flex-row md:items-center md:justify-between">
      {/* Left: Chemical structure / product thumbnail + Facts */}
      <div className="flex items-start gap-4 md:min-w-0 md:flex-1">
        <Link
          to={detailsPath}
          className="flex h-20 w-24 shrink-0 items-center justify-center rounded border border-[#D4DBE4] bg-[#F1F4F8] p-2 sm:h-24 sm:w-28"
        >
          {primaryImage ? (
            <img
              src={primaryImage} width="112" height="96"
              alt={name}
              loading="lazy"
              decoding="async"
              className="max-h-full max-w-full object-contain"
            />
          ) : (
            <span className="text-center text-[11px] font-semibold tracking-wide text-[#4A5565]">
              {product.sku}
            </span>
          )}
        </Link>

        <div className="min-w-0 flex-1">
          {/* Catalog number & CAS in small type above name */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#4A5565]">
            <span className="font-semibold text-[#1B2A41]">Cat. No. {product.sku || '—'}</span>
            {product.casNumber && <span>· CAS {product.casNumber}</span>}
            {categoryName && <span>· {categoryName}</span>}
          </div>

          <Link to={detailsPath} className="group mt-1 block">
            <h3 className="font-display text-base font-bold leading-snug text-[#1B2A41] group-hover:underline sm:text-[17px]">
              {name}
            </h3>
          </Link>

          {/* Pack size selector + Availability status */}
          <div className="mt-2.5 flex flex-wrap items-center gap-3">
            <StockBadge status={product.stockStatus} />

            {packSizes.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-medium text-[#4A5565]">Pack Size:</span>
                {packSizes.map((size) => {
                  const active = selectedPack === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedPack(size)}
                      className={`rounded border px-2 py-0.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#1B2A41] bg-[#1B2A41] text-white'
                          : 'border-[#D4DBE4] bg-[#F1F4F8] text-[#1B2A41] hover:border-[#1B2A41]'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right: Actions (Request a Quote / View Details) */}
      <div className="flex shrink-0 flex-row gap-2 md:flex-col md:items-stretch lg:flex-row">
        <Link
          to={detailsPath}
          className="btn-public-outline min-h-[38px] flex-1 whitespace-nowrap px-3.5 py-2 text-center text-xs md:flex-none"
        >
          View Details
        </Link>
        {isDiscontinued ? (
          <span className="inline-flex min-h-[38px] flex-1 cursor-not-allowed items-center justify-center whitespace-nowrap rounded border border-[#D4DBE4] bg-[#F1F4F8] px-3.5 py-2 text-center text-xs font-medium text-[#4A5565] md:flex-none">
            Discontinued
          </span>
        ) : (
          <Link
            to={quotePath}
            className="btn-public-navy min-h-[38px] flex-1 whitespace-nowrap px-3.5 py-2 text-center text-xs md:flex-none"
          >
            Request a Quote
          </Link>
        )}
      </div>
    </article>
  );
};

export default ProductRow;
