import {
  clearHistory,
  createTasbih,
  deleteHistoryEntry,
  deleteTasbih,
  getActiveTasbih,
  getAllTasbihs,
  getDailySummary,
  getHistoryGroupedByDate,
  getSetting,
  incrementTasbihCount,
  initDatabase,
  resetTasbihCount,
  setActiveTasbih,
  setSetting,
  updateTasbihTarget,
} from '../db/index.js';
import { renderBottomNav } from './components/bottomNav.js';
import { renderHistoryView } from './components/historyView.js';
import { RING_CIRCUMFERENCE, renderHomeView } from './components/homeView.js';
import { renderActiveModal } from './components/modals.js';
import { escapeHtml } from './escapeHtml.js';
import {
  isDarkActive,
  loadAndApplyTheme,
  saveThemePreference,
  toggleLightDarkTheme,
} from './theme.js';

const state = {
  activeTab: 'home',
  loading: true,
  error: null,
  tasbihs: [],
  activeTasbih: null,
  dailySummary: { date: '', totalCount: 0, completedCycles: 0, entryCount: 0 },
  historyGroups: [],
  settings: {
    theme: 'system',
    autoRecordCycles: true,
    logPartialOnReset: true,
  },
  modal: null,
};

let rootEl = null;

function parseBoolSetting(value, fallback) {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return fallback;
}

function getFriendlyErrorMessage(err) {
  if (err && typeof err.message === 'string' && err.message.trim().length > 0) {
    return err.message;
  }
  return 'An unexpected error occurred while accessing local storage.';
}

async function refreshData() {
  const [tasbihs, activeTasbih, dailySummary, historyGroups] = await Promise.all([
    getAllTasbihs(),
    getActiveTasbih(),
    getDailySummary(),
    getHistoryGroupedByDate({ limit: 150 }),
  ]);

  state.tasbihs = tasbihs;
  state.activeTasbih = activeTasbih;
  state.dailySummary = dailySummary;
  state.historyGroups = historyGroups;
}

function patchHomeCounterDom(tasbih) {
  const countEl = document.getElementById('current-count');
  const targetEl = document.getElementById('target-count');
  const cycleEl = document.getElementById('cycle-badge');
  const progressTextEl = document.getElementById('progress-text');
  const linearBarEl = document.getElementById('linear-progress-bar');
  const linearTrackEl = document.getElementById('linear-progress-track');
  const ringEl = document.getElementById('ring-progress');

  if (!countEl || !ringEl || !tasbih) {
    render();
    return;
  }

  const ratio = tasbih.targetCount > 0 ? Math.min(tasbih.currentCount / tasbih.targetCount, 1) : 0;
  const pct = Math.round(ratio * 100);

  countEl.textContent = String(tasbih.currentCount);
  if (targetEl) targetEl.textContent = String(tasbih.targetCount);
  if (cycleEl) cycleEl.textContent = `Cycle ${tasbih.currentCycle}`;
  if (progressTextEl) {
    progressTextEl.textContent = `${tasbih.currentCount} / ${tasbih.targetCount} (${pct}%)`;
  }
  if (linearBarEl) linearBarEl.style.width = `${pct}%`;
  if (linearTrackEl) {
    linearTrackEl.setAttribute('aria-valuenow', String(tasbih.currentCount));
    linearTrackEl.setAttribute('aria-valuemax', String(tasbih.targetCount));
  }
  ringEl.style.strokeDashoffset = (RING_CIRCUMFERENCE * (1 - ratio)).toFixed(2);
}

function renderLoadingShell() {
  return `
    <div class="min-h-screen max-w-md mx-auto flex flex-col items-center justify-center gap-gutter-md px-page-margin bg-light-surface dark:bg-dark-surface">
      <div class="w-10 h-10 rounded-full border-4 border-light-surface-container-high dark:border-dark-surface-container-high border-t-light-primary dark:border-t-dark-primary animate-spin" role="status" aria-label="Loading"></div>
      <div class="text-center flex flex-col gap-gutter-xs">
        <p class="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">Digital Tasbih Counter</p>
        <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Preparing your Tasbih counter…</p>
      </div>
    </div>
  `;
}

function renderErrorBanner() {
  if (!state.error) return '';
  return `
    <div role="alert" class="mx-page-margin mt-gutter-sm p-gutter-sm px-gutter-md rounded-lg bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container flex items-center justify-between gap-gutter-sm">
      <div class="flex items-center gap-gutter-sm min-w-0">
        <span class="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">error</span>
        <span class="font-body text-body-md truncate">${escapeHtml(state.error)}</span>
      </div>
      <div class="flex items-center gap-gutter-xs shrink-0">
        <button
          type="button"
          data-action="retry-load"
          class="px-gutter-sm py-gutter-xs rounded-full font-label text-label-md underline"
        >
          Retry
        </button>
        <button
          type="button"
          data-action="dismiss-error"
          aria-label="Dismiss error"
          class="inline-flex items-center justify-center w-7 h-7 rounded-full"
        >
          <span class="material-symbols-outlined text-label-lg" aria-hidden="true">close</span>
        </button>
      </div>
    </div>
  `;
}

function focusModalIfOpen() {
  if (!state.modal) return;
  const dialog = document.querySelector('[role="dialog"]');
  if (!dialog) return;
  const firstInput = dialog.querySelector('input:not([type="hidden"]), button[data-action="close-modal"]');
  if (firstInput instanceof HTMLElement) {
    firstInput.focus();
  }
}

function openModal(modalConfig) {
  state.modal = modalConfig;
  render();
  focusModalIfOpen();
}

function render() {
  if (!rootEl) return;

  if (state.loading) {
    rootEl.innerHTML = renderLoadingShell();
    return;
  }

  const isDark = isDarkActive();
  const mainScreenHtml =
    state.activeTab === 'history'
      ? renderHistoryView({
          dailySummary: state.dailySummary,
          historyGroups: state.historyGroups,
          isDark,
        })
      : renderHomeView({
          tasbihs: state.tasbihs,
          activeTasbih: state.activeTasbih,
          isDark,
        });

  rootEl.innerHTML = `
    <div class="min-h-screen max-w-md mx-auto flex flex-col justify-between bg-light-surface dark:bg-dark-surface transition-colors duration-surface-enter ease-surface-enter">
      ${renderErrorBanner()}
      ${mainScreenHtml}
      ${renderBottomNav(state.activeTab)}
    </div>
    ${renderActiveModal(state)}
  `;
}

async function handleTapCount() {
  if (!state.activeTasbih) return;
  try {
    const result = await incrementTasbihCount(state.activeTasbih.id, {
      recordHistoryOnComplete: state.settings.autoRecordCycles,
    });
    state.activeTasbih = result.tasbih;
    state.tasbihs = state.tasbihs.map((t) => (t.id === result.tasbih.id ? result.tasbih : t));
    state.error = null;

    if (state.activeTab === 'home') {
      patchHomeCounterDom(result.tasbih);
    } else {
      render();
    }

    if (result.completedCycle) {
      const [dailySummary, historyGroups] = await Promise.all([
        getDailySummary(),
        getHistoryGroupedByDate({ limit: 150 }),
      ]);
      state.dailySummary = dailySummary;
      state.historyGroups = historyGroups;
    }
  } catch (err) {
    state.error = getFriendlyErrorMessage(err);
    render();
  }
}

async function handleResetCount() {
  if (!state.activeTasbih) return;
  try {
    const updated = await resetTasbihCount(state.activeTasbih.id, {
      resetCycle: false,
      logPartialIfNonZero: state.settings.logPartialOnReset,
    });
    state.activeTasbih = updated;
    await refreshData();
    state.error = null;
    render();
  } catch (err) {
    state.error = getFriendlyErrorMessage(err);
    render();
  }
}

async function handleSelectTasbih(tasbihId) {
  if (state.activeTasbih && state.activeTasbih.id === tasbihId) return;
  try {
    const selected = await setActiveTasbih(tasbihId);
    state.activeTasbih = selected;
    state.tasbihs = state.tasbihs.map((item) => ({
      ...item,
      isActive: item.id === selected.id,
    }));
    state.error = null;
    render();
  } catch (err) {
    state.error = getFriendlyErrorMessage(err);
    render();
  }
}

async function handleToggleTheme() {
  try {
    const next = await toggleLightDarkTheme();
    state.settings.theme = next;
    render();
  } catch (err) {
    state.error = getFriendlyErrorMessage(err);
    render();
  }
}

async function handleDeleteTasbih(id) {
  try {
    await deleteTasbih(id);
    await refreshData();
    if (state.modal?.type === 'settings') {
      state.modal.error = null;
    }
    render();
  } catch (err) {
    if (state.modal) {
      state.modal.error = getFriendlyErrorMessage(err);
    } else {
      state.error = getFriendlyErrorMessage(err);
    }
    render();
  }
}

async function handleDeleteHistory(id) {
  try {
    await deleteHistoryEntry(id);
    state.modal = null;
    await refreshData();
    render();
  } catch (err) {
    state.error = getFriendlyErrorMessage(err);
    state.modal = null;
    render();
  }
}

async function handleClearHistory() {
  try {
    await clearHistory();
    state.modal = null;
    await refreshData();
    render();
  } catch (err) {
    state.error = getFriendlyErrorMessage(err);
    state.modal = null;
    render();
  }
}

function findHistoryEntryById(id) {
  for (const group of state.historyGroups) {
    const match = group.entries.find((entry) => entry.id === id);
    if (match) return match;
  }
  return null;
}

async function bootstrap() {
  state.loading = true;
  state.error = null;
  render();

  try {
    await initDatabase();
    const [themePref, autoRecord, logPartial] = await Promise.all([
      loadAndApplyTheme(() => render()),
      getSetting('auto_record_cycles', 'true'),
      getSetting('log_partial_on_reset', 'true'),
    ]);
    state.settings.theme = themePref;
    state.settings.autoRecordCycles = parseBoolSetting(autoRecord, true);
    state.settings.logPartialOnReset = parseBoolSetting(logPartial, true);

    await refreshData();
  } catch (err) {
    state.error = getFriendlyErrorMessage(err);
  } finally {
    state.loading = false;
    render();
  }
}

function attachEventListeners() {
  rootEl.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    // Close modal only when clicking the backdrop itself or a close-modal button
    if (target.id === 'modal-backdrop') {
      state.modal = null;
      render();
      return;
    }

    const navBtn = target.closest('[data-nav-tab]');
    if (navBtn) {
      const nextTab = navBtn.getAttribute('data-nav-tab');
      if (nextTab === 'home' || nextTab === 'history') {
        state.activeTab = nextTab;
        if (nextTab === 'history') {
          void refreshData()
            .then(() => render())
            .catch((err) => {
              state.error = getFriendlyErrorMessage(err);
              render();
            });
        } else {
          render();
        }
      }
      return;
    }

    const chipBtn = target.closest('[data-tasbih-id]');
    if (chipBtn) {
      const id = Number(chipBtn.getAttribute('data-tasbih-id'));
      if (Number.isInteger(id) && id > 0) {
        void handleSelectTasbih(id);
      }
      return;
    }

    const historyCard = target.closest('[data-history-id]');
    if (historyCard) {
      const id = Number(historyCard.getAttribute('data-history-id'));
      const entry = findHistoryEntryById(id);
      if (entry) {
        openModal({ type: 'history-detail', data: entry });
      }
      return;
    }

    const presetBtn = target.closest('[data-target-preset]');
    if (presetBtn) {
      const val = presetBtn.getAttribute('data-target-preset');
      const input = document.getElementById('target-input');
      if (input && val) {
        input.value = val;
        document.querySelectorAll('[data-target-preset]').forEach((btn) => {
          const isMatch = btn.getAttribute('data-target-preset') === val;
          btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
          btn.classList.toggle('bg-light-secondary-container', isMatch);
          btn.classList.toggle('dark:bg-dark-secondary-container', isMatch);
          btn.classList.toggle('text-light-on-secondary-container', isMatch);
          btn.classList.toggle('dark:text-dark-on-secondary-container', isMatch);
          btn.classList.toggle('bg-light-surface-container-low', !isMatch);
          btn.classList.toggle('dark:bg-dark-surface-container-low', !isMatch);
          btn.classList.toggle('text-light-on-surface-variant', !isMatch);
          btn.classList.toggle('dark:text-dark-on-surface-variant', !isMatch);
        });
      }
      return;
    }

    const themeChoiceBtn = target.closest('[data-theme-choice]');
    if (themeChoiceBtn) {
      const choice = themeChoiceBtn.getAttribute('data-theme-choice');
      if (choice) {
        void saveThemePreference(choice)
          .then((saved) => {
            state.settings.theme = saved;
            render();
          })
          .catch((err) => {
            if (state.modal) {
              state.modal.error = getFriendlyErrorMessage(err);
            } else {
              state.error = getFriendlyErrorMessage(err);
            }
            render();
          });
      }
      return;
    }

    const deleteTasbihBtn = target.closest('[data-delete-tasbih-id]');
    if (deleteTasbihBtn) {
      const id = Number(deleteTasbihBtn.getAttribute('data-delete-tasbih-id'));
      if (Number.isInteger(id) && id > 0) {
        void handleDeleteTasbih(id);
      }
      return;
    }

    const deleteHistoryBtn = target.closest('[data-delete-history-id]');
    if (deleteHistoryBtn) {
      const id = Number(deleteHistoryBtn.getAttribute('data-delete-history-id'));
      if (Number.isInteger(id) && id > 0) {
        void handleDeleteHistory(id);
      }
      return;
    }

    const actionEl = target.closest('[data-action]');
    if (!actionEl) return;

    const action = actionEl.getAttribute('data-action');
    switch (action) {
      case 'tap-count':
        void handleTapCount();
        break;
      case 'reset-count':
        void handleResetCount();
        break;
      case 'toggle-theme':
        void handleToggleTheme();
        break;
      case 'open-target':
        openModal({ type: 'target', error: null });
        break;
      case 'open-add-tasbih':
        openModal({ type: 'add-tasbih', error: null });
        break;
      case 'open-settings':
        openModal({ type: 'settings', error: null });
        break;
      case 'open-clear-history':
        openModal({ type: 'clear-history' });
        break;
      case 'confirm-clear-history':
        void handleClearHistory();
        break;
      case 'close-modal':
        state.modal = null;
        render();
        break;
      case 'retry-load':
        void bootstrap();
        break;
      case 'dismiss-error':
        state.error = null;
        render();
        break;
      default:
        break;
    }
  });

  rootEl.addEventListener('change', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    const toggleKey = target.getAttribute('data-setting-toggle');
    if (!toggleKey) return;

    const checked = target.checked;
    if (toggleKey === 'autoRecordCycles') {
      state.settings.autoRecordCycles = checked;
      void setSetting('auto_record_cycles', String(checked)).catch((err) => {
        state.error = getFriendlyErrorMessage(err);
        render();
      });
    } else if (toggleKey === 'logPartialOnReset') {
      state.settings.logPartialOnReset = checked;
      void setSetting('log_partial_on_reset', String(checked)).catch((err) => {
        state.error = getFriendlyErrorMessage(err);
        render();
      });
    }
  });

  rootEl.addEventListener('submit', (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    event.preventDefault();

    if (form.id === 'target-form' && state.activeTasbih) {
      const formData = new FormData(form);
      const nextTarget = Number(formData.get('targetCount'));
      if (!Number.isInteger(nextTarget) || nextTarget <= 0) {
        state.modal = { type: 'target', error: 'Please enter a positive target count.' };
        render();
        return;
      }

      void updateTasbihTarget(state.activeTasbih.id, nextTarget)
        .then(async (updated) => {
          state.activeTasbih = updated;
          state.modal = null;
          await refreshData();
          render();
        })
        .catch((err) => {
          state.modal = { type: 'target', error: getFriendlyErrorMessage(err) };
          render();
        });
      return;
    }

    if (form.id === 'add-tasbih-form') {
      const formData = new FormData(form);
      const name = String(formData.get('name') ?? '').trim();
      const meaning = String(formData.get('meaning') ?? '').trim();
      const targetCount = Number(formData.get('targetCount'));

      if (!name) {
        state.modal = { type: 'add-tasbih', error: 'Please enter a Tasbih phrase.' };
        render();
        return;
      }
      if (!Number.isInteger(targetCount) || targetCount <= 0) {
        state.modal = { type: 'add-tasbih', error: 'Please enter a positive target count.' };
        render();
        return;
      }

      void createTasbih({ name, meaning, targetCount, setActive: true })
        .then(async (created) => {
          state.activeTasbih = created;
          state.modal = null;
          await refreshData();
          render();
        })
        .catch((err) => {
          state.modal = { type: 'add-tasbih', error: getFriendlyErrorMessage(err) };
          render();
        });
    }
  });

  rootEl.addEventListener('keydown', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (event.key === 'Enter' || event.key === ' ') {
      const historyCard = target.closest('[data-history-id]');
      if (historyCard) {
        event.preventDefault();
        historyCard.click();
      }
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && state.modal) {
      state.modal = null;
      render();
    }
  });
}

export function initApp() {
  rootEl = document.getElementById('app');
  if (!rootEl) {
    throw new Error('Root #app element not found.');
  }
  attachEventListeners();
  void bootstrap();
}
