import React, { useState, useEffect, useRef } from 'react';
import { LogOut, Camera, X } from 'lucide-react';
import ComponentHubLogo from '../assets/ComponentHubLogo.png';

const getAvatarStorageKey = (user) => {
  const identifier = user?.id || user?.email || user?.full_name || 'default';
  return `componenthub_avatar_${identifier}`;
};

const getInitials = (name) =>
  (name || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'U';

export default function Navbar({
  user,
  isAdmin,
  onLogout,
  activePage = 'dashboard',
  activeSection = 'overview',
  onNavigate,
  quickStats = null,
  children,
}) {
  const [avatarUrl, setAvatarUrl] = useState('');
  const [imgError, setImgError] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const saved = localStorage.getItem(getAvatarStorageKey(user));
    setAvatarUrl(saved || user?.avatar_url || '');
    setImgError(false);
  }, [user]);

  useEffect(() => {
    if (!confirmLogoutOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setConfirmLogoutOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmLogoutOpen]);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 128;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const resizedDataUrl = canvas.toDataURL('image/jpeg', 0.85);

        localStorage.setItem(getAvatarStorageKey(user), resizedDataUrl);
        setAvatarUrl(resizedDataUrl);
        setImgError(false);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemovePhoto = (e) => {
    e.stopPropagation();
    localStorage.removeItem(getAvatarStorageKey(user));
    setAvatarUrl('');
    setImgError(false);
  };

  const handleNavClick = (e, targetPage, anchorId) => {
    if (onNavigate) {
      e.preventDefault();
      onNavigate(targetPage, anchorId);
    }
  };

  const handleLogoutClick = () => {
    setConfirmLogoutOpen(true);
  };

  const handleConfirmLogout = () => {
    setConfirmLogoutOpen(false);
    onLogout?.();
  };

  const getItemClass = (isActive) =>
    `w-full text-left block px-3 py-2 rounded transition ${
      isActive
        ? 'bg-neutral-800/90 text-emerald-400 font-bold border-l-2 border-emerald-400'
        : 'text-neutral-300 hover:bg-neutral-800/60 hover:text-white font-normal'
    }`;

  const isAdminActive =
    activePage === 'admin' || activeSection === 'admin-controls';

  const isOverviewActive =
    !isAdminActive &&
    activePage === 'dashboard' &&
    (!activeSection || activeSection === 'overview');

  const isBorrowActive =
    !isAdminActive &&
    (activePage === 'borrowitem' ||
      (activePage === 'dashboard' && activeSection === 'borrow-catalog'));

  const isReturnActive = !isAdminActive && activePage === 'return';

  const isHistoryActive =
    !isAdminActive &&
    (activePage === 'history' ||
      (activePage === 'dashboard' && activeSection === 'borrow-history'));

  const initials = getInitials(user?.full_name);

  return (
    <div className="flex min-h-screen bg-[#121212] text-neutral-100 font-sans">
      {/* Left Sidebar locked to viewport height */}
      <aside className="w-60 h-screen sticky top-0 shrink-0 bg-[#181818] border-r border-neutral-800 flex flex-col justify-between overflow-hidden">
        <div className="flex flex-col min-h-0 flex-1">
          <div className="h-16 px-4 border-b border-neutral-800 flex items-center gap-2.5 shrink-0">
            <img
              src={ComponentHubLogo}
              alt="ComponentHub Logo"
              className="w-7 h-7 object-contain rounded-md shrink-0"
            />
            <div className="min-w-0">
              <div className="font-bold text-sm leading-tight text-white truncate">
                ComponentHub
              </div>
              <div className="text-[11px] text-neutral-400 leading-tight truncate">
                Inventory &amp; Logs
              </div>
            </div>
          </div>

          <nav className="p-3 space-y-1 text-sm overflow-y-auto flex-1">
            <a
              href="#overview"
              onClick={(e) => handleNavClick(e, 'dashboard', 'overview')}
              className={getItemClass(isOverviewActive)}
            >
              Dashboard Overview
            </a>

            <a
              href="#borrow-catalog"
              onClick={(e) => handleNavClick(e, 'borrowitem', 'borrow-catalog')}
              className={getItemClass(isBorrowActive)}
            >
              Borrow &amp; Catalog
            </a>

            <a
              href="#return"
              onClick={(e) => handleNavClick(e, 'return', 'return')}
              className={getItemClass(isReturnActive)}
            >
              Return Items
            </a>

            <a
              href="#borrow-history"
              onClick={(e) => handleNavClick(e, 'history', 'borrow-history')}
              className={getItemClass(isHistoryActive)}
            >
              Borrow History
            </a>

            {isAdmin && (
              <a
                href="#admin-controls"
                onClick={(e) => handleNavClick(e, 'admin', 'admin-controls')}
                className={getItemClass(isAdminActive)}
              >
                Admin Controls
              </a>
            )}

            {quickStats && (
              <div className="pt-4 mt-3 border-t border-neutral-800/80">
                <div className="p-2.5 rounded-md bg-[#141414] border border-neutral-800/90 text-[11px] space-y-1">
                  <div className="uppercase tracking-wider text-neutral-500 font-semibold">
                    {isAdmin ? 'Lab Snapshot' : 'Your Snapshot'}
                  </div>
                  <div className="flex items-center justify-between text-neutral-300">
                    <span>Active borrows</span>
                    <span className="font-semibold text-emerald-400">
                      {quickStats.activeCount ?? 0}
                    </span>
                  </div>
                  {typeof quickStats.lostCount === 'number' &&
                    quickStats.lostCount > 0 && (
                      <div className="flex items-center justify-between text-neutral-300">
                        <span>Lost flagged</span>
                        <span className="font-semibold text-amber-400">
                          {quickStats.lostCount}
                        </span>
                      </div>
                    )}
                </div>
              </div>
            )}
          </nav>
        </div>

        <div className="p-3 border-t border-neutral-800 shrink-0 bg-[#181818]">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            className="hidden"
          />

          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Click to upload profile picture"
                className="relative group w-9 h-9 rounded-full shrink-0 focus:outline-none"
              >
                {avatarUrl && !imgError ? (
                  <img
                    src={avatarUrl}
                    alt={user?.full_name || 'User avatar'}
                    onError={() => setImgError(true)}
                    className="w-9 h-9 rounded-full object-cover border border-neutral-700 group-hover:border-emerald-400 transition"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-emerald-950 border border-emerald-700/60 text-emerald-300 text-xs font-bold flex items-center justify-center group-hover:border-emerald-400 transition">
                    {initials}
                  </div>
                )}

                <span className="absolute inset-0 rounded-full bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                  <Camera size={13} className="text-white" />
                </span>
              </button>

              <div className="min-w-0 text-xs">
                <div className="font-medium text-neutral-200 truncate">
                  {user?.full_name}
                </div>
                <div className="capitalize text-emerald-400/90 truncate">
                  {user?.role}
                </div>
              </div>
            </div>

            {avatarUrl && !imgError && (
              <button
                type="button"
                onClick={handleRemovePhoto}
                title="Remove custom photo"
                className="p-1 rounded text-neutral-500 hover:text-red-300 hover:bg-neutral-800/70 transition shrink-0"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 bg-[#121212]">
        <header className="h-16 bg-[#181818] border-b border-neutral-800 px-6 flex items-center justify-between gap-3">
          <h1 className="text-lg font-bold text-white leading-none truncate">
            {isAdminActive
              ? 'Admin Controls & Logs'
              : isBorrowActive
                ? 'Borrow & Catalog'
                : isReturnActive
                  ? 'Return Items'
                  : isHistoryActive
                    ? 'Borrow History'
                    : isAdmin
                      ? 'Admin Dashboard'
                      : 'Dashboard'}
          </h1>

          <div className="flex items-center gap-2.5 shrink-0">
            {user?.role && (
              <span className="px-2.5 py-1 rounded-full bg-neutral-800/90 border border-neutral-700/70 text-[11px] font-medium capitalize text-emerald-400">
                {user.role}
              </span>
            )}

            <button
              type="button"
              onClick={handleLogoutClick}
              className="px-3 py-1.5 rounded bg-red-950/80 hover:bg-red-900 border border-red-800/70 text-red-200 text-xs font-medium flex items-center gap-1 transition"
            >
              <LogOut size={14} /> Logout
            </button>
          </div>
        </header>

        <main className="flex-1 p-6">{children}</main>
      </div>

      {confirmLogoutOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setConfirmLogoutOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-lg bg-[#181818] border border-neutral-800 p-5 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1">
              <h2 className="text-base font-bold text-white">
                Log out of ComponentHub?
              </h2>
              <p className="text-xs text-neutral-400">
                Pressing "Yes" will log you out of your current session. Continue?
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmLogoutOpen(false)}
                className="px-3 py-1.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-medium transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmLogout}
                className="px-3 py-1.5 rounded bg-red-900 hover:bg-red-800 border border-red-700/70 text-red-100 text-xs font-medium transition"
              >
                Yes, Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}