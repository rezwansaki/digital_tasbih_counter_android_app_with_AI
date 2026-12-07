import { query, run, withTransaction } from './client.js';
import { buildTimestampParts, getLocalDateString } from './dateUtils.js';
import {
  DatabaseError,
  assertNonEmptyString,
  assertNonNegativeInt,
  assertPositiveInt,
} from './errors.js';

function mapHistoryRow(row) {
  return {
    id: Number(row.id),
    tasbihId: Number(row.tasbih_id),
    tasbihName: row.tasbih_name,
    countValue: Number(row.count_value),
    targetCount: Number(row.target_count),
    cycleNumber: Number(row.cycle_number),
    isCompleted: Boolean(row.is_completed),
    recordedDate: row.recorded_date,
    recordedTime: row.recorded_time,
    recordedAt: row.recorded_at,
    notes: row.notes ?? '',
  };
}

/**
 * Create a new counting history entry with date and time.
 * @param {object} input
 * @param {number} input.tasbihId
 * @param {string} [input.tasbihName]
 * @param {number} input.countValue
 * @param {number} input.targetCount
 * @param {number} [input.cycleNumber]
 * @param {boolean} [input.isCompleted]
 * @param {Date|string} [input.recordedAt]
 * @param {string} [input.notes]
 */
export async function createHistoryEntry({
  tasbihId,
  tasbihName,
  countValue,
  targetCount,
  cycleNumber = 1,
  isCompleted,
  recordedAt,
  notes = '',
}) {
  const validTasbihId = assertPositiveInt(tasbihId, 'tasbihId', 'createHistoryEntry');
  const validCount = assertNonNegativeInt(countValue, 'countValue', 'createHistoryEntry');
  const validTarget = assertPositiveInt(targetCount, 'targetCount', 'createHistoryEntry');
  const validCycle = assertPositiveInt(cycleNumber, 'cycleNumber', 'createHistoryEntry');
  const completedFlag =
    typeof isCompleted === 'boolean' ? (isCompleted ? 1 : 0) : validCount >= validTarget ? 1 : 0;
  const cleanNotes = typeof notes === 'string' ? notes.trim() : '';
  const ts = buildTimestampParts(recordedAt ?? new Date());

  return withTransaction(async (tx) => {
    const tasbihRows = await tx.query(`SELECT id, name FROM tasbih_items WHERE id = ? LIMIT 1;`, [
      validTasbihId,
    ]);
    if (tasbihRows.length === 0) {
      throw new DatabaseError(`Cannot create history entry: Tasbih ${validTasbihId} not found.`, {
        code: 'NOT_FOUND',
        operation: 'createHistoryEntry',
      });
    }

    const resolvedName =
      typeof tasbihName === 'string' && tasbihName.trim().length > 0
        ? tasbihName.trim()
        : tasbihRows[0].name;

    const insertRes = await tx.run(
      `INSERT INTO tasbih_history (
        tasbih_id, tasbih_name, count_value, target_count, cycle_number,
        is_completed, recorded_date, recorded_time, recorded_at, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        validTasbihId,
        resolvedName,
        validCount,
        validTarget,
        validCycle,
        completedFlag,
        ts.recordedDate,
        ts.recordedTime,
        ts.recordedAt,
        cleanNotes,
      ]
    );

    const created = await tx.query(`SELECT * FROM tasbih_history WHERE id = ? LIMIT 1;`, [
      insertRes.lastId,
    ]);
    return mapHistoryRow(created[0]);
  });
}

/**
 * Fetch counting history entries ordered newest first, with optional filters.
 * @param {object} [options]
 * @param {number} [options.tasbihId]
 * @param {string} [options.recordedDate]
 * @param {boolean} [options.completedOnly]
 * @param {number} [options.limit]
 * @param {number} [options.offset]
 */
export async function getHistoryEntries({
  tasbihId,
  recordedDate,
  completedOnly,
  limit = 100,
  offset = 0,
} = {}) {
  const conditions = [];
  const params = [];

  if (tasbihId !== undefined) {
    conditions.push('tasbih_id = ?');
    params.push(assertPositiveInt(tasbihId, 'tasbihId', 'getHistoryEntries'));
  }
  if (recordedDate !== undefined) {
    conditions.push('recorded_date = ?');
    params.push(assertNonEmptyString(recordedDate, 'recordedDate', 'getHistoryEntries'));
  }
  if (completedOnly === true) {
    conditions.push('is_completed = 1');
  }

  const validLimit = assertPositiveInt(limit, 'limit', 'getHistoryEntries');
  const validOffset = assertNonNegativeInt(offset, 'offset', 'getHistoryEntries');
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const rows = await query(
    `SELECT * FROM tasbih_history
     ${whereClause}
     ORDER BY recorded_date DESC, recorded_at DESC, id DESC
     LIMIT ? OFFSET ?;`,
    [...params, validLimit, validOffset]
  );

  return rows.map(mapHistoryRow);
}

/**
 * Fetch a single history entry by ID, or null if not found.
 * @param {number} id
 */
export async function getHistoryById(id) {
  const validId = assertPositiveInt(id, 'id', 'getHistoryById');
  const rows = await query(`SELECT * FROM tasbih_history WHERE id = ? LIMIT 1;`, [validId]);
  return rows.length > 0 ? mapHistoryRow(rows[0]) : null;
}

/**
 * Aggregate total counts and completed cycles for a given local date (defaults to today).
 * @param {string} [dateStr]
 */
export async function getDailySummary(dateStr = getLocalDateString()) {
  const validDate = assertNonEmptyString(dateStr, 'dateStr', 'getDailySummary');
  const rows = await query(
    `SELECT
       COALESCE(SUM(count_value), 0) AS total_count,
       COALESCE(SUM(CASE WHEN is_completed = 1 THEN 1 ELSE 0 END), 0) AS completed_cycles,
       COUNT(*) AS entry_count
     FROM tasbih_history
     WHERE recorded_date = ?;`,
    [validDate]
  );

  const row = rows[0] ?? {};
  return {
    date: validDate,
    totalCount: Number(row.total_count ?? 0),
    completedCycles: Number(row.completed_cycles ?? 0),
    entryCount: Number(row.entry_count ?? 0),
  };
}

/**
 * Fetch history entries grouped by local date (Today, Yesterday, or YYYY-MM-DD).
 * @param {{ limit?: number }} [options]
 */
export async function getHistoryGroupedByDate({ limit = 100 } = {}) {
  const entries = await getHistoryEntries({ limit });
  const today = getLocalDateString(new Date());
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = getLocalDateString(yesterdayDate);

  const groups = new Map();
  for (const entry of entries) {
    if (!groups.has(entry.recordedDate)) {
      let label = entry.recordedDate;
      if (entry.recordedDate === today) {
        label = 'Today';
      } else if (entry.recordedDate === yesterday) {
        label = 'Yesterday';
      }
      groups.set(entry.recordedDate, {
        date: entry.recordedDate,
        label,
        entries: [],
      });
    }
    groups.get(entry.recordedDate).entries.push(entry);
  }

  return Array.from(groups.values());
}

/**
 * Update an existing history entry.
 * @param {number} id
 * @param {object} updates
 */
export async function updateHistoryEntry(id, updates = {}) {
  const validId = assertPositiveInt(id, 'id', 'updateHistoryEntry');
  const fields = [];
  const params = [];

  if (updates.countValue !== undefined) {
    fields.push('count_value = ?');
    params.push(assertNonNegativeInt(updates.countValue, 'countValue', 'updateHistoryEntry'));
  }
  if (updates.targetCount !== undefined) {
    fields.push('target_count = ?');
    params.push(assertPositiveInt(updates.targetCount, 'targetCount', 'updateHistoryEntry'));
  }
  if (updates.cycleNumber !== undefined) {
    fields.push('cycle_number = ?');
    params.push(assertPositiveInt(updates.cycleNumber, 'cycleNumber', 'updateHistoryEntry'));
  }
  if (updates.isCompleted !== undefined) {
    fields.push('is_completed = ?');
    params.push(updates.isCompleted ? 1 : 0);
  }
  if (updates.notes !== undefined) {
    fields.push('notes = ?');
    params.push(typeof updates.notes === 'string' ? updates.notes.trim() : '');
  }

  if (fields.length === 0) {
    const existing = await getHistoryById(validId);
    if (!existing) {
      throw new DatabaseError(`History entry with id ${validId} not found.`, {
        code: 'NOT_FOUND',
        operation: 'updateHistoryEntry',
      });
    }
    return existing;
  }

  params.push(validId);

  return withTransaction(async (tx) => {
    const existing = await tx.query(`SELECT * FROM tasbih_history WHERE id = ? LIMIT 1;`, [
      validId,
    ]);
    if (existing.length === 0) {
      throw new DatabaseError(`History entry with id ${validId} not found.`, {
        code: 'NOT_FOUND',
        operation: 'updateHistoryEntry',
      });
    }

    await tx.run(`UPDATE tasbih_history SET ${fields.join(', ')} WHERE id = ?;`, params);
    const updated = await tx.query(`SELECT * FROM tasbih_history WHERE id = ? LIMIT 1;`, [validId]);
    return mapHistoryRow(updated[0]);
  });
}

/**
 * Delete a single history entry by ID.
 * @param {number} id
 */
export async function deleteHistoryEntry(id) {
  const validId = assertPositiveInt(id, 'id', 'deleteHistoryEntry');
  const res = await run(`DELETE FROM tasbih_history WHERE id = ?;`, [validId]);
  if (res.changes === 0) {
    throw new DatabaseError(`History entry with id ${validId} not found.`, {
      code: 'NOT_FOUND',
      operation: 'deleteHistoryEntry',
    });
  }
  return true;
}

/**
 * Delete all history entries, or filter by Tasbih ID / cutoff date.
 * @param {{ tasbihId?: number, beforeDate?: string }} [options]
 */
export async function clearHistory({ tasbihId, beforeDate } = {}) {
  const conditions = [];
  const params = [];

  if (tasbihId !== undefined) {
    conditions.push('tasbih_id = ?');
    params.push(assertPositiveInt(tasbihId, 'tasbihId', 'clearHistory'));
  }
  if (beforeDate !== undefined) {
    conditions.push('recorded_date < ?');
    params.push(assertNonEmptyString(beforeDate, 'beforeDate', 'clearHistory'));
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const res = await run(`DELETE FROM tasbih_history ${whereClause};`, params);
  return res.changes;
}
