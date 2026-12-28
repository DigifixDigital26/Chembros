import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Check, Minus, Plus, Search } from 'lucide-react';
import api from '../../services/api.js';
import { formatDateTime, resolveAssetUrl } from '../../utils/formatters.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import StockBadge from '../../components/common/StockBadge.jsx';
import Pagination from '../../components/common/Pagination.jsx';

const AdminInventoryPage = () => {
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    in_stock: 0,
    low_stock: 0,
    out_of_stock: 0,
    availableStockQuantity: 0,
    lowStockThreshold: 5
  });
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('');
  const [page, setPage] = useState(1);
  const [draftQuantities, setDraftQuantities] = useState({});
  const [savingIds, setSavingIds] = useState({});
  const [feedback, setFeedback] = useState(null);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/inventory', {
        params: {
          search: search.trim() || undefined,
          stockStatus: stockFilter || undefined,
          page,
          limit: 15
        }
      });
      const loaded = data.items || [];
      setItems(loaded);
      const nextDrafts = {};
      for (const item of loaded) {
        nextDrafts[item._id] = String(item.quantity ?? 0);
      }
      setDraftQuantities(nextDrafts);
      setSummary(
        data.summary || {
          total: 0,
          in_stock: 0,
          low_stock: 0,
          out_of_stock: 0,
          availableStockQuantity: 0,
          lowStockThreshold: 5
        }
      );
      setPagination(data.pagination || { total: 0, page: 1, pages: 1 });
    } catch (err) {
      setItems([]);
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Unable to load inventory data. Please check your connection.'
      });
    } finally {
      setLoading(false);
    }
  }, [search, stockFilter, page]);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const applyQuantityUpdate = async (item, payload) => {
    const id = item._id;
    if (savingIds[id]) return;

    setSavingIds((prev) => ({ ...prev, [id]: true }));
    setFeedback(null);
    try {
      const { data } = await api.patch(`/admin/inventory/${id}`, {
        ...payload,
        expectedUpdatedAt: item.updatedAt
      });
      if (data.item) {
        setItems((prev) => prev.map((row) => (row._id === id ? data.item : row)));
        setDraftQuantities((prev) => ({ ...prev, [id]: String(data.item.quantity ?? 0) }));
      }
      if (data.summary) {
        setSummary(data.summary);
      }
      setFeedback({ type: 'success', text: data.message || `Updated ${item.sku} inventory.` });
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not update inventory quantity.';
      setFeedback({ type: 'error', text: msg });
      if (err.response?.status === 409) {
        loadInventory();
      } else {
        setDraftQuantities((prev) => ({ ...prev, [id]: String(item.quantity ?? 0) }));
      }
    } finally {
      setSavingIds((prev) => ({ ...prev, [id]: false }));
    }
  };

  const handleStep = (item, delta) => {
    const current = Number(item.quantity ?? 0);
    if (delta < 0 && current + delta < 0) return;
    applyQuantityUpdate(item, { delta });
  };

  const handleManualSave = (item) => {
    const raw = String(draftQuantities[item._id] ?? '').trim();
    if (!/^\d+$/.test(raw)) {
      setFeedback({ type: 'error', text: 'Quantity must be a valid non-negative whole number in mg.' });
      setDraftQuantities((prev) => ({ ...prev, [item._id]: String(item.quantity ?? 0) }));
      return;
    }
    const parsed = Number(raw);
    if (parsed === Number(item.quantity ?? 0)) return;
    applyQuantityUpdate(item, { quantity: parsed });
  };

  return (
    <div className="space-y-5">
      {feedback && (
        <div
          className={`rounded border px-4 py-2.5 text-xs font-medium ${
            feedback.type === 'error'
              ? 'border-red-300 bg-red-50 text-red-800'
              : 'border-emerald-300 bg-emerald-50 text-emerald-800'
          }`}
        >
          {feedback.text}
        </div>
      )}
      {/* Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="card-corporate p-4">
          <p className="text-xs text-[#687583]">Total Products</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#183153]">{summary.total}</p>
        </div>
        <div className="card-corporate p-4">
          <p className="text-xs text-[#687583]">In-Stock Products</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#4D8985]">{summary.in_stock}</p>
        </div>
        <div className="card-corporate p-4">
          <p className="text-xs text-[#687583]">Low-Stock Products</p>
          <p className="mt-1 font-display text-2xl font-bold text-amber-600">{summary.low_stock}</p>
        </div>
        <div className="card-corporate p-4">
          <p className="text-xs text-[#687583]">Out-of-Stock Products</p>
          <p className="mt-1 font-display text-2xl font-bold text-red-600">{summary.out_of_stock}</p>
        </div>
        <div className="card-corporate p-4">
          <p className="text-xs text-[#687583]">Available Stock Quantity (mg)</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#315B85]">
            {Number(summary.availableStockQuantity || 0).toLocaleString()} mg
          </p>
        </div>
      </div>

      {/* Read-only Threshold & Policy Info */}
      <div className="card-corporate flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex w-full flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-0 w-full flex-1 sm:min-w-[200px] sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#687583]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search SKU or product name..."
              className="input-corporate pl-9"
            />
          </div>
          <select
            value={stockFilter}
            onChange={(e) => {
              setStockFilter(e.target.value);
              setPage(1);
            }}
            className="input-corporate w-full sm:w-44"
          >
            <option value="">All Stock States</option>
            <option value="in_stock">In Stock</option>
            <option value="low_stock">Low Stock</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>
        </div>

        <p className="text-xs text-[#687583]">
          Unit: <strong>mg only</strong> (Default threshold: {summary.lowStockThreshold} mg).{' '}
          <Link to="/admin/products" className="font-semibold text-[#315B85] hover:underline">
            Product Management
          </Link>
        </p>
      </div>

      {/* Inventory Table (Read-Only) */}
      <div className="card-corporate overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E3E8ED] bg-[#F5F7F9] text-[#687583]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">SKU</th>
                  <th className="px-4 py-3 font-semibold">Quantity (mg)</th>
                  <th className="px-4 py-3 font-semibold">Low-Stock Threshold (mg)</th>
                  <th className="px-4 py-3 font-semibold">Stock Status</th>
                  <th className="px-4 py-3 font-semibold">Last Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8ED]">
                {items.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-4 py-10 text-center text-sm text-[#687583]">
                      No stock records found in database.
                    </td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr key={item._id} className="hover:bg-[#F5F7F9]/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-12 shrink-0 items-center justify-center rounded border border-[#E3E8ED] bg-[#F5F7F9] p-1">
                            {item.images?.[0]?.url ? (
                              <img
                                src={resolveAssetUrl(item.images[0].url)}
                                alt={item.translations?.en?.name}
                                className="max-h-full max-w-full object-contain"
                              />
                            ) : (
                              <span className="text-[10px] text-[#687583]">N/A</span>
                            )}
                          </div>
                          <span className="max-w-xs truncate font-semibold text-[#183153]">
                            {item.translations?.en?.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#315B85]">{item.sku}</td>
                      <td className="px-4 py-3">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label={`Decrease ${item.sku} by 5 mg`}
                            disabled={Boolean(savingIds[item._id]) || Number(item.quantity ?? 0) < 5}
                            onClick={() => handleStep(item, -5)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E3E8ED] bg-white text-[#183153] transition-colors hover:bg-[#F5F7F9] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <div className="relative flex items-center">
                            <input
                              type="number"
                              min="0"
                              step="1"
                              aria-label={`Quantity in mg for ${item.sku}`}
                              disabled={Boolean(savingIds[item._id])}
                              value={draftQuantities[item._id] ?? String(item.quantity ?? 0)}
                              onChange={(e) =>
                                setDraftQuantities((prev) => ({ ...prev, [item._id]: e.target.value }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleManualSave(item);
                                }
                              }}
                              onBlur={() => handleManualSave(item)}
                              className="input-corporate h-8 w-24 pr-7 text-center font-semibold text-[#183153]"
                            />
                            <span className="pointer-events-none absolute right-2 text-[11px] font-medium text-[#687583]">
                              mg
                            </span>
                          </div>
                          <button
                            type="button"
                            aria-label={`Increase ${item.sku} by 5 mg`}
                            disabled={Boolean(savingIds[item._id])}
                            onClick={() => handleStep(item, 5)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E3E8ED] bg-white text-[#183153] transition-colors hover:bg-[#F5F7F9] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                          {String(draftQuantities[item._id] ?? item.quantity) !== String(item.quantity ?? 0) && (
                            <button
                              type="button"
                              title="Save quantity"
                              disabled={Boolean(savingIds[item._id])}
                              onClick={() => handleManualSave(item)}
                              className="inline-flex h-8 items-center gap-1 rounded bg-[#183153] px-2 text-[11px] font-semibold text-white hover:bg-[#1F2430] disabled:opacity-50"
                            >
                              <Check className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[#687583]">{item.minStockLevel} mg</td>
                      <td className="px-4 py-3">
                        <StockBadge status={item.stockStatus} />
                      </td>
                      <td className="px-4 py-3 text-[#687583]">{formatDateTime(item.updatedAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination page={pagination.page} pages={pagination.pages} onPageChange={setPage} />
    </div>
  );
};

export default AdminInventoryPage;
