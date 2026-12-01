import React, { useState, useEffect, useMemo } from 'react';
import { ShieldCheck, Search, Download } from 'lucide-react';
import {
  getComponents,
  getBorrowLogs,
  createComponent,
  deleteComponent,
  addComponent,
  exportBorrowLogsCsv,
} from '../services/api';
import { isLostLog } from '../utils/logHelpers';
import Navbar from '../components/Navbar';
import TopWidgets from '../components/TopWidgets';
import PageHeader from '../components/PageHeader';
import BorrowStatus from '../components/BorrowStatus';
import BorrowHistoryTable from '../components/BorrowHistoryTable';
import AddComponent from '../components/AddComponent';
import InventoryTable from '../components/InventoryTable';

export default function AdminControls({
  user,
  isAdmin,
  quickStats = null,
  onLogout,
  onNavigate,
  onBackToDashboard,
}) {
  const [components, setComponents] = useState([]);
  const [borrowLogs, setBorrowLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [updatingId, setUpdatingId] = useState(null);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const [compRes, logsRes] = await Promise.all([
        getComponents(),
        getBorrowLogs(),
      ]);
      setComponents(compRes.data || []);
      setBorrowLogs(logsRes.data || []);
    } catch (err) {
      console.error('Error loading admin control data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const stats = useMemo(() => {
    const active = borrowLogs.filter((l) => !l.returned_at && !isLostLog(l));
    const lost = borrowLogs.filter(isLostLog);
    const returned = borrowLogs.filter(
      (l) => Boolean(l.returned_at) && !isLostLog(l)
    );
    const damaged = borrowLogs.filter(
      (l) => String(l.return_quality || '').toLowerCase() === 'damaged'
    );
    return { active, lost, returned, damaged };
  }, [borrowLogs]);

  const liveQuickStats = useMemo(() => {
    if (loading && borrowLogs.length === 0 && quickStats) {
      return quickStats;
    }
    return {
      activeCount: stats.active.length,
      lostCount: stats.lost.length,
    };
  }, [loading, borrowLogs.length, quickStats, stats.active.length, stats.lost.length]);

  const adminWidgets = useMemo(
    () => [
      {
        id: 'catalog-items',
        label: 'Catalog Items',
        value: components.length,
        subtext: 'Registered hardware types',
        valueClassName: 'text-white',
      },
      {
        id: 'all-active-borrows',
        label: 'All Active Borrows',
        value: stats.active.length,
        subtext: 'Currently checked out',
        valueClassName: 'text-emerald-400',
      },
      {
        id: 'completed-returns',
        label: 'Completed Returns',
        value: stats.returned.length,
        subtext:
          stats.lost.length > 0
            ? `Returned (${stats.lost.length} lost)`
            : 'Total returned records',
        valueClassName: 'text-white',
      },
      {
        id: 'damaged-returns',
        label: 'Damaged Returns',
        value: stats.damaged.length,
        subtext: 'Flagged during check-in',
        valueClassName: 'text-amber-400',
      },
    ],
    [components.length, stats]
  );

  const filteredLogs = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return borrowLogs.filter((log) => {
      const lost = isLostLog(log);
      const isReturned = Boolean(log.returned_at) && !lost;
      const isActive = !log.returned_at && !lost;

      if (statusFilter === 'ACTIVE' && !isActive) return false;
      if (statusFilter === 'RETURNED' && !isReturned) return false;
      if (statusFilter === 'LOST' && !lost) return false;

      if (!query) return true;
      const statusText = lost ? 'lost' : isReturned ? 'returned' : 'borrowed';
      return [
        log.borrower_name,
        log.components?.name || log.component_id,
        log.return_quality,
        statusText,
      ]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(query));
    });
  }, [borrowLogs, statusFilter, searchTerm]);

  const runAction = async (fn, errorPrefix) => {
    try {
      await fn();
      await fetchAdminData();
    } catch (err) {
      alert(`${errorPrefix}: ${err.response?.data?.error || err.message}`);
    }
  };

  const handleAddComponent = (payload) =>
    runAction(() => createComponent(payload), 'Error adding component');

  const handleAddStock = async (id, amount) => {
    setUpdatingId(id);
    await runAction(() => addComponent(id, amount), 'Error adding stock');
    setUpdatingId(null);
  };

  const handleDeleteComponent = (id, compName) => {
    if (!window.confirm(`Delete "${compName}" from inventory?`)) return;
    return runAction(() => deleteComponent(id), 'Error deleting component');
  };

  const handleExportCsv = async () => {
    try {
      const res = await exportBorrowLogsCsv();
      const url = window.URL.createObjectURL(
        new Blob([res.data], { type: 'text/csv;charset=utf-8;' })
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = 'borrow_logs_export.csv';
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert(`Failed to export CSV: ${err.response?.data?.error || err.message}`);
    }
  };

  return (
    <Navbar
      user={user}
      isAdmin={isAdmin}
      quickStats={liveQuickStats}
      onLogout={onLogout}
      activePage="admin"
      activeSection="admin-controls"
      onNavigate={(target, sectionId) => {
        if (target === 'admin' || target === 'admin-controls') return;
        onNavigate ? onNavigate(target, sectionId) : onBackToDashboard?.();
      }}
    >
      <div className="max-w-7xl mx-auto space-y-6 text-neutral-100">
        <PageHeader
          icon={ShieldCheck}
          title="Admin Controls & System Logs"
          subtitle="Manage hardware inventory, audit all student checkouts, and export return condition logs."
          onRefresh={fetchAdminData}
          refreshLabel="Refresh Data"
          loading={loading}
          onBack={onBackToDashboard}
          extraActions={
            isAdmin && (
              <button
                type="button"
                onClick={handleExportCsv}
                className="px-3 py-1.5 rounded bg-[#1c1c1c] border border-neutral-800 hover:bg-neutral-800 hover:border-emerald-500/50 text-xs font-medium text-neutral-200 flex items-center gap-1.5 transition"
              >
                <Download size={13} className="text-emerald-400" />
                Export CSV
              </button>
            )
          }
        />

        {!isAdmin ? (
          <div className="bg-[#1c1c1c] p-6 rounded-lg border border-neutral-800 text-sm text-neutral-300">
            Admin access is required to view this page.
          </div>
        ) : (
          <>
            <TopWidgets items={adminWidgets} columns={4} />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <AddComponent onCreated={handleAddComponent} />
              <InventoryTable
                components={components}
                updatingId={updatingId}
                onAddStock={handleAddStock}
                onDelete={handleDeleteComponent}
              />
            </div>

            <div className="bg-[#1c1c1c] p-6 rounded-lg border border-neutral-800 shadow-lg space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-base font-bold text-white">
                  All Borrowers&apos; Activity ({filteredLogs.length})
                </h3>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="bg-[#141414] border border-neutral-700 rounded px-3 py-1.5 text-xs text-neutral-100 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="ACTIVE">Borrowed (Active)</option>
                    <option value="RETURNED">Returned</option>
                    <option value="LOST">Lost</option>
                  </select>

                  <div className="relative">
                    <Search
                      size={14}
                      className="text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2"
                    />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search borrower, item, quality..."
                      className="pl-8 pr-3 py-1.5 bg-[#141414] border border-neutral-700 rounded text-xs text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              </div>

              <BorrowHistoryTable
                logs={filteredLogs}
                loading={loading}
                loadingMessage="Loading borrow logs..."
                emptyMessage="No borrow logs match your current filter."
                showLogId={true}
                showCategory={false}
                showReturnQuality={true}
                renderStatus={(log) => (
                  <BorrowStatus
                    returnedAt={log.returned_at}
                    status={log.status}
                    returnQuality={log.return_quality}
                    size="sm"
                  />
                )}
              />
            </div>
          </>
        )}
      </div>
    </Navbar>
  );
}