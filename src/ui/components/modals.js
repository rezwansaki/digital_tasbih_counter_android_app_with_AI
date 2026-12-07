import { escapeHtml, formatDateHeading, formatDisplayTime } from '../escapeHtml.js';

function wrapModal(title, bodyHtml) {
  return `
    <div
      id="modal-backdrop"
      class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-light-scrim/40 dark:bg-dark-scrim/60 p-0 sm:p-gutter-md"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="${escapeHtml(title)}"
        class="w-full max-w-md rounded-t-xl sm:rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/40 dark:border-dark-outline-variant/40 p-gutter-lg pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-gutter-lg shadow-xl flex flex-col gap-gutter-md max-h-[85vh] overflow-y-auto"
      >
        <div class="flex items-center justify-between gap-gutter-md">
          <h2 class="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">${escapeHtml(title)}</h2>
          <button
            type="button"
            data-action="close-modal"
            aria-label="Close dialog"
            class="inline-flex items-center justify-center w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
          >
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
          </button>
        </div>
        ${bodyHtml}
      </div>
    </div>
  `;
}

function renderTargetModal({ activeTasbih, modalError }) {
  if (!activeTasbih) return '';
  const presets = [33, 34, 99, 100];
  const presetChips = presets
    .map((val) => {
      const selected = activeTasbih.targetCount === val;
      return `
        <button
          type="button"
          data-target-preset="${val}"
          aria-pressed="${selected ? 'true' : 'false'}"
          class="px-gutter-md py-gutter-xs rounded-full font-mono text-mono-md border transition-colors duration-tap-feedback ease-tap-feedback ${
            selected
              ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container border-light-primary/30 dark:border-dark-primary/30'
              : 'bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant/50 dark:border-dark-outline-variant/50'
          }"
        >
          ${val}
        </button>
      `;
    })
    .join('');

  return wrapModal(
    `Target for ${activeTasbih.name}`,
    `
      <form id="target-form" class="flex flex-col gap-gutter-md">
        <div class="flex flex-wrap gap-gutter-sm">
          ${presetChips}
        </div>

        <label class="flex flex-col gap-gutter-xs">
          <span class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Custom target count</span>
          <input
            id="target-input"
            name="targetCount"
            type="number"
            min="1"
            max="100000"
            required
            value="${activeTasbih.targetCount}"
            class="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
          />
        </label>

        ${
          modalError
            ? `<p class="font-body text-body-md text-light-error dark:text-dark-error">${escapeHtml(modalError)}</p>`
            : ''
        }

        <div class="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <button
            type="button"
            data-action="close-modal"
            class="px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-lg"
          >
            Cancel
          </button>
          <button
            type="submit"
            class="px-gutter-lg py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
          >
            Save Target
          </button>
        </div>
      </form>
    `
  );
}

function renderAddTasbihModal({ modalError }) {
  return wrapModal(
    'Add Custom Tasbih',
    `
      <form id="add-tasbih-form" class="flex flex-col gap-gutter-md">
        <label class="flex flex-col gap-gutter-xs">
          <span class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Tasbih phrase</span>
          <input
            name="name"
            type="text"
            maxlength="60"
            required
            placeholder="e.g., La ilaha illallah"
            class="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-lg text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
          />
        </label>

        <label class="flex flex-col gap-gutter-xs">
          <span class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Meaning (optional)</span>
          <input
            name="meaning"
            type="text"
            maxlength="80"
            placeholder="e.g., There is no god but Allah"
            class="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
          />
        </label>

        <label class="flex flex-col gap-gutter-xs">
          <span class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Target count</span>
          <input
            name="targetCount"
            type="number"
            min="1"
            max="100000"
            required
            value="33"
            class="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
          />
        </label>

        ${
          modalError
            ? `<p class="font-body text-body-md text-light-error dark:text-dark-error">${escapeHtml(modalError)}</p>`
            : ''
        }

        <div class="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <button
            type="button"
            data-action="close-modal"
            class="px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-lg"
          >
            Cancel
          </button>
          <button
            type="submit"
            class="px-gutter-lg py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
          >
            Add Tasbih
          </button>
        </div>
      </form>
    `
  );
}

function renderSettingsModal({ settings, tasbihs, modalError }) {
  const themeButtons = [
    { value: 'system', label: 'System' },
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
  ]
    .map((opt) => {
      const selected = settings.theme === opt.value;
      return `
        <button
          type="button"
          data-theme-choice="${opt.value}"
          aria-pressed="${selected ? 'true' : 'false'}"
          class="flex-1 py-gutter-sm px-gutter-md rounded-full font-label text-label-md border transition-colors duration-tap-feedback ease-tap-feedback ${
            selected
              ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container border-light-primary/30 dark:border-dark-primary/30'
              : 'bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant/50 dark:border-dark-outline-variant/50'
          }"
        >
          ${opt.label}
        </button>
      `;
    })
    .join('');

  const tasbihRows = tasbihs
    .map((item) => {
      const canDelete = tasbihs.length > 1;
      return `
        <div class="flex items-center justify-between gap-gutter-sm py-gutter-sm border-b last:border-b-0 border-light-outline-variant/30 dark:border-dark-outline-variant/30">
          <div class="flex flex-col min-w-0">
            <span class="font-title text-body-lg text-light-on-surface dark:text-dark-on-surface truncate">${escapeHtml(item.name)}</span>
            <span class="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">Target ${item.targetCount} · Count ${item.currentCount}</span>
          </div>
          ${
            canDelete
              ? `
            <button
              type="button"
              data-delete-tasbih-id="${item.id}"
              aria-label="Delete ${escapeHtml(item.name)}"
              class="inline-flex items-center justify-center w-8 h-8 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error hover:bg-light-error-container/50 dark:hover:bg-dark-error-container/40 transition-colors"
            >
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">delete</span>
            </button>
          `
              : ''
          }
        </div>
      `;
    })
    .join('');

  return wrapModal(
    'Settings',
    `
      <div class="flex flex-col gap-gutter-md">
        <div class="flex flex-col gap-gutter-sm">
          <span class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Appearance</span>
          <div class="flex items-center gap-gutter-sm">
            ${themeButtons}
          </div>
        </div>

        <div class="flex flex-col gap-gutter-sm">
          <span class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">History Logging</span>

          <label class="flex items-center justify-between gap-gutter-md p-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container-low cursor-pointer">
            <span class="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">Log completed cycles automatically</span>
            <input
              type="checkbox"
              data-setting-toggle="autoRecordCycles"
              ${settings.autoRecordCycles ? 'checked' : ''}
              class="w-4 h-4 accent-light-primary dark:accent-dark-primary"
            />
          </label>

          <label class="flex items-center justify-between gap-gutter-md p-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container-low cursor-pointer">
            <span class="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">Save partial count on Reset</span>
            <input
              type="checkbox"
              data-setting-toggle="logPartialOnReset"
              ${settings.logPartialOnReset ? 'checked' : ''}
              class="w-4 h-4 accent-light-primary dark:accent-dark-primary"
            />
          </label>
        </div>

        <div class="flex flex-col gap-gutter-xs">
          <span class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Saved Tasbih Phrases</span>
          <div class="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low px-gutter-md py-gutter-xs">
            ${tasbihRows}
          </div>
        </div>

        <div class="flex flex-col gap-gutter-xs">
          <span class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">About</span>
          <div class="rounded bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-md flex flex-col gap-gutter-sm">
            <div class="flex items-center justify-between gap-gutter-md">
              <span class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">App</span>
              <span class="font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-right">Digital Tasbih Counter · v1.0.0</span>
            </div>
            <div class="flex items-center justify-between gap-gutter-md">
              <span class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Developer</span>
              <span class="font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-right">Md. Rezwan Saki Alin</span>
            </div>
            <div class="flex items-center justify-between gap-gutter-sm">
              <span class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">Website</span>
              <a
                href="https://www.alinsworld.com/"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-gutter-xs font-body text-body-md text-light-primary dark:text-dark-primary hover:underline text-right whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary rounded-sm"
              >
                <span>https://www.alinsworld.com/</span>
                <span class="material-symbols-outlined text-label-md shrink-0" aria-hidden="true">open_in_new</span>
              </a>
            </div>
          </div>
        </div>

        ${
          modalError
            ? `<p class="font-body text-body-md text-light-error dark:text-dark-error">${escapeHtml(modalError)}</p>`
            : ''
        }

        <div class="flex justify-end pt-gutter-xs">
          <button
            type="button"
            data-action="close-modal"
            class="px-gutter-lg py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
          >
            Done
          </button>
        </div>
      </div>
    `
  );
}

function renderHistoryDetailModal({ entry }) {
  if (!entry) return '';
  const dateLabel = formatDateHeading(entry.recordedDate);
  const timeLabel = formatDisplayTime(entry.recordedTime, entry.recordedAt);

  return wrapModal(
    entry.tasbihName,
    `
      <div class="flex flex-col gap-gutter-md">
        <div class="p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container-low flex flex-col gap-gutter-sm">
          <div class="flex items-center justify-between">
            <span class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Progress</span>
            <span class="font-mono text-mono-md text-light-primary dark:text-dark-primary tabular-nums">${entry.countValue} / ${entry.targetCount}</span>
          </div>
          <div class="flex items-center justify-between">
            <span class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Cycle</span>
            <span class="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums">Cycle ${entry.cycleNumber}</span>
          </div>
          <div class="flex items-center justify-between">
            <span class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Date & Time</span>
            <span class="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">${escapeHtml(dateLabel)} · ${escapeHtml(timeLabel)}</span>
          </div>
          <div class="flex items-center justify-between">
            <span class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Status</span>
            <span class="font-label text-label-md ${
              entry.isCompleted
                ? 'text-light-primary dark:text-dark-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }">${entry.isCompleted ? 'Completed' : 'Partial'}</span>
          </div>
        </div>

        <div class="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
          <button
            type="button"
            data-delete-history-id="${entry.id}"
            class="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-label text-label-lg"
          >
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">delete</span>
            <span>Delete Entry</span>
          </button>

          <button
            type="button"
            data-action="close-modal"
            class="px-gutter-lg py-gutter-sm rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-lg"
          >
            Close
          </button>
        </div>
      </div>
    `
  );
}

function renderClearHistoryModal() {
  return wrapModal(
    'Clear History',
    `
      <div class="flex flex-col gap-gutter-md">
        <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Remove all recorded Tasbih history entries? Your Tasbih phrases and active counters will remain unchanged.
        </p>

        <div class="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <button
            type="button"
            data-action="close-modal"
            class="px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-lg"
          >
            Cancel
          </button>
          <button
            type="button"
            data-action="confirm-clear-history"
            class="px-gutter-lg py-gutter-sm rounded-full bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error font-label text-label-lg"
          >
            Clear All
          </button>
        </div>
      </div>
    `
  );
}

/**
 * Render the active modal dialog if open.
 * @param {object} state
 * @returns {string}
 */
export function renderActiveModal(state) {
  const { modal, activeTasbih, settings, tasbihs } = state;
  if (!modal) return '';

  switch (modal.type) {
    case 'target':
      return renderTargetModal({ activeTasbih, modalError: modal.error });
    case 'add-tasbih':
      return renderAddTasbihModal({ modalError: modal.error });
    case 'settings':
      return renderSettingsModal({ settings, tasbihs, modalError: modal.error });
    case 'history-detail':
      return renderHistoryDetailModal({ entry: modal.data });
    case 'clear-history':
      return renderClearHistoryModal();
    default:
      return '';
  }
}
