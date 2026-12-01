const express = require('express');
const supabase = require('../config/supabase');

const router = express.Router();

const ALLOWED_RETURN_QUALITIES = ['Good', 'Fair', 'Damaged', 'Lost'];

// Borrow Item (Check-out)
router.post('/borrow', async (req, res) => {
  const { component_id, borrower_name, quantity_borrowed, user_id } = req.body;
  const qtyToBorrow = Number(quantity_borrowed);

  if (
    !component_id ||
    !borrower_name ||
    !String(borrower_name).trim() ||
    !Number.isInteger(qtyToBorrow) ||
    qtyToBorrow <= 0
  ) {
    return res.status(400).json({
      error:
        'component_id, borrower_name, and a positive integer quantity_borrowed are required.',
    });
  }

  try {
    const { data: comp, error: compError } = await supabase
      .from('components')
      .select('id, quantity, status')
      .eq('id', component_id)
      .single();

    if (compError || !comp) {
      return res.status(404).json({ error: 'Component not found' });
    }

    if (String(comp.status || '').toLowerCase() === 'destroyed') {
      return res.status(400).json({
        error: 'Component is marked as destroyed and cannot be borrowed.',
      });
    }

    const currentQty = Number(comp.quantity) || 0;
    if (currentQty < qtyToBorrow) {
      return res
        .status(400)
        .json({ error: 'Not enough stock available to borrow.' });
    }

    const newQty = currentQty - qtyToBorrow;
    const newStatus = newQty === 0 ? 'Borrowed Out' : 'Available';

    const { data: updatedComp, error: updateCompError } = await supabase
      .from('components')
      .update({ quantity: newQty, status: newStatus })
      .eq('id', component_id)
      .gte('quantity', qtyToBorrow)
      .select('id, quantity, status')
      .single();

    if (updateCompError || !updatedComp) {
      return res.status(409).json({
        error:
          updateCompError?.message ||
          'Stock changed during checkout. Please refresh and try again.',
      });
    }

    const logPayload = {
      component_id,
      borrower_name: borrower_name.trim(),
      quantity_borrowed: qtyToBorrow,
      status: 'Borrowed',
    };

    if (user_id != null && user_id !== '') {
      logPayload.user_id = user_id;
    }

    const { data: logData, error: logError } = await supabase
      .from('borrow_logs')
      .insert([logPayload])
      .select();

    if (logError || !logData || logData.length === 0) {
      // Roll back component stock and status if creating the borrow log fails
      await supabase
        .from('components')
        .update({ quantity: currentQty, status: comp.status || 'Available' })
        .eq('id', component_id);

      return res.status(400).json({
        error:
          logError?.message ||
          'Failed to record borrow log. Stock has been restored.',
      });
    }

    return res.status(201).json({
      message: 'Component successfully checked out!',
      log: logData[0],
    });
  } catch (err) {
    return res.status(500).json({
      error: err.message || 'Unexpected error during checkout.',
    });
  }
});

// Return Item (Check-in) or Mark as Lost with return_quality
router.patch('/return/:logId', async (req, res) => {
  const { logId } = req.params;
  const requestedQuality = req.body?.return_quality || 'Good';

  if (!ALLOWED_RETURN_QUALITIES.includes(requestedQuality)) {
    return res.status(400).json({
      error: 'Invalid return_quality. Must be Good, Fair, Damaged, or Lost.',
    });
  }

  const { data: log, error: logError } = await supabase
    .from('borrow_logs')
    .select('*')
    .eq('id', logId)
    .single();

  if (logError || !log) {
    return res.status(404).json({ error: 'Borrow log not found.' });
  }

  if (log.returned_at || log.status === 'Returned' || log.status === 'Lost') {
    return res
      .status(400)
      .json({ error: 'Item has already been returned or marked as lost.' });
  }

  const { data: component, error: compError } = await supabase
    .from('components')
    .select('id, quantity, status')
    .eq('id', log.component_id)
    .single();

  if (compError || !component) {
    return res.status(404).json({ error: 'Component not found.' });
  }

  const isLost = requestedQuality === 'Lost';
  const isDamagedReturn = requestedQuality === 'Damaged';
  const isNonRestoring = isLost || isDamagedReturn;
  const returnedAt = new Date().toISOString();

  const previousLogState = {
    status: log.status,
    returned_at: log.returned_at,
    return_quality: log.return_quality,
  };

  const { error: updateLogError } = await supabase
    .from('borrow_logs')
    .update({
      status: isLost ? 'Lost' : 'Returned',
      returned_at: returnedAt,
      return_quality: requestedQuality,
    })
    .eq('id', logId);

  if (updateLogError) {
    return res.status(400).json({ error: updateLogError.message });
  }

  const currentQty = Number(component.quantity) || 0;
  const borrowedQty = Number(log.quantity_borrowed) || 0;

  // Lost/Damaged = do not restore quantity, Good/Fair = restore quantity
  const updatedQuantity = isNonRestoring
    ? currentQty
    : currentQty + borrowedQty;

  const nextStatus =
    isDamagedReturn && updatedQuantity === 0
      ? 'Damaged'
      : updatedQuantity > 0
        ? 'Available'
        : 'Unavailable';

  const { data: updatedComponent, error: updateCompError } = await supabase
    .from('components')
    .update({
      quantity: updatedQuantity,
      status: nextStatus,
    })
    .eq('id', log.component_id)
    .select()
    .single();

  if (updateCompError) {
    await supabase
      .from('borrow_logs')
      .update(previousLogState)
      .eq('id', logId);

    return res.status(400).json({ error: updateCompError.message });
  }

  res.json({
    message: isLost
      ? 'Item marked as lost successfully.'
      : 'Item returned successfully.',
    returned_at: returnedAt,
    return_quality: requestedQuality,
    component: updatedComponent,
  });
});

// Get borrow logs with component info
router.get('/borrow-logs', async (req, res) => {
  const { data, error } = await supabase
    .from('borrow_logs')
    .select(`
      *,
      components (
        id,
        name,
        category
      )
    `)
    .order('borrowed_at', { ascending: false });

  if (error) {
    console.error('FULL SUPABASE ERROR:', JSON.stringify(error, null, 2));
    return res.status(400).json({
      error: error.message,
      details: error.details,
      hint: error.hint,
    });
  }

  res.json(data || []);
});

// Export to CSV (borrow logs)
router.get('/logs/export', async (req, res) => {
  const { data: logs, error } = await supabase
    .from('borrow_logs')
    .select(`
      id,
      borrower_name,
      quantity_borrowed,
      status,
      return_quality,
      borrowed_at,
      returned_at,
      components ( name, category )
    `)
    .order('borrowed_at', { ascending: false });

  if (error) return res.status(400).json({ error: error.message });

  let csv =
    'Log ID, Component Name, Category, Borrower Name, Quantity, Status, Return Quality, Borrowed At, Returned At\n';

  logs.forEach((log) => {
    const compName = (log.components?.name || 'Unknown').replace(/"/g, '""');
    const compCat = (log.components?.category || 'Unknown').replace(/"/g, '""');
    const borrower = (log.borrower_name || '').replace(/"/g, '""');
    const quality = log.return_quality || 'N/A';

    csv += `"${log.id}", "${compName}", "${compCat}", "${borrower}", ${log.quantity_borrowed}, "${log.status}", "${quality}", "${log.borrowed_at}", "${log.returned_at || 'Not Returned'}"\n`;
  });

  res.header('Content-Type', 'text/csv');
  res.attachment('componenthub-activity-logs.csv');
  res.send(csv);
});

module.exports = router;