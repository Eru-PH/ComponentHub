const express = require('express');
const supabase = require('../config/supabase');
const { verifyToken, requireAdmin } = require('../middleware/verifyToken');

const router = express.Router();

router.get('/', async (req, res) => {
  const { data, error } = await supabase
    .from('components')
    .select('*')
    .order('name', { ascending: true });

  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
});

router.post('/', verifyToken, requireAdmin, async (req, res) => {
  const { name, category, quantity, status } = req.body;

  if (!name || !category) {
    return res.status(400).json({ error: 'Name and category are required.' });
  }

  const parsedQty = Math.max(0, Number(quantity) || 0);
  const resolvedStatus =
    status || (parsedQty > 0 ? 'Available' : 'Out of Stock');

  const { data, error } = await supabase
    .from('components')
    .insert([
      {
        name: name.trim(),
        category: category.trim(),
        quantity: parsedQty,
        status: resolvedStatus,
      },
    ])
    .select();

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  res.status(201).json(data[0]);
});

// Add or adjust stock for a component (Admin Controls)
router.patch('/:id/stock', verifyToken, requireAdmin, async (req, res) => {
  const { id } = req.params;
  const amountToAdd = Number(req.body?.amount);

  if (Number.isNaN(amountToAdd) || amountToAdd === 0) {
    return res
      .status(400)
      .json({ error: 'A non-zero numeric stock adjustment is required.' });
  }

  const { data: comp, error: fetchError } = await supabase
    .from('components')
    .select('id, quantity, status')
    .eq('id', id)
    .single();

  if (fetchError || !comp) {
    return res.status(404).json({ error: 'Component not found.' });
  }

  const currentQty = Number(comp.quantity) || 0;
  const newQuantity = Math.max(0, currentQty + amountToAdd);
  const isDestroyed = String(comp.status || '').toLowerCase() === 'destroyed';

  let nextStatus = comp.status || 'Available';
  if (!isDestroyed) {
    if (newQuantity > 0) {
      nextStatus = 'Available';
    } else if (comp.status === 'Borrowed Out') {
      nextStatus = 'Borrowed Out';
    } else {
      nextStatus = 'Out of Stock';
    }
  }

  const { data: updated, error: updateError } = await supabase
    .from('components')
    .update({ quantity: newQuantity, status: nextStatus })
    .eq('id', id)
    .select()
    .single();

  if (updateError) {
    return res.status(400).json({ error: updateError.message });
  }

  res.json(updated);
});

// Delete component (Admin Controls)
router.delete('/:id', verifyToken, requireAdmin, async (req, res) => {
  const { id } = req.params;

  const { data: existingLogs, error: logCheckError } = await supabase
    .from('borrow_logs')
    .select('id, returned_at, status')
    .eq('component_id', id);

  if (logCheckError) {
    return res.status(400).json({ error: logCheckError.message });
  }

  if (existingLogs && existingLogs.length > 0) {
    const hasActiveBorrow = existingLogs.some(
      (log) => !log.returned_at && log.status === 'Borrowed'
    );

    return res.status(400).json({
      error: hasActiveBorrow
        ? 'Cannot delete this component while units are actively borrowed.'
        : 'Cannot delete this component because it has existing borrow/return history logs.',
    });
  }

  const { error } = await supabase.from('components').delete().eq('id', id);

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  res.json({ message: 'Component deleted successfully.' });
});

module.exports = router;