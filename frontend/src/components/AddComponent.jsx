import React, { useState } from 'react';
import { Plus } from 'lucide-react';

const PRESET_CATEGORIES = [
  'Microcontrollers',
  'Sensors',
  'Actuators & Motors',
  'Modules & Communication',
  'Power & Passive',
  'Displays',
];

export default function AddComponent({ onCreated }) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [customCategory, setCustomCategory] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const finalCategory =
      category === 'OTHER' ? customCategory.trim() : category.trim();
    if (!name.trim() || !finalCategory) return;

    try {
      setSubmitting(true);
      await onCreated({
        name: name.trim(),
        category: finalCategory,
        quantity: Number(quantity) || 0,
      });
      setName('');
      setCategory('');
      setCustomCategory('');
      setQuantity(1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="lg:col-span-4 bg-[#1c1c1c] p-5 rounded-lg border border-neutral-800 shadow-lg space-y-3"
    >
      <h3 className="text-base font-bold text-white flex items-center gap-2">
        <Plus size={16} className="text-emerald-400" /> Add Hardware Component
      </h3>

      <div>
        <label className="block text-xs uppercase text-neutral-400 mb-1">
          Component Name
        </label>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Arduino Uno R3"
          className="w-full px-3 py-2 bg-[#141414] border border-neutral-700 rounded text-sm text-neutral-100 focus:outline-none focus:border-emerald-500"
        />
      </div>

      <div>
        <label className="block text-xs uppercase text-neutral-400 mb-1">
          Category
        </label>
        <select
          required
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            if (e.target.value !== 'OTHER') setCustomCategory('');
          }}
          className="w-full px-3 py-2 bg-[#141414] border border-neutral-700 rounded text-sm text-neutral-100 focus:outline-none focus:border-emerald-500"
        >
          <option value="" disabled>
            Select a category...
          </option>
          {PRESET_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
          <option value="OTHER">Other (Custom)...</option>
        </select>

        {category === 'OTHER' && (
          <input
            type="text"
            required
            value={customCategory}
            onChange={(e) => setCustomCategory(e.target.value)}
            placeholder="Enter custom category name"
            className="mt-2 w-full px-3 py-2 bg-[#141414] border border-neutral-700 rounded text-sm text-neutral-100 focus:outline-none focus:border-emerald-500"
          />
        )}
      </div>

      <div>
        <label className="block text-xs uppercase text-neutral-400 mb-1">
          Initial Stock Quantity
        </label>
        <input
          type="number"
          min="0"
          required
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          className="w-full px-3 py-2 bg-[#141414] border border-neutral-700 rounded text-sm text-neutral-100 focus:outline-none focus:border-emerald-500"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold disabled:opacity-60 transition"
      >
        {submitting ? 'Saving...' : 'Add to Inventory'}
      </button>
    </form>
  );
}