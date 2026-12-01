import React, { useMemo } from 'react';

export default function CategoryStockCard({
  components = [],
  title = 'Stock by Category',
  subtitle = 'Available units per category',
  emptyMessage = 'No components in inventory yet.',
}) {
  const categoryBreakdown = useMemo(() => {
    const map = new Map();

    components.forEach((item) => {
      const rawCat = (item.category || 'Uncategorized').trim();
      const key = rawCat.toLowerCase();
      const entry = map.get(key) || { category: rawCat, qty: 0, count: 0 };
      entry.qty += Number(item.quantity) || 0;
      entry.count += 1;
      map.set(key, entry);
    });

    const rows = Array.from(map.values()).sort((a, b) => b.qty - a.qty);
    const totalUnits = rows.reduce((sum, r) => sum + r.qty, 0);
    const maxQty = Math.max(...rows.map((r) => r.qty), 1);

    return rows.map((r) => ({
      ...r,
      widthPercent: r.qty > 0 ? Math.max(4, Math.round((r.qty / maxQty) * 100)) : 0,
      sharePercent: totalUnits > 0 ? Math.round((r.qty / totalUnits) * 100) : 0,
    }));
  }, [components]);

  return (
    <div className="bg-[#1c1c1c] p-5 rounded-lg shadow-lg border border-neutral-800 h-full flex flex-col">
      <div className="mb-4">
        <h2 className="text-base font-bold text-white">{title}</h2>
        <p className="text-xs text-neutral-400">{subtitle}</p>
      </div>

      {categoryBreakdown.length === 0 ? (
        <p className="text-xs text-neutral-500">{emptyMessage}</p>
      ) : (
        <div className="space-y-3.5 flex-1">
          {categoryBreakdown.map((row) => (
            <div key={row.category}>
              <div className="flex items-baseline justify-between gap-2 text-xs mb-1.5">
                <span className="font-semibold text-neutral-200 truncate">
                  {row.category}{' '}
                  <span className="font-normal text-neutral-500">
                    ({row.count} {row.count === 1 ? 'item' : 'items'})
                  </span>
                </span>
                <span className="text-neutral-300 font-medium tabular-nums shrink-0">
                  {row.qty} {row.qty === 1 ? 'unit' : 'units'}
                  <span className="text-neutral-500 ml-1.5">
                    ({row.sharePercent}%)
                  </span>
                </span>
              </div>
              <div className="w-full h-2 bg-[#141414] rounded-full overflow-hidden border border-neutral-800">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    row.qty > 0 ? 'bg-emerald-500' : 'bg-neutral-700'
                  }`}
                  style={{ width: `${row.widthPercent}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}