import React from 'react';
import BorrowStatus from './BorrowStatus';

export default function RecentBorrow({
  logs = [],
  isAdmin = false,
  loading = false,
}) {
  return (
    <div className="bg-[#1c1c1c] p-5 rounded-lg shadow-lg border border-neutral-800 h-full flex flex-col">
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <h2 className="text-base font-bold text-white">
            {isAdmin
              ? 'Recent Student Borrow Activity'
              : 'Your Recent Borrow Activity'}
          </h2>
          <p className="text-xs text-neutral-400">
            {isAdmin
              ? 'All checkouts and returns across students'
              : 'Your latest checkouts and returns'}
          </p>
        </div>

        {logs.length > 0 && (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 tabular-nums shrink-0">
            {logs.length} {logs.length === 1 ? 'entry' : 'entries'}
          </span>
        )}
      </div>

      {loading && logs.length === 0 ? (
        <p className="text-xs text-neutral-500">Loading recent activity...</p>
      ) : logs.length === 0 ? (
        <p className="text-xs text-neutral-500">
          {isAdmin
            ? 'No borrow logs recorded yet.'
            : 'No borrow logs recorded for your account yet.'}
        </p>
      ) : (
        <div className="overflow-auto max-h-72 rounded border border-neutral-800/70">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 z-10 bg-[#141414] border-b border-neutral-800 text-[11px] uppercase text-neutral-400">
              <tr>
                <th className="py-2 px-3">Log</th>
                <th className="py-2 px-2">Borrower &amp; Item</th>
                <th className="py-2 px-2">Status</th>
                <th className="py-2 px-3 text-center">Qty</th>
                <th className="py-2 px-3">Returned At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/80 bg-[#1c1c1c]">
              {logs.map((log) => (
                <tr
                  key={log.id}
                  className="hover:bg-neutral-800/35 transition"
                >
                  <td className="py-2.5 px-3 font-mono text-neutral-500 whitespace-nowrap">
                    #{String(log.id).slice(0, 6)}
                  </td>
                  <td className="py-2.5 px-2">
                    <div className="font-semibold text-neutral-100">
                      {log.borrower_name}
                    </div>
                    <div className="text-neutral-400">
                      {log.components?.name || log.component_id}
                      {log.components?.category
                        ? ` • ${log.components.category}`
                        : ''}
                    </div>
                  </td>
                  <td className="py-2.5 px-2 whitespace-nowrap">
                    <BorrowStatus
                      returnedAt={log.returned_at}
                      status={log.status}
                      returnQuality={log.return_quality}
                      size="xs"
                    />
                  </td>
                  <td className="py-2.5 px-3 text-center font-semibold text-neutral-100 tabular-nums whitespace-nowrap">
                    {log.quantity_borrowed}
                  </td>
                  <td className="py-2.5 px-3 text-neutral-400 whitespace-nowrap">
                    {log.returned_at
                      ? new Date(log.returned_at).toLocaleString()
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}