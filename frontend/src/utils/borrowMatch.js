function normalizeText(value) {
  return String(value || '').trim().toLowerCase();
}

export function getBorrowerCandidates(user) {
  if (!user) return [];

  return [
    user.full_name,
    user.name,
    user.email,
    user.borrower_key,
    user.student_id,
  ]
    .map(normalizeText)
    .filter(Boolean);
}

export function isLogForUser(log, user) {
  if (!log || !user) return false;

  // 1. Match by user_id when both sides have one
  if (log.user_id != null && user.id != null) {
    if (String(log.user_id) === String(user.id)) {
      return true;
    }
  }

  // 2. Fallback to borrower_name matched against known user identifiers
  const logBorrowerName = normalizeText(log.borrower_name);
  if (!logBorrowerName) return false;

  const candidates = getBorrowerCandidates(user);
  return candidates.includes(logBorrowerName);
}