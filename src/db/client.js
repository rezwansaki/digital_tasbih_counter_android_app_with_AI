import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import { defineCustomElements as defineJeepSqlite } from 'jeep-sqlite/loader';
import { DB_NAME, DB_VERSION, DEFAULT_TASBIHS } from './constants.js';
import { DatabaseError } from './errors.js';
import { SCHEMA_SQL } from './schema.js';

const sqliteConnection = new SQLiteConnection(CapacitorSQLite);

let dbInstance = null;
let initPromise = null;
let webStoreInitialized = false;
let writeQueue = Promise.resolve();

function getPlatform() {
  return Capacitor.getPlatform();
}

function isWebPlatform() {
  return getPlatform() === 'web';
}

function toDatabaseError(operation, err) {
  if (err instanceof DatabaseError) {
    return err;
  }
  const message = err instanceof Error ? err.message : String(err);
  return new DatabaseError(`Database error during ${operation}: ${message}`, {
    code: 'SQLITE_ERROR',
    operation,
    cause: err,
  });
}

function waitForDomReady() {
  if (typeof document === 'undefined' || document.readyState !== 'loading') {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    document.addEventListener('DOMContentLoaded', () => resolve(), { once: true });
  });
}

async function ensureWebStore() {
  if (!isWebPlatform() || webStoreInitialized) {
    return;
  }

  await waitForDomReady();
  await defineJeepSqlite(window);

  let jeepEl = document.querySelector('jeep-sqlite');
  if (!jeepEl) {
    jeepEl = document.createElement('jeep-sqlite');
    jeepEl.setAttribute('autoSave', 'true');
    jeepEl.setAttribute('wasmPath', '/assets');
    document.body.appendChild(jeepEl);
  }

  await customElements.whenDefined('jeep-sqlite');
  await sqliteConnection.initWebStore();
  webStoreInitialized = true;
}

/**
 * Guard db.open() on web against unhandled WASM rejections inside jeep-sqlite
 * that can otherwise leave Database.open() unsettled forever.
 */
async function openDatabaseSafely(db) {
  if (!isWebPlatform() || typeof window === 'undefined') {
    await db.open();
    return;
  }

  let rejectionHandler = null;
  let timeoutId = null;

  try {
    await new Promise((resolve, reject) => {
      let settled = false;
      const fail = (err) => {
        if (settled) return;
        settled = true;
        reject(err);
      };

      rejectionHandler = (event) => {
        const reason = event?.reason;
        const msg = reason instanceof Error ? reason.message : String(reason ?? '');
        if (/wasm|WebAssembly|sql-wasm|Aborted|LinkError/i.test(msg)) {
          event.preventDefault();
          fail(reason instanceof Error ? reason : new Error(msg));
        }
      };

      window.addEventListener('unhandledrejection', rejectionHandler);

      timeoutId = window.setTimeout(() => {
        fail(new Error('Timed out while opening Web SQLite (jeep-sqlite / sql-wasm.wasm).'));
      }, 15000);

      db.open().then(
        () => {
          if (settled) return;
          settled = true;
          resolve();
        },
        (err) => fail(err)
      );
    });
  } finally {
    if (timeoutId !== null) {
      window.clearTimeout(timeoutId);
    }
    if (rejectionHandler !== null) {
      window.removeEventListener('unhandledrejection', rejectionHandler);
    }
  }
}

/**
 * Flush the IndexedDB web store when running in browser preview.
 * On Android native SQLite writes directly to disk, so this is a safe no-op.
 */
export async function persistDatabase() {
  if (!isWebPlatform() || !webStoreInitialized || !dbInstance) {
    return;
  }
  try {
    await sqliteConnection.saveToStore(DB_NAME);
  } catch (err) {
    throw toDatabaseError('persistDatabase', err);
  }
}

async function seedDefaultData(db) {
  const countRes = await db.query('SELECT COUNT(*) AS count FROM tasbih_items;');
  const existingCount = Number(countRes?.values?.[0]?.count ?? 0);
  const now = new Date().toISOString();

  if (existingCount === 0) {
    await db.beginTransaction();
    try {
      for (const item of DEFAULT_TASBIHS) {
        await db.run(
          `INSERT INTO tasbih_items (
            name, meaning, target_count, current_count, current_cycle,
            total_count, is_preset, is_active, sort_order, created_at, updated_at
          ) VALUES (?, ?, ?, 0, 1, 0, ?, ?, ?, ?, ?);`,
          [
            item.name,
            item.meaning,
            item.targetCount,
            item.isPreset,
            item.isActive,
            item.sortOrder,
            now,
            now,
          ],
          false
        );
      }

      const activeRes = await db.query(
        'SELECT id FROM tasbih_items WHERE is_active = 1 ORDER BY id ASC LIMIT 1;'
      );
      const activeId = activeRes?.values?.[0]?.id;
      if (activeId !== undefined) {
        await db.run(
          `INSERT OR REPLACE INTO app_settings (key, value, updated_at) VALUES (?, ?, ?);`,
          ['active_tasbih_id', String(activeId), now],
          false
        );
      }

      await db.commitTransaction();
    } catch (err) {
      await db.rollbackTransaction().catch(() => {});
      throw err;
    }
    return;
  }

  // Ensure at least one Tasbih remains marked active if existing rows have none.
  const activeRes = await db.query('SELECT id FROM tasbih_items WHERE is_active = 1 LIMIT 1;');
  if (!activeRes?.values?.length) {
    const firstRes = await db.query(
      'SELECT id FROM tasbih_items ORDER BY sort_order ASC, id ASC LIMIT 1;'
    );
    const firstId = firstRes?.values?.[0]?.id;
    if (firstId !== undefined) {
      await db.run(
        'UPDATE tasbih_items SET is_active = 1, updated_at = ? WHERE id = ?;',
        [now, firstId],
        true
      );
    }
  }
}

async function openAndInitialize() {
  try {
    await ensureWebStore();

    await sqliteConnection.checkConnectionsConsistency();
    const connCheck = await sqliteConnection.isConnection(DB_NAME, false);

    const db = connCheck?.result
      ? await sqliteConnection.retrieveConnection(DB_NAME, false)
      : await sqliteConnection.createConnection(
          DB_NAME,
          false,
          'no-encryption',
          DB_VERSION,
          false
        );

    const openCheck = await db.isDBOpen();
    if (!openCheck?.result) {
      await openDatabaseSafely(db);
    }

    await db.execute('PRAGMA foreign_keys = ON;', false);
    await db.execute(SCHEMA_SQL, true);

    dbInstance = db;
    await seedDefaultData(db);
    await persistDatabase();

    return db;
  } catch (err) {
    dbInstance = null;
    throw toDatabaseError('initDatabase', err);
  }
}

/**
 * Initialize the `sakina_tasbih` SQLite database, tables, and default presets.
 * Safe to call multiple times concurrently; returns the active connection.
 */
export async function initDatabase() {
  if (dbInstance) {
    try {
      const openCheck = await dbInstance.isDBOpen();
      if (openCheck?.result) {
        return dbInstance;
      }
    } catch {
      dbInstance = null;
    }
  }

  if (!initPromise) {
    initPromise = openAndInitialize().finally(() => {
      initPromise = null;
    });
  }

  return initPromise;
}

function enqueueWrite(task) {
  const next = writeQueue.then(task, task);
  writeQueue = next.catch(() => {});
  return next;
}

/**
 * Execute a read-only SQL query and return normalized row objects.
 * @param {string} statement
 * @param {unknown[]} [values]
 * @returns {Promise<Record<string, any>[]>}
 */
export async function query(statement, values = []) {
  try {
    const db = await initDatabase();
    const res = await db.query(statement, values);
    return Array.isArray(res?.values) ? res.values : [];
  } catch (err) {
    throw toDatabaseError('query', err);
  }
}

/**
 * Execute a write SQL statement (INSERT/UPDATE/DELETE) and persist on web.
 * @param {string} statement
 * @param {unknown[]} [values]
 * @param {{ transaction?: boolean, persist?: boolean }} [options]
 * @returns {Promise<{ changes: number, lastId: number, values: any[] }>}
 */
export async function run(statement, values = [], options = {}) {
  const { transaction = true, persist = true } = options;
  return enqueueWrite(async () => {
    try {
      const db = await initDatabase();
      const res = await db.run(statement, values, transaction);
      if (persist) {
        await persistDatabase();
      }
      return {
        changes: Number(res?.changes?.changes ?? 0),
        lastId: Number(res?.changes?.lastId ?? -1),
        values: Array.isArray(res?.changes?.values) ? res.changes.values : [],
      };
    } catch (err) {
      throw toDatabaseError('run', err);
    }
  });
}

/**
 * Execute multiple SQL statements atomically inside a single transaction.
 * Inside `callback`, use the provided `tx.query` and `tx.run` helpers
 * (which automatically disable nested transactions).
 * @template T
 * @param {(tx: {
 *   query: (statement: string, values?: unknown[]) => Promise<Record<string, any>[]>,
 *   run: (statement: string, values?: unknown[]) => Promise<{ changes: number, lastId: number, values: any[] }>
 * }) => Promise<T>} callback
 * @returns {Promise<T>}
 */
export async function withTransaction(callback) {
  return enqueueWrite(async () => {
    const db = await initDatabase();
    let active = false;
    try {
      await db.beginTransaction();
      active = true;

      const tx = {
        async query(statement, values = []) {
          const res = await db.query(statement, values);
          return Array.isArray(res?.values) ? res.values : [];
        },
        async run(statement, values = []) {
          const res = await db.run(statement, values, false);
          return {
            changes: Number(res?.changes?.changes ?? 0),
            lastId: Number(res?.changes?.lastId ?? -1),
            values: Array.isArray(res?.changes?.values) ? res.changes.values : [],
          };
        },
      };

      const result = await callback(tx);
      await db.commitTransaction();
      active = false;
      await persistDatabase();
      return result;
    } catch (err) {
      if (active) {
        await db.rollbackTransaction().catch(() => {});
      }
      throw toDatabaseError('withTransaction', err);
    }
  });
}

/**
 * Flush pending web store writes and close the database connection cleanly.
 */
export async function closeDatabase() {
  try {
    if (!dbInstance) {
      return;
    }
    await persistDatabase();
    const connCheck = await sqliteConnection.isConnection(DB_NAME, false);
    if (connCheck?.result) {
      await sqliteConnection.closeConnection(DB_NAME, false);
    }
    dbInstance = null;
  } catch (err) {
    throw toDatabaseError('closeDatabase', err);
  }
}

/**
 * Inspect current database connection status for diagnostics.
 */
export async function getDatabaseStatus() {
  try {
    const isOpenRes = dbInstance ? await dbInstance.isDBOpen() : { result: false };
    return {
      database: DB_NAME,
      version: DB_VERSION,
      platform: getPlatform(),
      initialized: Boolean(dbInstance),
      isOpen: Boolean(isOpenRes?.result),
    };
  } catch (err) {
    throw toDatabaseError('getDatabaseStatus', err);
  }
}
