import { escapeHtml } from '../escapeHtml.js';
import { renderHeaderBar, renderHeaderIconButton } from './headerBar.js';

export const RING_RADIUS = 104;
export const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * Render the Home Counter screen matching the Stitch Home reference.
 * @param {object} state
 * @param {Array} state.tasbihs
 * @param {object|null} state.activeTasbih
 * @param {boolean} state.isDark
 * @returns {string}
 */
export function renderHomeView({ tasbihs, activeTasbih, isDark }) {
  const active = activeTasbih ?? tasbihs[0] ?? null;
  const count = active ? active.currentCount : 0;
  const target = active ? active.targetCount : 33;
  const cycle = active ? active.currentCycle : 1;
  const ratio = target > 0 ? Math.min(count / target, 1) : 0;
  const pct = Math.round(ratio * 100);
  const dashOffset = (RING_CIRCUMFERENCE * (1 - ratio)).toFixed(2);
  const dashArray = RING_CIRCUMFERENCE.toFixed(2);

  const settingsBtn = renderHeaderIconButton({
    action: 'open-settings',
    icon: 'tune',
    ariaLabel: 'Open Tasbih and app settings',
    title: 'Settings',
  });

  const headerHtml = renderHeaderBar({
    title: 'Digital Tasbih Counter',
    subtitle: 'Daily Dhikr',
    badgeText: `Cycle ${cycle}`,
    badgeId: 'cycle-badge',
    isDark,
    extraActionsHtml: settingsBtn,
  });

  const chipsHtml = tasbihs
    .map((item) => {
      const isSelected = active && item.id === active.id;
      const chipClasses = isSelected
        ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container border-light-primary/20 dark:border-dark-primary/20'
        : 'bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant/60 dark:border-dark-outline-variant/60 hover:bg-light-surface-container dark:hover:bg-dark-surface-container';

      return `
        <button
          type="button"
          data-tasbih-id="${item.id}"
          aria-pressed="${isSelected ? 'true' : 'false'}"
          class="tasbih-chip inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full border transition-colors duration-tap-feedback ease-tap-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${chipClasses}"
        >
          <span class="material-symbols-outlined text-label-lg text-light-primary dark:text-dark-primary ${isSelected ? '' : 'hidden'}" aria-hidden="true">check</span>
          <span class="font-label text-label-md">${escapeHtml(item.name)}</span>
        </button>
      `;
    })
    .join('');

  return `
    ${headerHtml}

    <main class="flex-1 px-page-margin py-gutter-sm flex flex-col justify-between gap-gutter-lg">
      <!-- Tasbih Selection Section -->
      <section aria-label="Tasbih selection" class="flex flex-col gap-gutter-sm">
        <article class="p-gutter-md rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/40 dark:border-dark-outline-variant/40 flex flex-col gap-gutter-md">
          <div class="flex items-center justify-between gap-gutter-sm">
            <span class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Select Tasbih</span>
            <span id="selected-meaning" class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right truncate">${escapeHtml(active?.meaning || 'Custom dhikr')}</span>
          </div>

          <div class="flex flex-wrap items-center gap-gutter-sm" role="group" aria-label="Tasbih phrases">
            ${chipsHtml}
            <button
              type="button"
              data-action="open-add-tasbih"
              aria-label="Add custom Tasbih"
              class="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-primary dark:text-dark-primary border border-dashed border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors duration-tap-feedback ease-tap-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            >
              <span class="material-symbols-outlined text-label-lg" aria-hidden="true">add</span>
              <span class="font-label text-label-md">Add</span>
            </button>
          </div>
        </article>
      </section>

      ${
        active
          ? `
        <!-- Large Circular Counter in the Center -->
        <section aria-label="Digital counter" class="flex-1 flex flex-col items-center justify-center gap-gutter-lg py-gutter-sm">
          <div class="relative w-60 h-60 flex items-center justify-center">
            <svg class="w-60 h-60 -rotate-90" viewBox="0 0 240 240" aria-hidden="true">
              <circle
                cx="120"
                cy="120"
                r="${RING_RADIUS}"
                fill="none"
                stroke="currentColor"
                stroke-width="10"
                class="text-light-surface-container-high dark:text-dark-surface-container-high"
              ></circle>
              <circle
                id="ring-progress"
                cx="120"
                cy="120"
                r="${RING_RADIUS}"
                fill="none"
                stroke="currentColor"
                stroke-width="10"
                stroke-linecap="round"
                stroke-dasharray="${dashArray}"
                stroke-dashoffset="${dashOffset}"
                class="text-light-primary dark:text-dark-primary transition-all duration-progress-advance ease-progress-advance"
              ></circle>
            </svg>

            <div class="absolute inset-0 flex flex-col items-center justify-center gap-gutter-xs rounded-full m-5 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/30 dark:border-dark-outline-variant/30 shadow-sm px-gutter-md text-center">
              <span id="active-tasbih-label" class="font-label text-label-md text-light-primary dark:text-dark-primary max-w-full truncate">${escapeHtml(active.name)}</span>
              <span id="current-count" class="font-display text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface tabular-nums">${count}</span>
              <button
                type="button"
                data-action="open-target"
                aria-label="Edit target count (${target})"
                class="inline-flex items-center gap-gutter-xs px-gutter-sm py-0.5 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-tap-feedback ease-tap-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
              >
                <span class="font-body text-body-md">Target</span>
                <span id="target-count" class="font-mono text-mono-md tabular-nums">${target}</span>
                <span class="material-symbols-outlined text-label-md opacity-70" aria-hidden="true">edit</span>
              </button>
            </div>
          </div>

          <!-- Small Progress Indicator -->
          <div class="w-full max-w-xs flex flex-col gap-gutter-xs">
            <div class="flex items-center justify-between">
              <span class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Progress</span>
              <span id="progress-text" class="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">${count} / ${target} (${pct}%)</span>
            </div>
            <div
              id="linear-progress-track"
              class="h-2 w-full rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden"
              role="progressbar"
              aria-valuenow="${count}"
              aria-valuemin="0"
              aria-valuemax="${target}"
            >
              <div
                id="linear-progress-bar"
                class="h-full rounded-full bg-light-primary dark:bg-dark-primary transition-all duration-progress-advance ease-progress-advance"
                style="width: ${pct}%;"
              ></div>
            </div>
          </div>
        </section>

        <!-- Primary Tap to Count & Reset Actions -->
        <section aria-label="Counter controls" class="flex flex-col gap-gutter-sm pb-gutter-sm">
          <div class="flex items-center gap-gutter-sm">
            <button
              id="tap-btn"
              type="button"
              data-action="tap-count"
              class="flex-1 inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-[0_4px_14px_rgba(16,86,55,0.22)] dark:shadow-sm hover:opacity-95 active:scale-95 transition-transform duration-tap-feedback ease-tap-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary focus-visible:ring-offset-2 focus-visible:ring-offset-light-surface dark:focus-visible:ring-offset-dark-surface"
            >
              <span class="material-symbols-outlined text-title-lg" aria-hidden="true">touch_app</span>
              <span class="font-label text-label-lg">Tap to Count</span>
            </button>

            <button
              id="reset-btn"
              type="button"
              data-action="reset-count"
              aria-label="Reset counter"
              class="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-md rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container hover:opacity-90 active:scale-95 transition-transform duration-tap-feedback ease-tap-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            >
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">restart_alt</span>
              <span class="font-label text-label-lg">Reset</span>
            </button>
          </div>
        </section>
      `
          : `
        <section class="flex-1 flex flex-col items-center justify-center py-gutter-xl">
          <article class="w-full p-gutter-lg rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/40 dark:border-dark-outline-variant/40 flex flex-col items-center text-center gap-gutter-md">
            <span class="material-symbols-outlined text-headline-lg text-light-primary dark:text-dark-primary" aria-hidden="true">spa</span>
            <div class="flex flex-col gap-gutter-xs">
              <h2 class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">No Tasbih selected</h2>
              <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Add a Tasbih phrase to begin counting.</p>
            </div>
            <button
              type="button"
              data-action="open-add-tasbih"
              class="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
            >
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">add</span>
              <span>Add Tasbih</span>
            </button>
          </article>
        </section>
      `
      }
    </main>
  `;
}
