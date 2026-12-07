import { query, run } from './client.js';
import { assertNonEmptyString } from './errors.js';

/**
 * Read a persisted application setting by key.
 * @param {string} key
 * @param {string|null} [defaultValue]
 * @returns {Promise<string|null>}
 */
export async function getSetting(key, defaultValue = null) {
  const cleanKey = assertNonEmptyString(key, 'key', 'getSetting');
  const rows = await query(`SELECT value FROM app_settings WHERE key = ? LIMIT 1;`, [cleanKey]);
  return rows.length > 0 ? rows[0].value : defaultValue;
}

/**
 * Insert or update an application setting.
 * @param {string} key
 * @param {string|number|boolean} value
 */
export async function setSetting(key, value) {
  const cleanKey = assertNonEmptyString(key, 'key', 'setSetting');
  const now = new Date().toISOString();
  await run(
    `INSERT OR REPLACE INTO app_settings (key, value, updated_at) VALUES (?, ?, ?);`,
    [cleanKey, String(value), now]
  );
}

/**
 * Delete an application setting by key.
 * @param {string} key
 */
export async function deleteSetting(key) {
  const cleanKey = assertNonEmptyString(key, 'key', 'deleteSetting');
  await run(`DELETE FROM app_settings WHERE key = ?;`, [cleanKey]);
}
