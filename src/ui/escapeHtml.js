/**
 * Escape HTML special characters before interpolating user data into templates.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Format HH:mm:ss (24h) or ISO timestamp to 12-hour display (e.g., "05:18 AM").
 * @param {string} recordedTime
 * @param {string} [recordedAt]
 * @returns {string}
 */
export function formatDisplayTime(recordedTime, recordedAt) {
  if (typeof recordedTime === 'string' && /^\d{2}:\d{2}/.test(recordedTime)) {
    const [hStr, mStr] = recordedTime.split(':');
    const hour24 = Number(hStr);
    const minute = mStr ?? '00';
    if (!Number.isNaN(hour24)) {
      const period = hour24 >= 12 ? 'PM' : 'AM';
      const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
      return `${String(hour12).padStart(2, '0')}:${minute} ${period}`;
    }
  }
  if (recordedAt) {
    const date = new Date(recordedAt);
    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
  }
  return '';
}

/**
 * Format YYYY-MM-DD into a human-friendly label ("Today", "Yesterday", or "Dec 3, 2026").
 * @param {string} dateStr
 * @param {string} [presetLabel]
 * @returns {string}
 */
export function formatDateHeading(dateStr, presetLabel) {
  if (presetLabel === 'Today' || presetLabel === 'Yesterday') {
    return presetLabel;
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr ?? ''));
  if (!match) {
    return String(dateStr ?? '');
  }
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}
