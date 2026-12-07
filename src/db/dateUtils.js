/**
 * Format a Date into local YYYY-MM-DD.
 * @param {Date} [date]
 * @returns {string}
 */
export function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Format a Date into local HH:mm:ss.
 * @param {Date} [date]
 * @returns {string}
 */
export function getLocalTimeString(date = new Date()) {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

/**
 * Build date, time, and ISO timestamp parts from a Date or ISO string.
 * @param {Date|string} [input]
 */
export function buildTimestampParts(input = new Date()) {
  const date = input instanceof Date ? input : new Date(input);
  const validDate = Number.isNaN(date.getTime()) ? new Date() : date;
  return {
    recordedDate: getLocalDateString(validDate),
    recordedTime: getLocalTimeString(validDate),
    recordedAt: validDate.toISOString(),
  };
}
