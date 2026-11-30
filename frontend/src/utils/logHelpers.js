export const isLostLog = (log) =>
  log?.status === 'Lost' ||
  String(log?.return_quality || '').toLowerCase() === 'lost';

export const getLogState = (log) => {
  if (isLostLog(log)) return 'lost';
  if (log?.returned_at || log?.status === 'Returned') return 'returned';
  return 'borrowed';
};