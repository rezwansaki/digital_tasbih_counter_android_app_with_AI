import { query, run, withTransaction } from './client.js';
import { buildTimestampParts } from './dateUtils.js';
import {
  DatabaseError,
  assertNonEmptyString,
  assertNonNegativeInt,
  assertPositiveInt,
} from './errors.js';

function mapTasbihRow(row) {
  return {
    id: Number(row.id),
    name: row.name,
    meaning: row.meaning ?? '',
    targetCount: Number(row.target_count),
    currentCount: Number(row.current_count),
    currentCycle: Number(row.current_cycle),
    totalCount: Number(row.total_count),
    isPreset: Boolean(row.is_preset),
    isActive: Boolean(row.is_active),
    sortOrder: Number(row.sort_order),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Fetch all Tasbih items ordered by sort order and creation order.
 */
export async function getAllTasbihs() {
  const rows = await query(
    `SELECT * FROM tasbih_items ORDER BY sort_order ASC, id ASC;`
  );
  return rows.map(mapTasbihRow);
}

/**
 * Fetch a single Tasbih item by ID, or null if not found.
 * @param {number} id
 */
export async function getTasbihById(id) {
  const validId = assertPositiveInt(id, 'id', 'getTasbihById');
  const rows = await query(`SELECT * FROM tasbih_items WHERE id = ? LIMIT 1;`, [validId]);
  return rows.length > 0 ? mapTasbihRow(rows[0]) : null;
}

/**
 * Fetch the currently active Tasbih item (falling back to the first item).
 */
export async function getActiveTasbih() {
  const activeRows = await query(
    `SELECT * FROM tasbih_items WHERE is_active = 1 ORDER BY id ASC LIMIT 1;`
  );
  if (activeRows.length > 0) {
    return mapTasbihRow(activeRows[0]);
  }
  const fallbackRows = await query(
    `SELECT * FROM tasbih_items ORDER BY sort_order ASC, id ASC LIMIT 1;`
  );
  return fallbackRows.length > 0 ? mapTasbihRow(fallbackRows[0]) : null;
}

/**
 * Create a new custom Tasbih option.
 * @param {object} input
 * @param {string} input.name
 * @param {string} [input.meaning]
 * @param {number} [input.targetCount]
 * @param {number} [input.currentCount]
 * @param {number} [input.currentCycle]
 * @param {boolean} [input.setActive]
 */
export async function createTasbih({
  name,
  meaning = '',
  targetCount = 33,
  currentCount = 0,
  currentCycle = 1,
  setActive = false,
}) {
  const cleanName = assertNonEmptyString(name, 'name', 'createTasbih');
  const cleanMeaning = typeof meaning === 'string' ? meaning.trim() : '';
  const validTarget = assertPositiveInt(targetCount, 'targetCount', 'createTasbih');
  const validCount = assertNonNegativeInt(currentCount, 'currentCount', 'createTasbih');
  const validCycle = assertPositiveInt(currentCycle, 'currentCycle', 'createTasbih');
  const now = new Date().toISOString();

  return withTransaction(async (tx) => {
    const existing = await tx.query(
      `SELECT id FROM tasbih_items WHERE LOWER(name) = LOWER(?) LIMIT 1;`,
      [cleanName]
    );
    if (existing.length > 0) {
      throw new DatabaseError(`A Tasbih named "${cleanName}" already exists.`, {
        code: 'DUPLICATE_ENTRY',
        operation: 'createTasbih',
      });
    }

    const maxOrderRes = await tx.query(
      `SELECT COALESCE(MAX(sort_order), 0) AS max_order FROM tasbih_items;`
    );
    const nextSortOrder = Number(maxOrderRes[0]?.max_order ?? 0) + 1;

    if (setActive) {
      await tx.run(`UPDATE tasbih_items SET is_active = 0, updated_at = ?;`, [now]);
    }

    const insertRes = await tx.run(
      `INSERT INTO tasbih_items (
        name, meaning, target_count, current_count, current_cycle,
        total_count, is_preset, is_active, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?);`,
      [
        cleanName,
        cleanMeaning,
        validTarget,
        validCount,
        validCycle,
        validCount,
        setActive ? 1 : 0,
        nextSortOrder,
        now,
        now,
      ]
    );

    if (setActive) {
      await tx.run(
        `INSERT OR REPLACE INTO app_settings (key, value, updated_at) VALUES (?, ?, ?);`,
        ['active_tasbih_id', String(insertRes.lastId), now]
      );
    }

    const createdRows = await tx.query(`SELECT * FROM tasbih_items WHERE id = ? LIMIT 1;`, [
      insertRes.lastId,
    ]);
    return mapTasbihRow(createdRows[0]);
  });
}

/**
 * Update a Tasbih item's fields (name, meaning, targetCount, currentCount, currentCycle, totalCount).
 * @param {number} id
 * @param {object} updates
 */
export async function updateTasbih(id, updates = {}) {
  const validId = assertPositiveInt(id, 'id', 'updateTasbih');
  const fields = [];
  const params = [];

  if (updates.name !== undefined) {
    fields.push('name = ?');
    params.push(assertNonEmptyString(updates.name, 'name', 'updateTasbih'));
  }
  if (updates.meaning !== undefined) {
    fields.push('meaning = ?');
    params.push(typeof updates.meaning === 'string' ? updates.meaning.trim() : '');
  }
  if (updates.targetCount !== undefined) {
    fields.push('target_count = ?');
    params.push(assertPositiveInt(updates.targetCount, 'targetCount', 'updateTasbih'));
  }
  if (updates.currentCount !== undefined) {
    fields.push('current_count = ?');
    params.push(assertNonNegativeInt(updates.currentCount, 'currentCount', 'updateTasbih'));
  }
  if (updates.currentCycle !== undefined) {
    fields.push('current_cycle = ?');
    params.push(assertPositiveInt(updates.currentCycle, 'currentCycle', 'updateTasbih'));
  }
  if (updates.totalCount !== undefined) {
    fields.push('total_count = ?');
    params.push(assertNonNegativeInt(updates.totalCount, 'totalCount', 'updateTasbih'));
  }

  if (fields.length === 0) {
    const current = await getTasbihById(validId);
    if (!current) {
      throw new DatabaseError(`Tasbih with id ${validId} not found.`, {
        code: 'NOT_FOUND',
        operation: 'updateTasbih',
      });
    }
    return current;
  }

  const now = new Date().toISOString();
  fields.push('updated_at = ?');
  params.push(now, validId);

  return withTransaction(async (tx) => {
    const existing = await tx.query(`SELECT * FROM tasbih_items WHERE id = ? LIMIT 1;`, [validId]);
    if (existing.length === 0) {
      throw new DatabaseError(`Tasbih with id ${validId} not found.`, {
        code: 'NOT_FOUND',
        operation: 'updateTasbih',
      });
    }

    await tx.run(`UPDATE tasbih_items SET ${fields.join(', ')} WHERE id = ?;`, params);
    const updated = await tx.query(`SELECT * FROM tasbih_items WHERE id = ? LIMIT 1;`, [validId]);
    return mapTasbihRow(updated[0]);
  });
}

/**
 * Update custom target count for a Tasbih item.
 * @param {number} id
 * @param {number} targetCount
 */
export async function updateTasbihTarget(id, targetCount) {
  return updateTasbih(id, { targetCount });
}

/**
 * Save individual count/cycle values for a Tasbih item.
 * @param {number} id
 * @param {{ currentCount: number, currentCycle?: number, totalCount?: number }} counts
 */
export async function updateTasbihCount(id, { currentCount, currentCycle, totalCount }) {
  return updateTasbih(id, { currentCount, currentCycle, totalCount });
}

/**
 * Atomically increment a Tasbih's count by 1 (rolling over to next cycle after reaching target)
 * and optionally record a completed history entry when target is reached.
 * @param {number} id
 * @param {{ recordHistoryOnComplete?: boolean }} [options]
 */
export async function incrementTasbihCount(id, { recordHistoryOnComplete = true } = {}) {
  const validId = assertPositiveInt(id, 'id', 'incrementTasbihCount');

  return withTransaction(async (tx) => {
    const rows = await tx.query(`SELECT * FROM tasbih_items WHERE id = ? LIMIT 1;`, [validId]);
    if (rows.length === 0) {
      throw new DatabaseError(`Tasbih with id ${validId} not found.`, {
        code: 'NOT_FOUND',
        operation: 'incrementTasbihCount',
      });
    }

    const item = mapTasbihRow(rows[0]);
    let nextCount;
    let nextCycle = item.currentCycle;
    let completedCycleNow = false;

    if (item.currentCount >= item.targetCount) {
      nextCount = 1;
      nextCycle = item.currentCycle + 1;
    } else {
      nextCount = item.currentCount + 1;
    }

    if (nextCount === item.targetCount) {
      completedCycleNow = true;
    }

    const nextTotal = item.totalCount + 1;
    const { recordedDate, recordedTime, recordedAt } = buildTimestampParts(new Date());

    await tx.run(
      `UPDATE tasbih_items
       SET current_count = ?, current_cycle = ?, total_count = ?, updated_at = ?
       WHERE id = ?;`,
      [nextCount, nextCycle, nextTotal, recordedAt, validId]
    );

    let historyEntry = null;
    if (recordHistoryOnComplete && completedCycleNow) {
      const histRes = await tx.run(
        `INSERT INTO tasbih_history (
          tasbih_id, tasbih_name, count_value, target_count, cycle_number,
          is_completed, recorded_date, recorded_time, recorded_at, notes
        ) VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, '');`,
        [
          item.id,
          item.name,
          nextCount,
          item.targetCount,
          nextCycle,
          recordedDate,
          recordedTime,
          recordedAt,
        ]
      );
      historyEntry = {
        id: histRes.lastId,
        tasbihId: item.id,
        tasbihName: item.name,
        countValue: nextCount,
        targetCount: item.targetCount,
        cycleNumber: nextCycle,
        isCompleted: true,
        recordedDate,
        recordedTime,
        recordedAt,
        notes: '',
      };
    }

    const updatedRows = await tx.query(`SELECT * FROM tasbih_items WHERE id = ? LIMIT 1;`, [validId]);
    return {
      tasbih: mapTasbihRow(updatedRows[0]),
      completedCycle: completedCycleNow,
      historyEntry,
    };
  });
}

/**
 * Reset a Tasbih's active count to 0 (and optionally cycle back to 1 or log partial progress).
 * @param {number} id
 * @param {{ resetCycle?: boolean, logPartialIfNonZero?: boolean }} [options]
 */
export async function resetTasbihCount(
  id,
  { resetCycle = false, logPartialIfNonZero = false } = {}
) {
  const validId = assertPositiveInt(id, 'id', 'resetTasbihCount');

  return withTransaction(async (tx) => {
    const rows = await tx.query(`SELECT * FROM tasbih_items WHERE id = ? LIMIT 1;`, [validId]);
    if (rows.length === 0) {
      throw new DatabaseError(`Tasbih with id ${validId} not found.`, {
        code: 'NOT_FOUND',
        operation: 'resetTasbihCount',
      });
    }

    const item = mapTasbihRow(rows[0]);
    const { recordedDate, recordedTime, recordedAt } = buildTimestampParts(new Date());

    if (logPartialIfNonZero && item.currentCount > 0 && item.currentCount < item.targetCount) {
      await tx.run(
        `INSERT INTO tasbih_history (
          tasbih_id, tasbih_name, count_value, target_count, cycle_number,
          is_completed, recorded_date, recorded_time, recorded_at, notes
        ) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, '');`,
        [
          item.id,
          item.name,
          item.currentCount,
          item.targetCount,
          item.currentCycle,
          recordedDate,
          recordedTime,
          recordedAt,
        ]
      );
    }

    const nextCycle = resetCycle ? 1 : item.currentCycle;
    await tx.run(
      `UPDATE tasbih_items
       SET current_count = 0, current_cycle = ?, updated_at = ?
       WHERE id = ?;`,
      [nextCycle, recordedAt, validId]
    );

    const updatedRows = await tx.query(`SELECT * FROM tasbih_items WHERE id = ? LIMIT 1;`, [validId]);
    return mapTasbihRow(updatedRows[0]);
  });
}

/**
 * Mark a specific Tasbih item as the active/selected Tasbih.
 * @param {number} id
 */
export async function setActiveTasbih(id) {
  const validId = assertPositiveInt(id, 'id', 'setActiveTasbih');
  const now = new Date().toISOString();

  return withTransaction(async (tx) => {
    const rows = await tx.query(`SELECT * FROM tasbih_items WHERE id = ? LIMIT 1;`, [validId]);
    if (rows.length === 0) {
      throw new DatabaseError(`Tasbih with id ${validId} not found.`, {
        code: 'NOT_FOUND',
        operation: 'setActiveTasbih',
      });
    }

    await tx.run(`UPDATE tasbih_items SET is_active = 0, updated_at = ?;`, [now]);
    await tx.run(`UPDATE tasbih_items SET is_active = 1, updated_at = ? WHERE id = ?;`, [
      now,
      validId,
    ]);
    await tx.run(
      `INSERT OR REPLACE INTO app_settings (key, value, updated_at) VALUES (?, ?, ?);`,
      ['active_tasbih_id', String(validId), now]
    );

    const updatedRows = await tx.query(`SELECT * FROM tasbih_items WHERE id = ? LIMIT 1;`, [validId]);
    return mapTasbihRow(updatedRows[0]);
  });
}

/**
 * Delete a Tasbih item (and cascade-delete its history entries).
 * Automatically promotes another Tasbih to active if the deleted item was active.
 * @param {number} id
 */
export async function deleteTasbih(id) {
  const validId = assertPositiveInt(id, 'id', 'deleteTasbih');
  const now = new Date().toISOString();

  return withTransaction(async (tx) => {
    const rows = await tx.query(`SELECT * FROM tasbih_items WHERE id = ? LIMIT 1;`, [validId]);
    if (rows.length === 0) {
      throw new DatabaseError(`Tasbih with id ${validId} not found.`, {
        code: 'NOT_FOUND',
        operation: 'deleteTasbih',
      });
    }

    const wasActive = Boolean(rows[0].is_active);
    await tx.run(`DELETE FROM tasbih_items WHERE id = ?;`, [validId]);

    if (wasActive) {
      const remaining = await tx.query(
        `SELECT id FROM tasbih_items ORDER BY sort_order ASC, id ASC LIMIT 1;`
      );
      if (remaining.length > 0) {
        const nextActiveId = Number(remaining[0].id);
        await tx.run(`UPDATE tasbih_items SET is_active = 1, updated_at = ? WHERE id = ?;`, [
          now,
          nextActiveId,
        ]);
        await tx.run(
          `INSERT OR REPLACE INTO app_settings (key, value, updated_at) VALUES (?, ?, ?);`,
          ['active_tasbih_id', String(nextActiveId), now]
        );
      } else {
        await tx.run(`DELETE FROM app_settings WHERE key = ?;`, ['active_tasbih_id']);
      }
    }

    return true;
  });
}
