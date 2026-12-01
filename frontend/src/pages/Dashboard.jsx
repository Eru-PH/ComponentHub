import React, { useState, useEffect, useMemo } from 'react';
import { LayoutDashboard } from 'lucide-react';
import { getComponents, getBorrowLogs } from '../services/api';
import Navbar from '../components/Navbar';
import TopWidgets from '../components/TopWidgets';
import PageHeader from '../components/PageHeader';
import MostBorrowed from '../components/MostBorrowed';
import RecentBorrow from '../components/RecentBorrow';
import ReturnItem from './ReturnItem';
import BorrowItem from './BorrowItem';
import BorrowHistory from './BorrowHistory';
import AdminControls from './AdminControls';
import StockCategory from '../components/StockCategory';

const isLostLog = (log) =>
  log.status === 'Lost' || log.return_quality === 'Lost';

const normalizeValue = (val) => String(val || '').trim().toLowerCase();

export default function Dashboard({ user, onLogout }) {
  const isAdmin = (user?.role || '').toLowerCase() === 'admin';

  const [studentSection, setStudentSection] = useState('overview');
  const [currentPage, setCurrentPage] = useState('dashboard');

  const [components, setComponents] = useState([]);
  const [borrowLogs, setBorrowLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [compRes, logsRes] = await Promise.all([
        getComponents(),
        getBorrowLogs(),
      ]);
      setComponents(compRes.data || []);
      setBorrowLogs(logsRes.data || []);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const visibleBorrowLogs = useMemo(() => {
    if (!user) return [];

    const allowedBorrowers = [
      user?.borrower_key,
      user?.full_name,
      user?.email,
    ]
      .map(normalizeValue)
      .filter(Boolean);

    return borrowLogs.filter((log) => {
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
  }, [borrowLogs, user]);

  // Admins see all borrowers' logs; students see their own
  const scopedBorrowLogs = useMemo(
    () => (isAdmin ? borrowLogs : visibleBorrowLogs),
    [isAdmin, borrowLogs, visibleBorrowLogs]
  );

  const recentActivityLogs = useMemo(() => {
    return isAdmin ? scopedBorrowLogs : scopedBorrowLogs.slice(0, 6);
  }, [isAdmin, scopedBorrowLogs]);

  const activeBorrows = useMemo(
    () => scopedBorrowLogs.filter((log) => !log.returned_at && !isLostLog(log)),
    [scopedBorrowLogs]
  );

  const lostBorrows = useMemo(
    () => scopedBorrowLogs.filter((log) => isLostLog(log)),
    [scopedBorrowLogs]
  );

  const returnedBorrows = useMemo(
    () =>
      scopedBorrowLogs.filter(
        (log) => Boolean(log.returned_at) && !isLostLog(log)
      ),
    [scopedBorrowLogs]
  );

  const totalStock = useMemo(
    () =>
      components.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
    [components]
  );

  const quickStats = useMemo(
    () => ({
      activeCount: activeBorrows.length,
      lostCount: lostBorrows.length,
    }),
    [activeBorrows.length, lostBorrows.length]
  );

  const dashboardWidgets = useMemo(
    () => [
      {
        id: 'total-stock',
        label: 'Total Stock Units',
        value: totalStock,
        subtext: `${components.length} component types`,
        valueClassName: 'text-white',
      },
      {
        id: 'active-borrows',
        label: isAdmin ? 'Active Borrows' : 'Your Active Borrows',
        value: activeBorrows.length,
        subtext: 'Currently checked out',
        valueClassName: 'text-emerald-400',
      },
      {
        id: 'returned-items',
        label: isAdmin ? 'Returned Items' : 'Your Returned Items',
        value: returnedBorrows.length,
        subtext:
          lostBorrows.length > 0
            ? `Completed returns (${lostBorrows.length} lost)`
            : 'Completed returns',
        valueClassName: 'text-white',
      },
      {
        id: 'borrow-logs',
        label: isAdmin ? 'Total Borrow Logs' : 'Your Borrow Logs',
        value: scopedBorrowLogs.length,
        subtext: isAdmin ? 'All recorded checkouts' : 'Your recorded checkouts',
        valueClassName: 'text-white',
      },
    ],
    [
      totalStock,
      components.length,
      isAdmin,
      activeBorrows.length,
      returnedBorrows.length,
      lostBorrows.length,
      scopedBorrowLogs.length,
    ]
  );

  const handleNavigate = (target, sectionOrAnchor) => {
    if (
      target === 'admin' ||
      target === 'admin-controls' ||
      sectionOrAnchor === 'admin-controls'
    ) {
      setCurrentPage('admin');
      return;
    }

    if (target === 'return') {
      setCurrentPage('return');
      return;
    }

    if (target === 'borrowitem' || sectionOrAnchor === 'borrow-catalog') {
      setCurrentPage('borrowitem');
      setStudentSection('borrow-catalog');
      return;
    }

    if (target === 'history' || sectionOrAnchor === 'borrow-history') {
      setCurrentPage('history');
      setStudentSection('borrow-history');
      return;
    }

    setCurrentPage('dashboard');
    if (sectionOrAnchor) {
      setStudentSection(sectionOrAnchor);
    } else {
      setStudentSection('overview');
    }
  };

  const handleBackToDashboard = () => {
    setCurrentPage('dashboard');
    setStudentSection('overview');
    fetchDashboardData();
  };

  if (currentPage === 'admin') {
    return (
      <AdminControls
        user={user}
        isAdmin={isAdmin}
        onLogout={onLogout}
        onNavigate={handleNavigate}
        onBackToDashboard={handleBackToDashboard}
      />
    );
  }

  if (currentPage === 'return') {
    return (
      <ReturnItem
        user={user}
        isAdmin={isAdmin}
        onLogout={onLogout}
        onNavigate={handleNavigate}
        onBackToDashboard={handleBackToDashboard}
      />
    );
  }

  if (currentPage === 'borrowitem') {
    return (
      <BorrowItem
        user={user}
        isAdmin={isAdmin}
        onLogout={onLogout}
        onNavigate={handleNavigate}
        onBackToDashboard={handleBackToDashboard}
      />
    );
  }

  if (currentPage === 'history') {
    return (
      <BorrowHistory
        user={user}
        isAdmin={isAdmin}
        onLogout={onLogout}
        onNavigate={handleNavigate}
        onBackToDashboard={handleBackToDashboard}
      />
    );
  }

  return (
    <Navbar
      user={user}
      isAdmin={isAdmin}
      studentSection={studentSection}
      onSelectStudentSection={setStudentSection}
      quickStats={quickStats}
      onLogout={onLogout}
      activePage="dashboard"
      activeSection={studentSection}
      onNavigate={handleNavigate}
    >
      <div className="max-w-7xl mx-auto space-y-6 text-neutral-100">
        <div className="animate-card-in" style={{ animationDelay: '0ms' }}>
          <PageHeader
            icon={LayoutDashboard}
            title={isAdmin ? 'Admin Dashboard' : 'Dashboard Overview'}
            subtitle={
              isAdmin
                ? `System inventory overview and all student borrow/return activity (${user?.full_name || user?.email || 'Admin'}).`
                : `Overview of electronics inventory and your personal borrow/return activity (${user?.full_name || user?.email || 'User'}).`
            }
            onRefresh={fetchDashboardData}
            refreshLabel="Refresh Data"
            loading={loading}
          />
        </div>

        <div className="animate-card-in" style={{ animationDelay: '60ms' }}>
          <TopWidgets items={dashboardWidgets} columns={4} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div
            className="lg:col-span-6 animate-card-in"
            style={{ animationDelay: '120ms' }}
          >
            <StockCategory components={components} />
          </div>

          <div
            className="lg:col-span-6 animate-card-in"
            style={{ animationDelay: '160ms' }}
          >
            <MostBorrowed logs={scopedBorrowLogs} loading={loading} />
          </div>
        </div>

        <div className="animate-card-in" style={{ animationDelay: '210ms' }}>
          <RecentBorrow
            logs={recentActivityLogs}
            isAdmin={isAdmin}
            loading={loading}
          />
        </div>
      </div>
    </Navbar>
  );
}