export { DB_NAME, DB_VERSION, DEFAULT_TASBIHS } from './constants.js';
export { DatabaseError } from './errors.js';
export { getLocalDateString, getLocalTimeString, buildTimestampParts } from './dateUtils.js';
export {
  initDatabase,
  persistDatabase,
  closeDatabase,
  getDatabaseStatus,
} from './client.js';
export {
  getAllTasbihs,
  getTasbihById,
  getActiveTasbih,
  createTasbih,
  updateTasbih,
  updateTasbihTarget,
  updateTasbihCount,
  incrementTasbihCount,
  resetTasbihCount,
  setActiveTasbih,
  deleteTasbih,
} from './tasbihRepository.js';
export {
  createHistoryEntry,
  getHistoryEntries,
  getHistoryById,
  getDailySummary,
  getHistoryGroupedByDate,
  updateHistoryEntry,
  deleteHistoryEntry,
  clearHistory,
} from './historyRepository.js';
export { getSetting, setSetting, deleteSetting } from './settingsRepository.js';
