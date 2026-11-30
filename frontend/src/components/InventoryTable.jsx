import React, { useState } from 'react';
import { Trash2, Package } from 'lucide-react';

export default function InventoryTable({
  components = [],
  updatingId,
  onAddStock,
  onDelete,
}) {
  const [stockInputs, setStockInputs] = useState({});

  const handleCustomAdd = async (id) => {
    const qty = Number(stockInputs[id]);
    if (!qty || qty <= 0) return;
    await onAddStock(id, qty);
    setStockInputs((prev) => ({ ...prev, [id]: '' }));
  };

  return (
    <div className="lg:col-span-8 bg-[#1c1c1c] p-5 rounded-lg border border-neutral-800 shadow-lg">
      <h3 className="text-base font-bold text-white flex items-center gap-2 mb-3">
        <Package size={16} className="text-emerald-400" /> Current Inventory (
        {components.length})
      </h3>

      {components.length === 0 ? (
        <p className="text-xs text-neutral-400">
          No components registered yet.
        </p>
      ) : (
        <div className="overflow-x-auto max-h-72">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-neutral-800 bg-[#141414] text-neutral-300 uppercase">
                <th className="p-2.5">Name</th>
                <th className="p-2.5">Category</th>
                <th className="p-2.5">Available Stock</th>
                <th className="p-2.5">Add Stock</th>
                <th className="p-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/80">
              {components.map((comp) => {
                const isUpdating = updatingId === comp.id;
                const customQty = Number(stockInputs[comp.id]);

                return (
                  <tr
                    key={comp.id}
                    className="hover:bg-neutral-800/30 transition"
                  >
                    <td className="p-2.5 font-semibold text-neutral-100">
                      {comp.name}
                    </td>
                    <td className="p-2.5 text-neutral-400">
                      {comp.category || 'Uncategorized'}
                    </td>
                    <td className="p-2.5 font-semibold text-emerald-400">
                      {comp.quantity}
                    </td>
                    <td className="p-2.5">
                      <div className="flex items-center gap-1.5">
                        {[1, 5].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            disabled={isUpdating}
                            onClick={() => onAddStock(comp.id, preset)}
                            className="px-2 py-1 rounded bg-emerald-950/70 hover:bg-emerald-900 text-emerald-300 border border-emerald-700/60 font-semibold disabled:opacity-50 transition"
                          >
                            +{preset}
                          </button>
                        ))}
                        <input
                          type="number"
                          min="1"
                          placeholder="+Qty"
                          value={stockInputs[comp.id] || ''}
                          onChange={(e) =>
                            setStockInputs((prev) => ({
                              ...prev,
                              [comp.id]: e.target.value,
                            }))
                          }
                          className="w-16 px-2 py-1 bg-[#141414] border border-neutral-700 rounded text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-emerald-500"
                        />
                        <button
                          type="button"
                          disabled={isUpdating || !customQty || customQty <= 0}
                          onClick={() => handleCustomAdd(comp.id)}
                          className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold disabled:opacity-40 transition"
                        >
                          Add
                        </button>
                      </div>
                    </td>
                    <td className="p-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onDelete(comp.id, comp.name)}
                        className="px-2 py-1 rounded bg-red-950/60 hover:bg-red-900/70 text-red-300 border border-red-800/60 inline-flex items-center gap-1 transition"
                      >
                        <Trash2 size={12} /> Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}