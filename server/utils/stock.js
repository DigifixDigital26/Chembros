export const getDefaultLowStockThreshold = () => {
  const parsed = Number(process.env.LOW_STOCK_THRESHOLD ?? 5);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 5;
};

export const computeStockStatus = (quantity, minStockLevel) => {
  const qty = Number(quantity) || 0;
  const fallback = getDefaultLowStockThreshold();
  const min =
    minStockLevel === undefined || minStockLevel === null || !Number.isFinite(Number(minStockLevel))
      ? fallback
      : Math.max(0, Number(minStockLevel));

  if (qty <= 0) return 'out_of_stock';
  if (qty <= min) return 'low_stock';
  return 'in_stock';
};
