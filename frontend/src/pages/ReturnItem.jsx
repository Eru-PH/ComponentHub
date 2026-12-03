import React, { useState, useEffect, useMemo } from 'react';
import { RotateCcw, Search, Filter } from 'lucide-react';
import { getBorrowLogs, returnComponent } from '../services/api';
import Navbar from '../components/Navbar';
import TopWidgets from '../components/TopWidgets';
import PageHeader from '../components/PageHeader';

const RETURN_QUALITIES = ['Good', 'Fair', 'Damaged', 'Lost'];

const normalizeValue = (val) => String(val || '').trim().toLowerCase();

export default function ReturnItem({
  user,
  isAdmin,
  quickStats = null,
  onLogout,
  onNavigate,
  onBackToDashboard,
}) {
  const [borrowLogs, setBorrowLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [returningId, setReturningId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedComponentFilter, setSelectedComponentFilter] = useState('ALL');
  const [qualityByLogId, setQualityByLogId] = useState({});
  const [qtyByLogId, setQtyByLogId] = useState({});

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await getBorrowLogs();
      setBorrowLogs(res.data || []);
    } catch (err) {
      console.error('Error loading borrow logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const unreturnedLogs = useMemo(() => {
    const active = borrowLogs.filter((log) => !log.returned_at);

    if (isAdmin) {
      return active;
    }

    if (!user) {
      return [];
    }

    const allowedBorrowers = [
      user?.borrower_key,
      user?.full_name,
      user?.email,
    ]
      .map(normalizeValue)
      .filter(Boolean);

    return active.filter((log) => {
      if (log.user_id != null && user?.id != null) {
        if (String(log.user_id) === String(user.id)) {
          return true;
        }
      }

      if (allowedBorrowers.length === 0) {
        return false;
      }

      const logBorrower = normalizeValue(log.borrower_name);
      return logBorrower && allowedBorrowers.includes(logBorrower);
    });
  }, [borrowLogs, isAdmin, user]);

  const borrowedComponentOptions = useMemo(() => {
    const map = new Map();

    unreturnedLogs.forEach((log) => {
      const key = String(log.component_id || log.components?.name || log.id);
      const label =
        log.components?.name ||
        `Component #${String(log.component_id || '').slice(0, 8)}`;
      const existing = map.get(key);

      if (existing) {
        existing.totalQty += Number(log.quantity_borrowed) || 0;
        existing.logCount += 1;
      } else {
        map.set(key, {
          key,
          label,
          totalQty: Number(log.quantity_borrowed) || 0,
          logCount: 1,
        });
      }
    });

    return Array.from(map.values());
  }, [unreturnedLogs]);

  useEffect(() => {
    if (
      selectedComponentFilter !== 'ALL' &&
      !borrowedComponentOptions.some((opt) => opt.key === selectedComponentFilter)
    ) {
      setSelectedComponentFilter('ALL');
    }
  }, [borrowedComponentOptions, selectedComponentFilter]);

  const activeBorrows = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return unreturnedLogs.filter((log) => {
      const logCompKey = String(
        log.component_id || log.components?.name || log.id
      );
      const matchesDropdown =
        selectedComponentFilter === 'ALL' ||
        logCompKey === selectedComponentFilter;

      if (!matchesDropdown) return false;
      if (!query) return true;

      const borrower = (log.borrower_name || '').toLowerCase();
      const componentName = (
        log.components?.name || String(log.component_id || '')
      ).toLowerCase();

      return borrower.includes(query) || componentName.includes(query);
    });
  }, [unreturnedLogs, selectedComponentFilter, searchTerm]);

  const returnWidgets = useMemo(
    () => [
      {
        id: 'awaiting-return',
        label: isAdmin ? 'Items Awaiting Return' : 'Your Borrowed Items',
        value: activeBorrows.length,
        subtext:
          selectedComponentFilter === 'ALL'
            ? `${unreturnedLogs.length} total active record${
                unreturnedLogs.length === 1 ? '' : 's'
              }`
            : 'Filtered by selected component',
        valueClassName: 'text-emerald-400',
      },
    ],
    [
      isAdmin,
      activeBorrows.length,
      selectedComponentFilter,
      unreturnedLogs.length,
    ]
  );

  const getReturnQty = (log) => {
    const maxQty = Number(log.quantity_borrowed) || 1;
    const raw = qtyByLogId[log.id];
    if (raw === undefined || raw === '') return maxQty;
    const parsed = Number(raw);
    if (!Number.isInteger(parsed)) return maxQty;
    return Math.min(Math.max(parsed, 1), maxQty);
  };

  const handleQualityChange = (logId, value) => {
    setQualityByLogId((prev) => ({
      ...prev,
      [logId]: value,
    }));
  };

  const handleQtyChange = (logId, maxQty, value) => {
    if (value === '') {
      setQtyByLogId((prev) => ({ ...prev, [logId]: '' }));
      return;
    }
    const parsed = Math.floor(Number(value));
    if (Number.isNaN(parsed)) return;
    const clamped = Math.min(Math.max(parsed, 1), maxQty);
    setQtyByLogId((prev) => ({ ...prev, [logId]: clamped }));
  };

  const clearLogDraftState = (logId) => {
    setQtyByLogId((prev) => {
      const next = { ...prev };
      delete next[logId];
      return next;
    });
    setQualityByLogId((prev) => {
      const next = { ...prev };
      delete next[logId];
      return next;
    });
  };

  const handleReturn = async (log) => {
    const chosenQuality = qualityByLogId[log.id] || 'Good';
    const maxQty = Number(log.quantity_borrowed) || 1;
    const qtyToReturn = getReturnQty(log);

    if (qtyToReturn < 1 || qtyToReturn > maxQty) {
      alert(`Please enter a return quantity between 1 and ${maxQty}.`);
      return;
    }

    try {
      setReturningId(log.id);
      const res = await returnComponent(log.id, chosenQuality, qtyToReturn);
      alert(
        res.data?.message ||
          `Returned ${qtyToReturn} item(s) with quality "${chosenQuality}" and inventory updated!`
      );
      clearLogDraftState(log.id);
      await fetchLogs();
    } catch (err) {
      alert(
        'Error returning item: ' + (err.response?.data?.error || err.message)
      );
    } finally {
      setReturningId(null);
    }
  };

  const handleMarkLost = async (log) => {
    const itemName = log.components?.name || log.component_id;
    const maxQty = Number(log.quantity_borrowed) || 1;
    const qtyToMarkLost = getReturnQty(log);

    const confirmed = window.confirm(
      `Mark ${qtyToMarkLost} of ${maxQty} "${itemName}" borrowed by ${log.borrower_name} as LOST?`
    );
    if (!confirmed) return;

    try {
      setReturningId(log.id);
      const res = await returnComponent(log.id, 'Lost', qtyToMarkLost);
      alert(
        res.data?.message ||
          `Marked ${qtyToMarkLost} of "${itemName}" as Lost.`
      );
      clearLogDraftState(log.id);
      await fetchLogs();
    } catch (err) {
      alert(
        'Error marking item as lost: ' +
          (err.response?.data?.error || err.message)
      );
    } finally {
      setReturningId(null);
    }
  };

  return (
    <Navbar
      user={user}
      isAdmin={isAdmin}
      quickStats={quickStats}
      onLogout={onLogout}
      activePage="return"
      activeSection="return"
      onNavigate={(target, sectionId) => {
        if (target === 'return') return;
        if (onNavigate) {
          onNavigate(target, sectionId);
        } else if (onBackToDashboard) {
          onBackToDashboard();
        }
      }}
    >
      <div className="max-w-7xl mx-auto space-y-6 text-neutral-100">
        <PageHeader
          icon={RotateCcw}
          title={isAdmin ? 'Manage Active Borrows' : 'Return Borrowed Equipment'}
          subtitle={
            isAdmin
              ? 'Monitor active borrowed hardware and mark unreturned items as lost.'
              : `Showing active borrowed items for ${
                  user?.full_name || user?.email || 'your account'
                }.`
          }
          onRefresh={fetchLogs}
          refreshLabel="Refresh List"
          loading={loading}
          onBack={onBackToDashboard}
        />

        {/* Summary & Filter Bar */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <TopWidgets items={returnWidgets} columns={1} />

          <div className="bg-[#1c1c1c] p-4 rounded-lg border border-neutral-800 shadow-lg flex flex-col justify-center">
            <label
              htmlFor="borrowed-component-select"
              className="block text-xs font-semibold uppercase text-neutral-400 mb-1.5"
            >
              Borrowed Component
            </label>
            <div className="relative flex items-center">
              <Filter
                size={14}
                className="text-emerald-400 absolute left-3 z-10 pointer-events-none"
              />
              <select
                id="borrowed-component-select"
                value={selectedComponentFilter}
                onChange={(e) => setSelectedComponentFilter(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-[#141414] border border-neutral-700 rounded text-neutral-100 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              >
                <option value="ALL">
                  All Borrowed Components ({unreturnedLogs.length})
                </option>
                {borrowedComponentOptions.map((item) => (
                  <option key={item.key} value={item.key}>
                    {item.label} ({item.totalQty} out)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="md:col-span-2 bg-[#1c1c1c] p-4 rounded-lg border border-neutral-800 shadow-lg flex flex-col justify-center">
            <label className="block text-xs font-semibold uppercase text-neutral-400 mb-1.5">
              Search by Borrower or Component
            </label>
            <div className="relative flex items-center">
              <Search
                size={15}
                className="text-neutral-500 absolute left-3 z-10 pointer-events-none"
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Type student name or component (e.g. Arduino Uno, Sensor)..."
                className="w-full pl-9 pr-3 py-2 bg-[#141414] border border-neutral-700 rounded text-neutral-100 placeholder:text-neutral-500 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* Interactive Return / Lost Table */}
        <div className="bg-[#1c1c1c] p-6 rounded-lg border border-neutral-800 shadow-lg">
          <h3 className="text-base font-bold text-white mb-4">
            {isAdmin ? 'Active Borrowed Items' : 'Your Active Borrowed Items'}
          </h3>

          {loading ? (
            <p className="text-sm text-neutral-400">Loading active borrows...</p>
          ) : activeBorrows.length === 0 ? (
            <p className="text-sm text-neutral-400">
              {isAdmin
                ? 'No active borrowed items match your current view.'
                : 'You have no active borrowed items to return.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-neutral-800 bg-[#141414] text-neutral-300 text-xs uppercase">
                    <th className="p-3">Log ID</th>
                    <th className="p-3">Borrower</th>
                    <th className="p-3">Component</th>
                    <th className="p-3">Qty</th>
                    <th className="p-3">Return Qty</th>
                    {!isAdmin && <th className="p-3">Return Quality</th>}
                    <th className="p-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/80">
                  {activeBorrows.map((log) => {
                    const maxQty = Number(log.quantity_borrowed) || 1;
                    const currentQuality = qualityByLogId[log.id] || 'Good';

                    return (
                      <tr
                        key={log.id}
                        className="hover:bg-neutral-800/30 transition"
                      >
                        <td className="p-3 font-mono text-xs text-neutral-500">
                          #{String(log.id).slice(0, 8)}
                        </td>
                        <td className="p-3 font-medium text-neutral-100">
                          {log.borrower_name}
                        </td>
                        <td className="p-3 text-neutral-300">
                          {log.components?.name || log.component_id}
                        </td>
                        <td className="p-3 font-semibold text-neutral-100">
                          {maxQty}
                        </td>
                        <td className="p-3">
                          <input
                            type="number"
                            min={1}
                            max={maxQty}
                            aria-label={`Return quantity for ${
                              log.components?.name || log.id
                            }`}
                            value={qtyByLogId[log.id] ?? maxQty}
                            onChange={(e) =>
                              handleQtyChange(log.id, maxQty, e.target.value)
                            }
                            className="w-20 bg-[#141414] border border-neutral-700 rounded px-2 py-1.5 text-xs text-neutral-100 focus:outline-none focus:border-emerald-500"
                          />
                        </td>

                        {!isAdmin && (
                          <td className="p-3">
                            <select
                              aria-label={`Return quality for ${
                                log.components?.name || log.id
                              }`}
                              value={currentQuality}
                              onChange={(e) =>
                                handleQualityChange(log.id, e.target.value)
                              }
                              className="bg-[#141414] border border-neutral-700 rounded px-2.5 py-1.5 text-xs text-neutral-100 focus:outline-none focus:border-emerald-500"
                            >
                              {RETURN_QUALITIES.map((quality) => (
                                <option key={quality} value={quality}>
                                  {quality}
                                </option>
                              ))}
                            </select>
                          </td>
                        )}

                        <td className="p-3">
                          {isAdmin ? (
                            <button
                              type="button"
                              disabled={returningId === log.id}
                              onClick={() => handleMarkLost(log)}
                              className="bg-amber-950/70 hover:bg-amber-900/80 text-amber-300 border border-amber-700/60 px-3.5 py-1.5 rounded text-xs font-semibold disabled:opacity-60 transition"
                            >
                              {returningId === log.id
                                ? 'Updating...'
                                : 'Mark as Lost'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={returningId === log.id}
                              onClick={() => handleReturn(log)}
                              className="bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-1.5 rounded text-xs font-semibold disabled:opacity-60 transition"
                            >
                              {returningId === log.id
                                ? 'Returning...'
                                : 'Return Item'}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Navbar>
  );
}